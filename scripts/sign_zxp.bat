@echo off
setlocal

set ROOT=%~dp0..
set DIST=%ROOT%\dist
set UNSIGNED=%DIST%\OfflineSubtitleGenerator-unsigned.zxp
set SIGNED=%DIST%\OfflineSubtitleGenerator-signed.zxp

if not exist "%UNSIGNED%" (
  echo Unsigned package not found. Run package_zxp_win.bat first.
  exit /b 1
)

if "%~1"=="" (
  echo Usage: sign_zxp.bat path\to\certificate.p12 password
  exit /b 1
)

set CERT=%~1
set PASS=%~2

"%ProgramFiles%\Adobe\Adobe Extension Manager CC\ZXPSignCmd.exe" -sign "%UNSIGNED%" "%SIGNED%" "%CERT%" "%PASS%"

endlocal
