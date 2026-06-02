@echo off
title ClearLedger – Stoppen

echo.
echo  Stoppe ClearLedger...
cd /d "%~dp0"
docker compose down
echo.
echo  ClearLedger wurde gestoppt.
echo  Deine Daten sind sicher gespeichert.
echo.
pause
