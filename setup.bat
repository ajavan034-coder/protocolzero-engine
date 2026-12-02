@echo off
setlocal
chcp 65001 >nul
cd /d "%~dp0"
rem === ProtocolZero engine: one-click setup (portable Node 22, no admin) ===
if exist ".node\node.exe" goto havenode
echo Downloading portable Node 22 LTS (one time)...
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0tools_get_node22.ps1"
if errorlevel 1 (echo NODE DOWNLOAD FAILED & pause & exit /b 1)
:havenode
set "PATH=%~dp0.node;%PATH%"
echo Using Node:
node -v
echo Installing packages (one time, a few minutes)...
call npm ci
if errorlevel 1 call npm install
if errorlevel 1 (echo NPM INSTALL FAILED & pause & exit /b 1)
call npx remotion browser ensure
if errorlevel 1 (echo BROWSER DOWNLOAD FAILED & pause & exit /b 1)
echo.
echo SETUP OK. Run every command through run.bat, e.g.:
echo   run.bat npx remotion render src/index.ts KiteTest out/kitetest.mp4 --gl=angle
endlocal
