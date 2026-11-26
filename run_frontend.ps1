# Run PostPulse AI Frontend Studio
Write-Host "========================================================" -ForegroundColor Cyan
Write-Host "  Launching PostPulse AI Web Frontend Studio" -ForegroundColor Green
Write-Host "========================================================" -ForegroundColor Cyan
Set-Location -Path "$PSScriptRoot\frontend"
npm run dev
