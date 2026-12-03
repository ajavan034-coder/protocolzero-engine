// CleanLookTest (1080x1920, 30 fps, 4 scenes x 60 frames): validation composition for the CLEAN look (src/look,
// 2026-12-03). Existing chars3d characters (SAMPLE presets, untouched) + existing Kenney world props in four palettes:
// each scene: a wide establishing shot (first 30 f) then the hero shot (last 30 f), a hard cut between (one subject per shot)
//   f   0- 59  snowDay   snowy yard: cabin, fence, cart, pines, distant mountains, falling snow      (hero: fatherCap)
//   f  60-119  forestDay forest path: pines, bushes, logs; the runner kicks up dust; sun motes      (hero: redBoyJacket)
//   f 120-179  sunsetDusk rocky slope at dusk: tent, campfire embers (bloom), falling pebbles        (hero: girlBob, low angle)
//   f 180-239  nightBlue stone labyrinth: lanterns (practicals bloom), light rain, fireflies        (hero: blondeBoyPJ, low)
// --props='{"look":"clean"}' (default) or '{"look":"cinematic"}' (the older chain on the same sets: toonified props +
// world outlines + KeyRig + LookFX) for before/after sheets. Two persistent canvases (base + over), <Warmup/> kept,
// gl.debug.checkShaderErrors = false, motion blur off.
import React, { useEffect, useLayoutEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import {
  lookPreset, LookFX, KeyRig, keyDir, toonify, hullOutline, setStickerFromPreset, cineDrift, camGuard, logCamGuard, gradientMap, withShadowFloor, setShadowFloor,
  cleanPreset, lookMode, CleanFX, palette, worldMat, pbrify, practical, ParticleField, DebrisBurst, frameSubject, applyFrame, cleanCanvasShadows,
  type ScenePalette, type PaletteName, type DetailKind, type FramePreset, type KeyLight,
} from "../../look";
import { Char3DPool, resolveDims, walkPath, setChars3DViewport, FATHER_CAP, RED_BOY_JACKET, GIRL_BOB, BLONDE_BOY_PJ, TALL_MONSTER, type CharSpec } from "../../chars3d";

const FPS = 30, SCENE_F = 60, XF = 8;
type SceneId = "snow" | "forest" | "dusk" | "night";
const SCENES: { id: SceneId; pal: PaletteName; a: number; b: number }[] = [
  { id: "snow", pal: "snowDay", a: 0, b: 60 }, { id: "forest", pal: "forestDay", a: 60, b: 120 },
  { id: "dusk", pal: "sunsetDusk", a: 120, b: 180 }, { id: "night", pal: "nightBlue", a: 180, b: 240 },
];
export const CLEAN_TEST_FRAMES = SCENES.length * SCENE_F;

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

// ---------------- kit (existing Kenney props in public/) ----------------
const TOWN = ["cart", "fence", "rock-large", "lantern", "wheel", "stall-red"];
const NATURE = ["tree_pineDefaultA", "tree_pineTallA_detailed", "tree_detailed", "tree_pineRoundC", "rock_largeA", "rock_largeC", "rock_largeE", "rock_tallA", "rock_tallE", "rock_smallA",
  "log", "log_large", "stump_old", "plant_bush", "plant_bushLarge", "grass_large", "mushroom_redGroup", "campfire_logs", "tent_detailedOpen", "fence_simple"];
type Kit = Record<string, THREE.Object3D>;
let kitP: Promise<Kit> | null = null;
const loadKit = () => {
  if (!kitP) {
    const ld = new GLTFLoader();
    const one = (n: string, p: string) => ld.loadAsync(staticFile(p)).then((g) => [n, g.scene] as const).catch(() => [n, null] as const);
    kitP = Promise.all([...TOWN.map((n) => one(n, `kenney/town/${n}.glb`)), ...NATURE.map((n) => one(n, `kenney/nature/${n}.glb`))])
      .then((l) => Object.fromEntries(l.filter((e) => e[1]).map(([n, s]) => [n, s!])) as Kit);
  }
  return kitP;
};
const boxes = new Map<THREE.Object3D, THREE.Box3>();
const rngOf = (seed: number) => { let s = seed % 2147483647 || 1; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; };

type Mode = "clean" | "cinematic";
type Recolor = Record<string, string>;
/** a world-material factory per mode: CLEAN = PBR + detail, cinematic = matte toon (what the older shorts use) */
const matFor = (mode: Mode) => {
  const cache = new Map<string, THREE.Material>();
  return (kind: DetailKind, color: string, o: { emissive?: string; ek?: number } = {}) => {
    const k = mode + kind + color + (o.emissive ?? "");
    let m = cache.get(k);
    if (!m) {
      if (mode === "clean") m = worldMat(kind, color);
      else m = withShadowFloor(new THREE.MeshToonMaterial({ color, gradientMap: gradientMap(3) }));
      if (o.emissive) { const s = m as THREE.MeshStandardMaterial; s.emissive.set(o.emissive); s.emissiveIntensity = o.ek ?? 3; }
      cache.set(k, m);
    }
    return m;
  };
};
/** clone a Kenney prop, recolour (cloned materials), scale to height h, convert for the mode */
function kitPlace(kit: Kit, mode: Mode, name: string, p: [number, number, number], h: number, yaw = 0, recolor: Recolor = {}, kinds?: Partial<Record<string, DetailKind>>) {
  const src = kit[name]; if (!src) return null;
  let box = boxes.get(src); if (!box) { box = new THREE.Box3().setFromObject(src); boxes.set(src, box); }
  const o = src.clone(true), s = h / Math.max(0.01, box.max.y - box.min.y);
  o.traverse((c) => {
    const me = c as THREE.Mesh; if (!me.isMesh) return;
    const recol = (m: THREE.Material) => { const col = recolor[m.name]; if (!col) return m; const n = m.clone(); n.name = m.name; (n as THREE.MeshStandardMaterial).color.set(col); return n; };
    me.material = Array.isArray(me.material) ? me.material.map(recol) : recol(me.material);
    me.castShadow = true; me.receiveShadow = true;
  });
  if (mode === "clean") pbrify(o, { byName: kinds });
  else { toonify(o); hullOutline(o, { width: 0.02 }); }
  const g = new THREE.Group(); o.position.y = -box.min.y * s; o.scale.setScalar(s); g.add(o);
  g.position.set(...p); g.rotation.y = yaw;
  return g;
}
const boxMesh = (m: THREE.Material, w: number, h: number, d: number, p: [number, number, number], ry = 0, rx = 0, rz = 0) => {
  const me = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); me.position.set(...p); me.rotation.set(rx, ry, rz); me.castShadow = true; me.receiveShadow = true; return me;
};
const ground = (m: THREE.Material, size = 240, y = 0) => { const me = new THREE.Mesh(new THREE.PlaneGeometry(size, size, 1, 1), m); me.rotation.x = -Math.PI / 2; me.position.y = y; me.receiveShadow = true; return me; };

