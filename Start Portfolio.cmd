@echo off
setlocal
cd /d "%~dp0"
if not exist "node_modules\vite\bin\vite.js" (
  call npm.cmd ci
  if errorlevel 1 goto :problem
)
if not exist "dist\index.html" (
  call npm.cmd run build
  if errorlevel 1 goto :problem
)
echo Keep this window open while viewing your portfolio.
call npm.cmd run preview -- --host 127.0.0.1 --port 4173 --open
if not errorlevel 1 exit /b 0
:problem
echo Please check the message above.
pause
exit /b 1
