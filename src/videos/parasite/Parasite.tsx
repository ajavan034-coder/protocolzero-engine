// "Parasite" («ضعیف‌ترین انگل»): Persian narration, original TRUE 3D bean-head characters (src/chars3d, first real use),
// gooey glowing blob parasites and a giant rainbow blob monster (parasites.ts) in the 3D toon town (world.ts), posed per
// frame from story.ts / cast.ts, through the shared CINEMATIC look (src/look, default ON; --props='{"look":"off"}' renders
// the plain chain). Motion blur OFF. <Warmup/> kept (composer warm-up fix).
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
import { lookPreset, shotKey, KEYS, LookFX, cineDrift, twoToneFromKey, setStickerFromPreset, type KeyLight } from "../../look";

export const PARASITE_FRAMES = TOTAL;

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
  const [handle] = useState(() => delayRender("parasite kit", { timeoutInMilliseconds: 400000 }));
  useEffect(() => { loadKit().then((k) => { setKit(k); continueRender(handle); }); }, [handle]);
  return kit;
};

// ---- per-shot look: ONE motivated key per shot (camera-relative az/el), keyed by shot id ----
type ShotLook = { key?: Partial<KeyLight>; drift?: boolean; glow?: number; gain?: number };
const SUN: Partial<KeyLight> = { color: "#ffd49a", intensity: 1.55, az: 60, el: 34, fill: "#4a86a8", fillK: 0.42, contrast: 0.45 };
const MOONK: Partial<KeyLight> = { color: "#a8c4ff", intensity: 1.2, az: -40, el: 30, fill: "#16244a", fillK: 0.34, contrast: 0.65 };
const REDK: Partial<KeyLight> = { color: "#ff6a58", intensity: 1.25, az: -30, el: 30, fill: "#2a1640", fillK: 0.42, contrast: 0.6 };
const REDIN: Partial<KeyLight> = { color: "#ff5a4a", intensity: 1.1, az: 20, el: 24, fill: "#24143a", fillK: 0.4, contrast: 0.6 };
const SHOT_LOOK: Record<number, ShotLook> = {
  1: { key: { ...SUN, az: 145, el: 38 } }, 2: { key: { ...SUN, az: 135, el: 30 } }, 3: { key: { ...SUN, az: 140, el: 30 } }, 4: { key: { ...SUN, az: 130, el: 36 } },
  5: { key: { ...SUN, az: 155, el: 34 } }, 6: { key: { ...SUN, az: 125, el: 36 } }, 7: { key: { ...SUN, az: 105, el: 30 }, glow: 0.9 }, 8: { key: { ...SUN, az: 145, el: 40 } },
  9: { key: { ...SUN, az: 140, el: 32 } }, 10: { key: { ...SUN, az: 145, el: 34 } }, 11: { key: { ...KEYS.window, az: 160, el: 26 }, drift: false },
  12: { key: { ...MOONK, az: 20, el: 26 }, glow: 0.8, gain: 0.95 }, 13: { key: { ...REDK, az: 100, el: 20 }, glow: 1.1 }, 14: { key: { ...REDK, az: 120, el: 30 }, glow: 0.7 },
  15: { key: { ...KEYS.lamp, az: 150, el: 40 } }, 16: { key: { ...SUN, az: 155, el: 22, color: "#ffe2b8" } }, 17: { key: { ...REDIN, az: 150, el: 22 }, glow: 0.8 },
  18: { key: { ...REDK, az: 30, el: 16 }, glow: 1.1 }, 19: { key: { ...REDK, az: 140, el: 40 }, glow: 0.7 }, 20: { key: { ...REDK, az: 150, el: 30 }, glow: 1.0 },
  21: { key: { ...REDK, az: 120, el: 30 }, glow: 1.0 }, 22: { key: { ...REDK, az: 130, el: 30 }, glow: 0.9 }, 23: { key: { ...REDK, az: 110, el: 40 }, glow: 0.9 },
  24: { key: { ...REDK, az: 140, el: 26 }, glow: 0.9 }, 25: { key: { ...REDK, az: 120, el: 30 }, glow: 1.0 }, 26: { key: { ...REDK, az: 120, el: 30 }, glow: 0.9 },
  27: { key: { ...REDK, az: 120, el: 30 }, glow: 0.8 }, 28: { key: { ...REDK, az: 130, el: 30 }, glow: 0.9 }, 29: { key: { ...REDK, az: 120, el: 30 }, glow: 1.0 },
  30: { key: { ...REDK, az: 140, el: 30, color: "#ffb0c0" }, glow: 1.0 },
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
  Wp.sun.color.set(key.color); Wp.hemi.color.set(key.fill);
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

export const ParasiteShort: React.FC = () => {
  const f = useCurrentFrame();
  const kit = useKit();
  if (!kit) return null;
  const flash = flashAt(f), layers = layersAt(f);
  void FPS;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {layers.map((l, i) => <ShotView key={i ? "over" : "base"} id={l.id} kit={kit} alpha={l.alpha} />)}
      {flash.a > 0 && <AbsoluteFill style={{ background: flash.c, opacity: flash.a, mixBlendMode: "screen" }} />}
    </AbsoluteFill>
  );
};
