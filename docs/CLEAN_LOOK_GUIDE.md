# CLEAN look — guide (shorts-studio, 2026-12-03)

**Status:** type-checks (tsc strict) and bundles. Rendered and checked by eye in the sandbox (swangle, 0.5 scale) on the
`CleanLookTest` composition: four palettes, a wide and a hero shot each, against the reference reel and against the
old CINEMATIC chain on the same sets. Before/after sheet (sandbox): `clean_before_after.jpg` (not committed; regenerate with `scripts/clean-stills.mjs`).

**What it is:** a second look preset for the world, made to match the clean reference reel. It uses:
- physically based world light with image-based light from a gradient sky, one key sun, hemisphere bounce and a soft
  camera-side fill;
- soft fitted shadows and subtle ambient occlusion;
- palette-tinted distance fog plus height haze;
- bloom on practical lights only;
- neutral / ACES / AgX tone mapping;
- one palette per scene;
- PBR world materials with procedural detail in code;
- deterministic particles;
- hero-framing helpers.

There is no film grain, chromatic aberration, hatching, god rays or ink outlines on world geometry.

**What it never touches:** `src/chars3d` (models, geometry, toon shading and outline hulls stay exactly as they
are) and the subtitles (`subs.ass`, `make_subs`, the finish scripts). Old shorts never read the CLEAN preset, so their output is
pixel-identical. The only edits to existing files are added exports in `src/look/index.ts` and one added `<Composition>`
in `src/Root.tsx`.

Module: `src/look/` (import from `../../look`). Test composition: `src/videos/cleanlook/CleanLookTest.tsx` (`CleanLookTest`).

## Files
| file | what |
|---|---|
| `palettes.ts` | `ScenePalette` type, `PALETTES` (snowDay, forestDay, sunsetDusk, nightBlue, studioBlue, desertNoon, interiorWarm), `palette(name, overrides)` (deep-merged), `skyKey` |
| `clean.ts` | `CleanPreset` type, `CLEAN` defaults, `lookMode(fallback)` ("clean" / "cinematic" / "off" from `--props`), `cleanPreset()` (CLEAN + `look:{preset:"clean",...}` overrides) |
| `sky.ts` | `GradientSky` (a camera-following backdrop: zenith/mid/horizon/ground gradient, sun disc + glow, soft cloud streaks, stars; no depth write, so no AO or fog on it), `skyEnvTexture` / `applySkyEnv` (PMREM `fromScene` of the same sky, cached per GL context; sets `scene.environment` + `environmentIntensity`) |
| `worldrig.ts` | `WorldRig` (sun DirectionalLight with fitted, texel-snapped soft shadow; HemisphereLight bounce; camera-side fill without shadow; sets the shadow floor), `sunDirOf`, `cleanCanvasShadows(kind)` (the ThreeCanvas `shadows` prop: `"percentage"` PCF or `"variance"` VSM) |
| `cleanpost.ts` | `AtmosEffect` (exp² distance fog + analytic exponential height haze + sun forward scatter, tinted by the palette, then exposure; reconstructs world position from depth; skips the sky), `CleanFinishEffect` (saturation, gentle S-curve, warmth, shadow lift, faint vignette) |
| `cleanfx.tsx` | `CleanFX`: the whole chain. `composer(pre, extra)` → `<EffectComposer>`: [pre] → N8AO → Atmos → [LensBlur, opt-in] → Bloom → ToneMapping → [extra] → Finish. `stage(gl, scene, cam, pal, focus, o)` = sky + IBL + sun + hemi + fill; `update({cam, pal, sunDir, frame, focus})` |
| `pbr.ts` | `detailTexture(kind)` (512² procedural map generated in code: R height, G albedo variation, B roughness variation; kinds: brick, wood, stone, rock, snow, grass, dirt, plaster, metal, fabric, leaf), `withDetail(mat, kind)` (world-space triplanar detail + bump, works on Kenney atlas GLBs), `worldMat(kind, colour)`, `pbrify(root, {kind, byName})`, `stripWorldOutlines(root)`, `emissiveParts(root, re, colour, k)`, `practical(colour, power)` |
| `particles.ts` | `ParticleField` (GPU instanced quads, pure in (seed, t): snow, rain, dust, embers, fireflies, motes), `DebrisBurst` (CPU instanced lit rock pebbles: burst or fall, ballistic arcs with damped bounces, then rest) |
| `framing.ts` | `frameSubject(subject, preset, opts)` (hero / heroLow / medium / wide / closeup / twoShot), `applyFrame(cam, fr)`, `declutter(cam, target, props)`, `wordLockedCuts(wordStarts, 2, 5)` |
| `n8ao.d.ts` | minimal types for `n8ao` (a dependency of `@react-three/postprocessing`, locked at 2.1.0 in package-lock; no package.json change) |
| `scripts/clean-stills.mjs` | stills + seconds per still for both looks: `node scripts/clean-stills.mjs --frames=15,45 --looks=clean,cinematic --scale=0.5` |

