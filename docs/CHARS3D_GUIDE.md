# chars3d — true 3D chibi characters (shorts-studio, 2026-11-29)

**Status: type-checks, bundles, and was used for real in the PARASITE short (2026-11-29): looked at on 3 rounds of 0.33-scale stills of 30 scenes; two outline bugs fixed (see the last section). Not yet seen as a full-res moving render (the user renders on Windows).**

Module: `src/chars3d/` (import from `../../chars3d`). Procedural three.js only: no GLBs, no external models. All designs are original.

## What a character is
- Big bean head: a lathe profile with a fuller cranium and a narrower jaw.
- Tiny torso: a lathe with a painted clothing texture.
- Four stick limbs, each one tube with one rounded bend, rebuilt in place every frame (no skinning).
- Ball hands with a finger for `point` and a thumb for `open`/`point`. Ellipsoid feet.
- Joint balls cap the shoulders and hips.
- Hair, hat and glasses are shells/meshes built on the head profile, so they hug any head shape.
- The face is painted on a transparent canvas, mapped on a shell over the front ±75° of the head. It wraps the surface, so it reads from the front, 3/4 and side.
- Shading is matte `MeshToonMaterial` on the look's hard gradient map (`look/toon.ts gradientMap`, 3 steps).
- Outline is a screen-space inverted hull (ink) plus a white sticker rim. The rim's depth is pushed back so it only shows around the outer silhouette.
- It is lit by any normal three.js lights: `KeyRig`, or the sun/hemi lights of the moon/future `World`.

## Files
| file | what |
|---|---|
| `types.ts` | `CharSpec`, `Pose`, `Limb`, `Expression`, `PoseName`, `Dims` |
| `dims.ts` | builds → dimensions (`toddler kid teen adult stout tallThin`) |
| `geo.ts` | head profile, `shellGeo`, lathes, `LimbTube` |
| `mat.ts` | `toonMat`, `limbMat` (pattern mask), `hullMats`/`addHull`, `C3U`, `setChars3DViewport` |
| `face.ts` | `EXPR` table, `faceTexture` (LRU cache of 96 textures), `blinkAt` |
| `outfit.ts` | torso/skirt textures, patterns, sleeve/pants/sock/cast bands |
| `hair.ts` | hair styles, hats, glasses, backpack/scarf/hood, hand props |
| `poses.ts` | `poseAt`, `walkPath`, `strideOf`, `legReach`, `mixPoseNumbers` |
| `rig.ts` | `Char3DRig` (build + `apply(state)`) |
| `Char3D.tsx` | `<Char3D>` React component |
| `cast.ts` | `specFromOutfit`, `chars3dMode`, `Char3DPool` |
| `presets.ts` | 6 sample characters + `SAMPLE_CAST` |
| `Sheet.tsx` | `Chars3DSheet` test composition (registered in Root.tsx, never rendered) |

## CharSpec (all colours are sRGB hex)
```ts
{ name, skin, build: "kid" | "toddler" | "teen" | "adult" | "stout" | "tallThin", height /*x size*/,
  body: { w, h, limbs, arms },  head: { scale, w, d, h, chin /*0 round..1 narrow*/, p /*<1 boxier*/ },
  hair: { style: "short" | "spiky" | "bob" | "long" | "ponytail" | "bald" | "stringy" | "curly" | "buzz", color, color2 /*tie*/ },
  top: { kind: "tshirt" | "longsleeve" | "shirt" | "jacket" | "hoodie" | "suit" | "pajama" | "dress" | "nightgown" | "sweater",
         color, accent /*collar, zip, tie, buttons, trim*/, sleeve: "short" | "long" | "none",
         pattern: { kind: "plaid", line, line2? } | { kind: "stripes", color, dir? } | { kind: "dots", color } | { kind: "stars", color } },
  bottom: { kind: "pants" | "shorts" | "none", color, pattern },  shoes: hex | "barefoot", socks,
  face: { eyeColor, eyeSize, eyeGap, eyeY, brow, browW, mouthW, blush /*null = none*/, lashes, freckles, moustache, beard, grinW, ink },
  acc: { glasses: hex | { color, round }, backpack: hex | { color, accent }, hat: { kind: "cap" | "hardhat" | "beanie", color, accent },
         cast: "armL" | "armR" | "legL" | "legR", scarf, prop: "hammer" | "flashlight", propHand: "L" | "R" },
  outline: { scale, rim }, toonSteps }
```
- Dresses and nightgowns get a lathe skirt. It tilts and widens with the thighs, but it is rigid.
- A hat hides spikes and curls under it.
- Samples in `presets.ts`:
  - `BLONDE_BOY_PJ`: striped pyjamas
  - `RED_BOY_JACKET`: spiky red hair, yellow jacket, backpack, freckles
  - `MOTHER_NIGHTGOWN`: long brown hair
  - `FATHER_CAP`: stout, plaid shirt, cap, moustache
  - `GIRL_BOB`: dotted dress, socks
  - `TALL_MONSTER`: tallThin, narrow long head, stringy hair, nightgown, `creep` grin

