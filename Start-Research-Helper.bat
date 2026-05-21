@echo off
echo Starting Research Helper Development Environment...
cd /d "%~dp0"

echo [1/4] Checking Python Environment...
if not exist "python-backend\venv" (
    echo Creating virtual environment...
    python -m venv python-backend\venv
    echo Installing dependencies...
    call python-backend\venv\Scripts\activate.bat
    pip install -r python-backend\requirements.txt
) else (
    call python-backend\venv\Scripts\activate.bat
)

echo [2/4] Starting Python AI Backend (FastAPI)...
start "Research Helper Python API" cmd /c "call python-backend\venv\Scripts\activate.bat && cd python-backend && uvicorn main:app --host 0.0.0.0 --port 8000"

echo Waiting for Python backend to initialize...
timeout /t 2 /nobreak > nul

echo [3/4] Starting Node.js Backend Server...
start "Research Helper Node Backend" cmd /c "node server.js"

echo Waiting for Node backend to initialize...
timeout /t 2 /nobreak > nul

echo [4/4] Starting Frontend Server...
start "Research Helper Frontend" cmd /c "npm run dev"

echo Opening browser...
timeout /t 3 /nobreak > nul
start http://localhost:5173

echo Done! The servers will remain open in their own command prompt windows.