type SetInfo = { root: THREE.Group; fields: ParticleField[]; debris: DebrisBurst[] };
function buildSets(kit: Kit, mode: Mode): Record<SceneId, SetInfo> {
  const M = matFor(mode);
  const add = (g: THREE.Group, o: THREE.Object3D | null) => { if (o) g.add(o); };
  const out = {} as Record<SceneId, SetInfo>;
  // ---------- snow day ----------
  {
    const g = new THREE.Group(), r = rngOf(11);
    g.add(ground(M("snow", "#f4f7fa")));
    // log cabin (left, behind the hero)
    const cab = new THREE.Group(); cab.position.set(-4.6, 0, -2.6); cab.rotation.y = 0.55; g.add(cab);
    cab.add(boxMesh(M("wood", "#8a5636"), 3.4, 2.3, 2.8, [0, 1.15, 0]));
    cab.add(boxMesh(M("wood", "#5e3a24"), 0.8, 1.6, 0.08, [0.6, 0.8, 1.42]));
    cab.add(boxMesh(M("plaster", "#ffd9a0", { emissive: "#ffb060", ek: 2.2 }), 0.7, 0.55, 0.06, [-0.8, 1.35, 1.43]));
    for (const s of [-1, 1]) {
      cab.add(boxMesh(M("wood", "#6a3e2a"), 3.9, 0.14, 1.85, [0, 2.75, s * 0.78], 0, s * 0.62));
      cab.add(boxMesh(M("snow", "#f6f8fb"), 3.95, 0.12, 1.8, [0, 2.86, s * 0.8], 0, s * 0.62));
    }
    for (let i = 0; i < 9; i++) add(g, kitPlace(kit, mode, "fence_simple", [-5.5 + i * 1.3, 0, -6.4], 0.75, 0, { wood: "#8a6040", woodDark: "#6a4630" }));
    add(g, kitPlace(kit, mode, "cart", [2.7, 0, -2.6], 1.05, -0.6));
    add(g, kitPlace(kit, mode, "wheel", [1.5, 0, -1.2], 0.62, 1.1));
    add(g, kitPlace(kit, mode, "rock-large", [4.2, 0, -6.5], 1.0, 0.4));
    for (let i = 0; i < 26; i++) {
      const x = (r() - 0.5) * 44, z = -11 - r() * 30;
      add(g, kitPlace(kit, mode, i % 3 ? "tree_pineDefaultA" : "tree_pineRoundC", [x, 0, z], 5 + r() * 4, r() * 6, { leafsDark: "#2d5a40", woodBarkDark: "#5a3a2a", leafs: "#2d5a40" }));
    }
    const mnt = (x: number, z: number, rr: number, h: number) => { const m = new THREE.Mesh(new THREE.ConeGeometry(rr, h, 48, 1), M("snow", "#f0f4f8")); m.position.set(x, h / 2 - 1, z); m.receiveShadow = true; g.add(m); };
    mnt(40, -190, 70, 46); mnt(-80, -240, 90, 40); mnt(-10, -300, 120, 70);
    const snow = new ParticleField({ kind: "snow", center: [0, 3, -1], box: [14, 7, 14], count: 1600, seed: 7 });
    g.add(snow.object);
    out.snow = { root: g, fields: [snow], debris: [] };
  }
  // ---------- forest day ----------
  {
    const g = new THREE.Group(), r = rngOf(23);
    g.add(ground(M("grass", "#5e9238")));
    const path = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 140), M("dirt", "#a8865e")); path.rotation.x = -Math.PI / 2; path.position.set(0, 0.006, -50); path.receiveShadow = true; g.add(path);
    const leaf = { leafsDark: "#2f6a36", woodBarkDark: "#6a4430", leafsGreen: "#4f9440", woodBark: "#7a4f33", _defaultMat: "#8a6a4a" };
    for (let i = 0; i < 70; i++) {
      const side = i % 2 ? 1 : -1, z = 6 - r() * 70, x = side * ((z > -16 ? 6.5 : 2.8) + r() * 18);
      const n = r() < 0.6 ? "tree_pineTallA_detailed" : r() < 0.5 ? "tree_pineDefaultA" : "tree_detailed";
      add(g, kitPlace(kit, mode, n, [x, 0, z], 6 + r() * 5, r() * 6, leaf));
    }
    for (let i = 0; i < 26; i++) { const side = i % 2 ? 1 : -1; add(g, kitPlace(kit, mode, i % 3 ? "plant_bush" : "plant_bushLarge", [side * (1.7 + r() * 5), 0, 4 - r() * 24], 0.45 + r() * 0.5, r() * 6, { grass: "#3f7f34" })); }
    for (let i = 0; i < 30; i++) { const side = i % 2 ? 1 : -1; add(g, kitPlace(kit, mode, "grass_large", [side * (1.5 + r() * 4), 0, 5 - r() * 20], 0.25 + r() * 0.2, r() * 6, { grass: "#4f8f3a" })); }
    add(g, kitPlace(kit, mode, "log_large", [-2.4, 0, -3.5], 0.5, 1.2, { woodBark: "#6a4430", woodInner: "#d8b890" }));
    add(g, kitPlace(kit, mode, "stump_old", [2.2, 0, -1.6], 0.45, 0.3, { woodBark: "#6a4430" }));
    add(g, kitPlace(kit, mode, "mushroom_redGroup", [1.9, 0, 0.4], 0.22, 0.3));
    add(g, kitPlace(kit, mode, "rock_largeC", [3.0, 0, -6], 0.7, 0.5, { dirt: "#8a8478", grass: "#5a8a3a" }, { dirt: "stone" }));
    const motes = new ParticleField({ kind: "motes", center: [0, 1.6, -2], box: [6, 3, 8], count: 220, seed: 5 });
    g.add(motes.object);
    out.forest = { root: g, fields: [motes], debris: [] };
  }
  // ---------- sunset dusk ----------
  {
    const g = new THREE.Group(), r = rngOf(37);
    g.add(ground(M("dirt", "#86644e")));
    // low-poly rock hills behind (faceted cones), the far ones fade into the dusk haze
    const hill = (x: number, z: number, rr: number, h: number, seg: number, ry: number) => { const m = new THREE.Mesh(new THREE.ConeGeometry(rr, h, seg, 1), M("rock", "#6e5a5a")); m.position.set(x, h / 2 - 0.3, z); m.rotation.y = ry; m.receiveShadow = true; m.castShadow = true; g.add(m); };
    hill(14, -30, 16, 11, 9, 0.3); hill(-18, -38, 20, 13, 8, 1.1); hill(4, -60, 30, 22, 10, 0.7); hill(-40, -80, 40, 26, 9, 0.2); hill(45, -90, 45, 30, 11, 1.7);
    const rock = { dirt: "#8a5a48", grass: "#6a5a3a", _defaultMat: "#8a7068" };
    for (let i = 0; i < 40; i++) {
      const x = (r() - 0.5) * 30, z = -2 - r() * 26; if (Math.abs(x) < 1.4 && z > -5) continue;
      const n = ["rock_largeA", "rock_largeC", "rock_largeE", "rock_tallA", "rock_smallA", "rock_tallE"][i % 6];
      add(g, kitPlace(kit, mode, n, [x, 0, z], 0.3 + r() * 1.3, r() * 6, rock, { dirt: "rock", grass: "dirt", _defaultMat: "rock" }));
    }
    add(g, kitPlace(kit, mode, "tent_detailedOpen", [-3.4, 0, -4.6], 1.5, 0.6, { colorRed: "#c8503a", wood: "#8a6040" }));
    add(g, kitPlace(kit, mode, "campfire_logs", [-1.7, 0, -2.4], 0.16, 0.2, { wood: "#7a4a30", woodDark: "#4a2a1a" }));
    const fire = practical("#ff8a3a", 7, { distance: 7, bulb: 0.025, bulbK: 5 }); fire.position.set(-1.7, 0.22, -2.4); g.add(fire);
    const embers = new ParticleField({ kind: "embers", origin: [-1.7, 0.15, -2.4], count: 80, seed: 9, spread: 0.14 });
    g.add(embers.object);
    const fall = new DebrisBurst({ origin: [2.4, 3.2, -2.2], t0: 0.1, count: 34, mode: "fall", dur: 1.6, dir: [-0.3, 0, 1], speed: 1.4, size: 0.09, color: "#7a5a4a", seed: 3 });
    g.add(fall.object);
    out.dusk = { root: g, fields: [embers], debris: [fall] };
  }
  // ---------- night labyrinth ----------
  {
    const g = new THREE.Group();
    g.add(ground(M("stone", "#5c5e6c")));
    const W = M("stone", "#7c7e90"), H = 3.4, T = 0.6;
    const wall = (x0: number, z0: number, x1: number, z1: number) => {
      const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, L = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(x1 - x0, z1 - z0);
      g.add(boxMesh(W, T, H, L + T, [cx, H / 2, cz], ry));
    };
    wall(-1.8, 5, -1.8, -4); wall(-1.8, -6.4, -1.8, -16); wall(1.8, 5, 1.8, -9); wall(1.8, -11.4, 1.8, -16);
    wall(-1.8, -4, -7, -4); wall(-1.8, -6.4, -7, -6.4); wall(1.8, -9, 7, -9); wall(1.8, -11.4, 7, -11.4); wall(-2.1, -16, 2.1, -16);
    for (let x = -30; x <= 30; x += 6) for (let z = -40; z <= -18; z += 6) if (Math.abs(x) > 3) g.add(boxMesh(W, H, T, 5.4, [x, H / 2, z], (x + z) % 12 === 0 ? Math.PI / 2 : 0));
    const lamps: [number, number, number][] = [[-1.45, 0, 1.6], [1.45, 0, -2.6], [-1.45, 0, -8.5], [1.45, 0, -13]];
    for (const p of lamps) {
      add(g, kitPlace(kit, mode, "lantern", p, 1.7, p[0] < 0 ? Math.PI / 2 : -Math.PI / 2));
      const l = practical("#ffb060", 5, { distance: 6.5, bulb: 0.07, bulbK: 8 }); l.position.set(p[0], 1.52, p[2]); g.add(l);
    }
    const flies = new ParticleField({ kind: "fireflies", center: [0, 1.6, -5], box: [3.4, 2.4, 12], count: 40, seed: 13 });
    const rain = new ParticleField({ kind: "rain", center: [0, 3, -2], box: [8, 7, 12], count: 1100, seed: 17, alpha: 0.5, size: 0.016, wind: [0.4, 0, 0] });
    const key = practical("#ffb060", 3.5, { distance: 5, bulb: 0 }); key.position.set(-1.0, 1.6, 1.6); g.add(key);
    g.add(flies.object, rain.object);
    out.night = { root: g, fields: [flies, rain], debris: [] };
  }
  return out;
}

