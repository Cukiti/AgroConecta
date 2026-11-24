@echo off
setlocal
title AgroConecta - Preparar accesos.cmd
powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\preparar-accesos.ps1"
set "result=%errorlevel%"
echo.
if not "%result%"=="0" echo No se completo la operacion. Revisa el mensaje anterior.
pause
exit /b %result%
