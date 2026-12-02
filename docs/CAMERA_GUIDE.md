# Camera guard + shadow hygiene (shorts engine, 2026-12-02)

Two shared fixes. Both are on by default and both can be turned off:
- **Camera guard** (`src/look/camguard.ts`): the camera no longer goes into or right against a face, and no longer sits inside a wall.
- **Shadow hygiene** (`src/look/shadows.ts`): no pure-black shadows and no shadow acne.

Both are deterministic for each frame: each one is a pure function of that frame's desired camera and scene, so they are safe in Remotion. Motion blur stays off; `<Warmup/>` and the two persistent ThreeCanvas are unchanged.

## Turning them off
| What | How |
|---|---|
| Whole render | `--props='{"camGuard":false}'` or `--props='{"shadowFix":false}'` |
| One shot | `GUARD` table in the short's `.tsx`: `{ 7: { enabled: false } }` |
| A deliberate extreme close-up | `{ 7: { ecu: true } }` (face may fill up to `ecuFace`, 1.25 of the frame) |
| Other per-shot settings | `{ 7: { maxFace: 0.85, maxPush: 0.3, maxFov: 55, frameX: 0 } }` |

## Camera guard: where it goes
Call it LAST, after every camera move for the frame: after `world.update` (story `camAt`) and after `cineDrift`.

```ts
import { camGuard, logCamGuard } from "../../look";
const rep = camGuard(cam, { subjects: world.camSubjects(), main: target, occluders: world.occluders(), ...GUARD[id] });
logCamGuard("bear#" + id, f, rep);   // prints only with --props sceneQA:true
```

Where the inputs come from:
- `world.camSubjects()` is `Char3DPool.camSubjects()`. It gives one subject per chars3d rig posed this frame: head centre, head height in world units, chest point and body radius.
- `world.occluders()` is the visible location group. Characters, outline hulls, transparent meshes and BackSide meshes such as the sky are skipped automatically.
- `main` is the shot's focus, `api.focus(...)`.

## Camera guard: what it does, in order
1. **Face size.**
   - No head in frame may fill more than `maxFace` (0.7) of the frame height. Head height × 1.15 counts the hair.
   - A head in frame needs `distance >= headH*1.15 / (0.7 * 2 tan(fov/2))`. A head out of frame or behind the lens only needs its clearance, `0.75 headH + 0.12 m`.
   - The in-frame weight (`inFrameW`) fades as the head's nearest edge leaves the frame. It is read at the desired camera, so there is no feedback loop.
   - The camera is pushed BACK along its own view ray. Framing and look direction are kept.
   - The push uses a C1 soft floor, so there is no popping. It is soft-capped at `maxPush`: the smaller of 0.6 m and (0.4 × distance to main + 0.15).
2. **Culling.**
   - A character the lens sits inside (POV or over-the-shoulder from inside a head) is hidden for that frame, instead of showing the black inside of its ink hull.
   - So are extras that would fill the lens. Extras are pool keys ending in a digit (`mk3`, `pass2`); change this with `isExtra`. Extras never push the camera.
3. **Walls.**
   - A ray runs from the main point back to the camera, over `occluders`. If geometry is hit, the camera moves to `margin` in front of it. The ray is also cast back from the camera's end, so single-sided walls (planes, quads) are caught from either side. This also covers a wall between the subject and the lens.
   - If that brings a face back over the limit, the FOV is widened up to `maxFov` (62°).
4. **Soft framing.**
   - When `main` is a character's head, it is rotated back inside the NDC box `frameX` × `frameY` (0.65 × 0.8, head centre).
   - This fades out when the shot deliberately looks well away (NDC beyond 1.6–2.6), so authored pans are not fought.
5. **Near plane.** Set to 0.4 × the nearest clearance, clamped to 0.05–0.1 m. It was 0.02 indoors, which gave poor depth precision.

The returned report holds `push, wall, fovAdd, reframe, hidden, near, face0` (face before) and `face` (after). `worst` is set when something is still wrong.