// ---------------- per-scene hero + camera ----------------
type Hero = { key: string; spec: CharSpec; preset: FramePreset; az: number };
const HERO: Record<SceneId, Hero> = {
  snow: { key: "father", spec: FATHER_CAP, preset: "hero", az: 24 },
  forest: { key: "runner", spec: RED_BOY_JACKET, preset: "hero", az: 18 },
  dusk: { key: "girl", spec: GIRL_BOB, preset: "heroLow", az: 26 },
  night: { key: "boy", spec: BLONDE_BOY_PJ, preset: "heroLow", az: 12 },
};
const runPath = (t: number) => walkPath([[0, 0, -7], [0, 0, 3]], 2.2, t, resolveDims(RED_BOY_JACKET), "run");

function poseScene(id: SceneId, pool: Char3DPool, t: number, cam: THREE.Camera) {
  pool.begin();
  let base: [number, number, number] = [0, 0, 0], yaw = 0;
  if (id === "snow") {
    pool.get("father", FATHER_CAP).apply({ t, pose: "idle", expr: "happy", position: [0, 0, 0], yaw: 0.2, lookAt: cam.position.clone() });
    pool.get("girl", GIRL_BOB).apply({ t, pose: "wave", expr: "happy", position: [-1.2, 0, -5.4], yaw: 0.4 });
    yaw = 0.2;
  } else if (id === "forest") {
    const w = runPath(t + 0.6);
    pool.get("runner", RED_BOY_JACKET).apply({ t, pose: "run", poseOpts: { phase: w.phase }, expr: "grin", position: w.pos, yaw: w.yaw });
    base = w.pos; yaw = w.yaw;
  } else if (id === "dusk") {
    pool.get("girl", GIRL_BOB).apply({ t, pose: "point", expr: "surprised", position: [0, 0, 0], yaw: 0.25, lookAt: [2.4, 1.4, 0.6] });
    yaw = 0.0;
  } else {
    pool.get("boy", BLONDE_BOY_PJ).apply({ t, pose: "idle", expr: "worried", position: [0, 0, 0], yaw: 0, lookAt: [0.3, 1.4, -10] });
    pool.get("monster", TALL_MONSTER).apply({ t, pose: "creepWalk", poseOpts: { phase: t * 0.6 }, expr: "creep", position: [0.3, 0, -10.5 + t * 0.25], yaw: 0 });
  }
  pool.end();
  return { base, yaw };
}

