<#
Register a Windows Scheduled Task to run the prune script daily.

Usage (PowerShell as Admin):
  .\scripts\register-prune-task.ps1 -Time "03:00"

This creates a task named "PlaywrightPruneReports" that runs:
  powershell -NoProfile -WindowStyle Hidden -Command "npm run prune-reports"

You can change the time or task name as needed.
#>

param(
  [string]$Time = "20:15",
  [string]$TaskName = "PlaywrightPruneReports",
  [string]$WorkingDir = (Get-Location).Path
)

Write-Host "Registering scheduled task '$TaskName' to run npm run prune-reports daily at $Time (WorkingDir: $WorkingDir)"

$action = New-ScheduledTaskAction -Execute 'powershell.exe' -Argument "-NoProfile -WindowStyle Hidden -WorkingDirectory '$WorkingDir' -Command \"npm run prune-reports\""
$trigger = New-ScheduledTaskTrigger -Daily -At $Time
$principal = New-ScheduledTaskPrincipal -UserId "SYSTEM" -LogonType ServiceAccount -RunLevel Highest

try {
  Register-ScheduledTask -TaskName $TaskName -Action $action -Trigger $trigger -Principal $principal -Description "Daily prune of Playwright reports" -Force
  Write-Host "Scheduled task registered."
} catch {
  Write-Warning "Register-ScheduledTask failed: $_. Attempting fallback using schtasks.exe"
  $cmd = "schtasks /Create /TN \"$TaskName\" /TR \"powershell -NoProfile -WindowStyle Hidden -WorkingDirectory '$WorkingDir' -Command 'npm run prune-reports'\" /SC DAILY /ST $Time /RL HIGHEST /F"
  Write-Host "Running: $cmd"
  Invoke-Expression $cmd
}
