## Real motion blur (opt-in, three.js sub-frame accumulation)

Our scenes are `@remotion/three` `<ThreeCanvas>` + `@react-three/postprocessing` `<EffectComposer>` (+ the Warmup fix).
Use the **in-canvas sub-frame accumulation** from `src/videos/berserk/Berserk.tsx` (`Accum`, `mbSamples`, the
`useFrame(..., 2)` block in `Inner`). Do **not** wrap the scene in `@remotion/motion-blur` components.

**How it works:** after the composer (render priority 1) draws frame `f`, a `useFrame` at priority 2 re-poses the
world/camera/lens at `n` fractional times `f + ((i+0.5)/n - 0.5) * shutterAngle/360`, calls `composer.render(0)` for
each, copies the drawing buffer (`gl.copyFramebufferToTexture` into a `FramebufferTexture`), adds it with weight 1/n
(One/One blending) into a HalfFloat render target, then writes the average back to the canvas with a NoBlending quad.
It is one WebGL context, the full post chain is in every sample, and the colours and alpha match the unblurred render
exactly.

**Enable:** `quality.ts` → `motionBlur: { enabled, shutterAngle: 180, samples: 12, adaptive: true, minSamples: 4, disabledInPreview: true }`,
with a single switch `export const MOTION_BLUR_DEFAULT = false;` (the Windows package flips it to `true` in
`package.sh`). For one render only: `--props='{"quality":{"motionBlur":{"enabled":true}}}'`.
With blur off, the render is pixel-identical to the old code (verified).

**Requirements on a short's code (to port it to a new short):**
1. Posing must be a pure function of time: `world.update(id, t, cam, scene, renderH, fRef)`. Wrap everything that
   depends on the frame (world.update, lens focus, DoF) in `pose(t, fRef)`, call `pose(f, f)` in render, and call
   `pose(t, f)` for each sample.
2. **Cuts:** key and branch selection must use the exposed frame `fRef`, and the evaluation uses `t`
   (`run(keys, t, fSel)`, `whipAt(t, fSel)`). Otherwise the samples on a cut frame mix two camera setups (ghost of
   the previous shot).
3. **Stepped camera shake** (`floor()` per frame): keep the frame's value at `t = fRef` and let it swing continuously
   between samples (`cos(PI*x)` with `x = n + (t - tRef)*FPS`). Otherwise the frame shows two sharp copies.
4. `grain.seed` and other per-frame noise stay on the integer frame.
5. Pass the composer with `<EffectComposer ref={composerRef}>`, and restore `gl.autoClear` and the clear colour after
   the loop.

**Adaptive samples:** `n = clamp(ceil(cameraSmearPx / 2), minSamples, samples)`. The smear in px comes from the camera's
look angle, roll, position (relative to focus distance) and FOV change across the shutter, on a 1920 px frame.
Character and particle motion is not measured, so `minSamples` covers it (4 already streaks sparks well).

**Cost:** each frame renders `n + 1` times. On Berserk that averages about **6.2×** the GPU render work (most frames
use 4 samples, fast moments 12). Swangle at 1080×1920: about 52 s for a frame without blur, several minutes with
blur. Use test stills at `--scale=0.33`. Keep `--timeout=400000` on GPU renders. Swangle full-res blur stills need a
larger timeout.

**What we tested and rejected:**
- `<HtmlInCanvasMotionBlur>` (4.0.547) does capture a WebGL canvas in headless swangle and blurs it. But it mounts the
  whole child tree `samples + 1` times, which means samples+1 WebGL contexts, each building the full world and post
  chain. Chrome keeps only about 16 live contexts, and crossfades double the count, so 16 samples is impossible. It
  also shifted our canvas colours (darker and more contrasty: the alpha/premultiply in the capture), and its samples
  cross hard cuts. It cost about 5.3× at 8 samples. It is good for plain DOM/SVG/2D layers, not our 3D scenes.
- `<CameraMotionBlur>` also mounts N copies (the same context problem), blends in 8-bit with `plus-lighter`, and
  samples only behind the frame (a trailing shift).
- `TransitionSeries.Transition motionBlur={{shutterAngle, samples}}` does not apply: the shorts crossfade with
  `layersAt()` opacity, not with TransitionSeries.

**Pitfalls:** whip pans also have the CSS `whipBlur` smear on top. Lower `whipBlur` if whips look over-smeared with
real blur. A discrete pose switch (sword key poses) inside the shutter shows as a soft double, which is correct
behaviour. Studio preview skips the blur (`disabledInPreview`) because each preview frame would render n times.
`@remotion/motion-blur` stays installed at the exact Remotion version (4.0.547) for DOM-layer use, but Berserk does not
import it.
