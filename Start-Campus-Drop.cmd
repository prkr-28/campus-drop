@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 (
  echo Install Node.js 24 and try again.
  pause
  exit /b 1
)
if not exist "node_modules\express\package.json" (
  call npm.cmd ci
  if errorlevel 1 (
    pause
    exit /b 1
  )
)
echo Open http://localhost:4173 in your browser after startup.
call npm.cmd run dev
if errorlevel 1 pause

