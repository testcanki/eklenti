@echo off
setlocal enabledelayedexpansion

set ROOT=%~dp0..
set ENGINE_DIR=%ROOT%\engine
set WHISPER_DIR=%ENGINE_DIR%\third_party\whisper.cpp

if not exist "%WHISPER_DIR%" (
  echo [INFO] Cloning whisper.cpp...
  git clone https://github.com/ggerganov/whisper.cpp "%WHISPER_DIR%"
)

if not exist "%ENGINE_DIR%\build" (
  mkdir "%ENGINE_DIR%\build"
)

cmake -S "%ENGINE_DIR%" -B "%ENGINE_DIR%\build" -G "Visual Studio 17 2022" -A x64 -DCMAKE_BUILD_TYPE=Release
cmake --build "%ENGINE_DIR%\build" --config Release

if not exist "%ROOT%\bin\win" (
  mkdir "%ROOT%\bin\win"
)

copy /Y "%ENGINE_DIR%\build\Release\engine.exe" "%ROOT%\bin\win\engine.exe"

echo [OK] Engine build complete.
endlocal