const palOf = (id: SceneId): ScenePalette => palette(SCENES.find((s) => s.id === id)!.pal, cleanPreset().paletteOver);
/** cinematic key from the scene palette (for the before/after) */
const keyOf = (p: ScenePalette): Partial<KeyLight> => ({ color: p.sun.color, intensity: 1.5, az: p.sun.az, el: p.sun.el, fill: p.hemi.sky, fillK: 0.4, contrast: 0.5 });

const Inner: React.FC<{ kit: Kit; id: SceneId; f: number; active: boolean }> = ({ kit, id, f, active }) => {
  const { camera, scene, gl } = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  const mode: Mode = lookMode("clean") === "cinematic" ? "cinematic" : "clean";
  const C = cleanPreset(), L = lookPreset();
  const sets = useMemo(() => buildSets(kit, mode), [kit, mode]);
  const pool = useMemo(() => new Char3DPool(), []);
  const cfx = useMemo(() => (mode === "clean" ? new CleanFX(C, scene, cam) : null), [mode, C, scene, cam]);
  const lfx = useMemo(() => (mode === "cinematic" ? new LookFX(L, { msaa: 4, bloom: true, lens: true }) : null), [mode, L]);
  const krig = useMemo(() => new KeyRig(4096), []);
  const post = useMemo(() => (cfx ? cfx.composer() : lfx!.composer(null)), [cfx, lfx]);
  const root = useMemo(() => { const g = new THREE.Group(); for (const s of Object.values(sets)) g.add(s.root); g.add(pool.root); return g; }, [sets, pool]);
  useEffect(() => () => pool.dispose(), [pool]);
  if (!active) return null;
  const sc = SCENES.find((s) => s.id === id)!, t = (f - sc.a) / FPS, half = f - sc.a < SCENE_F / 2 ? 0 : 1, u = ((f - sc.a) % (SCENE_F / 2)) / (SCENE_F / 2);
  for (const [k, s] of Object.entries(sets)) s.root.visible = k === id;
  const pal = palOf(id), H = HERO[id], dims = resolveDims(H.spec);
  setStickerFromPreset(L, gl.domElement.height || 1920); setChars3DViewport(1080, 1920);
  // pose first at a provisional camera (lookAt targets use it), then frame the hero and re-pose
  let ph = poseScene(id, pool, t, cam);
  const fr = frameSubject({ base: ph.base, height: dims.total, yaw: ph.yaw, headH: dims.hh }, half === 0 ? "wide" : H.preset, { az: half === 0 ? H.az + 14 : H.az });
  applyFrame(cam, fr); cam.near = 0.05; cam.far = 4000; cam.updateProjectionMatrix();
  const baseCam = cam.clone();
  ph = poseScene(id, pool, t, cam);
  cineDrift(cam, fr.look, u, { push: 0.05, sway: 0.02, bob: 0.008, roll: 0.002, seed: sc.a * 0.13 + 1 + half });
  root.updateMatrixWorld(true); // first-frame raycasts (camGuard) need world matrices before the first render
  const rig = pool.usedRigs()[0], head = rig.headWorld(new THREE.Vector3());
  logCamGuard("clean#" + id, f, camGuard(cam, { subjects: pool.camSubjects(), main: head, occluders: [sets[id].root] })); // ALWAYS last camera step
  for (const fl of sets[id].fields) fl.update(t);
  for (const d of sets[id].debris) d.update(t);
  const focus = new THREE.Vector3(ph.base[0], ph.base[1] + dims.total * 0.5, ph.base[2]);
  if (cfx) {
    const sun = cfx.stage(gl, scene, cam, pal, focus, { dirCam: baseCam, radius: id === "forest" ? 9 : 8, t });
    cfx.update({ cam, pal, sunDir: sun, frame: f, focus: head });
  } else if (lfx) {
    const key = { ...L.key, ...keyOf(pal) } as KeyLight;
    scene.environment = null; scene.background = new THREE.Color(pal.sky.mid); scene.fog = new THREE.Fog(pal.fog.color, 18, 140);
    krig.update(baseCam, key, focus, 40, 9);
    setShadowFloor(key.fill, 0.24);
    lfx.update({ cam, focus: head, keyDir: keyDir(baseCam, key), frame: f, cInf: L.dof.cInf * 0.6 });
  }
  return (<>
    {cfx ? <primitive object={cfx.stageRoot} dispose={null} /> : <primitive object={krig.group} dispose={null} />}
    <primitive object={root} dispose={null} />
    {post}
    <Warmup />
  </>);
};

