@echo off
title PostPulse AI - Full Stack Launcher
echo ========================================================
echo   Starting PostPulse AI: Backend (8000) + Frontend (3000)
echo ========================================================
start "PostPulse AI Backend" cmd /k run_backend.bat
start "PostPulse AI Frontend" cmd /k run_frontend.bat
echo Both services launched in separate windows!
echo Backend:  http://localhost:8000
echo Frontend: http://localhost:3000
