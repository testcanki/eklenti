@echo off
setlocal

set ROOT=%~dp0..\engine
set BUILD_DIR=%ROOT%\build-win

if not exist "%ROOT%\whisper.cpp" (
  echo whisper.cpp submodule missing. Run: git submodule update --init --recursive
  exit /b 1
)

cmake -S "%ROOT%" -B "%BUILD_DIR%" -G "Visual Studio 17 2022" -A x64
if errorlevel 1 exit /b 1

cmake --build "%BUILD_DIR%" --config Release
if errorlevel 1 exit /b 1

echo Copying engine.exe to bin\win
copy /Y "%BUILD_DIR%\Release\engine.exe" "%~dp0..\bin\win\engine.exe"

endlocal
