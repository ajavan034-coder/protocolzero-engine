# Cinematic 2.5D look — guide (shorts-studio, 2026-11-28)

**Status: type-checks (tsc strict) and the project bundles. The final preset values have NOT been checked visually.**
Before the user stopped test renders, one early pass was looked at. Warm/teal, sticker outlines and DOF were working, but hatching was too strong and it was over-orange. Those values were toned down afterwards, and the toned-down version has not been looked at. Render a still and review it before you publish.

Module: `src/look/` (import from `../../look`).
These are visual techniques only (taken from a reel the user liked). No characters, frames or story from it.

## Files
| file | what |
|---|---|
| `preset.ts` | `LookPreset` type, `CINEMATIC` (default), `OFF`, `KEYS` (lamp/window/sunset/neon/fire), `lookPreset()` toggle, `shotKey()` |
| `post.ts` | `HazeEffect` (depth haze toward teal + warm key glow), `GodRaysEffect` (screen-space radial), `FinishEffect` (chromatic aberration, contrast S-curve, teal/amber split tone, hatching + paper grain, vignette, film grain), `configurePost`, `lightScreen` |
| `fx.tsx` | `LookFX`: the whole chain + `composer(pre)` → `<EffectComposer>`; `update({cam, focus, keyDir, frame, cInf})` per frame |
| `lensblur.ts` | copy of dragon's thin-lens DOF (pre + main passes) |
| `outline.ts` | `stickerOutline(mat)` thick ink ring + white rim around 2D card characters (alpha dilation in screen px); `hullOutline(obj)` inverted hull for real meshes; `setStickerFromPreset` |
| `toon.ts` | `toonify(root, {steps})` Standard/Phong/Lambert → MeshToonMaterial + N-step gradient map (no spec/shine), `gradientMap()` |
| `light.ts` | `keyDir(cam, key)` camera-relative az/el → world dir; `twoToneFromKey(key)` → lit/shade/lift/charTint for two-tone worlds (dragon `shade.ts`); `KeyRig` plain three.js key + teal hemi/ambient for toon scenes |
| `camera.ts` | `cineDrift(cam, focus, u, opts)` slow push-in + sway/bob/roll (keeps shot roll; u = 0..1 through shot, cut-safe); `corridor({from,to,eye}, u)` one-point-perspective dolly |
| `face.ts` | `ACT` acting vocabulary → existing `Expr` keys (suspicious/scowl/delight/happy/smug/surprise/shock/worried/sad); `beatAt(t, beats)` snapping beats; `onTwos(t)` 12 fps held poses; `beatTilt` |

Reference integration: `src/videos/dragonlook/DragonLook.tsx`, registered as composition **`DragonLook`** in `Root.tsx`. `DragonShort` itself is unchanged.

## The one toggle
New shorts default to cinematic. Override it with input props:
```
--props='{"look":"off"}'          # old chain (DragonLook falls back to <DragonShort/>)
--props='{"look":"cinematic"}'    # default
--props='{"look":{"hatch":{"amount":0},"bloom":{"intensity":0.8},"godRays":{"enabled":false}}}'   # deep-merged overrides
```
For an old short where the look should stay opt-in, call `lookPreset("off")`.

## Using it in a new short (copy the DragonLook pattern)
1. In `Inner`: `const L = lookPreset(); const fx = useMemo(() => new LookFX(L, {msaa, bloom, lens}), [])`.
   `post = fx.composer(<primitive object={inkPass}/>)`. **Keep `<Warmup/>`** after `{post}`.
2. Per shot, pick one warm key: `const key = shotKey(L, { ...KEYS.lamp, az: -70, el: 26 })`.
   - az: 0 = backlight, +90 = screen right, 180 = behind the camera.
   - Two-tone world: push `twoToneFromKey(key)` into its uniforms, and point the sun at `keyDir`. Dragon does this by pre-seeding `world.sunCache`, so the painted crescents match.
   - Toon/standard world: `toonify(props)` on Kenney GLBs, plus `KeyRig.update(cam, key, target)`.
3. Characters:
   - Card characters: `stickerOutline(cardMaterial)` once, then `setStickerFromPreset(L, renderH)` every frame.
   - Mesh characters: `hullOutline(obj, {width: 0.02, rim: 0.008})` once.
4. Camera: after the short places the camera, call `cineDrift(cam, focus, (f - shot.a)/(shot.b - shot.a), {...L.camera, seed: id})`. For a locked frame, set `drift:false` on that shot. For alley/street/machine-row shots, use `corridor()`.
5. DOF: `fx.update({cam, focus: speakingCharacterPos, keyDir, frame: f, cInf: Math.max(shotDof, L.dof.cInf)})`. The focus target is set per shot (`SHOT_LOOK[id].focus`).
6. Faces: `expr: beatAt(t, [[0,"suspicious"],[1.4,"delight"],[3,"smug"]])`. Expressions snap from one to the next; there is no blending, by design. Character poses can use `onTwos(t)` while the camera stays smooth.