## The switch (input props)
```
--props='{"look":"clean"}'                                              # CLEAN (default for NEW shorts)
--props='{"look":"cinematic"}'  /  '{"look":"off"}'                     # the older chains, if the short offers them
--props='{"look":{"preset":"clean","ao":{"enabled":false},"paletteOver":{"exposure":1.1}}}'   # CLEAN + overrides
```
New shorts call `lookMode("clean")` and `cleanPreset()`. Old shorts call `lookPreset()` (preset.ts), which ignores
`"clean"`, so passing it to an old short changes nothing.

## Using it in a new short (the CleanLookTest pattern)
```tsx
const C = cleanPreset();
const fx = useMemo(() => new CleanFX(C, scene, camera), [C, scene, camera]);
const post = useMemo(() => fx.composer(), [fx]);            // ONE composer per canvas, never rebuilt per frame
// world build (once): worldMat("stone", "#7c7e90") for boxes / ground; pbrify(kenneyClone, { byName: { dirt: "rock" } })
// per frame:
const pal = palette("nightBlue", shotOverrides);             // one palette per scene
const fr = frameSubject({ base, height: dims.total, yaw, headH: dims.hh }, "heroLow", { az: 12 });
applyFrame(cam, fr); const baseCam = cam.clone();             // baseCam = the sun's reference (no swing with drift)
cineDrift(cam, fr.look, u, { push: 0.05, sway: 0.02 });       // optional
root.updateMatrixWorld(true);                                 // camGuard raycasts need world matrices on frame 1
camGuard(cam, { subjects: pool.camSubjects(), main: head, occluders: [setRoot] });   // ALWAYS the last camera step
for (const p of particles) p.update(t);                      // t = frame / fps
const sun = fx.stage(gl, scene, cam, pal, focus, { dirCam: baseCam, radius: 8, t });
fx.update({ cam, pal, sunDir: sun, frame: f, focus: head });
return <><primitive object={fx.stageRoot} /><primitive object={world} />{post}<Warmup /></>;
```
Canvas:
```tsx
<ThreeCanvas shadows={cleanCanvasShadows(C.shadows.kind)} ... onCreated={({ gl }) => { gl.debug.checkShaderErrors = false; }}>
```
Keep the engine rules:
- two persistent canvases (base + over), never unmounted;
- `<Warmup/>` after the composer;
- motion blur off (`CLEAN.motionBlur` is the literal `false`);
- three 0.176.0, Remotion 4.0.547;
- render with `--timeout=400000` (`--gl=angle` on Windows GPU; `--gl=swangle` + a `REMOTION_TMP` scratch dir in a Linux sandbox).

## Presets / palettes
Every palette sets:
- the sky (top / mid / horizon / ground, band, sun disc / glow, clouds, stars, gain);
- the sun (colour, intensity, camera-relative az/el or world dir);
- the hemisphere bounce, fill, environment intensity;
- fog (colour, exp² density, height haze, falloff, max, sun scatter);
- exposure and tone map;
- grade (sat, contrast, warmth, vignette, lift);
- bloom (intensity, HDR threshold, radius);
- shadow floor tint and AO colour.

| palette | mood | sun az/el | tonemap |
|---|---|---|---|
| `snowDay` | blue sky, white ground, warm-white low sun, bright snow bounce | 145 / 24 | neutral |
| `forestDay` | deep greens, warm sun, blue haze between trunks | 125 / 48 | neutral |
| `sunsetDusk` | violet top, orange horizon, low warm sun, sun disc blooms | 110 / 9 | neutral |
| `nightBlue` | deep blue + stars, cold moon key, warm practicals bloom | 150 / 40 | neutral |
| `studioBlue` | saturated blue void (diagram / explainer shots) | 150 / 50 | neutral |
| `desertNoon` | pale sky, high white sun, dusty warm haze | 140 / 58 | neutral |
| `interiorWarm` | amber lamps, dim, strong practicals | 120 / 30 | neutral |

AgX is available (`paletteOver: {tonemap: "agx"}`). It read washed-out and grey on these sets, so every palette ships
`neutral`. ACES is a punchier alternative.

CLEAN defaults:
- AO: N8AO radius 0.7 m, intensity 2.8, half resolution, "Medium", deterministic. Accumulation is off and N8AO's time
  uniform is unused, so a frame re-renders pixel-identically. This was verified on frame 225.
