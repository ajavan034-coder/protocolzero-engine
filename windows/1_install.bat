@echo off
chcp 65001 >nul
cd /d "%~dp0"
if exist ".node\node.exe" set "PATH=%~dp0.node;%PATH%"
echo Installing packages (one time, a few minutes)...
call npm install
if errorlevel 1 (echo NPM INSTALL FAILED & pause & exit /b 1)
call npx remotion browser ensure
if errorlevel 1 (echo BROWSER DOWNLOAD FAILED & pause & exit /b 1)
echo.
echo INSTALL OK - now run 2_render.bat
pause
