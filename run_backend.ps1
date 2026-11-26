# Run PostPulse AI Backend Server
Write-Host "========================================================" -ForegroundColor Cyan
Write-Host "  Launching PostPulse AI Backend (A Product of Metrova)" -ForegroundColor Green
Write-Host "========================================================" -ForegroundColor Cyan
Set-Location -Path "$PSScriptRoot\backend"
$pythonExe = "$PSScriptRoot\.venv\Scripts\python.exe"
if (Test-Path $pythonExe) {
    & $pythonExe -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
} else {
    python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
}
