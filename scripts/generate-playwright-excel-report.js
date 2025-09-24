const fs = require('fs');
const path = require('path');
const xlsx = require('xlsx');

function usage() {
  console.log('Usage: node generate-playwright-excel-report.js <playwright-json-file>');
  console.log('Example: npx playwright test --reporter=json > results.json');
  console.log('         node scripts/generate-playwright-excel-report.js results.json');
}

if (process.argv.length < 3) {
  usage();
  process.exit(1);
}

const inputPath = path.resolve(process.cwd(), process.argv[2]);
if (!fs.existsSync(inputPath)) {
  console.error('Input file not found:', inputPath);
  process.exit(2);
}

// Read raw file as buffer so we can detect encoding (Playwright JSON output may be UTF-16 LE on Windows redirection)
const buf = fs.readFileSync(inputPath);
let raw;
// Detect UTF-16 LE BOM
if (buf.length >= 2 && buf[0] === 0xFF && buf[1] === 0xFE) {
  raw = buf.toString('utf16le');
} else if (buf.length >= 3 && buf[0] === 0xEF && buf[1] === 0xBB && buf[2] === 0xBF) {
  raw = buf.toString('utf8');
} else {
  // Heuristic: if many zero bytes, assume utf16le
  let zeroCount = 0;
  for (let i = 0; i < Math.min(buf.length, 200); i++) if (buf[i] === 0) zeroCount++;
  if (zeroCount > 20) raw = buf.toString('utf16le');
  else raw = buf.toString('utf8');
}
// Remove BOM or any leading non-printable characters
raw = raw.replace(/^\uFEFF/, '').trimStart();
let data;
try {
  data = JSON.parse(raw);
} catch (e) {
  // Try to recover by extracting the first balanced JSON object from the file
  const firstBrace = raw.indexOf('{');
  if (firstBrace === -1) {
    console.error('No opening brace found in', inputPath);
    process.exit(3);
  }
  let depth = 0;
  let end = -1;
  for (let i = firstBrace; i < raw.length; i++) {
    const ch = raw[i];
    if (ch === '{') depth++;
    else if (ch === '}') depth--;
    if (depth === 0) { end = i; break; }
  }
  if (end === -1) {
    console.error('Could not find matching closing brace for JSON object in', inputPath);
    process.exit(3);
  }
  const candidate = raw.slice(firstBrace, end + 1);
  try {
    data = JSON.parse(candidate);
  } catch (e2) {
    console.error('Failed to parse extracted JSON from', inputPath, e2.message);
    process.exit(3);
  }
}

// Helper to collect tests from Playwright JSON structure with context path
const tests = []; // will hold objects { test: <testObj>, path: [suiteTitle, specTitle, ...] }

function collectFromSuite(suite, path = []) {
  if (!suite) return;
  const newPath = path.concat(suite.title || []);
  if (Array.isArray(suite.tests)) {
    suite.tests.forEach(t => tests.push({ test: t, path: newPath }));
  }
  // Some Playwright JSON has 'specs' which contain tests
  if (Array.isArray(suite.specs)) {
    suite.specs.forEach(spec => {
      const specPath = newPath.concat(spec.title || spec.file || []);
      if (Array.isArray(spec.tests)) spec.tests.forEach(t => tests.push({ test: t, path: specPath }));
    });
  }
  if (Array.isArray(suite.suites)) {
    suite.suites.forEach(s => collectFromSuite(s, newPath));
  }
}

// Playwright JSON reporter may have top-level 'suites' or 'tests'. Try common patterns.
if (Array.isArray(data.tests)) {
  data.tests.forEach(t => tests.push({ test: t, path: [] }));
} else if (Array.isArray(data.suites)) {
  data.suites.forEach(s => collectFromSuite(s, []));
} else if (Array.isArray(data.entries)) {
  // Some versions may store entries
  data.entries.forEach(e => {
    if (e.tests) e.tests.forEach(t => tests.push({ test: t, path: [] }));
    if (e.suites) e.suites.forEach(s => collectFromSuite(s, []));
  });
} else {
  // fallback: try to find any object with 'title' and 'results' and collect with best-effort path
  function deepFind(obj, currentPath = []) {
    if (!obj || typeof obj !== 'object') return;
    if (obj.title && Array.isArray(obj.results)) {
      tests.push({ test: obj, path: currentPath });
    }
    for (const k of Object.keys(obj)) {
      try { deepFind(obj[k], currentPath.concat(obj.title || [])); } catch {};
    }
  }
  deepFind(data, []);
}

