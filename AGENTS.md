# Operating rules for the coding agent (read fully before every video)

Engine: three.js inside Remotion. Read `docs/` once: `CHARS3D_GUIDE.md`, `LOOK_GUIDE.md`, `CLEAN_LOOK_GUIDE.md`, `COVER_RULE.md`, `MOTION_BLUR.md`, `claude-animated-shorts/SKILL.md` (background only; the rules below win where they differ).

## Before starting
- Ask the user: vertical 9:16 1080x1920 (Instagram) or horizontal 16:9 1920x1080 (YouTube)? Horizontal = recompose scenes, never crop.
- Get the user's narration audio and exact script. Never invent the voice text.

## Make a new short
1. Copy the closest example: `src/videos/bear` (9:16) or `src/videos/blink` (16:9) to `src/videos/<name>`; rename the component and `<NAME>_FRAMES`.
2. Register it in `src/Root.tsx` (`<Composition id=... durationInFrames fps={30} width height />`).
3. `story.ts`: word timings, `SHOTS`, cuts ~0.1 s before their word, cameras (`camAt`), `TOTAL` frames.
4. `build.ts` / `world.ts`: places and props (reuse Kenney GLBs in `public/kenney`, toonified).
5. `cast.ts`: characters per shot (`Char3DPool` from `src/chars3d`).
6. `npm run typecheck`, then 2-3 test stills, then the full render.

## Defaults
- True 3D characters (`src/chars3d`) by default; cards only if asked.
- World collision ON by default (`src/chars3d/colliders.ts`): call `this.chars.collideWith(this.root)` at the end of the world's constructor, mark moving/breakable things `userData.noCollide`, pass `path: wk.path` for walkers, check with `node scripts/collide-qa.mjs --video=<name>` (see `docs/CHARS3D_GUIDE.md`, World collision).
- NEW shorts: CLEAN look (`src/look`: `lookMode("clean")` + `cleanPreset()` + `CleanFX`, one palette per scene, `frameSubject` hero framing, cut every 2-5 s word-locked) ON by default; see `docs/CLEAN_LOOK_GUIDE.md` and `src/videos/cleanlook/CleanLookTest.tsx`. Never change chars3d characters or subtitles for it. Older shorts keep the cinematic look (`lookPreset()`).
- Original, family-safe characters only. Franchise retellings: never the franchise's designs.
- No music unless the user asks. Voice + optional SFX only.

## Hard rules (never break)
- Exactly two persistent `<ThreeCanvas>` (base + overlay), mounted for the whole video. Never mount/unmount per shot (ANGLE leaks WebGL contexts -> black scenes).
- `onCreated={({ gl }) => { gl.debug.checkShaderErrors = false; }}` on every canvas.
- Black dips/cuts = an HTML `<AbsoluteFill>` overlay with opacity, never by removing canvases.
- Keep `<Warmup/>` after the post chain (composer draws nothing on its first advance).
- Motion blur OFF by default (`MOTION_BLUR_DEFAULT = false`).
- Faces always sharp: lens-blur focus tracks the main character's head, wide in-focus band (`fx.lens.band = 0.3`). Key light from the front (az 120-160).
- Versions pinned: Remotion 4.0.547 (all @remotion/*), three 0.176.0. Do not upgrade. Install with `npm ci`.
- **Windows: run `setup.bat` first** (downloads portable Node 22 into `.node/`, no admin, then `npm ci` + browser). Then run EVERY node/npm/npx command as `run.bat <command>` so it uses Node 22, never the system Node.
- Node 22 LTS only. NOT Node 24/26 (`winget install OpenJS.NodeJS.LTS`, or nvm `22`).
- If a step fails twice: stop, show the user the exact error, wait.

## Rendering on Windows
- Flags: `--gl=angle --concurrency=4 --crf 16 --timeout=400000 --ipv4 --port=<p>`.
- Port loop: try 8765, 18765, 28765, 9431 (see `windows/2_render_*.bat`).
- Stills also `--gl=angle` on Windows (scripts read `GL`, default angle on win32).
- > 3000 frames: render ~1800-frame parts (`--frames=a-b`), skip parts already done (resume), then `ffmpeg -f concat -c copy`. Template: `windows/2_render_parts.bat`. Short videos: `windows/2_render_single.bat`.
- Black frames: try `--gl=vulkan`, then `--gl=swangle` (slow). Memory/timeout: lower concurrency to 2.
- Finish (subs + voice) with ffmpeg: `windows/3_finish.bat` (template; edit comp id, durations, file names).

## Persian subtitles (burned in, `.ass`, font `fonts/Vazirmatn-Bold.ttf`)
- Bright yellow, bold, thick black outline, lower third (MarginV ~440 at 1080x1920).
- Exact spoken words, timed per word/phrase; split lines > ~30 chars at natural breaks.
- No final period/comma on a line. RTL: wrap each line in U+200F.
- Example generator: `tools/subs/make_subs_example.py`.

## Cover
- Follow `docs/COVER_RULE.md` exactly (1080x1920, Lalezar title, yellow English line, art from scratch).

## Fast but high quality
- Motion blur off. `--concurrency=4` or more (GPU permitting). `--crf 16`.
- Reuse existing world/chars/look code; copy, don't rewrite.
- Test only 2-3 stills (`--scale=0.5`), inspect them, then render once.
- No extra passes, no refactors, no unnecessary steps.

## Quality checks before the full render
- Render 2-3 stills at key frames (a close-up, a wide, a night/dark shot). Check: faces sharp and lit, no black/white frames, outlines OK, subtitle area clear.
- After render: spot-check the start, a cut, and the end; confirm duration and resolution with `ffprobe`.