## Knobs (CINEMATIC defaults)
- **Key:** `#ffae5c` ×1.55, az 55 / el 24.
  - Fill: `#3d7f9e` ×0.34, contrast 0.55.
- **Outline:** ink `#140c12` 3.2 px, rim `#fff6ea` 3.0 px (at 1080×1920).
- **Hatch:** 0.06, period 9 px, paper 0.028.
- **Bloom:** 1.25, threshold 0.72.
- **Haze:** 0.5, density 0.02, max 0.34, glow 0.26, radius 0.42.
- **God rays:** 0.42, 28 taps.
- **Vignette:** 0.42.
- **Grain:** 0.03.
- **Chromatic aberration:** 2.2 px.
- **Grade:** split 0.34, sat 1.0.
- **DOF:** cInf 15 px, maxCoC 30.
- **Camera:** push 7 %, sway 3.5 %, bob 1.2 %, roll 0.004 rad.
- **Motion blur:** stays OFF; this look does not touch it.

## Cost
- This look adds about 60 texture taps per pixel and one extra full-screen pass over dragon's chain:
  - god rays: 28 taps, 1 extra convolution pass;
  - finish: 3 taps (chromatic aberration);
  - card outlines: 36 taps per card fragment.
- Rough sandbox timing on early iterations (swangle, full 1080×1920, 2-core CPU) was about 42–44 s per still for DragonLook, against about 42 s for the DragonShort still of frame 960.
- That is not a controlled benchmark, and the final values were not re-timed. Expect roughly 0–10 % more per frame. On the user's GPU with `--gl=angle` it should be negligible.
- Every shader uses only WebGL2/GLSL ES 3-safe constructs (fixed loop counts, no extensions), so it should work under ANGLE on Windows. This is untested there.

## Known limits
- **Not visually validated at final values.**
- **Hatching is screen-space**, so it "swims" slightly on camera moves (shower-door effect). Keep it subtle or set it to 0.
- **Haze glow and god rays are screen-space**, keyed to the key's direction. If the key is behind the camera, they fade to a faint top glow.
- **`cineDrift` runs after `world.update`**, so billboards face the pre-drift camera. That is fine for small drifts; keep push under about 10 %.
- **Sticker outlines need transparent padding** around the drawing on the card. Drawings that touch the card edge get clipped outlines there.
- **Shadow-map depth materials don't include the outline ring**, so the outline casts no shadow.
- **`face.ts` maps onto the existing toon.ts `FACE` table.** It adds no new brow/eye/mouth geometry.
- **Card outlines under `toonify`:** card characters keep their own two-tone card shader; `toonify` is meant for GLB props and mesh characters.

## Camera guard and shadow hygiene (2026-12-02)
Full guide: `docs/CAMERA_GUIDE.md`.
- **`camGuard(cam, { subjects, main, occluders })`** (`camguard.ts`).
  - Call it LAST, after `world.update` and `cineDrift`. On by default.
  - Keeps every head at 70 % of the frame height or less by pushing the camera back along its view ray (soft, capped).
  - Culls a rig the lens sits inside, keeps the camera in front of walls (raycast), and softly keeps the main head in frame.
  - Sets the near plane to 0.05–0.1 m.
  - Opt out with `--props='{"camGuard":false}'` or per shot with `GUARD[id] = { enabled: false }` or `{ ecu: true }`.
- **`withShadowFloor(mat)` / `setShadowFloor(fill, k)`** (`shadows.ts`).
  - A tinted minimum light (albedo × floor) on toon/lit materials, so cast shadows never read pure black.
  - On by default in `toonify()` and chars3d `toonMat`.
- **`fitShadow(light, { center, radius, dir })`.** A texel-snapped ortho shadow box with bias/normalBias in texels.
- **`ensureFill(hemi)`.** A minimum hemisphere fill.
- Opt out of all three with `--props='{"shadowFix":false}'`.
- **QA:** `node scripts/scene-qa.mjs --video=bear` (numeric), `--stills --comp=BearShort --frames=...` (near-black % + guard log).

## CLEAN look (2026-12-03): the default for NEW shorts
Full guide: `docs/CLEAN_LOOK_GUIDE.md` (copy in `src/look/`).
- CLEAN is a second preset next to CINEMATIC. It adds:
  - physically based world light: a gradient-sky image-based light, one key sun, hemisphere bounce and a camera-side fill;
  - soft fitted PCF shadows and subtle N8AO;
  - palette fog and height haze;
  - bloom on practical lights only, and neutral / ACES / AgX tone mapping;
  - seven scene palettes;
  - PBR world materials with procedural triplanar detail;
  - deterministic particles (snow / rain / dust / embers / fireflies / motes / debris);
  - hero-framing helpers.
- It has no grain, chromatic aberration, hatching or world outlines. Characters (chars3d) and subtitles are untouched.
- Opt in with `lookMode("clean")` + `cleanPreset()` + `CleanFX` (see `src/videos/cleanlook/CleanLookTest.tsx`). Per render: `--props='{"look":"clean"}'`.
- Old shorts keep calling `lookPreset()`, which ignores "clean", so they stay pixel-identical.