## Expressions (`expr`)
`neutral happy grin worried scared sad angry surprised sleeping creep smirk shout`

- Each one is a swap of eye shape, brow angle and mouth shape. There is no blending, by design; use `beatAt()` from `src/look` to snap between them.
- **Blink:** automatic and deterministic from `t` and a per-character seed (every ~2.6–4.6 s, 0.15 s long). `blink: 0` turns it off; `blink: 1` forces the eyes closed.
- **Gaze:** the eyes shift, quantised to 0.5 steps. `lookAt` sets the gaze automatically.

## Poses (`pose`)
- **stand:** static.
- **idle:** breathing and sway.
- **walk:** pass `poseOpts.phase` from `walkPath` so the feet don't skate.
- **run:** with flight and fists.
- **creepWalk:** slow, leaning, head tilted (monster).
- **sit:** `poseOpts.seatH`. Default seat is knee height; feet reach the ground if the seat is low, and dangle if it is high.
- **lie:**
  - On its back, face up. The body extends from the root (feet) toward −z.
  - The root's height is the mattress surface.
  - The head end is tilted up a little so the deep head rests on the surface.
- **kneel:** right knee down, left foot forward, hand on knee.
- **point:** optional `poseOpts.at` = BODY-space target (use `rig.toBody(world)`).
- **wave:** forearm up, hand sweeping.
- **hammer:**
  - Kneeling by default (`poseOpts.stand` for standing).
  - 0.75 s cycle: slow lift, fast strike, hold.
  - The hammer prop appears automatically.
- **crawl:** knees and hands on the ground, gait cycle.
- **cower:** squat, arms up in front of the face, tremble.
- **reach:** IK hand to `poseOpts.at`.

Options for all poses:
- `side: "L" | "R"` picks the arm.
- `intensity` scales the motion.
- `speed` changes the cadence.

You can also pass your own `Pose` object:
- Limb FK is `{ swing: [fwd, twist, out], bend }`. Limb IK is `{ target, pole }`, in body space.
- `hipsY`, plus `hips`, `spine` and `head` Euler angles.
- `root` offset/rotation.
- `breath`.

**Blend between poses:** pass `blend: { pose: "sit", w }`. The rig solves both poses and lerps or slerps the joints, so FK and IK poses blend fine.

**Look-at and head turn:**
- `lookAt` takes a world point. The head takes about 78 % of the yaw (max ±60°), the spine up to ±20°, and the eyes the rest.
- `headTurn` adds `[pitch, yaw, roll]`.

All motion is a pure function of `t` (seconds). There is no `useFrame` or clock state, so it is safe for Remotion chunks and multi-process renders.

## Use in a new short
### Declarative (inside `<ThreeCanvas>`)
```tsx
import { Char3D, BLONDE_BOY_PJ, walkPath, resolveDims } from "../../chars3d";
const w = walkPath([[-2,0,0],[1,0,0]], 0.55, t, resolveDims(BLONDE_BOY_PJ));
<Char3D spec={BLONDE_BOY_PJ} pose="walk" poseOpts={{ phase: w.phase }} position={w.pos} yaw={w.yaw}
        expr={beatAt(t, [[0,"happy"],[2,"surprised"]])} lookAt={otherHead} onRig={(r) => focus.copy(r.headWorld())} />
```
`t` defaults to frame / fps.

### Imperative (moon/future-style `World.update`)
```ts
const pool = new Char3DPool(world.root, NOINK);   // NOINK: the world's screen-space ink pass skips them (they have their own hull)
pool.begin();
pool.get("hero", HERO3D).apply({ t, pose: "sit", expr: "worried", position: [x,0,z], yaw, lookAt: momHead });
pool.end();                                       // hides characters not used this frame
```

### Switching a card character to 3D
```ts
const HERO3D = specFromOutfit(HERO, { top: { kind: "shirt", color: "#c8323a", pattern: { kind: "plaid", line: "#5a1420" } } });
if (chars3dMode("hero") === "3d") { /* Char3D */ } else { /* old card Actor */ }
```
- `--props='{"chars3d":"off"}'` switches every character back to cards.
- `{"chars3d":{"hero":"card"}}` switches one character.

### Look integration
- Call `setStickerFromPreset(L, renderH)` every frame, as for cards. It drives the 3D ink width (3.2 px) and the rim (3 px).
- With the look off, 3D characters keep a 3 px ink line (`C3U.uC3BasePx`) and no rim.
- DOF: focus = `rig.headWorld()` of the speaker.
- Toon worlds: `KeyRig.update(cam, key, target)`. Moon-type worlds: their sun/hemi lights already light the toon materials.
- Keep `<Warmup/>`.
- For a non-9:16 canvas, call `setChars3DViewport(w, h)`.

## Cost
- **Per character:**
  - About 22 body meshes; with ink and rim hulls, about 60–70 draw calls.
  - About 25–30 k triangles, hulls included. Small hair pieces are merged into one draw call.
  - Plus about 22 shadow-map draws.
