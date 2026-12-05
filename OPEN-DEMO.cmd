@echo off
setlocal
if not exist "%~dp0demo-zh\index.html" (
  echo Chinese demo is missing. Extract the complete delivery folder first.
  pause
  exit /b 1
)
if not exist "%~dp0demo-zh\demo-data.js" (
  echo Demo data is missing. Extract the complete delivery folder first.
  pause
  exit /b 1
)
start "" "%~dp0demo-zh\index.html"
