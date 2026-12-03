# chars3d — true 3D chibi characters (shorts-studio, 2026-11-29)

**2026-12-02 (later): an "alive idle" layer is on by default for every chars3d character (old shorts too): see "Alive idle (2026-12-02)" at the end.**

**2026-12-02: arm IK, hand sockets / holding, joint limits, self-collision guard, eased pose tracks, foot-locked gait and a QA tool were added: see "Hands, holding, limits, motion (2026-12-02)" below.**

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
| `poses.ts` | `poseAt`, `walkPath`, `strideOf`, `legReach`, `mixPoseNumbers`, `STANCE` (foot-locked gait) |
| `idle.ts` | alive-idle layer: `applyIdle`, `idleOffsets`, `IDLE` amplitudes, `IDLE_POSE` per-pose table, `idleGlobal`/`setIdleGlobal` |
| `solve.ts` | skeleton solver: `solvePose`, `ik2` (two-bone IK), `applyLimits` + `LIM` table, `collide` (self-collision), `measure` (QA) |
| `rig.ts` | `Char3DRig` (build + `apply(state)`), `handSocket`, `handWorld`, `placeHeld`, `check`; `trackAt`, `ease` |
| `qa.ts` | `checkRig`, `checkRigs`: numeric QA of posed rigs |
| `qaScenes.ts` | the QA scenes (holds, reach, point, wave, hug, cower, hammer, walk, run, track) + their props |
| `QASheet.tsx` | `Chars3DQA` contact-sheet composition (registered in Root.tsx) |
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
- **hug:** both arms wrap around something of `poseOpts.radius` in front of the chest (`height` = fraction of the torso).
- **carry:** both palms under the sides of something held out in front (`radius`, `height`).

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
- **Hands:** (2026-11-29) the rig had no public hand position; cast.ts handW() reads `rig.hands[side].g.getWorldPosition()` (still works). Since 2026-12-02 use `rig.handWorld(side)` / `rig.handSocket(side)` / `hold`.
- **sit + reach blend stands the body up** (reach is a standing pose): for a seated character holding something, use plain
  `sit` and place the prop from spine space (`rig.spine.localToWorld(...)`).
- Faces read well from the front and 3/4; profile faces (scene 17) are thin. Mitten hands and the rubber-hose limbs look fine at
  shot sizes down to a medium shot.
- Cost: sandbox swangle stills at 0.33 scale took ~30-60 s each with 1-9 rigs + blobs (not a benchmark).


## Hands, holding, limits, motion (2026-12-02)
Everything below is pure in `t` (no state between frames). A `CharState` without the new fields poses as before, EXCEPT the
guards (joint limits + self-collision), which are on by default, and the new walk/run gait (feet no longer skate).

### Hand targets (two-bone IK)
```ts
rig.apply({ t, pose: "idle", handTargets: {
  L: { at: ballWorld },                                   // palm centre goes exactly there (world space by default)
  R: { at: [x, y, z], space: "body", pole: [-1, -0.6, -0.4], w: 0.7, hand: "open", touch: false },
} });
```
- `at` = where the PALM CENTRE goes (not the wrist). `space: "body"` = the character's body space (like `PoseOpts.at`).
- `pole` = where the elbow points (body space); default out / down / back. A pole parallel to the reach falls back to a
  second pole, so the elbow never flips.
- Out of reach: the arm is clamped straight toward the target (QA reports `reach`).
- `w` blends from the pose's own hand to the target (ease it yourself for a reach-in).
- An explicit target may sit in front of the face (reaching where it looks). `touch: true` also lets it touch its own
  body (hand on chest, finger on lips): the self-collision guard skips that arm.

### Holding (hand sockets)
```ts
rig.apply({ t, pose: "walk", poseOpts: { phase }, hold: { obj: umbrella, hand: "R", grip: [0, 0.1, 0] } });
rig.apply({ t, pose: "idle", hold: { obj: teddy, hand: "both", at: "chest" } });        // hug a teddy
rig.apply({ t, pose: "idle", hold: { obj: box, hand: "both", at: "front", align: "upright" } });  // carry a box
rig.apply({ t, pose: "hammer", hold: { obj: "hammer", hand: "R" } });                    // built-in prop, = state.prop
```
- `obj` = any Object3D already in the scene. It is MOVED (position + quaternion in its own parent), never re-parented, so
  pools and `api.prop()`-style per-frame props keep working. Built-in prop names (`"hammer" | "flashlight"`) use the old in-hand props.
