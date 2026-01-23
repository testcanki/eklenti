@echo off
setlocal

set ROOT=%~dp0..
set DIST=%ROOT%\dist
if not exist "%DIST%" mkdir "%DIST%"

set PACKAGE=%DIST%\OfflineSubtitleGenerator-unsigned.zxp
if exist "%PACKAGE%" del /f /q "%PACKAGE%"

powershell -Command "Compress-Archive -Path '%ROOT%\CSXS','%ROOT%\index.html','%ROOT%\css','%ROOT%\js','%ROOT%\jsx','%ROOT%\bin','%ROOT%\models','%ROOT%\presets' -DestinationPath '%PACKAGE%' -Force"

echo Created %PACKAGE%
endlocal
