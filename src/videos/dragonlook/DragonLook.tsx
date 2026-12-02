// DragonLook: test composition = the Dragon short through the shared cinematic look (src/look). DragonShort is untouched.
//   npx remotion still src/index.ts DragonLook out.png --frame=2708 --gl=swangle --timeout=400000
//   --props='{"look":"off"}' renders the original DragonShort chain.
import React, { useEffect, useLayoutEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, continueRender, delayRender, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { World, loadKit } from "../dragon/world";
import { InkPass, noInkFallback } from "../dragon/ink";
import { Kit } from "../dragon/build";
import { SHOTS, layersAt, flashAt, whipAt, camAt } from "../dragon/story";
import { Q } from "../dragon/quality";
import { TONE, CHAR } from "../dragon/shade";
import { CARD_K } from "../dragon/cardshade";
import { DragonShort } from "../dragon/Dragon";
import { lookPreset, shotKey, KEYS, LookFX, cineDrift, twoToneFromKey, stickerOutline, setStickerFromPreset, type KeyLight } from "../../look";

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
  const [handle] = useState(() => delayRender("dragon kit", { timeoutInMilliseconds: 400000 }));
  useEffect(() => { loadKit().then((k) => { setKit(k); continueRender(handle); }); }, [handle]);
  return kit;
};

// ---- per-shot look: ONE warm motivated key per shot (camera-relative az/el), optional focus override -------------
type ShotLook = { key?: Partial<KeyLight>; focus?: [number, number, number]; drift?: boolean; glow?: number };
const BY_LIGHT: Record<string, ShotLook> = {
  day: { key: { ...KEYS.sunset, az: 62, el: 16 } },
  battle: { key: { ...KEYS.fire, az: 40, el: 14 } },
  homeN: { key: { ...KEYS.lamp, az: -70, el: 26 } },
  morning: { key: { ...KEYS.window, az: 70, el: 22 } },
  kitchen: { key: { ...KEYS.window, az: 70, el: 22 } },
  school: { key: { ...KEYS.window, az: 60, el: 30 } },
  golden: { key: { ...KEYS.sunset, az: 10, el: 8 } },
};
const SHOT_LOOK: Record<number, ShotLook> = {
  9: { key: { ...KEYS.lamp, az: -75, el: 24 }, glow: 0.8 },  // Lily on the stool, warm lamp from screen left
};

const dirCache = new Map<number, THREE.Vector3>();
/** world direction toward the key for a shot: frozen per shot from the mean camera forward (same as world.ts shotSun) */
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

const Inner: React.FC<{ id: number; kit: Kit }> = ({ id, kit }) => {
  const f = useCurrentFrame();
  const { camera, scene, gl } = useThree();
  const world = useMemo(() => new World(kit), [kit]);
  const q = Q(), L = lookPreset();
  const s = SHOTS[id - 1];
  const sl = { ...BY_LIGHT[s.light], ...(SHOT_LOOK[id] ?? {}) };
  const key = shotKey(L, sl.key);
  const kdir = shotKeyDir(id, key);
  (world as unknown as WorldPriv).sunCache.set(id, kdir);             // the world sun + painted crescents use OUR key
  const ink = useMemo(() => new InkPass(scene, camera as THREE.PerspectiveCamera, { color: L.outline.ink }), [scene, camera, L]);
  const fx = useMemo(() => new LookFX(L, { msaa: q.msaa, bloom: q.bloom, lens: q.lens }), [L, q]);
  useEffect(() => () => ink.dispose(), [ink]);
  const post = useMemo(() => fx.composer(q.ink ? <primitive object={ink} dispose={null} /> : null), [fx, ink, q]);
  const cam = camera as THREE.PerspectiveCamera;
  const renderH = gl.domElement.height || 1920 * q.dpr;
  const target = world.update(id, f, cam, scene, renderH).clone();
  noInkFallback(world.root);
  // lighting preset -> dragon two-tone uniforms (overrides lights.ts for this frame)
  const tt = twoToneFromKey(key), W = world as unknown as WorldPriv;
  TONE.uLitCol.value.set(...tt.lit); TONE.uShadeCol.value.set(...tt.shade); TONE.uShadeLift.value.set(...tt.lift);
  TONE.uBounce.value.set(tt.keyLinear[0] * 0.05, tt.keyLinear[1] * 0.03, tt.keyLinear[2] * 0.01);
  TONE.uTerm.value = 0.12; TONE.uSat.value = 1.0;
  CHAR.uCharTint.value.set(...tt.charTint); CHAR.uSideTint.value.set(...tt.sideTint); CHAR.uCharShade.value = 0.8;
  CHAR.uGrad.value = 0.08; CHAR.uBodyGrad.value = 0.25;
  CARD_K.uGain.value = 1.03 * 0.98;
  W.sun.color.set(key.color); W.hemi.color.set(key.fill);
  // sticker outlines on every character card
  world.root.traverse((o) => {
    const m = (o as THREE.Mesh).material as THREE.Material | undefined;
    if (m && !Array.isArray(m) && m.customProgramCacheKey().startsWith("card9")) stickerOutline(m);
  });
  setStickerFromPreset(L, renderH);
  // camera: slow push-in / drift on every shot
  const u = (f - s.a) / Math.max(1, s.b - s.a);
  const focus = sl.focus ? new THREE.Vector3(...sl.focus) : target;
  if (sl.drift !== false) cineDrift(cam, focus, u, { ...L.camera, seed: id * 1.7 });
  fx.update({ cam, focus, keyDir: kdir, frame: f, cInf: Math.max(camAt(id, f).dof, L.dof.cInf), glow: sl.glow });
  return (
    <>
      <primitive object={world.root} dispose={null} />
      {post}
      <Warmup />
    </>
  );
};

const ShotView: React.FC<{ id: number; kit: Kit; alpha: number }> = ({ id, kit, alpha }) => (
  <AbsoluteFill style={{ opacity: alpha }}>
    <ThreeCanvas width={1080} height={1920} dpr={Q().dpr} shadows gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }}
      camera={{ fov: 40, near: 0.05, far: 9000 }}>
      <Inner id={id} kit={kit} />
    </ThreeCanvas>
  </AbsoluteFill>
);

export const DragonLookShort: React.FC = () => {
  const f = useCurrentFrame();
  const kit = useKit();
  if (!lookPreset().enabled) return <DragonShort />;
  if (!kit) return null;
  const flash = flashAt(f), wh = whipAt(f), blur = wh.k > 0 ? Q().whipBlur * wh.k : 0;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <AbsoluteFill style={blur > 0.5 ? { filter: `blur(${blur.toFixed(1)}px)` } : undefined}>
        {layersAt(f).map((l, i) => <ShotView key={i ? "over" : "base"} id={l.id} kit={kit} alpha={l.alpha} />)}
      </AbsoluteFill>
      {flash.a > 0 && <AbsoluteFill style={{ background: flash.c, opacity: flash.a, mixBlendMode: "screen" }} />}
    </AbsoluteFill>
  );
};
