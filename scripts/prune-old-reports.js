const fs = require('fs');
const path = require('path');

// Delete report files older than N days in reports/YYYY/MM/DD and remove empty dirs
const REPORTS_ROOT = path.resolve(process.cwd(), 'reports');

// CLI args: --days=N and --dry-run
const argv = process.argv.slice(2);
let DAYS = 90; // default
let DRY_RUN = false;
for (const a of argv) {
  if (a.startsWith('--days=')) {
    const val = parseInt(a.split('=')[1], 10);
    if (!isNaN(val) && val > 0) DAYS = val;
  }
  if (a === '--dry-run') DRY_RUN = true;
}

const now = Date.now();
const cutoff = now - DAYS * 24 * 60 * 60 * 1000;
console.log(`Prune reports older than ${DAYS} days (cutoff: ${new Date(cutoff).toISOString()})${DRY_RUN ? ' [DRY RUN]' : ''}`);

function isHiddenOrLatest(name) {
  if (!name) return true;
  if (name === 'latest-playwright-execution-report.xlsx') return true;
  if (name.startsWith('~$')) return true; // temp Office files
  return false;
}

function pruneDir(dir) {
  if (!fs.existsSync(dir)) return;
  const entries = fs.readdirSync(dir);
  for (const e of entries) {
    const full = path.join(dir, e);
    const stat = fs.statSync(full);
    if (stat.isDirectory()) {
      pruneDir(full);
      // remove directory if empty
      const after = fs.readdirSync(full);
      if (after.length === 0) {
        fs.rmdirSync(full);
        console.log('Removed empty directory', full);
      }
    } else {
      if (isHiddenOrLatest(e)) continue;
      if (stat.mtimeMs < cutoff) {
        if (DRY_RUN) {
          console.log('[DRY RUN] Would delete', full);
        } else {
          try {
            fs.unlinkSync(full);
            console.log('Deleted old report', full);
          } catch (err) {
            console.warn('Failed to delete', full, err.message);
          }
        }
      }
    }
  }
}

try {
  if (!fs.existsSync(REPORTS_ROOT)) {
    console.log('Reports root does not exist, nothing to prune.');
    process.exit(0);
  }
  pruneDir(REPORTS_ROOT);
  console.log('Prune completed.');
  process.exit(0);
} catch (e) {
  console.error('Prune failed:', e.message);
  process.exit(2);
}