- **CPU per frame:** 4 tube rebuilds (~150 verts each) and one quaternion solve, which is negligible. Face textures are cached, so a new expression/blink/gaze combination costs one 640×512 canvas draw, once.
- **Compared with card characters:**
  - Cards are 1 quad each, but they redraw a 2D canvas whenever the pose changes, and their sticker shader samples 36 taps per fragment.
  - 3D characters cost more triangles and draw calls and no canvas redraws.
  - On the user's Windows GPU (`--gl=angle`), 6–10 characters should be negligible next to the post chain.
- **NOT MEASURED:** no render has been timed. In the sandbox (swangle, CPU) expect some seconds more per still with several characters on screen.
- Only standard three.js materials plus `onBeforeCompile` vertex math (no extensions), so it should be ANGLE-safe. This is untested on Windows.

## Limits / known risks (unverified visually)
- The face is a texture: very close close-ups (head > ~900 px tall) soften slightly (640×512 canvas). Faces on the far side of a 90° side view sit near the shell edge (±75°).
- The skirt is a rigid cone. In deep sits, kneels and crawls, legs can poke through it. The nightgown is best for standing, walking and lying.
- Limb tubes are smooth rubber-hose bends, with no elbow/knee angles. Pattern textures on sleeves can twist slightly as an arm straightens.
- The rim's depth push (≈0.3–0.5 m) hides the white rim where scenery sits right behind the character, e.g. feet on the floor or a head on a pillow.
- Inverted-hull cracks can show at hard edges (cap brim, hard-hat rim, backpack box edges).
- Hands are mittens: no fingers except the pointing one. There is no lip sync, by design.
- Untuned look values: toon bands, outline width and hair inflate were chosen by reasoning only. Expect a round of visual tweaks in the first short.
- A Remotion webpack bundle of the whole project did not finish within the sandbox's 110 s foreground limit, so it was not completed. esbuild bundling of the module and `tsc` both pass.

## Checks
- Type-check: `node_modules/.bin/tsc -p tsconfig.chars3dcheck.json` (covers chars3d + Sheet + Root.tsx). The moon check still passes.
- Logic smoke test (no WebGL): `[not in repo: chars3d/smoke]/smoke.ts`. Copy it into the project root with the import path fixed, esbuild `--platform=node`, then run it with node (see its header).
- Test still (when wanted): `npx remotion still src/index.ts Chars3DSheet out/chars3d/sheet.png --frame=0 --gl=swangle --timeout=400000`. Frames 0 / 45 / 75 are the turnaround / expressions / poses pages.

## First real use: the PARASITE short (2026-11-29) — what was tuned
Checked on 3 rounds of 0.33-scale stills of all 30 scenes (out/parasite/r1_*, r2_*, r3_* in shorts-studio). Fixes made in the module:
- **White-silhouette bug (mat.ts, fixed):** the sticker-rim hull pushed its depth TOWARD the camera (`mvPosition - n*push`),
  so the white rim covered the whole character. Now `mvPosition + normalize(mvPosition) * uC3Push` (pushed behind).
  Backup of the old file: [not in repo: parasite/chars3d_mat.ts.bak.]
- **look/outline.ts hullOutline (fixed):** used `objectNormal`, which MeshBasicMaterial's vertex shader does not declare
  (shader compile error on every toonified Kenney prop, e.g. the Chars3DSheet). Now uses `normal`. Backup: [not in repo: parasite/outline.ts.bak.]
Usage learnings (in the short's code, not the module):
- **Scale:** a `teen` is ~1.0 m tall, an `adult` ~1.13 m. In the card-era towns (2+ m doors) use scale 1.6 (teen) / 1.62 (adult).
- **Light the faces from the front:** key az 120-160 (camera-relative, 180 = behind the camera). az 40-70 (the card-era
  default) leaves the 3-step toon face half black. Hemi intensity ~1.1 by day, ~0.85-0.9 at night lifts the shadow band.
- **Framing in 9:16:** at scale 1.6 the head is ~0.67 m tall; a medium close-up needs the camera ~2.5-3.5 m away at fov 38-44.
  Keep everything along the view axis (the horizontal half-FOV at fov 44 is only ~13 deg).
- **The bean head covers the shoulder line:** anything "on a shoulder" must sit beside the head
  (body-space x = +-(dims.hw/2 + r/scale), y = dims.shoulderY): see riderPos() in src/videos/parasite/cast.ts.
- **Hands:** the rig has no public hand position; cast.ts handW() reads `rig.hands[side].g.getWorldPosition()`.
- **sit + reach blend stands the body up** (reach is a standing pose): for a seated character holding something, use plain
  `sit` and place the prop from spine space (`rig.spine.localToWorld(...)`).
- Faces read well from the front and 3/4; profile faces (scene 17) are thin. Mitten hands and the rubber-hose limbs look fine at
  shot sizes down to a medium shot.
- Cost: sandbox swangle stills at 0.33 scale took ~30-60 s each with 1-9 rigs + blobs (not a benchmark).
