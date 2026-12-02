@echo off
chcp 65001 >nul
cd /d "%~dp0"
if not exist out mkdir out
echo Rendering 10548 frames in 6 parts (each part is saved, so a crash only redoes that part).
rem If frames come out black, change --gl=angle to --gl=vulkan, and if still black to --gl=swangle (slow, CPU).
set ARGS=--gl=angle --concurrency=4 --crf 16 --timeout=400000 --ipv4
call :part 1 0 1799
if errorlevel 1 goto fail
call :part 2 1800 3599
if errorlevel 1 goto fail
call :part 3 3600 5399
if errorlevel 1 goto fail
call :part 4 5400 7199
if errorlevel 1 goto fail
call :part 5 7200 8999
if errorlevel 1 goto fail
call :part 6 9000 10547
if errorlevel 1 goto fail
echo Joining parts ...
(for %%N in (1 2 3 4 5 6) do echo file 'part%%N.mp4') > out\parts.txt
ffmpeg -y -f concat -safe 0 -i out\parts.txt -c copy out\render.mp4
if errorlevel 1 goto fail
echo.
echo RENDER OK - now run 3_finish.bat
pause
exit /b 0

:part
if exist out\part%1.mp4 (echo Part %1 already done, skipping. & exit /b 0)
echo.
echo ===== Part %1 of 6 : frames %2-%3 =====
for %%P in (8765 18765 28765 9431) do (
  call npx remotion render src/index.ts BlinkLong out\tmp_part.mp4 %ARGS% --frames=%2-%3 --port=%%P
  if not errorlevel 1 (
    move /y out\tmp_part.mp4 out\part%1.mp4 >nul
    exit /b 0
  )
  echo Part %1 failed on port %%P, retrying ...
)
exit /b 1

:fail
echo RENDER FAILED - just run 2_render.bat again; finished parts are kept.
pause
exit /b 1
