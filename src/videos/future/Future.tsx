// "Future" (آینده): Persian narration, original story treatment + original bean-head characters, flat cards in a 3D toon
// world (world.ts) posed per frame from story.ts, through the shared CINEMATIC look (src/look, default ON;
// --props='{"look":"off"}' renders the plain chain). Motion blur OFF. <Warmup/> kept (composer warm-up fix).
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
import { TOTAL, SHOTS, layersAt, flashAt, camAt, FPS } from "./story";
import { Q } from "./quality";
import { TONE, CHAR } from "./shade";
import { CARD_K } from "./cardshade";
import { lookPreset, shotKey, KEYS, LookFX, cineDrift, twoToneFromKey, stickerOutline, setStickerFromPreset, type KeyLight } from "../../look";

export const FUTURE_FRAMES = TOTAL;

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
  const [handle] = useState(() => delayRender("future kit", { timeoutInMilliseconds: 400000 }));
  useEffect(() => { loadKit().then((k) => { setKit(k); continueRender(handle); }); }, [handle]);
  return kit;
};

// ---- per-shot look: ONE motivated key per shot (camera-relative az/el) ----
type ShotLook = { key?: Partial<KeyLight>; drift?: boolean; glow?: number; gain?: number };
const SUN: Partial<KeyLight> = { color: "#ffd49a", intensity: 1.55, az: 60, el: 34, fill: "#4a86a8", fillK: 0.42, contrast: 0.45 };
const COLD: Partial<KeyLight> = { color: "#8fc8ff", intensity: 1.25, az: 0, el: 22, fill: "#16304e", fillK: 0.3, contrast: 0.7 };
const HOLO_K: Partial<KeyLight> = { color: "#9adcff", intensity: 1.15, az: 10, el: 28, fill: "#1a3452", fillK: 0.34, contrast: 0.62 };
const SHOT_LOOK: Record<number, ShotLook> = {
  1: { key: { ...SUN, az: 55, el: 30 } },
  2: { key: { ...KEYS.lamp, az: 40, el: 22 }, glow: 0.7, gain: 0.95 },
  3: { key: { ...SUN, az: 70, el: 36 } },
  4: { key: { ...KEYS.window, az: 65, el: 26 } },
  5: { key: { ...SUN, az: 40, el: 40 } },
  6: { key: { ...SUN, az: 30, el: 30 }, glow: 0.6 },
  7: { key: COLD, glow: 0.5, gain: 0.85 },
  8: { key: HOLO_K, glow: 0.9, gain: 0.9 },
  9: { key: { ...SUN, az: 75, el: 34 } },
  10: { key: { ...KEYS.lamp, az: 35, el: 45 }, glow: 0.6, gain: 0.95 },
  11: { key: { ...KEYS.lamp, az: 15, el: 18, intensity: 1.25 }, glow: 0.8, gain: 0.85 },
  12: { key: { ...KEYS.neon, az: -70, el: 16 }, glow: 0.7, gain: 0.95 },
  13: { key: { ...SUN, az: 55, el: 30 } },
  14: { key: { ...COLD, az: 0, el: 18 }, glow: 1.0, gain: 0.85 },
  15: { key: { ...COLD, az: 150, el: 12, intensity: 1.35 }, glow: 0.3, gain: 0.9 },
  16: { key: { ...SUN, az: 50, el: 32 } },
  17: { key: { ...SUN, az: 50, el: 32 } },
  18: { key: { ...KEYS.sunset, az: 40, el: 14 } },
  19: { key: { ...KEYS.sunset, az: 25, el: 9 } },
  20: { key: { ...KEYS.sunset, az: 35, el: 10 } },
};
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
type WorldPriv = { sun: THREE.DirectionalLight; hemi: THREE.HemisphereLight; sunCache: Map<number, THREE.Vector3> };