const View: React.FC<{ kit: Kit; id: SceneId; f: number; alpha: number; active: boolean }> = ({ kit, id, f, alpha, active }) => {
  const mode = lookMode("clean") === "cinematic" ? "cinematic" : "clean";
  return (
    <AbsoluteFill style={{ opacity: alpha }}>
      <ThreeCanvas width={1080} height={1920} shadows={mode === "clean" ? cleanCanvasShadows(cleanPreset().shadows.kind) : true}
        gl={{ antialias: false, stencil: false, powerPreference: "high-performance" }} camera={{ fov: 38, near: 0.05, far: 4000 }}
        onCreated={({ gl }) => { gl.debug.checkShaderErrors = false; }}>
        <Inner kit={kit} id={id} f={f} active={active} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

export const CleanLookTest: React.FC = () => {
  const f = useCurrentFrame();
  const [kit, setKit] = useState<Kit | null>(null);
  const [h] = useState(() => delayRender("clean kit", { timeoutInMilliseconds: 400000 }));
  useEffect(() => { loadKit().then((k) => { setKit(k); continueRender(h); }); }, [h]);
  if (!kit) return null;
  const i = Math.min(SCENES.length - 1, Math.floor(f / SCENE_F)), cur = SCENES[i], next = SCENES[i + 1];
  const xf = next && f >= cur.b - XF ? (f - (cur.b - XF)) / XF : 0;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {/* both canvases stay mounted for the whole video (ANGLE context-leak rule); the over canvas idles at alpha 0 */}
      <View key="base" kit={kit} id={cur.id} f={f} alpha={1} active />
      <View key="over" kit={kit} id={next?.id ?? cur.id} f={next ? Math.max(next.a, f) : f} alpha={xf} active={xf > 0} />
    </AbsoluteFill>
  );
};
