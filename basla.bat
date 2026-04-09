@echo off
echo Takvim Takip baslatiliyor...
echo Sunucu: http://localhost:3001
echo Arayuz : http://localhost:5173
echo.

:: Eski surecleri kapat
for /f "tokens=5" %%a in ('netstat -ano 2^>nul ^| findstr ":3001 " ^| findstr "LISTENING"') do taskkill /PID %%a /F >nul 2>&1
for /f "tokens=5" %%a in ('netstat -ano 2^>nul ^| findstr ":5173 " ^| findstr "LISTENING"') do taskkill /PID %%a /F >nul 2>&1
for /f "tokens=5" %%a in ('netstat -ano 2^>nul ^| findstr ":5174 " ^| findstr "LISTENING"') do taskkill /PID %%a /F >nul 2>&1
for /f "tokens=5" %%a in ('netstat -ano 2^>nul ^| findstr ":5175 " ^| findstr "LISTENING"') do taskkill /PID %%a /F >nul 2>&1
for /f "tokens=5" %%a in ('netstat -ano 2^>nul ^| findstr ":5176 " ^| findstr "LISTENING"') do taskkill /PID %%a /F >nul 2>&1

timeout /t 1 /nobreak >nul

:: TypeScript derle, sonra node ile calistir
start "Sunucu" cmd /k "cd /d %~dp0server && npx tsc && node dist/index.js"
timeout /t 4 /nobreak >nul
start "Arayuz" cmd /k "cd /d %~dp0client && npx vite"
timeout /t 5 /nobreak >nul
start "" "http://localhost:5173"
