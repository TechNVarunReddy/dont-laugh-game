@echo off
title DON'T LAUGH - game server
cd /d "%~dp0"

if not exist package.json (
  echo This file must stay inside the dont-laugh project folder, next to package.json.
  pause
  exit /b 1
)

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Opening the download page...
  echo Install the LTS version with default options, then double-click start-game.bat again.
  start "" https://nodejs.org/en/download
  pause
  exit /b 1
)

if not exist node_modules (
  echo Installing game files - first time only, takes about a minute...
  call npm install
  if errorlevel 1 goto failed
)

echo.
echo Starting the game. Your browser will open at http://localhost:5173
echo KEEP THIS WINDOW OPEN while you play. Close it to stop the game.
echo.
call npm run dev -- --open
if errorlevel 1 goto failed
exit /b 0

:failed
echo.
echo Something went wrong. Take a screenshot of this window and send it to Claude.
pause
exit /b 1
