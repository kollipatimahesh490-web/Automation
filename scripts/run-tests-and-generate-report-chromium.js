const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const outFile = path.resolve(process.cwd(), 'test-results.json');

console.log('Running Playwright (chromium) and capturing JSON output to', outFile);

// Spawn Playwright for chromium only
const child = spawn('npx', ['playwright', 'test', '--project=chromium', '--reporter=json'], { shell: true });

let stdout = '';
let stderr = '';

child.stdout.on('data', (data) => {
  stdout += data.toString();
  process.stdout.write(data);
});
child.stderr.on('data', (data) => {
  stderr += data.toString();
  process.stderr.write(data);
});

child.on('error', (err) => {
  console.error('Failed to start Playwright:', err);
});

child.on('close', (code) => {
  console.log('\nPlaywright finished with exit code', code);
  try {
    fs.writeFileSync(outFile, stdout, 'utf8');
    console.log('Wrote test JSON to', outFile);
  } catch (e) {
    console.error('Failed to write test-results.json:', e.message);
    process.exit(1);
  }

  // Run report generator regardless of exit code
  try {
    const gen = spawn(process.execPath, [path.resolve(__dirname, 'generate-playwright-excel-report.js'), outFile], { stdio: 'inherit' });
    gen.on('close', (c) => {
      console.log('Report generator exited with', c);
      process.exit(code);
    });
  } catch (e) {
    console.error('Failed to run report generator:', e.message);
    process.exit(code);
  }
});