## Shadow hygiene
- **`SHADOW_FLOOR` / `withShadowFloor(mat)`.**
  - Any shadowed or unlit diffuse is filled up to `albedo × uShFloor`: a tinted minimum, never black. Lit faces are untouched.
  - Applied by default in chars3d `toonMat` / `limbMat` and in look `toonify()`.
  - The cause it fixes: MeshToon in cast shadow got only the hemisphere light. That is divided by π, so about 0.06 × albedo in the stairwell and classroom, which read as black faces and legs.
  - Set it each frame with `setShadowFloor(key.fill, 0.28)`, tinted by the look preset's fill. Without that call the default is 0.2 neutral blue-grey.
- **`fitShadow(light, { center, radius, dir, depth })`.**
  - Fits the ortho shadow box to the action area and snaps it to texels (no shimmer).
  - Depth range is `depth + 3R`.
  - `normalBias` and `bias` are given in texels (`normalTexels` 2, `depthTexels` 1.5 in bear/hakem), so they scale with box size and map size. They no longer depend on fixed numbers per preset.
  - Shadow type stays PCFSoft (the R3F `shadows` default). Map size comes from `Q().shadowMap` (4096 high).
- **`ensureFill(hemi, minLum)`.** A minimum on the hemisphere/ambient fill, for shorts on plain three lights.
- **What was checked and was not the cause:**
  - The toon gradient: its darkest step is 0.32, not 0.
  - The bear world two-tone: `uShadeCol` stays at about 0.35 or more.
  - Back faces: only the skirt, palms and awnings are DoubleSide, and they light correctly.
  - The ink hull: it only shows "black faces" when the camera is inside a head, which the guard now prevents.

## QA
```
node scripts/scene-qa.mjs --video=bear [--every=1] [--drift]       # numeric, ~2 s, no WebGL
node scripts/scene-qa.mjs --stills --comp=BearShort --frames=1154,1291 --scale=0.4 [--out=...] [--props='{"camGuard":false}']
```

**Numeric mode.**
- For every shot it reports:
  - frames where the raw story camera breaks the face or clearance rules;
  - what is left after the guard;
  - the maximum face size before and after;
  - "guard motion": the guard's own camera motion per frame beyond the story camera's. A value above 0.05 m/f is flagged POP.
- It has no wall test, because the geometry needs the browser.
- It works for any short with `story.ts {SHOTS, camAt, FPS}` and `cast.ts stage()`.

**Stills mode.**
- Renders PNGs with `sceneQA:true` and prints each frame's `[sceneQA]` guard line.
- Measures near-black pixels: black = luma below 10/255, dark = luma below 24/255.
- A still is flagged with more than 3 % black, unless it is an intentional black dip (mean luma under 4 %).

## Known limits
- **The wall raycast is not C1.**
  - When the main-to-camera ray grazes a geometry edge, the wall correction can step between frames.
  - In authored shots it rarely fires. If a shot does step, opt that shot out or move the story camera.
- **Fast pass-bys.** When a character walks past the lens, or the lens dollies past a face, the push changes quickly because the geometry does (up to about 0.3–0.6 m per frame over a few frames; flagged POP by the numeric QA).
  - Bear shots 10, 14, 17 and 19 do this.
  - For a deliberate fly-past, prefer `GUARD[id] = { maxFace: 0.9 }` or a story camera that keeps its distance.
- **Culling is all-or-nothing.** It hides the whole rig for the frame, so a body part that was in frame disappears with it.
- **Dark albedo stays dark.** The floor multiplies albedo, so black hair or a navy iron post in backlight stays near-black. That is intended.
- **Billboards (particles, glows) face the camera before the guard.** The offsets are small.

## Handheld camera breathing (opt-in, 2026-12-02)
`cineDrift` already keeps every shot moving, so the chars3d "alive idle" work added no default camera motion. For a static shot that
should feel handheld: `cineDrift(cam, target, u, { ...L.camera, seed, handheld: 0.004, t })` (t = seconds; amplitude = fraction of
the camera-to-focus distance). Pure in t; call camGuard after it as usual.