console.log('Found', tests.length, 'test entries in JSON');
if (tests.length === 0) {
  console.warn('No tests found in JSON input. The script supports Playwright JSON reporter output.');
}

// Build rows for Excel
const rows = [];
let idx = 1;
for (const entry of tests) {
  const t = entry.test;
  const path = entry.path || [];
  // Build test step name from path + test title
  const specPart = path.filter(Boolean).join(' > ');
  const testTitle = t.title || t.fullTitle || t.name || '';
  const title = specPart ? (specPart + (testTitle ? ' > ' + testTitle : '')) : (testTitle || 'Unnamed Test');

  // status: Playwright keeps results array; take the latest result if present
  let status = 'UNKNOWN';
  let startedAt = new Date().toISOString();
  let failedReason = '';
  let actualResult = '';
  let expectedResult = '';
  let expectedStatus = t.expectedStatus || '';
  if (Array.isArray(t.results) && t.results.length > 0) {
    const r = t.results[t.results.length - 1];
    status = (r.status || '').toUpperCase();
    if (r.status === 'failed' && r.error) {
      failedReason = r.error.message || r.error.stack || JSON.stringify(r.error);
      actualResult = failedReason;
    }
    if (r.start) startedAt = r.start;
  } else if (t.status) {
    status = (t.status || '').toUpperCase();
  }

  // Normalize status to PASS/FAIL
  if (status === 'PASSED' || status === 'OK' || status === 'SUCCEEDED') status = 'PASS';
  else if (status === 'FAILED' || status === 'ERROR' || status === 'UNEXPECTED') status = 'FAIL';
  else status = status || 'UNKNOWN';

  // Populate bug fields based on failure
  let bugTitle = '';
  let bugDesc = '';
  if (status === 'FAIL') {
    bugDesc = failedReason || '';
    bugTitle = (bugDesc.split('\n')[0] || '').slice(0, 200);
    expectedResult = expectedStatus ? expectedStatus.toUpperCase() : 'PASS';
  }

  rows.push({
    'Sr NO': idx++,
    'Test Step': title,
    'Status(PASS/FAIL)': status,
    'Date and time': startedAt,
    'Failed Reason': failedReason,
    'Bug title': bugTitle,
    'Bug Description': bugDesc,
    'Actual Result': actualResult,
    'Expected Result': expectedResult
  });
}

// Prepare workbook
const wb = xlsx.utils.book_new();
const ws = xlsx.utils.json_to_sheet(rows, { header: ['Sr NO','Test Step','Status(PASS/FAIL)','Date and time','Failed Reason','Bug title','Bug Description','Actual Result','Expected Result'] });
xlsx.utils.book_append_sheet(wb, ws, 'Execution Report');

// Build date-based folders: reports/YYYY/MM/DD
const now = new Date();
const year = now.getFullYear().toString();
const month = String(now.getMonth() + 1).padStart(2, '0');
const day = String(now.getDate()).padStart(2, '0');

const reportsRoot = path.resolve(process.cwd(), 'reports');
const yearDir = path.join(reportsRoot, year);
const monthDir = path.join(yearDir, month);
const dayDir = path.join(monthDir, day);

// Ensure directories exist
if (!fs.existsSync(reportsRoot)) fs.mkdirSync(reportsRoot);
if (!fs.existsSync(yearDir)) fs.mkdirSync(yearDir);
if (!fs.existsSync(monthDir)) fs.mkdirSync(monthDir);
if (!fs.existsSync(dayDir)) fs.mkdirSync(dayDir);

const timestamp = Date.now();
const filename = `playwright-execution-report-${timestamp}.xlsx`;
const outFile = path.join(dayDir, filename);
xlsx.writeFile(wb, outFile);
console.log('Wrote Excel report to', outFile);

// Also write/overwrite a 'latest' copy at reports/latest-playwright-execution-report.xlsx for easy access
try {
  const latestPath = path.join(reportsRoot, 'latest-playwright-execution-report.xlsx');
  xlsx.writeFile(wb, latestPath);
  console.log('Wrote latest copy to', latestPath);
} catch (e) {
  console.warn('Failed to write latest copy:', e.message);
}
