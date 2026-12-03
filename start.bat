@echo off
setlocal
cd /d "%~dp0"
title Tripledger launcher

if not exist "backend\venv\Scripts\python.exe" (
  echo [ERROR] Python virtual environment not found at backend\venv
  echo Create it first:  cd backend ^& python -m venv venv ^& venv\Scripts\activate ^& pip install -r requirements.txt
  pause
  exit /b 1
)

where node >nul 2>&1
if errorlevel 1 (
  echo [ERROR] Node.js is not installed or not on PATH. Install the LTS version from https://nodejs.org
  pause
  exit /b 1
)

if not exist "backend\.env" (
  echo [WARNING] backend\.env not found. Plans will fail without a GEMINI_API_KEY or GROQ_API_KEY in it.
)

if not exist "frontend\node_modules" (
  echo Installing frontend packages ^(first run only, takes a minute^)...
  pushd frontend
  call npm install
  popd
)

echo Starting backend and frontend in two windows...
start "Tripledger backend" /D "%~dp0backend" cmd /k "venv\Scripts\python.exe -m uvicorn app.main:app --reload"
start "Tripledger frontend" /D "%~dp0frontend" cmd /k "npm run dev"

echo Waiting for the servers to start...
timeout /t 8 /nobreak >nul
start "" http://localhost:5173

echo.
echo Tripledger is running at http://localhost:5173
echo To stop it, close the two black windows ^(Tripledger backend and Tripledger frontend^).
timeout /t 5 >nul