- `grip` = the point of the object that sits in the palm: `"center"` (default), `"top"` (hanging from the hand: a bag, a
  teddy by its ear), `"bottom"` (resting on the palm), or a local point (an umbrella's handle `[0, 0.1, 0]`).
- `align`: `"upright"` (default; stays level, turns with the body), `"hand"` (follows the forearm: tools, a flashlight),
  `"body"` (leans with the spine; default for two-handed holds).
- `rot` = extra rotation in that frame. `size` = override of the measured bounding box ([w, h, d] metres, world).
- Two-handed (`hand: "both"`): the hold centre is computed from the torso (chest hug or held in front) and kept clear of
  the big head; both hands IK onto the object's sides (chest: wrapped around the front), hands open. The arms of a
  two-handed hold skip the self-collision guard (the object sits against the chest on purpose).
- One-handed holds lift the hand (elbow bends forward) when the object would reach into the floor (y = 0 of the placement space).
- Props created AFTER the character was posed (e.g. `api.prop()` in bear/hakem): pose with `hold: { hand: "both", size }`
  (no `obj`) or no hold, then `rig.placeHeld(obj, { hand: "R", grip: "top" })`.
- `rig.handSocket("L" | "R")` = the palm Object3D (child of the hand: origin inside the fist, -y along the forearm toward
  the fingers, +z = the grip axis). `rig.handWorld(side)` = its world position. (The old `hands[sd].g` private read in
  the shorts' `handW()` still works.)

### Joint limits + self-collision (on by default)
Run after every pose, blend and IK (`solve.ts`; numbers in `LIM`):
- Elbows / knees bend one way only (FK `bend` clamped to [0, 2.65] arms / [0, 2.75] legs; IK reach clamped to that bend).
- One-way hinge: an elbow never points inward / up / forward (inverted), a knee never points backward. Fixed by swiveling
  the joint about the shoulder->wrist axis, so the hand stays exactly where it was.
- Shoulder cone: the upper arm may not point far behind the back. Hip cone: thigh not far behind, not across the other leg.
- Neck: pitch [-1.25, 0.9], yaw +-1.2, roll +-0.55 rad. The wrist has no own joint (the hand is rigid on the forearm).
- Self-collision: the hand ball, wrist and mid-forearm are pushed out of a torso ellipsoid and a head ellipsoid (a hand
  may touch, not sink in); an elbow inside the torso is swung outward; FK hands are kept off the face (an elliptic zone just in
  front of it; pushed sideways / down, never up over the eyes). Pose IK targets (`Limb.target`) and hand targets may be in
  front of the face; poses that want hands ON the face set `Pose.contact = { face: true }` (cower does); `contact.body` lets
  hands touch the torso (hug / carry).
- Opt out: per character `spec.rig = { limits: false, collide: false }`, per frame `state.limits = false` / `state.collide = false`.
  With `limits: false` the old (un-reseated) blend path is used, i.e. the exact pre-2026-12-02 joints.
- Named poses were retuned so they don't need hard corrections: wave (IK hand beside the head, sweeping), cower (IK hands
  just in front of the face), hammer (arm lifts a little outward), reach default (lower, to the side), sit / kneel (hands
  wider on wide torsos), point default (forward, a little down and out).

### Smooth motion
- `track: PoseKey[]` = timeline of named (or custom) poses: `{ at, pose, opts?, blend? = 0.35 s, ease? = "inOut" }`. From
  `at`, the body blends in from the previous key over `blend` seconds. `trackAt(track, t)` gives the same as `{pose, blend}`.
- `ease(name, u)`: `linear | in | out | inOut | settle` (settle overshoots ~4 % and comes back). `blendEase` eases a manual `blend.w`.
- Blends re-seat every limb on its bones after lerping (no shrinking arms mid-blend).
- `secondary: 0..1` = arm follow-through: the arms lag ~0.09 s behind body / pose changes (shoulder-relative). Default 0;
  0.5 inside a `track`.
- Walk / run / creepWalk are now a foot-locked gait: each foot is planted for `STANCE` of the cycle (walk 0.6, creep 0.66,
  run 0.36) and moves back at exactly `strideOf()` per cycle, so with `phase = distance / (strideOf(d) * scale)` (walkPath)
  a planted foot does not slide (numeric check: 0.00 mm slip for walk / creep; run ~2 mm at contact). Swing feet arc with a
  lift (run: heel kick), knees IK with a forward pole, hips bob only as high as the planted foot reaches. Arms counter-swing:
  each arm swings opposite its own leg.

### QA
- Numeric (no WebGL, ~5 s): `node scripts/chars3d-qa.mjs`. Runs every QA scene (`qaScenes.ts`) and every named pose x the
  sample cast over 3 s, and prints the frames where a hand / forearm is still in the body or head, a hand covers the face,
  or a guard had to correct something hard (push > 3 cm, limit > 0.35 rad, unreachable target). Exit code 1 if any.
- In code: after `rig.apply(...)`, `checkRig(rig)` -> `{ bad, fixed, left, worst }`; `pool.check()` / `checkRigs(rigs)` for a cast.
- Any short: `--props='{"chars3dQA":true}'` makes `Char3DPool.end()` log `[chars3dQA] <key>: ...` browser warnings for
  flagged rigs. `node scripts/chars3d-qa.mjs --comp=BearShort --frames=1011,1324 --scale=0.33` renders frames with it on and prints them.
- Contact sheet: composition `Chars3DQA` (90 frames = 3 pages x 6 cells: holds / gestures / motion; each page animates
  over its 30 frames): `node scripts/chars3d-qa.mjs --stills 12,42,72 0.5` -> `out/chars3d-qa/qa_<f>.jpg`
  (set REMOTION_TMP / TMP first; swangle; ~10 s per still after a ~15-60 s bundle).

### Known limits (2026-12-02)
- Collision volumes are ellipsoids (torso, head); legs, the other arm, hair, hats and held objects are not collision volumes:
  a held object can still clip the head or another limb (pick the hand / grip), and an umbrella shaft passes wherever the hand is.
- Two-handed holds size the grip from the object's bounding box: odd shapes may need `size`.
- The face guard is in head space, not camera space: a hand 4+ hand-radii in front of the face can still cover it from a
  frontal camera (e.g. pointing straight at the camera).
- Chibi arms are short: a two-handed hold of a big object may not reach (QA `reach`); the object stays at the hold centre.
- Old shorts that read hand positions (`handW`) and place props there keep working; props placed from fixed points while the
  guard moved the hands (e.g. hands pushed out of the head) can now sit a few cm off the hand: check with `chars3dQA`.

## Camera guard + shadow floor (2026-12-02)
- **`Char3DPool.camSubjects()`** returns the guard subjects for every rig posed this frame (`look/camguard.ts`): head centre, head height in world units, chest point and body radius.
  - Pool keys that end in a digit are extras. The guard never moves the camera for an extra; it hides the extra for the frame when it would fill or enter the lens.
  - A named character that the lens sits inside (POV / over-the-shoulder) is also hidden for that frame, instead of showing the black inside of its ink hull.
- **`toonMat` / `limbMat` now call `withShadowFloor`** (`look/shadows.ts`).
  - Toon shading inside a cast shadow used to get only the hemisphere light, which is divided by π (about 0.06 × albedo), so faces and legs went black in the stairwell and classroom.
  - Shadowed faces now get at least albedo × `SHADOW_FLOOR` (set each frame with `setShadowFloor(key.fill, 0.28)`).
  - Opt out with `--props='{"shadowFix":false}'`.
- Guide: `CAMERA_GUIDE.md`.

## Alive idle (2026-12-02)
On by default for every chars3d rig, so a character is never completely frozen (the user: "in some places characters are completely
still"). File `idle.ts`; called from `Char3DRig.solveAt`, i.e. on the SOLVED body after pose + lookAt + blend and BEFORE
secondary motion, hand targets, holds and the guards. Pure in (t, rig seed): deterministic, Remotion-safe; a frozen `t` freezes it too.

What moves (amplitudes in `IDLE`, per pose in `IDLE_POSE`):
- Breathing: chest / shoulders rise, torso scale (adds to the pose's own `breathe()`; `stand` had none, it now breathes).
- Weight shift (standing poses only): a soft square wave, period ~8-10 s. The root shifts ~1.1 % of the height sideways, hips roll ~1.7 deg
  and dip a few mm, the spine counter-rolls; PLANTED FEET are re-solved onto the same world point (knees compensate; 0.000 mm slip
  measured). A foot in the air just follows the hips.
- Head: slow sway + look-around saccades (a held offset every ~2.2-3.2 s, turned over 0.45 s). Capped at ~5 deg yaw/pitch, ~3 deg roll.
  Under `lookAt` the sway / saccades drop to 30 % (they never fight it). With no `lookAt` / `gaze` the eyes dart 0.5 step with a
  big saccade and come back before the next one.
- Micro-gestures (one per ~5.5 s slot, not every slot): a shoulder shrug, a small elbow-bend fidget of one free arm, a small nod.
- `talk: 0..1` (new CharState field): speech-rhythm nods (~2 Hz, phrase envelope). Nothing sets it automatically: pass it where a
  character speaks (e.g. `talk: speaking(t) ? 1 : 0`, eased).
- Free (FK) arms: a gentle pendulum sway about the shoulder.
- Torso total ~1-2 deg. The face shell / texture is untouched (no blur); blink is still the automatic `blinkAt` (default `"auto"`).

What stays exact:
- Pose IK arms (`Limb.target`, e.g. bear's crossed arms / holdPose): the hand ball is re-solved onto the same world point (0.06 mm).
- `handTargets`, `hold` (one / two hands), `placeHeld`: applied after the idle, so they are as exact as before.
- Joint limits + self-collision run after it (numeric QA: 5130 rig-frames, 0 flagged). Neck limits clamp the head.

Amplitude: `IDLE_POSE[pose].amp` x `spec.rig.idle` x `state.idle` x global x static boost.
- Named poses: full on stand / idle / sit, 0.85 kneel / point / hug, 0.55 lie / wave, 0.4 hammer / cower, 0.35 walk / creepWalk,
  0.2 crawl, 0.15 run. Weight shift only on standing ones. In a blend / track the settings cross-fade with the blend weight (no pop).
- Custom `Pose` objects: `Pose.idle` (default 1; 0 = a deliberate freeze). Legs given as IK targets = locomotion (0.4, no weight
  shift); weight shift fades in with hips height (>= ~0.9 x standing) and an upright root.
- Static boost (named poses / tracks only): the pose is solved at t +- 0.5 s; if it barely moves, the idle rises up to 1.3x.
  Custom pose objects get no boost (the caller's own t-dependence cannot be sampled).
- Per-character variation: phases and rates come from the rig seed (name hash), so two characters never move in sync.
- Asleep (`blink: 1` or expr `sleeping`): breathing only, head x0.35, no saccades / gestures.

Opt-out:
- Per frame `state.idle = 0..1` (or `false`); per character `spec.rig = { idle: false }` (or a number to scale);
  whole render `--props='{"idle":false}'` (or `{"idle":0.5}` to scale).
- `blink: 0` (eyes forced open) with no `state.idle` = a held / frozen moment: idle 0. This keeps the deliberate freezes in
  parasite (girl3 lock) and headphone (FREEZE9) frozen. Pass `idle: 1` to override.

Camera: `cineDrift` already keeps every shot moving (eased push + sway that never stops), so no camera layer was added by default.
Opt-in `cineDrift(cam, focus, u, { ...L.camera, handheld: 0.004, t })` adds a slow handheld "breathing" in time (fraction of the
camera-to-focus distance); camGuard still runs after it.

Measured (`[not in repo: chars3d/idle]/idle-test.ts`, kid build, 10 s at 30 fps, vs the same state with `idle: 0`):
stand head max 2.15 cm / 4.5 deg (x1.6 scale: 3.4 cm), spine 1.2 deg, per-frame head step <= 0.82 mm / 0.65 deg; idle 4.3 deg;
idle + lookAt 2.4 deg; sit 5.2 deg; walk 1.5 deg; run 0.6 deg; planted-foot slip 0.000 mm everywhere; blink:0 -> 0.

Limits:
- Explicit `handTargets` were already ~3 mm off their target before the idle (reachArm's two-pass approximation); the idle adds ~0.5 mm.
- Weight shift moves the root: a body-space `handTargets` (`space: "body"`) moves with the body by design; use world space to pin it.
- No automatic talking detection (there is no speech state in chars3d); shorts must pass `talk`.
- Fidget is an elbow-bend pulse (mitten hands have no fingers).

## World collision: no walking through walls (2026-12-03)

Characters no longer stand half inside walls, walk through doors / houses / props or reach into them. Module
`src/chars3d/colliders.ts`, wired into `Char3DRig.apply` (rig.ts) and `Char3DPool` (cast.ts). **Default ON** for every
rig that has colliders. Pure in t (no state between frames): a frame rendered alone is identical to the same frame in
a full render (the QA re-renders sampled frames in a fresh world and compares).

### Colliders (static registry)
- `pool.collideWith(world.root)` — call ONCE at the end of the world's constructor (minotaur + bear do). Builds oriented
  boxes from every static mesh: Batch pieces (exact per-piece boxes, recorded by `Batch.add` in the video's build.ts →
  `mesh.userData.colliderPieces`; slanted quads / rotated crates get a box aligned to their plane, `fitPiece`) and loose
  meshes (geometry bounding box). Skipped: transparent / additive / no-depth-write materials (glows), InstancedMesh,
  outline hulls, anything bigger than 120 m (sky, ground), the pool's own characters.
- Opt out a mesh / subtree: `obj.userData.noCollide = true` (moving or breakable things: BreakWalls the beast bursts
  through, the trapdoor lid, the swinging stairwell door, props placed per frame).
- Tags: `batch.tag = "pile" | "stairs" | ...` before `b.add(...)` (null = derive: "wall" ≥ 1.8 m tall, else "prop";
  `false` = never collide). Built-in meanings: `foliage` (tree canopies: soft, never collide), `stairs` (steps below
  the hips are terrain), `overhead` (always treated as a lintel/awning).
- Manual: `W.addBox(min, max, tag)`, `W.addOBB(c, q, half, tag)`, `W.addCapsule(a, b, r, tag)`; per frame only
  `W.addDynamic(...)` (cleared by `pool.begin()`). Without `collideWith`, a pool builds a default on first use from
  Batch pieces + meshes flagged `userData.collide` only (deterministic). Old shorts whose build.ts does not record
  pieces get no colliders → behave exactly as before.
- Only colliders whose source is visible right now count (the per-shot set groups are toggled before staging).

### What the rig does each apply()
1. **Body model** (`rig.worldParts()`): head ellipsoid from the real head bbox (hair, hat, glasses included), torso
   ellipsoid, pelvis (or skirt / nightgown hem), legs as capsule samples, feet ellipsoids; arms + hands for the limb clamp.
2. **Root depenetration**: pushes the whole character out horizontally along the shortest way (Gauss-Seidel over the
   touching colliders, 3 sweeps); feet stay on the ground (y never changes). Not pushed by: floors / curbs / steps
   under the feet (top ≤ feet + max(0.22 m, 0.12·scale)), the seat / bed / pile under the hips (and chair legs when
   seated), tree foliage, `ignore` tags, and OVERHEAD pieces (bottom above the head centre AND ≥ 1.9 m over the feet:
   lintels, awnings, beams, lantern brackets — the root is not shoved by its hair; `world: { overhead: true }` to push).
3. **Walk paths** (`state.path = { at: (t) => V3, t0, dt? }`): the rig marches the path from t0 to t on a fixed
   1/15 s grid and slides it along walls; a head-on obstacle with a free side is walked around (side chosen once per
   obstacle), a wall with no free side stops the walker; once clear it drifts back sideways onto its line (never
   faster than its own pace: no skating). More than 2.5 m off its path → falls back to the per-frame push. The walker
   helpers of minotaur/bear return `wk.path`; pass `path: wk.path` next to `position: wk.pos`.
4. **Limb clamp**: upper arm / forearm / hand samples inside a collider → the hand target is pushed out along the
   contact normal and the arm re-solved with the existing arm IK (pole pushed away too), 4 iterations. Contact is
   allowed (the hand rests on the surface). `handTargets.R = { at, contact: true }` = a deliberate touch (knock on a
   door, palm on a wall): may press in up to 40 % of the hand radius, never deeper.
5. **Placement helper**: a static placement (no path) that was inside something is moved out and logged once:
   `[chars3d] boy placed inside the world at (x, z): moved 7 cm to a free spot (x, z)`. If the push cannot free it
   (> 6 cm left) the nearest free spot within 1.6 m is used (`[snapped]`). `freeSpot(W, parts, ctx)` is exported.

### Switches
- Global: `--props='{"chars3dCollide":false}'` (node: `setWorldCollideGlobal(false)`).
- Per spec: `rig: { world: false }`. Per state: `world: false`, or `world: { root?, limbs?, ignore?: string[], overhead? }`
  e.g. the dad asleep IN the pile of stolen things: `world: { ignore: ["pile"] }`.
- Inspect: `rig.lastWorld` (push, slide, limb fixes, snapped), `rig.worldCheck()` (remaining depth per part).

### QA
- `node scripts/collide-qa.mjs --video=minotaur [--every=1] [--shots=4,7] [--min=0.02]` — builds the real World in node
  (canvas stubbed), runs every frame BEFORE (collision off) and AFTER, prints per shot the char-frames with a part
  deeper than 2 cm (body / limb / overhead / opted-out), worst offender (character.part, collider tag, frame), max push,
  max path slide, pop (extra per-frame motion caused by collision; > 3 cm/f flagged POP), limb fixes, snaps, the
  world.update cost, and a determinism check. JSON in out/collide-qa/<video>.json. Exit 1 if AFTER has body/limb hits.
- `node scripts/collide-stills.mjs --comp=MinotaurShort --frames=852,2021 --scale=0.5 --out=...` renders each frame
  BEFORE / AFTER (+ render time).

### Results (2026-12-03, every frame, depth > 2 cm)
| short | frames | BEFORE body / limb / overhead | AFTER body / limb / overhead | world.update CPU |
|---|---|---|---|---|
| minotaur | 4850 | 304 / 159 / 13 | **0 / 0** / 13 | 0.81 → 0.95 ms/frame |
| bear | 1740 | 133 / 158 / 0 | **0 / 0** / 0 | 0.67 → 1.88 ms/frame |
Determinism: 50 + 18 sampled frames re-rendered alone in a fresh world: 0 differ. Max pop 2.5 cm/frame.
Render cost (stills, 0.5 scale, swangle, same browser): minotaur 12.4-13.1 s after vs 9.5-12.4 s before (first still
21.6 s = warm-up), bear 56-60 s both ways: no measurable change (the layer is ~0.1-1.2 ms CPU per frame).
Before/after sheet: [not in repo: chars3d/collide_before_after.jpg] (stills + QA logs: [not in repo: chars3d/collide/]).
The 13 minotaur overhead frames are shot 16 (the beast's 3 m head passing the bakery's lintel as it bursts in): left by design.

### Staging changes made with it
- minotaur: BreakWalls / trapdoor lid / lantern glows / windows opt out; the pile is tagged `pile` and the sleeping dad
  (shots 32-33) ignores it; walkers pass `path`; shots 9 / 18 / 22 now place the dad before `toBody()` (they read the
  previous frame's placement before: a frame rendered alone differed — a pre-existing purity bug the QA found).
- bear: the stairwell door leaf / rain opt out; steps tagged `stairs`; tree canopies `foliage`; two park bushes that grew
  through the east benches (z 0 and 56) moved 1.5 m along the path (an extra sat inside one); walkers pass `path`.

### Known limits
- Bodies are ellipsoids / capsule samples, colliders are boxes: a round prop (barrel, bush lobe) is treated as its box;
  a loose mesh with an odd shape (an L-shaped model) collides as its bounding box — record it as Batch pieces or add
  boxes manually. Characters vs characters is still the camera guard's / staging's job (not this layer).
- Vertical contacts never move the root (heads under ceilings / lintels, seats): reported by the QA, not fixed.
- A static placement that is animated without a path (e.g. a lerped position) is pushed per frame; snapping can jump
  if it toggles — give moving characters a `path`.
- Feet / legs are not IK-clamped: the root push keeps them out (a foot striding into a wall pushes the whole body).
- Characters that stand INSIDE a wall on purpose (the old lady leaning out of her window, minotaur shot 17) are now
  moved out in front of the wall (57 cm): opt them out with `world: false` if the shot needs the old staging.
