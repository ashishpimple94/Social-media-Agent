@echo off
title PostPulse AI Backend Server
echo ========================================================
echo   Launching PostPulse AI Backend (A Product of Metrova)
echo ========================================================
cd /d "%~dp0backend"
if exist "%~dp0.venv\Scripts\python.exe" (
    "%~dp0.venv\Scripts\python.exe" -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
) else (
    python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
)
pause