- Shadows: PCF, 4096 map, softness 2.2 texels, box radius 7–9 m.
- Bloom: threshold 1.3–1.7 HDR per palette. Practical bulbs use HDR 5–8 (they bloom); skin and snow stay under 1.2.
- DOF: off. If you enable it, the band 0.35 keeps the focus face sharp.
- World outlines: off. Grain: none.

## World materials (props / ground / walls only)
- `worldMat(kind, colour)` gives MeshStandard with the kind's roughness / metalness plus procedural triplanar detail:
  - per-kind albedo variation;
  - roughness variation of ±0.1–0.3;
  - a subtle bump;
  - the shadow floor, so shadows are never pure black.
- `pbrify(root, { byName })` converts GLB / Lambert / Phong / Standard materials.
  - The kind is chosen from the material name (Kenney `wood*`, `stone`, `dirt`, `grass`, `leafs*` …), or set with `kind` / `byName`.
  - It skips: toon materials (chars3d), ShaderMaterial / Basic / Points, the `_c3hull` / `_hull` / `_sky` meshes,
    `userData.keepMaterial`, and anything under a group named `chars3d` or with `userData.isCharacter`.
- Recolour Kenney's teal nature palette before converting; `CleanLookTest.kitPlace` shows how with a `recolor` map.
- `stripWorldOutlines(root)` hides look `hullOutline` shells on world props. Characters keep their outlines.

## Particles (Remotion-safe)
Every particle position is a pure function of seed and t. Nothing uses `Math.random` at render time and nothing carries
state from frame to frame, so frames render the same in any order.
- `new ParticleField({ kind: "snow", center, box, count })`; then `field.update(t)` every frame and add `field.object`.
- Snow and rain fade out between 1.2 and 2.4 m from the lens, so no giant flakes cover a face. Override with `nearFade`.
- Dust: `origin` or `originAt(t)` (a wheel or foot position at birth time); `t0`, `dur`, `loop`.
- Embers and fireflies are HDR, so they bloom. Snow, rain and dust are not HDR and never bloom.
- `new DebrisBurst({ origin, t0, mode: "burst" | "fall", count, dir, speed, size, groundY })` makes lit rock pebbles
  that cast shadows.

## Framing and pacing
- **One subject per shot.**
  - Use `frameSubject` with `hero` (fill 0.52, camera at 0.62 × height, 3/4 view) or `heroLow` (0.56, camera at
    0.22 × height looking up, sky behind the head).
  - Use `wide` (0.24, level horizon, subject in the lower third) for establishing shots.
  - `closeup` / `medium` / `twoShot` are also available.
- **Background:** keep it clean, with negative space, a smooth sky gradient, and props pushed out of the sight line
  (`declutter`).
- **Order:** `camGuard` always comes last.
- **Pacing:** cut every 2–5 s, word-locked. `wordLockedCuts(wordStarts, 2, 5, 3.2)` picks the word start nearest 3.2 s
  after the previous cut, within 2–5 s. Alternate wide → hero → reaction; never hold one framing longer than about 5 s.

## Cost (sandbox swangle, 2-core CPU, 0.5-scale stills, page warm-up included, uncontended runs)
| chain | s / still |
|---|---|
| CINEMATIC on the same sets (`look:"cinematic"`) | 19.8–23.6 (about 22) |
| CLEAN | 16.4–22.1 (about 19.5) |
| CLEAN with AO off | 15.2–17.5 |

- CLEAN costs about the same or a little less than CINEMATIC: no god rays, no hatching or CA taps, no ink pass.
- N8AO is roughly 20–25 % of CLEAN's frame time on a CPU rasteriser. With `ao.halfRes` it should be small on a real GPU.
- Generating the procedural textures costs about 0.1–0.3 s per kind, once per page. PMREM costs once per palette per context.
- Runs made while other jobs loaded the machine took 33–44 s and are not counted.
- Windows GPU (`--gl=angle`) is not measured.

## Known limits
- **Face shading still comes from the scene light.** Under a wide hat brim or hair, the face takes the sun's shadow. That
  is correct, but it reads darker than the reference's flat white faces. The fill and hemisphere lift it. Characters
  were deliberately left unchanged (no receive-shadow toggle). For a hero close-up, lower `sun.el` or move `az` toward 160.
- **N8AO darkens characters too** (it is screen-space). It is tuned subtle: no visible face darkening in the test.
- **Fog and AO are screen-space post.** Transparent particles take the fog of the surface behind them.
- **Height haze is an analytic exponential.** It has no volumetric light shafts.
- **No HDRI download.** The image-based light is the procedural sky, so there is nothing to license. A CC0 Poly Haven
  `.hdr` can be dropped in later via `scene.environment`, but this was not done.
- **The scene-level ground in the test is plain.** The reference's scattered debris, tire tracks and dense props are a
  set-dressing job, not part of the engine.
