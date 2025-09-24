const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const outFile = path.resolve(process.cwd(), 'test-results.json');

// Accept additional CLI args and forward them to Playwright. Example: --project=chromium --workers=1
const extraArgs = process.argv.slice(2); // passed after `node run-tests-and-generate-report.js ...`
console.log('Running Playwright tests and capturing JSON output to', outFile);
console.log('Forwarding extra args to Playwright:', extraArgs.join(' '));

const playwrightArgs = ['playwright', 'test', '--reporter=json'].concat(extraArgs);
const child = spawn('npx', playwrightArgs, { shell: true });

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
      // After report generation, attempt to prune old reports (non-fatal)
      try {
        const prune = spawn(process.execPath, [path.resolve(__dirname, 'prune-old-reports.js')], { stdio: 'inherit' });
        prune.on('close', (pcode) => {
          console.log('Prune script exited with', pcode);
          process.exit(code);
        });
      } catch (pe) {
        console.error('Failed to run prune script:', pe.message);
        process.exit(code);
      }
    });
  } catch (e) {
    console.error('Failed to run report generator:', e.message);
    process.exit(code);
  }
});
