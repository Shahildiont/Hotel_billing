@echo off
rem Start Hotel Billing in Chrome or Edge with one-click printing.
rem The receipt goes to the Windows default printer without a dialog.
setlocal
cd /d "%~dp0"
set "PORT=3000"
set "URL=http://localhost:%PORT%/"

where python >nul 2>nul
if errorlevel 1 (
  echo Python 3 is needed. Install it from https://www.python.org/downloads/ and run this again.
  pause
  exit /b 1
)

start "Hotel Billing server" /min cmd /c "python -m http.server %PORT% --bind 127.0.0.1"
timeout /t 2 /nobreak >nul

set "CHROME="
for %%B in (
  "%ProgramFiles%\Google\Chrome\Application\chrome.exe"
  "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"
  "%LocalAppData%\Google\Chrome\Application\chrome.exe"
  "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"
  "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
) do (
  if not defined CHROME if exist "%%~B" set "CHROME=%%~B"
)

if not defined CHROME (
  echo Chrome or Edge was not found. Opening the page in your default browser.
  echo Pick your printer in the print dialog.
  start "" "%URL%"
  exit /b 0
)

echo Opening %URL% in %CHROME%.
echo Receipts go to the Windows default printer. Close the browser window when you are done.
start "" "%CHROME%" --kiosk-printing --user-data-dir="%LOCALAPPDATA%\HotelBillingPrint" --app="%URL%"
