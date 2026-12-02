// "Bear" «خرس گمشده» (Persian narration, 9:16 1080x1920): street, park, sea, market, school, stairwell; true 3D chars (src/chars3d), cinematic look (src/look, default ON;
// --props='{"look":"off"}' = plain chain). Motion blur OFF. <Warmup/> kept (composer warm-up fix).
import React, { useEffect, useLayoutEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, continueRender, delayRender, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { World, loadKit } from "./world";
import { InkPass, noInkFallback } from "./ink";
import { LensBlur } from "./lensblur";
import { GradeEffect, GRADES, gradeFor } from "./grade";
import { Kit } from "./build";
import { TOTAL, SHOTS, layersAt, flashAt, blackAt, camAt, FPS } from "./story";
import { Q } from "./quality";
import { TONE, CHAR } from "./shade";
import { lookPreset, shotKey, KEYS, LookFX, cineDrift, twoToneFromKey, setStickerFromPreset, camGuard, logCamGuard, setShadowFloor, type KeyLight, type CamGuardOpts } from "../../look";
import { setChars3DViewport } from "../../chars3d";

export const BEAR_FRAMES = TOTAL;

/** EffectComposer draws nothing on its first advance: hold every first frame for three warm-up advances (Hark fix) */
const Warmup: React.FC = () => {
  const { advance } = useThree();
  useLayoutEffect(() => {
    const h = delayRender("composer warm-up");
    let n = 0;
    const step = () => { advance(performance.now()); if (++n < 3) requestAnimationFrame(step); else continueRender(h); };
    requestAnimationFrame(step);
  }, [advance]);
  return null;
};
const useKit = () => {
  const [kit, setKit] = useState<Kit | null>(null);
  const [handle] = useState(() => delayRender("bear kit", { timeoutInMilliseconds: 400000 }));
  useEffect(() => { loadKit().then((k) => { setKit(k); continueRender(handle); }); }, [handle]);
  return kit;
};

// ---- per-shot look: ONE motivated key per shot (camera-relative az/el), keyed by shot id ----
type ShotLook = { key?: Partial<KeyLight>; drift?: boolean; glow?: number; gain?: number };
const DAYK: Partial<KeyLight> = { color: "#fff0dc", intensity: 1.5, az: 140, el: 38, fill: "#6a90b0", fillK: 0.5, contrast: 0.38 };
const SUNK: Partial<KeyLight> = { color: "#fff4e0", intensity: 1.6, az: 145, el: 46, fill: "#6aa0c8", fillK: 0.5, contrast: 0.36 };
const RAINK: Partial<KeyLight> = { color: "#c8d4e4", intensity: 1.05, az: 150, el: 40, fill: "#5a6a80", fillK: 0.62, contrast: 0.3 };
const GOLDK: Partial<KeyLight> = { color: "#ffb070", intensity: 1.55, az: 130, el: 18, fill: "#5a6aa8", fillK: 0.5, contrast: 0.45 };
const ROOMK: Partial<KeyLight> = { ...KEYS.window, intensity: 1.45, az: 135, el: 32, fillK: 0.5, contrast: 0.42 };
const STAIRK: Partial<KeyLight> = { color: "#e8eaf0", intensity: 1.3, az: 150, el: 50, fill: "#6a7890", fillK: 0.55, contrast: 0.4 };
const WARMK: Partial<KeyLight> = { ...KEYS.lamp, intensity: 1.45, az: 150, el: 30, fillK: 0.52, contrast: 0.42 };
const keyFor = (id: number): ShotLook => {
  const s = SHOTS[id - 1];
  if (s.sky === "rain") return { key: RAINK, drift: false, glow: 0.3 };
  if (s.light === "golden") return { key: GOLDK, drift: false, glow: 1.0 };
  if (s.sky === "sunny") return { key: SUNK, drift: false, glow: 0.8 };
  if (s.loc === "school") return { key: ROOMK, drift: false, glow: 0.6 };
  if (s.light === "kitchen") return { key: STAIRK, drift: false, glow: 0.4 };
  if (s.light === "homeN") return { key: WARMK, drift: false, glow: 0.6 };
  return { key: DAYK, drift: false, glow: 0.8 };
};
const SHOT_LOOK: Record<number, ShotLook> = Object.fromEntries(SHOTS.map((s) => [s.id, keyFor(s.id)]));
const dirCache = new Map<number, THREE.Vector3>();
const shotKeyDir = (id: number, k: KeyLight) => {
  let v = dirCache.get(id); if (v) return v;
  const s = SHOTS[id - 1]; let fx = 0, fz = 0;
  for (let f = s.a; f < s.b; f += 3) { const c = camAt(id, f), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1; fx += x / n; fz += z / n; }
  const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
  const az = THREE.MathUtils.degToRad(k.az), el = THREE.MathUtils.degToRad(k.el);
  const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az);
  v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
  dirCache.set(id, v); return v;
};
/** camera guard per shot (look/camguard.ts; default ON): e.g. { 7: { ecu: true } } for a deliberate extreme close-up,
 *  { 3: { enabled: false } } to opt a shot out. Global opt-out: --props='{"camGuard":false}'. */
