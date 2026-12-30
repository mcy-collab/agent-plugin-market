@echo off
cd /d "%~dp0"
py -3 -ISB reader\service.py
if errorlevel 1 pause
