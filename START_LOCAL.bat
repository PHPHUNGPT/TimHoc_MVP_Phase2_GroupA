@echo off
cd /d "%~dp0"
if not exist .env copy .env.example .env
if not exist node_modules\mongodb\package.json (
  call npm install
  if errorlevel 1 exit /b 1
)
echo Start MongoDB Community or configure MongoDB Atlas in .env before running.
call npm run dev
pause