const GUARD: Record<number, Partial<CamGuardOpts>> = {};
const guard = (world: World, cam: THREE.PerspectiveCamera, id: number, f: number, main: THREE.Vector3) =>
  logCamGuard("bear#" + id, f, camGuard(cam, { subjects: world.camSubjects(), main, occluders: world.occluders(), ...GUARD[id] }));
type WorldPriv = { sun: THREE.DirectionalLight; hemi: THREE.HemisphereLight; sunCache: Map<number, THREE.Vector3> };

/** cinematic chain (default) */
const InnerLook: React.FC<{ id: number; kit: Kit; active: boolean }> = ({ id, kit, active }) => {
  const f = useCurrentFrame();
  const { camera, scene, gl } = useThree();
  const world = useMemo(() => new World(kit), [kit]);
  const q = Q(), L = lookPreset();
  const s = SHOTS[id - 1], sl = SHOT_LOOK[id] ?? {};
  const key = shotKey(L, sl.key), kdir = shotKeyDir(id, key);
  (world as unknown as WorldPriv).sunCache.set(id, kdir);
  const ink = useMemo(() => new InkPass(scene, camera as THREE.PerspectiveCamera, { color: L.outline.ink, widthNear: 5.1 * 1.45, widthFar: 3.3 * 1.45 }), [scene, camera, L]);
  const fx = useMemo(() => new LookFX(L, { msaa: q.msaa, bloom: q.bloom, lens: q.lens }), [L, q]);
  useEffect(() => () => ink.dispose(), [ink]);
  const post = useMemo(() => fx.composer(q.ink ? <primitive object={ink} dispose={null} /> : null), [fx, ink, q]);
  if (!active) return null; // idle overlay canvas: keep the GL context + world alive, draw nothing
  const cam = camera as THREE.PerspectiveCamera;
  const renderH = gl.domElement.height || 1920 * q.dpr;
  const target = world.update(id, f, cam, scene, renderH).clone();
  noInkFallback(world.root);
  const tt = twoToneFromKey(key), Wp = world as unknown as WorldPriv;
  TONE.uLitCol.value.set(...tt.lit); TONE.uShadeCol.value.set(...tt.shade); TONE.uShadeLift.value.set(...tt.lift);
  TONE.uBounce.value.set(tt.keyLinear[0] * 0.05, tt.keyLinear[1] * 0.03, tt.keyLinear[2] * 0.01);
  TONE.uTerm.value = 0.12; TONE.uSat.value = 1.0;
  CHAR.uCharTint.value.set(...tt.charTint); CHAR.uSideTint.value.set(...tt.sideTint); CHAR.uCharShade.value = 0.8;
  CHAR.uGrad.value = 0.08; CHAR.uBodyGrad.value = 0.25;
  Wp.sun.color.set(key.color); Wp.hemi.color.set(key.fill);
  setStickerFromPreset(L, renderH); setChars3DViewport(1080, 1920);
  const u = (f - s.a) / Math.max(1, s.b - s.a);
  if (sl.drift !== false) cineDrift(cam, target, u, { ...L.camera, seed: id * 1.7 });
  guard(world, cam, id, f, target); // after every camera move: no faces filling the frame, no walls, main head in frame
  setShadowFloor(key.fill, 0.28);   // shadowed character faces read as albedo x tinted fill, never black
  fx.update({ cam, focus: target, keyDir: kdir, frame: f, cInf: camAt(id, f).dof, glow: sl.glow });
  fx.lens.band = 0.3; // wide in-focus band around the main character's head: faces stay sharp
  return (<><primitive object={world.root} dispose={null} />{post}<Warmup /></>);
};
/** plain chain (look off) */
const InnerPlain: React.FC<{ id: number; kit: Kit; active: boolean }> = ({ id, kit, active }) => {
  const f = useCurrentFrame();
  const { camera, scene, gl } = useThree();
  const world = useMemo(() => new World(kit), [kit]);
  const q = Q();
  const fx = useMemo(() => ({
    ink: new InkPass(scene, camera as THREE.PerspectiveCamera), lens: new LensBlur({ maxCoC: 26, nearScale: 1.2 }),
    bloom: new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: q.bloomIntensity, luminanceThreshold: 0.95, luminanceSmoothing: 0.25, mipmapBlur: true, levels: 7, radius: 0.7 }),
    tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }), grade: new GradeEffect(GRADES.day, 1),
  }), [camera, scene, q.bloomIntensity]);
  useEffect(() => () => fx.ink.dispose(), [fx]);
  const post = useMemo(() => (
    <EffectComposer multisampling={q.msaa}>
      {q.ink ? <primitive object={fx.ink} dispose={null} /> : null}
      {q.lens ? <primitive object={fx.lens.pre} dispose={null} /> : null}
      {q.lens ? <primitive object={fx.lens.main} dispose={null} /> : null}
      {q.bloom ? <primitive object={fx.bloom} dispose={null} /> : null}
      <primitive object={fx.tone} dispose={null} />
      {q.grade ? <primitive object={fx.grade} dispose={null} /> : null}
    </EffectComposer>), [fx, q]);
  if (!active) return null;
  const cam = camera as THREE.PerspectiveCamera;
  const renderH = gl.domElement.height || 1920 * q.dpr;
  const target = world.update(id, f, cam, scene, renderH);
  noInkFallback(world.root);
  guard(world, cam, id, f, target); setShadowFloor("#6a7890", 0.24);
  const fwd = new THREE.Vector3(); cam.getWorldDirection(fwd);
  fx.lens.focus = Math.max(0.2, target.clone().sub(cam.position).dot(fwd)); fx.lens.cInf = camAt(id, f).dof;
  gradeFor(fx.grade, SHOTS[id - 1].light === "golden" ? "golden" : "day");
  return (<><primitive object={world.root} dispose={null} />{post}<Warmup /></>);
};

