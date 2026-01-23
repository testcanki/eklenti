@echo off
setlocal

set ROOT=%~dp0..
set OUT_DIR=%ROOT%\dist
set ZXP_OUT=%OUT_DIR%\OfflineCaptions_signed.zxp

if not exist "%OUT_DIR%" mkdir "%OUT_DIR%"

if "%ZXPSIGNCMD%"=="" (
  echo [ERROR] ZXPSIGNCMD environment variable is not set.
  exit /b 1
)

if "%ZXP_CERT%"=="" (
  echo [ERROR] ZXP_CERT environment variable is not set.
  exit /b 1
)

if "%ZXP_PASS%"=="" (
  echo [ERROR] ZXP_PASS environment variable is not set.
  exit /b 1
)

"%ZXPSIGNCMD%" -sign "%ROOT%" "%ZXP_OUT%" "%ZXP_CERT%" "%ZXP_PASS%"

echo [OK] Signed ZXP created at %ZXP_OUT%
endlocal