/** cinematic chain (default) */
const InnerLook: React.FC<{ id: number; kit: Kit }> = ({ id, kit }) => {
  const f = useCurrentFrame();
  const { camera, scene, gl } = useThree();
  const world = useMemo(() => new World(kit), [kit]);
  const q = Q(), L = lookPreset();
  const s = SHOTS[id - 1], sl = SHOT_LOOK[id] ?? {};
  const key = shotKey(L, sl.key), kdir = shotKeyDir(id, key);
  (world as unknown as WorldPriv).sunCache.set(id, kdir);
  const ink = useMemo(() => new InkPass(scene, camera as THREE.PerspectiveCamera, { color: L.outline.ink }), [scene, camera, L]);
  const fx = useMemo(() => new LookFX(L, { msaa: q.msaa, bloom: q.bloom, lens: q.lens }), [L, q]);
  useEffect(() => () => ink.dispose(), [ink]);
  const post = useMemo(() => fx.composer(q.ink ? <primitive object={ink} dispose={null} /> : null), [fx, ink, q]);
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
  CARD_K.uGain.value = 1.03 * 0.98 * (sl.gain ?? 1);
  Wp.sun.color.set(key.color); Wp.hemi.color.set(key.fill);
  world.root.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (m && !Array.isArray(m) && m.customProgramCacheKey().startsWith("card9")) stickerOutline(m); });
  setStickerFromPreset(L, renderH);
  const u = (f - s.a) / Math.max(1, s.b - s.a);
  if (sl.drift !== false) cineDrift(cam, target, u, { ...L.camera, seed: id * 1.7 });
  fx.update({ cam, focus: target, keyDir: kdir, frame: f, cInf: camAt(id, f).dof > 0 ? Math.max(camAt(id, f).dof, L.dof.cInf * 0.8) : 0, glow: sl.glow });
  return (<><primitive object={world.root} dispose={null} />{post}<Warmup /></>);
};
/** plain chain (look off) */
const InnerPlain: React.FC<{ id: number; kit: Kit }> = ({ id, kit }) => {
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
  const cam = camera as THREE.PerspectiveCamera;
  const renderH = gl.domElement.height || 1920 * q.dpr;
  const target = world.update(id, f, cam, scene, renderH);
  noInkFallback(world.root);
  const fwd = new THREE.Vector3(); cam.getWorldDirection(fwd);
  fx.lens.focus = Math.max(0.2, target.clone().sub(cam.position).dot(fwd)); fx.lens.cInf = camAt(id, f).dof;
  gradeFor(fx.grade, SHOTS[id - 1].light === "golden" ? "golden" : "day");
  return (<><primitive object={world.root} dispose={null} />{post}<Warmup /></>);
};

const ShotView: React.FC<{ id: number; kit: Kit; alpha: number }> = ({ id, kit, alpha }) => (
  <AbsoluteFill style={{ opacity: alpha }}>
    <ThreeCanvas width={1080} height={1920} dpr={Q().dpr} shadows gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }}
      camera={{ fov: 40, near: 0.05, far: 9000 }}>
      {lookPreset().enabled ? <InnerLook id={id} kit={kit} /> : <InnerPlain id={id} kit={kit} />}
    </ThreeCanvas>
  </AbsoluteFill>
);

/** the vision overlay (scene 7): cold blue tint, scanlines, a glowing frame edge */
const Vision: React.FC<{ a: number; f: number }> = ({ a, f }) => (
  <AbsoluteFill style={{ opacity: a, pointerEvents: "none" }}>
    <AbsoluteFill style={{ background: "rgba(40,120,255,0.16)", mixBlendMode: "screen" }} />
    <AbsoluteFill style={{ backgroundImage: "repeating-linear-gradient(0deg, rgba(0,10,30,0.22) 0px, rgba(0,10,30,0.22) 3px, rgba(0,0,0,0) 3px, rgba(0,0,0,0) 8px)", backgroundPositionY: `${(f * 2) % 8}px` }} />
    <AbsoluteFill style={{ boxShadow: "inset 0 0 60px 18px rgba(70,190,255,0.75), inset 0 0 220px 60px rgba(10,40,110,0.85)", border: "6px solid rgba(120,215,255,0.85)", borderRadius: 36, margin: 22 }} />
  </AbsoluteFill>
);

export const FutureShort: React.FC = () => {
  const f = useCurrentFrame();
  const kit = useKit();
  if (!kit) return null;
  const flash = flashAt(f), layers = layersAt(f);
  const s7 = SHOTS[6], va = f >= s7.a - 5 && f < s7.b + 5 ? Math.min(1, (f - (s7.a - 5)) / 10, (s7.b + 5 - f) / 10) : 0;
  void FPS;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {layers.map((l, i) => <ShotView key={i ? "over" : "base"} id={l.id} kit={kit} alpha={l.alpha} />)}
      {va > 0 && <Vision a={va} f={f} />}
      {flash.a > 0 && <AbsoluteFill style={{ background: flash.c, opacity: flash.a, mixBlendMode: "screen" }} />}
    </AbsoluteFill>
  );
};
