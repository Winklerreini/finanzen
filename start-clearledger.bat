@echo off
title ClearLedger – Lokaler Start

echo.
echo  ===================================
echo   ClearLedger – Lokaler Start
echo  ===================================
echo.

where docker >nul 2>&1
if %errorlevel% neq 0 (
    echo  [FEHLER] Docker ist nicht installiert.
    echo  Bitte lade Docker Desktop herunter:
    echo  https://www.docker.com/products/docker-desktop/
    echo.
    pause
    exit /b 1
)

docker info >nul 2>&1
if %errorlevel% neq 0 (
    echo  [FEHLER] Docker laeuft nicht.
    echo  Bitte starte Docker Desktop und versuche es erneut.
    echo.
    pause
    exit /b 1
)

echo  Docker gefunden. Starte ClearLedger...
echo.

cd /d "%~dp0"

docker compose up --build -d

if %errorlevel% neq 0 (
    echo  [FEHLER] Start fehlgeschlagen. Siehe Fehlermeldung oben.
    pause
    exit /b 1
)

echo.
echo  ClearLedger laeuft!
echo  Oeffne http://localhost:3000 im Browser.
echo.

timeout /t 3 /nobreak >nul
start "" "http://localhost:3000"

echo  Zum Beenden: docker compose down
echo.
pause
