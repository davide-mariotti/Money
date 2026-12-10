@echo off
rem Money from the source code: its own window, no browser and no server. The first time it creates .venv.
cd /d "%~dp0"
if not exist .venv (
  python -m venv .venv || goto :err
  .venv\Scripts\python -m pip install -q -r requirements.txt || goto :err
)
start "" .venv\Scripts\pythonw.exe desktop.py
exit /b
:err
echo Serve Python 3.12+ installato. & pause
