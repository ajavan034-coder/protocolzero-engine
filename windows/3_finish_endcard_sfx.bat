@echo off
chcp 65001 >nul
cd /d "%~dp0"
if not exist out\render.mp4 (echo out\render.mp4 not found - run 2_render.bat first & pause & exit /b 1)
echo Finishing: subtitles + Telegram badge + end card + voice + SFX ...
ffmpeg -y -i out\render.mp4 -i vo.mp3 -i sfx.wav -loop 1 -i badge.png -filter_complex "[0:v]scale=1920:1080:flags=lanczos,setsar=1,format=yuv420p,split[m][l];[l]trim=start_frame=10547:end_frame=10548,setpts=PTS-STARTPTS,loop=loop=79:size=1:start=0,setpts=N/30/TB,eq=brightness=-0.22:saturation=0.6,boxblur=6:1,trim=duration=2.600[e];[m][e]concat=n=2:v=1:a=0,fps=30,subtitles=subs.ass:fontsdir=fonts[sv];[3:v]format=rgba[bd];[sv][bd]overlay=x=(W-w)/2:y=1004:shortest=1:format=auto,format=yuv420p[v];[1:a]aresample=48000,apad,atrim=0:354.200[vo];[2:a]aresample=48000,apad,atrim=0:354.200,volume=0.9[fx];[vo][fx]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.97[a]" -map "[v]" -map "[a]" -t 354.200 -c:v libx264 -preset slow -crf 17 -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart blink_final.mp4
if errorlevel 1 (echo FFMPEG FAILED & pause & exit /b 1)
echo.
echo DONE: blink_final.mp4
pause
