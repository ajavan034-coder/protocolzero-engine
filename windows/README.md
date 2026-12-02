# Windows templates (CRLF; keep it)
Copy the bat files to the repo root (they `cd` to their own folder) and edit per video: composition id, frame counts/parts, durations, input file names (vo.wav/vo.mp3, subs.ass, optional sfx.wav).
- 1_install.bat: npm install + Remotion browser (in this repo prefer `npm ci`).
- 2_render_single.bat: one pass with the port loop (short videos).
- 2_render_parts.bat: ~1800-frame parts with resume + concat (videos > 3000 frames).
- 3_finish.bat: 9:16 subs + voice. 3_finish_endcard_sfx.bat: 16:9 with end card + SFX.
- badge.png / voice / subs are per video and not included. README_FA.txt: Persian steps for the user.
