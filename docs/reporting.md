# Reporting and Scheduled Pruning

This document explains how to run Playwright tests, generate the Excel execution reports, and how automatic pruning of old reports is configured and scheduled (GitHub Actions and Windows Task Scheduler).

## Where reports are written

- Reports are written under the repository `reports/` folder in a date-organized structure:
  - `reports/YYYY/MM/DD/playwright-execution-report-<timestamp>.xlsx`
  - A convenience copy is also written to `reports/latest-playwright-execution-report.xlsx` (always overwritten by the latest run).

## Quick commands

Run Playwright and produce a dated Excel report (flexible wrapper):

PowerShell:

```powershell
node scripts/run-tests-and-generate-report.js --project=chromium --workers=1
```

Convenience npm scripts:

```powershell
npm run test-and-report:chromium
npm run test-and-report:firefox
npm run test-and-report:webkit
```

Generate a report from an existing Playwright JSON (manual):

```powershell
# Example if you already have a test-results.json
node scripts/generate-playwright-excel-report.js test-results.json
```

## Report generator behavior

- The generator reads Playwright JSON output (supports both UTF-8 and UTF-16LE outputs produced by Windows redirection).
- It creates an XLSX file with columns: Sr NO, Test Step, Status(PASS/FAIL), Date and time, Failed Reason, Bug title, Bug Description, Actual Result, Expected Result.
- Writes the timestamped file into `reports/YYYY/MM/DD/` and overwrites `reports/latest-playwright-execution-report.xlsx`.

## Pruning old reports

- A prune script removes report files older than N days (default 90 days) and removes empty year/month/day directories.
- The script intentionally preserves `reports/latest-playwright-execution-report.xlsx` and ignores temporary Office files that start with `~$`.

Usage:

```powershell
# Dry-run (preview what would be deleted)
npm run prune-reports:dry
# Or with explicit days
node scripts/prune-old-reports.js --days=180 --dry-run

# Perform deletion (permanent)
npm run prune-reports
# Or with explicit days
node scripts/prune-old-reports.js --days=60
```

## Scheduling the prune job

### GitHub Actions (recommended for repositories hosted on GitHub)

- A workflow has been added at `.github/workflows/prune-reports.yml`.
- It runs daily at 03:00 UTC by default and can also be manually triggered via workflow_dispatch.
- The workflow simply runs `node scripts/prune-old-reports.js --days=90` and uploads logs as an artifact.

If you want to change the schedule, edit the cron expression in `.github/workflows/prune-reports.yml` and commit the change.

### Windows Scheduled Task (local machine)

- A helper script exists: `scripts/register-prune-task.ps1`.
- Default behavior: registers a task named `PlaywrightPruneReports` to run `npm run prune-reports` daily at 20:15 local time (this file uses `-Time "20:15"` by default).

To register the task (run PowerShell as Administrator from the repo root):

```powershell
# Register with default time (20:15)
.\scripts\register-prune-task.ps1

# Or register at a custom time, e.g. 03:00
.\scripts\register-prune-task.ps1 -Time "03:00"
```

The script uses `Register-ScheduledTask` when available and falls back to `schtasks.exe` if necessary.

## Notes and tips

- If you run into permission issues when registering the Windows scheduled task, run PowerShell as Administrator.
- If you want to archive reports before deletion (e.g., upload to S3), I can add that step to the prune script.
- If you want retention to be configurable in one place (e.g., `package.json` or a `.config` file), I can wire that up so the GitHub Action and scheduled task use the same value.

## Contact

If you want changes (different retention, archive before delete, or notifications on prune), tell me what you prefer and I will implement it.
