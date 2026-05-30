# BranchShop One-Click Launcher
# Stops any stale node servers, starts backend (3000) + frontend (8080),
# then opens the browser directly to the index page.

Write-Host ""
Write-Host "==================================" -ForegroundColor Cyan
Write-Host " BranchShop Launcher" -ForegroundColor Cyan
Write-Host "==================================" -ForegroundColor Cyan
Write-Host ""

# Kill any existing node processes (backend + frontend) so we start fresh
Write-Host "[1/4] Stopping any running node servers..." -ForegroundColor Yellow
Get-Process -Name node -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
Start-Sleep -Seconds 2

# Resolve project root (folder this script lives in)
$ProjectRoot = $PSScriptRoot
if (-not $ProjectRoot) { $ProjectRoot = (Get-Location).Path }
$BackendPath  = Join-Path $ProjectRoot "backend"
$FrontendPath = Join-Path $ProjectRoot "frontend"

# Sanity check
if (-not (Test-Path (Join-Path $BackendPath "package.json"))) {
    Write-Host "ERROR: backend/package.json not found at $BackendPath" -ForegroundColor Red
    Read-Host "Press Enter to exit"; exit 1
}
if (-not (Test-Path (Join-Path $FrontendPath "index.html"))) {
    Write-Host "ERROR: frontend/index.html not found at $FrontendPath" -ForegroundColor Red
    Read-Host "Press Enter to exit"; exit 1
}

# Start backend in its own PowerShell window
Write-Host "[2/4] Starting backend on http://localhost:3000 ..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList @(
    "-NoExit",
    "-Command",
    "cd '$BackendPath'; Write-Host 'BackEnd Server' -ForegroundColor Green; npm start"
)

# Start frontend in its own PowerShell window (force port 8080)
Write-Host "[3/4] Starting frontend on http://localhost:8080 ..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList @(
    "-NoExit",
    "-Command",
    "cd '$FrontendPath'; Write-Host 'FrontEnd Server' -ForegroundColor Green; npx --yes serve . -l 8080"
)

# Wait for the frontend to be ready before opening the browser
Write-Host "[4/4] Waiting for frontend to come online..." -ForegroundColor Yellow
$maxTries = 30
for ($i = 1; $i -le $maxTries; $i++) {
    try {
        $r = Invoke-WebRequest -Uri "http://localhost:8080/index.html" -UseBasicParsing -TimeoutSec 1 -ErrorAction Stop
        if ($r.StatusCode -eq 200) { break }
    } catch {
        Start-Sleep -Milliseconds 500
    }
}

# Open the landing page directly
Start-Process "http://localhost:8080/index.html"

Write-Host ""
Write-Host "==================================" -ForegroundColor Green
Write-Host " READY!" -ForegroundColor Green
Write-Host " Frontend: http://localhost:8080" -ForegroundColor Green
Write-Host " Backend:  http://localhost:3000/api/health" -ForegroundColor Green
Write-Host "==================================" -ForegroundColor Green
Write-Host ""
Write-Host "Two PowerShell windows have opened - one for each server."
Write-Host "Close them or press Ctrl+C inside them to stop the servers."
