@echo off
chcp 65001 >nul
cd /d "%~dp0"
if not exist out\render.mp4 (echo out\render.mp4 not found - run 2_render.bat first & pause & exit /b 1)
echo Finishing: subtitles + Telegram badge + voice (the silent ending scene stays as rendered, no end card) ...
ffmpeg -y -i out\render.mp4 -i vo.wav -loop 1 -i badge.png -filter_complex "[0:v]scale=1080:1920:flags=lanczos,setsar=1,format=yuv420p,fps=30,subtitles=subs.ass:fontsdir=fonts[sv];[2:v]format=rgba[bd];[sv][bd]overlay=x=(W-w)/2:y=1540:shortest=1:format=auto,format=yuv420p[v];[1:a]aresample=48000,apad,atrim=0:58.000[a]" -map "[v]" -map "[a]" -t 58.000 -c:v libx264 -preset slow -crf 17 -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart bear_final.mp4
if errorlevel 1 (echo FFMPEG FAILED & pause & exit /b 1)
echo.
echo DONE: bear_final.mp4
pause
