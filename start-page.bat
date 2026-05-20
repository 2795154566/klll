@echo off
cd /d "%~dp0"
echo Starting page server...
echo.
echo Open this URL:
echo http://localhost:4173/index.html
echo.
node server.js
pause
