@echo off
rem ============================================================
rem  Yu (yu) Node + SQLite launcher  -  24002120314
rem  Double-click to start the real backend and open the site.
rem  Keep this window open while browsing; Ctrl+C stops it.
rem  If EADDRINUSE appears, close the old static server window.
rem ============================================================
cd /d "%~dp0"
echo.
echo   Starting Yu backend :  http://127.0.0.1:8080/
echo   Project folder      :  %~dp0
echo   Database            :  data\yu.db (auto-created)
echo.
echo   The browser will open in 2 seconds.
echo.
start "" powershell -NoProfile -WindowStyle Hidden -Command "Start-Sleep -Seconds 2; Start-Process 'http://127.0.0.1:8080/'"
node server.js
echo.
echo   Server stopped. If it failed with EADDRINUSE, close the old server first.
pause