const ShotView: React.FC<{ id: number; kit: Kit; alpha: number; active: boolean }> = ({ id, kit, alpha, active }) => (
  <AbsoluteFill style={{ opacity: alpha, filter: "none" }}>
    <ThreeCanvas width={1080} height={1920} dpr={Q().dpr} shadows gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }}
      camera={{ fov: 40, near: 0.05, far: 9000 }}
      onCreated={({ gl }) => { gl.debug.checkShaderErrors = false; }}>
      {lookPreset().enabled ? <InnerLook id={id} kit={kit} active={active} /> : <InnerPlain id={id} kit={kit} active={active} />}
    </ThreeCanvas>
  </AbsoluteFill>
);

export const BearShort: React.FC = () => {
  const f = useCurrentFrame();
  const kit = useKit();
  if (!kit) return null;
  const flash = flashAt(f), layers = layersAt(f);
  void FPS;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {/* Both canvases stay mounted for the whole video: unmounting a canvas leaks its WebGL context on ANGLE
          (WEBGL_lose_context unsupported), and after a few crossfades the GPU runs out -> black final scenes. */}
      <ShotView key="base" id={layers[0].id} kit={kit} alpha={1} active />
      <ShotView key="over" id={layers[1]?.id ?? layers[0].id} kit={kit} alpha={layers[1]?.alpha ?? 0} active={!!layers[1]} />
      {flash.a > 0 && <AbsoluteFill style={{ background: flash.c, opacity: flash.a, mixBlendMode: "screen" }} />}
      {/* black dips (the cut into the stairwell) are this overlay (the canvases stay mounted and drawing underneath) */}
      <AbsoluteFill style={{ background: "#000", opacity: blackAt(f) }} />
    </AbsoluteFill>
  );
};
