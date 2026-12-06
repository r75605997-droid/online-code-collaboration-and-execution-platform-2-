param(
  [switch]$Once,
  [int]$DebounceSeconds = 8,
  [int]$PollSeconds = 3
)

$ErrorActionPreference = "Stop"

function Invoke-GitSync {
  $status = git status --porcelain
  if ([string]::IsNullOrWhiteSpace(($status | Out-String))) {
    return $false
  }

  $stamp = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
  Write-Host "`n[CodeSync Auto-Sync] Changes detected at $stamp. Staging..." -ForegroundColor Cyan
  git add -A
  if ($LASTEXITCODE -ne 0) { throw "git add failed" }

  # Re-check staged changes in case only ignored files matched
  $staged = git diff --cached --name-only
  if ([string]::IsNullOrWhiteSpace(($staged | Out-String))) {
    return $false
  }

  git commit -m "chore: auto-sync ($stamp)"
  if ($LASTEXITCODE -ne 0) { throw "git commit failed" }

  Write-Host "[CodeSync Auto-Sync] Pushing to GitHub (origin/main)..." -ForegroundColor Magenta
  git push origin main
  if ($LASTEXITCODE -ne 0) { throw "git push failed" }

  Write-Host "[CodeSync Auto-Sync] Pushed to GitHub! Vercel auto-deploy triggered." -ForegroundColor Green
  return $true
}

if ($Once) {
  $pushed = Invoke-GitSync
  if (-not $pushed) {
    Write-Host "[CodeSync Auto-Sync] Working tree is clean. Nothing to push." -ForegroundColor Gray
  }
  exit 0
}

Write-Host "=====================================================" -ForegroundColor Cyan
Write-Host " CodeSync Auto-Sync Watcher Active (origin/main)" -ForegroundColor Cyan
Write-Host " Any saved changes will auto-commit & push to GitHub." -ForegroundColor Gray
Write-Host " Press Ctrl+C to stop." -ForegroundColor Gray
Write-Host "=====================================================" -ForegroundColor Cyan

$lastSnapshot = ""
$lastChangeAt = $null

while ($true) {
  try {
    $currentSnapshot = (git status --porcelain | Out-String).Trim()
    if (-not [string]::IsNullOrWhiteSpace($currentSnapshot)) {
      if ($currentSnapshot -ne $lastSnapshot) {
        $lastSnapshot = $currentSnapshot
        $lastChangeAt = Get-Date
        Write-Host "[CodeSync Auto-Sync] Edit detected; waiting ${DebounceSeconds}s for more changes..." -ForegroundColor Yellow
      } elseif ($lastChangeAt -and ((Get-Date) - $lastChangeAt).TotalSeconds -ge $DebounceSeconds) {
        Invoke-GitSync | Out-Null
        $lastSnapshot = ""
        $lastChangeAt = $null
      }
    } else {
      $lastSnapshot = ""
      $lastChangeAt = $null
    }
  } catch {
    Write-Host "[CodeSync Auto-Sync] Warning: $($_.Exception.Message)" -ForegroundColor Red
  }
  Start-Sleep -Seconds $PollSeconds
}
