@echo off
rem SmartRent: first run installs everything, later runs just start the app.
cd /d "%~dp0"
rem 8001 by default because 8000 is often taken; for another port: run.bat 9000
set PORT=%1
if "%PORT%"=="" set PORT=8001

if not exist venv\Scripts\python.exe (
    echo Creating virtual environment...
    python -m venv venv || goto :fail
)
venv\Scripts\python -c "import fastapi, uvicorn, sklearn, pandas" 2>nul
if errorlevel 1 (
    echo Installing Python packages...
    venv\Scripts\python -m pip install -r requirements.txt || goto :fail
)
if not exist ml\models\rent_model.pkl (
    echo Training model...
    venv\Scripts\python -m ml.training.train || goto :fail
)
pushd frontend
if not exist node_modules (
    call npm install || goto :fail
)
call npm run build || goto :fail
popd

echo.
echo Open http://127.0.0.1:%PORT% in your browser  (Ctrl+C to stop)
venv\Scripts\python -m uvicorn api.main:app --port %PORT% || goto :fail
goto :eof

:fail
echo.
echo Something failed, see the message above.
pause
exit /b 1
