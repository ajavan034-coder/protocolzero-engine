@echo off
rem Runs any command with the repo's portable Node 22 (from setup.bat).
cd /d "%~dp0"
if not exist ".node\node.exe" call "%~dp0setup.bat"
set "PATH=%~dp0.node;%PATH%"
%*
