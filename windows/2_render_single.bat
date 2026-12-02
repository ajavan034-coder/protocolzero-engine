@echo off
chcp 65001 >nul
cd /d "%~dp0"
if not exist out mkdir out
echo Rendering 1740 frames (58.0 s) at 1080x1920 on the GPU (ANGLE). This takes a while...
rem If frames come out black, change --gl=angle to --gl=vulkan, and if still black to --gl=swangle (slow, CPU).
set ARGS=--gl=angle --concurrency=4 --crf 16 --timeout=400000 --ipv4
for %%P in (8765 18765 28765 9431) do (
  echo Trying local port %%P ...
  call npx remotion render src/index.ts BearShort out\render.mp4 %ARGS% --port=%%P
  if not errorlevel 1 goto ok
)
echo RENDER FAILED - see README_FA.txt & pause & exit /b 1
:ok
echo.
echo RENDER OK - now run 3_finish.bat
pause
