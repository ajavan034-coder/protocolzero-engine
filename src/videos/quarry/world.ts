// The Quarry short's world: three places built once (each its own group, shown only in its shots):
//   town   — Mill Street at night: gabled houses with lit windows (per-window on/off), streetlights (bulb, glow, light
//            cone, pool on the road), lantern strings, the family's house with real window openings and lit rooms,
//            a dark backyard, a mailbox, the fence and the terraced quarry pit at the end of the street.
//   school — a corridor with lockers, ceiling panels and bright end windows.
//   home   — the hallway with the front door (9:55 on the clock) and the morning kitchen.
// update(id, f, camera) poses everything for shot `id` at frame f (pure function of id + f).
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { staticFile } from "remotion";
import { Batch, boxGeo, V, lam, Kit, prop, setSight, house, quad, tri } from "./build";
import { ctex, stoneHD, cobbleHD, grassHD, rep, planksHD } from "./paint";
import { LIGHTS, LOOK } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { CARD_K } from "./cardshade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage, WIDE } from "./cast";
import { Particles, Glows, Glow, Pt, stars } from "./fx3d";
import { Q } from "./quality";
import { FPS, SHOTS, camAt, V3, Sky, Loc, LAMPS, LAST_LAMP, FENCE_Z, RIM_Z, PIT_Y, HOME, MAILBOX, YARD, SCHOOL, HALL, KITCH, lampsAt, windowsAt, lanternsAt, W } from "./story";

// ---------------- assets (CC0 Kenney kits) ----------------
const TOWN_KIT = ["rock-large", "rock-wide", "rock-small", "fence", "fence-broken", "cart", "stall-red", "stall-green", "stall-bench", "stall-stool", "wheel", "planks", "poles"];
let kitP: Promise<Kit> | null = null;
export const loadKit = () => {
  if (!kitP) {
    const loader = new GLTFLoader();
    const one = (n: string, path: string) => loader.loadAsync(staticFile(path)).then((g) => [n, g.scene] as const).catch(() => [n, null] as const);
    kitP = Promise.all(TOWN_KIT.map((n) => one(n, `kenney/town/${n}.glb`)))
      .then((list) => Object.fromEntries(list.filter((e) => e[1]).map(([n, s]) => [n, s!])) as Kit);
  }
  return kitP;
};
export { TOWN_KIT };

// ---------------- sky palettes (on-screen colours, 5 stops by elevation in degrees) ----------------
const SKIES: Record<Sky, { c: string[]; e: number[] }> = {
  night: { c: ["#2e3a5e", "#222c4c", "#18203c", "#10162c", "#080c1c"], e: [0, 4, 10, 22, 50] },
  dark: { c: ["#1c2440", "#151c34", "#10162a", "#0a0e1e", "#05070f"], e: [0, 4, 10, 22, 50] },
  morning: { c: ["#c4c8cc", "#b6bcc4", "#a4acb8", "#8e98a8", "#77849a"], e: [0, 4, 10, 22, 45] },
  fest: { c: ["#4a3048", "#36243c", "#241a30", "#161226", "#0a0816"], e: [0, 4, 10, 22, 50] },
  none: { c: ["#000000", "#000000", "#000000", "#000000", "#000000"], e: [0, 4, 10, 22, 45] },
};
const MOON_DIR = new THREE.Vector3(0.3, 0.5, -0.81).normalize();
const rng = (seed: number) => { let s = seed % 2147483647 || 1; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; };
const rock = (r: () => number, s: number) => {
  const g = new THREE.DodecahedronGeometry(s, 1);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const k = 0.8 + 0.4 * r(); p.setXYZ(i, p.getX(i) * k, p.getY(i) * (0.6 + 0.3 * k), p.getZ(i) * k); }
  g.computeVertexNormals(); return g;
};

// ---------------- painted textures ----------------
const asphaltTex = () => ctex("asphalt", 512, 1024, (g, r) => {
  g.fillStyle = "#4a4a52"; g.fillRect(0, 0, 512, 1024);
  for (let i = 0; i < 2600; i++) { g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.07)"; g.fillRect(r() * 512, r() * 1024, 2 + r() * 3, 2 + r() * 3); }
  for (let i = 0; i < 10; i++) { g.strokeStyle = "rgba(20,20,26,0.5)"; g.lineWidth = 2; g.beginPath(); let x = r() * 512, y = r() * 1024; g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - 0.5) * 60; y += 20 + r() * 40; g.lineTo(x, y); } g.stroke(); }
  for (let i = 0; i < 6; i++) { g.fillStyle = "rgba(30,30,36,0.35)"; g.beginPath(); g.ellipse(r() * 512, r() * 1024, 30 + r() * 50, 15 + r() * 30, r() * 3, 0, 7); g.fill(); }
  g.fillStyle = "#cfc59a"; for (let y = 40; y < 1024; y += 256) g.fillRect(248, y, 16, 150); // centre dashes
});
const paveTex = () => ctex("pave", 512, 512, (g, r) => {
  g.fillStyle = "#8a8682"; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 128) for (let x = 0; x < 512; x += 128) { g.fillStyle = ["#8e8a85", "#86827e", "#928e88"][Math.floor(r() * 3)]; g.fillRect(x + 3, y + 3, 122, 122); }
});
const plasterTex = (key: string, col: string) => ctex(key, 512, 512, (g, r) => {
  g.fillStyle = col; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 60; i++) { g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.06)" : "rgba(80,60,40,0.06)"; g.beginPath(); g.ellipse(r() * 512, r() * 512, 20 + r() * 60, 10 + r() * 40, r() * 3, 0, 7); g.fill(); }
});
const chainTex = () => { const t = ctex("chainlink", 256, 256, (g) => {
  g.clearRect(0, 0, 256, 256); g.strokeStyle = "#9aa0a8"; g.lineWidth = 5;
  for (let k = -256; k < 512; k += 32) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + 256, 256); g.stroke(); g.beginPath(); g.moveTo(k + 256, 0); g.lineTo(k, 256); g.stroke(); }
}); return t; };
const signTex = () => ctex("dangerSign", 256, 160, (g) => {
  g.fillStyle = "#e0b83a"; g.fillRect(0, 0, 256, 160); g.fillStyle = "#1e1a1c";
  for (let x = -160; x < 256; x += 40) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 20, 0); g.lineTo(x + 180, 160); g.lineTo(x + 160, 160); g.fill(); }
  g.fillStyle = "#e0b83a"; g.fillRect(18, 18, 220, 124);
  g.fillStyle = "#1e1a1c"; g.beginPath(); g.moveTo(128, 30); g.lineTo(180, 128); g.lineTo(76, 128); g.closePath(); g.fill();
  g.fillStyle = "#e0b83a"; g.fillRect(122, 60, 12, 38); g.fillRect(122, 106, 12, 12);
  g.fillStyle = "rgba(90,60,40,0.35)"; for (let i = 0; i < 9; i++) g.fillRect(20 + i * 26, 120 + (i % 3) * 6, 6, 30); // rust streaks
});
const tileTex = () => ctex("schoolTile", 512, 512, (g) => {
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x + y) % 2 ? "#d9d4c6" : "#a9b7c2"; g.fillRect(x * 64, y * 64, 64, 64); }
  g.strokeStyle = "rgba(0,0,0,0.12)"; for (let k = 0; k <= 512; k += 64) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, 512); g.moveTo(0, k); g.lineTo(512, k); g.stroke(); }
});
const lockerTex = (col: string) => ctex("locker" + col, 128, 512, (g) => {
  g.fillStyle = col; g.fillRect(0, 0, 128, 512);
  g.strokeStyle = "rgba(0,0,0,0.35)"; g.lineWidth = 4; g.strokeRect(4, 4, 120, 504);
  g.fillStyle = "rgba(0,0,0,0.35)"; for (let k = 0; k < 6; k++) g.fillRect(30, 40 + k * 14, 68, 6);
  g.fillStyle = "#d9dde2"; g.fillRect(96, 240, 10, 40);
});
const wallpaperTex = (key: string, a: string, b: string) => ctex(key, 256, 256, (g) => {
  g.fillStyle = a; g.fillRect(0, 0, 256, 256); g.fillStyle = b; for (let x = 0; x < 256; x += 32) g.fillRect(x, 0, 10, 256);
  g.fillStyle = "rgba(255,255,255,0.12)"; for (let y = 16; y < 256; y += 64) for (let x = 21; x < 256; x += 32) { g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); }
});
/** the hallway clock at 9:55 */
const clockTex = () => ctex("clock955", 256, 256, (g) => {
  g.fillStyle = "#f4eddc"; g.strokeStyle = "#3a2a22"; g.lineWidth = 14; g.beginPath(); g.arc(128, 128, 110, 0, 7); g.fill(); g.stroke();
  g.lineCap = "round"; g.strokeStyle = "#2a2024";
  for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; g.lineWidth = i % 3 ? 5 : 9; g.beginPath(); g.moveTo(128 + 78 * Math.cos(a), 128 + 78 * Math.sin(a)); g.lineTo(128 + 94 * Math.cos(a), 128 + 94 * Math.sin(a)); g.stroke(); }
  const hr = ((9 + 55 / 60) / 12) * Math.PI * 2 - Math.PI / 2, mn = (55 / 60) * Math.PI * 2 - Math.PI / 2;
  g.lineWidth = 12; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + 52 * Math.cos(hr), 128 + 52 * Math.sin(hr)); g.stroke();
  g.lineWidth = 7; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + 80 * Math.cos(mn), 128 + 80 * Math.sin(mn)); g.stroke();
  g.fillStyle = "#c8453c"; g.beginPath(); g.arc(128, 128, 9, 0, 7); g.fill();
});
const frameTex = (seed: number) => ctex("frame" + seed, 200, 260, (g, r) => {
  g.fillStyle = "#5a3d2c"; g.fillRect(0, 0, 200, 260); g.fillStyle = "#e8dcc4"; g.fillRect(16, 16, 168, 228);
  g.fillStyle = ["#8aa4c4", "#c49a6a", "#9ab48a"][seed % 3]; g.fillRect(28, 28, 144, 120);
  g.fillStyle = "#6a5a4a"; g.beginPath(); g.ellipse(70 + r() * 60, 170, 22, 30, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(120 + r() * 30, 175, 16, 24, 0, 0, 7); g.fill();
});
const posterTex = (seed: number) => ctex("poster" + seed, 256, 360, (g, r) => {
  g.fillStyle = ["#e2c24a", "#5aa0d8", "#d86a5a", "#6ab86a"][seed % 4]; g.fillRect(0, 0, 256, 360);
  g.fillStyle = "rgba(255,255,255,0.8)"; g.fillRect(30, 40, 196, 26); g.fillRect(30, 80, 140, 18);
  g.fillStyle = "rgba(0,0,0,0.25)"; for (let k = 0; k < 4; k++) g.fillRect(30, 140 + k * 40, 120 + r() * 70, 14);
});
const curtainTex = () => ctex("curtain", 128, 256, (g) => {
  g.fillStyle = "#b85a4a"; g.fillRect(0, 0, 128, 256); g.fillStyle = "rgba(0,0,0,0.18)"; for (let x = 0; x < 128; x += 24) g.fillRect(x, 0, 10, 256);
});

// ---------------- emissive helper meshes (vertex colours rewritten per frame; fogged, unlit, no ink) ----------------
type EmItem = { base: [number, number, number]; v0: number; v1: number };
class Emissive {
  mesh: THREE.Mesh; items: EmItem[] = []; private parts: THREE.BufferGeometry[] = [];
  private col: Float32Array | null = null;
  constructor(private parent: THREE.Object3D, private additive = false) { this.mesh = new THREE.Mesh(); }
  add(g: THREE.BufferGeometry, base: [number, number, number], m?: THREE.Matrix4) {
    const x = (g.index ? g.toNonIndexed() : g.clone()); if (m) x.applyMatrix4(m);
    for (const k of Object.keys(x.attributes)) if (k !== "position") x.deleteAttribute(k);
    const v0 = this.parts.reduce((s, p) => s + p.attributes.position.count, 0);
    this.parts.push(x); this.items.push({ base, v0, v1: v0 + x.attributes.position.count });
    return this.items.length - 1;
  }
  build(grad?: (y: number, i: number) => number) {
    const n = this.parts.reduce((s, p) => s + p.attributes.position.count, 0), pos = new Float32Array(n * 3);
    let o = 0; for (const p of this.parts) { pos.set(p.attributes.position.array as Float32Array, o); o += p.attributes.position.count * 3; }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    this.col = new Float32Array(n * 3); geo.setAttribute("color", new THREE.BufferAttribute(this.col, 3));
    this.grad = new Float32Array(n).fill(1);
    if (grad) this.items.forEach((it, i) => { for (let v = it.v0; v < it.v1; v++) this.grad![v] = grad(pos[v * 3 + 1], i); });
    this.mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, fog: !this.additive, side: THREE.DoubleSide,
      ...(this.additive ? { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false } : {}) }));
    this.mesh.layers.set(NOINK); this.mesh.frustumCulled = false; this.mesh.renderOrder = this.additive ? 4 : 0;
    this.parent.add(this.mesh); this.parts = [];
  }
  private grad: Float32Array | null = null;
  set(k: (i: number) => number) {
    const c = this.col!, gr = this.grad!;
    this.items.forEach((it, i) => { const a = k(i); for (let v = it.v0; v < it.v1; v++) { c[v * 3] = it.base[0] * a * gr[v]; c[v * 3 + 1] = it.base[1] * a * gr[v]; c[v * 3 + 2] = it.base[2] * a * gr[v]; } });
    (this.mesh.geometry.attributes.color as THREE.BufferAttribute).needsUpdate = true;
  }
}

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = []; private wides: Actor[] = [];
  private fxs: Fx[] = [];
  private sun: THREE.DirectionalLight; private hemi: THREE.HemisphereLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#000", 25, 420);
  private groups: Record<Loc, THREE.Group>;
  private add2: Particles; private dark2: Particles; private starPts: Particles; private glows: Glows;
  private moon: THREE.Group;
  private wins!: Emissive; private winR: number[] = []; private winO: number[] = [];
  private bulbs!: Emissive; private cones!: Emissive; private pools!: Emissive; private lamps: V3[] = [];
  private lans!: Emissive; private lanPos: V3[] = [];
  private rooms!: Emissive; private homeDoor!: THREE.Group; private slamDoor!: THREE.Group; private curtains: THREE.Mesh[] = [];
  private hallDoor!: THREE.Group; private kWin!: Emissive; private ladders = new THREE.Group();
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();
  private sunCache = new Map<number, THREE.Vector3>();

  constructor(kit: Kit) {
    const R = this.root;
    // ---- sky ----
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() },
        c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el));
          c = mix(c, c2, smoothstep(e.x, e.y, el)); c = mix(c, c3, smoothstep(e.y, e.z, el)); c = mix(c, c4, smoothstep(e.z, e.w, el));
          gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(4000, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK); R.add(this.sky);
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 0.5);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(Q().shadowMap, Q().shadowMap);
    R.add(this.hemi, this.sun, this.sun.target);
    const spr = (col: THREE.Color, tex: "radial" | "disc", order: number, add = true) => {
      const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d")!;
      if (tex === "disc") { g.fillStyle = "#fff"; g.beginPath(); g.arc(128, 128, 124, 0, Math.PI * 2); g.fill(); g.fillStyle = "rgba(150,160,190,0.35)"; for (const [x, y, rr] of [[90, 100, 26], [160, 150, 18], [120, 175, 12], [170, 85, 10]]) { g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill(); } }
      else { const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.3, "rgba(255,255,255,0.5)"); gr.addColorStop(0.6, "rgba(255,255,255,0.12)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, color: col, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, transparent: true, depthWrite: false, depthTest: true, fog: false }));
      s.renderOrder = order; s.layers.set(NOINK); s.frustumCulled = false; return s;
    };
    this.moon = new THREE.Group();
    const mh = spr(new THREE.Color(0.5, 0.6, 0.95), "radial", -0.7); mh.scale.setScalar(320);
    const md = spr(new THREE.Color(2.2, 2.3, 2.6), "disc", -0.6, false); md.scale.setScalar(62);
    this.moon.add(mh, md); R.add(this.moon);
    const P = Q().particles;
    this.add2 = new Particles(R, Math.round(2500 * Math.max(1, P)), true);
    this.dark2 = new Particles(R, Math.round(2500 * Math.max(1, P)), false);
    this.starPts = new Particles(R, 900, true, 0.8);
    this.glows = new Glows(R);

    // ---- places ----
    const G = (): THREE.Group => { const g = new THREE.Group(); R.add(g); return g; };
    this.groups = { town: G(), school: G(), home: G() };
    setSight([]);
    const M = {
      grass: lam("nightGrass", () => ({ map: grassHD(), color: "#7a8a76" })),
      road: lam("asphalt", () => ({ map: rep(asphaltTex(), 1, 18) })),
      pave: lam("pave", () => ({ map: rep(paveTex(), 1, 60) })),
      curb: lam("curb", () => ({ color: "#a8a49c" })),
      rock: lam("quarryRock", () => ({ map: stoneHD("quarryHD", ["#7a746c", "#6e6860", "#857e74", "#645e58"], "#4a4640") })),
      dirt: lam("quarryDirt", () => ({ color: "#6a6058" })),
      iron: lam("iron", () => ({ color: "#2e3036" })),
      wood: lam("woodFence", () => ({ color: "#7a5a40" })),
      woodD: lam("woodDark", () => ({ color: "#5a4030" })),
      plaster: lam("homePlaster", () => ({ map: rep(plasterTex("plasterA", "#e8c88e"), 2, 2) })),
      trim: lam("trimStone", () => ({ color: "#efe3c8" })),
      roof: lam("homeRoof", () => ({ color: "#6a4a48", side: THREE.DoubleSide })),
      blue: lam("mailBlue", () => ({ color: "#3a5a8a" })),
      red: lam("flagRed", () => ({ color: "#c8453c" })),
      white: lam("white", () => ({ color: "#efece6" })),
      chain: lam("chainlinkM", () => ({ map: rep(chainTex(), 30, 1.15), transparent: false, alphaTest: 0.5, side: THREE.DoubleSide })),
      tile: lam("schoolTileM", () => ({ map: rep(tileTex(), 2, 20) })),
      swall: lam("schoolWall", () => ({ color: "#e6dfcc" })),
      swallLo: lam("schoolWallLo", () => ({ color: "#5a8aa0" })),
      ceil: lam("ceil", () => ({ color: "#ece8dc" })),
      floorW: lam("homeFloor", () => ({ map: rep(planksHD(), 1, 1) })),
      paperH: lam("paperHall", () => ({ map: rep(wallpaperTex("wpHall", "#b8946a", "#a8845c"), 3, 1) })),
      paperK: lam("paperKitchen", () => ({ map: rep(wallpaperTex("wpKitch", "#d8d0b4", "#cfc6a6"), 3, 1) })),
      cab: lam("cabinet", () => ({ color: "#8aa08a" })),
      table: lam("tableWood", () => ({ color: "#a0724a" })),
      cloth: lam("tableCloth", () => ({ color: "#e8e2d4" })),
      shed: lam("shedWood", () => ({ color: "#6a5040" })),
    };
    const r = rng(7);
    const T = this.groups.town;
    // =============== the town ===============
    {
      const b = new Batch();
      // ground with the quarry hole
      const sh = new THREE.Shape(); sh.moveTo(-500, -500); sh.lineTo(500, -500); sh.lineTo(500, 500); sh.lineTo(-500, 500); sh.closePath();
      const hole = new THREE.Path(); hole.moveTo(-44, -RIM_Z); hole.lineTo(-44, 260); hole.lineTo(44, 260); hole.lineTo(44, -RIM_Z); hole.closePath(); sh.holes.push(hole);
      const gg = new THREE.ShapeGeometry(sh); gg.rotateX(-Math.PI / 2);
      const gp = gg.attributes.position as THREE.BufferAttribute, guv = gg.attributes.uv as THREE.BufferAttribute;
      for (let i = 0; i < gp.count; i++) guv.setXY(i, gp.getX(i) / 5, gp.getZ(i) / 5);
      b.add(gg, M.grass);
      // road + sidewalks + curbs (Mill Street, z +60 .. the quarry fence)
      const road = new THREE.PlaneGeometry(7, 232); road.rotateX(-Math.PI / 2); road.translate(0, 0.015, 60 - 116); b.add(road, M.road);
      for (const s of [-1, 1]) {
        b.add(boxGeo(V(s < 0 ? -7.6 : 3.5, 0, -168), V(s < 0 ? -3.5 : 7.6, 0.14, 60), 0), M.pave);
        b.add(boxGeo(V(s < 0 ? -3.68 : 3.5, 0, -168), V(s < 0 ? -3.5 : 3.68, 0.16, 60), 0), M.curb);
      }
      // houses both sides (fronts on x = +-7.5); gaps for the yard path and the family's house
      for (const s of [-1, 1]) {
        let z = 40;
        while (z > -158) {
          const w = [7, 9, 8][Math.floor(r() * 3)], h = [6.2, 7, 8.4][Math.floor(r() * 3)], zc = z - w / 2;
          const skip = s < 0 && zc > -37 && zc < -22;
          if (!skip) {
            const si = Math.floor(r() * 8);
            house(b, s * 11.5, zc, s < 0 ? Math.PI / 2 : -Math.PI / 2, w, 8, h, si);
            this.houseWins(s * 11.5, zc, s < 0 ? Math.PI / 2 : -Math.PI / 2, w, 8, h, r);
          }
          z -= w + (r() < 0.25 ? 2.5 : 0.4);
          if (s < 0 && z < -21 && z > -38) z = -37.5;
        }
      }
      // back rows (seen across the yards and from the windows)
      for (const s of [-1, 1]) for (let z = 30; z > -150; z -= 11 + r() * 4) {
        const w = 8, h = 6 + r() * 2.5, x = s * (32 + r() * 4);
        house(b, x, z, s < 0 ? Math.PI / 2 : -Math.PI / 2, w, 8, h, Math.floor(r() * 8));
        this.houseWins(x, z, s < 0 ? Math.PI / 2 : -Math.PI / 2, w, 8, h, r, true);
      }
      // trees behind the roofs + in the yard
      for (let i = 0; i < 70; i++) { const s = r() < 0.5 ? -1 : 1, x = s * (44 + r() * 60), z = 40 - r() * 200; prop(b, kit, r() < 0.5 ? "tree_oak" : "tree_cone", x, 0, z, 9 + r() * 6, r() * 6); }
      for (const [x, z, h] of [[-30.5, -27, 7.5], [-19, -41.5, 6.5]] as const) prop(b, kit, "tree_oak", x, 0, z, h, x);
      // streetlights: pole, arm, housing (bulbs / cones / pools are emissive meshes below)
      this.lamps = [...LAMPS, [LAST_LAMP[0], 5.0, LAST_LAMP[2]]];
      for (const [x, , z] of this.lamps) {
        const s = Math.sign(x), px = x + s * 1.0;
        b.add(new THREE.CylinderGeometry(0.07, 0.11, 5.3, 10).translate(px, 2.65, z), M.iron);
        b.add(new THREE.CylinderGeometry(0.16, 0.2, 0.5, 10).translate(px, 0.25, z), M.iron);
        b.add(new THREE.CylinderGeometry(0.035, 0.035, 1.15, 6).rotateZ(Math.PI / 2).translate(x + s * 0.5, 5.2, z), M.iron);
        b.add(new THREE.ConeGeometry(0.34, 0.26, 12, 1, true).translate(x, 5.08, z), M.iron);
        b.add(new THREE.CylinderGeometry(0.06, 0.06, 0.08, 8).translate(x, 5.24, z), M.iron);
      }
      // the mailbox
      { const [mx, , mz] = MAILBOX;
        b.add(boxGeo(V(mx - 0.05, 0, mz - 0.05), V(mx + 0.05, 0.95, mz + 0.05)), M.woodD);
        b.add(boxGeo(V(mx - 0.22, 0.95, mz - 0.3), V(mx + 0.22, 1.2, mz + 0.3)), M.blue);
        b.add(new THREE.CylinderGeometry(0.22, 0.22, 0.6, 16, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateY(Math.PI / 2).rotateX(0).translate(mx, 1.2, mz).applyMatrix4(new THREE.Matrix4()), M.blue);
        b.add(boxGeo(V(mx + 0.22, 1.02, mz + 0.1), V(mx + 0.25, 1.26, mz + 0.16)), M.red); }
      // the fence across the street end + the quarry
      for (let x = -30; x <= 30; x += 2.5) b.add(new THREE.CylinderGeometry(0.05, 0.05, 2.4, 8).translate(x, 1.2, FENCE_Z), M.iron);
      b.add(new THREE.CylinderGeometry(0.035, 0.035, 60, 6).rotateZ(Math.PI / 2).translate(0, 2.35, FENCE_Z), M.iron);
      b.add(new THREE.CylinderGeometry(0.03, 0.03, 60, 6).rotateZ(Math.PI / 2).translate(0, 0.08, FENCE_Z), M.iron);
      const mesh = new THREE.PlaneGeometry(60, 2.3); mesh.translate(0, 1.2, FENCE_Z); b.add(mesh, M.chain);
      for (let k = 0; k < 2; k++) b.add(new THREE.TorusGeometry(0.12, 0.012, 4, 10).scale(1, 1, 1).rotateY(Math.PI / 2), M.iron, new THREE.Matrix4()); // (wire spool detail, hidden)
      for (let x = -29; x < 30; x += 0.5) b.add(new THREE.TorusGeometry(0.09, 0.01, 3, 6).rotateY(Math.PI / 2).translate(x, 2.48, FENCE_Z), M.iron); // barbed coil
      // warning sign on the fence
      b.add(boxGeo(V(-1.8, 1.2, FENCE_Z + 0.03), V(-0.6, 1.9, FENCE_Z + 0.06)), lam("signY", () => ({ map: signTex() })));
      // the pit: three terraces of rock, a dusty floor, rubble, an old cart and planks
      const tiers = [[44, RIM_Z, 260, 0, -8], [38, RIM_Z - 6, 254, -8, -16], [32, RIM_Z - 12, 248, -16, PIT_Y]] as const;
      for (const [hw, zr, zb, y0, y1] of tiers) {
        b.add(boxGeo(V(-hw, y1, zr - 0.5), V(hw, y0, zr), 4), M.rock); // front wall (under the rim)
        b.add(boxGeo(V(-hw, y1, -zb), V(-hw + 0.5, y0, zr), 4), M.rock);
        b.add(boxGeo(V(hw - 0.5, y1, -zb), V(hw, y0, zr), 4), M.rock);
        b.add(boxGeo(V(-hw, y1, -zb - 0.5), V(hw, y0, -zb), 4), M.rock);
        if (y1 !== PIT_Y) { // the ledge below: a 6 m strip along the front, sides and back of this tier
          b.add(boxGeo(V(-hw, y1 - 0.2, zr - 6), V(hw, y1, zr - 0.5), 4), M.dirt);
          b.add(boxGeo(V(-hw, y1 - 0.2, -zb), V(-hw + 6, y1, zr - 6), 4), M.dirt);
          b.add(boxGeo(V(hw - 6, y1 - 0.2, -zb), V(hw, y1, zr - 6), 4), M.dirt);
          b.add(boxGeo(V(-hw + 6, y1 - 0.2, -zb), V(hw - 6, y1, -zb + 6), 4), M.dirt);
        }
      }
      b.add(boxGeo(V(-32, PIT_Y - 0.4, -248), V(32, PIT_Y, RIM_Z - 12), 4), M.dirt);
      for (let i = 0; i < 70; i++) { const x = (r() - 0.5) * 80, z = RIM_Z - 2 - r() * 70, tier = z > RIM_Z - 6 ? -8 : z > RIM_Z - 12 ? -16 : PIT_Y; if (Math.abs(x) > 40 - (tier === -8 ? 0 : tier === -16 ? 6 : 12)) continue; b.add(rock(r, 0.4 + r() * 1.6).translate(x, tier + 0.2, z), M.rock); }
      for (let i = 0; i < 12; i++) b.add(rock(r, 0.2 + r() * 0.5).translate(-20 + r() * 40, 0.1, RIM_Z + 1 + r() * 6), M.rock);
      prop(b, kit, "cart", -9, PIT_Y, RIM_Z - 30, 2.2, 0.6); prop(b, kit, "planks", 7, -8, RIM_Z - 3, 0.6, 1.2); prop(b, kit, "wheel", 12, PIT_Y, RIM_Z - 26, 1.1, 2);
      // the backyard: picket fence, a shed, a washing line, a back step
      { const [yx, , yz] = YARD, x0 = yx - 9, x1 = yx + 9.4, z0 = yz - 10, z1 = yz + 10;
        for (const [ax, az, bx, bz] of [[x0, z0, x1, z0], [x0, z1, x1, z1], [x0, z0, x0, z1]] as const) {
          const L = Math.hypot(bx - ax, bz - az), n = Math.round(L / 0.3);
          for (let i = 0; i <= n; i++) { const t = i / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t; b.add(boxGeo(V(x - 0.045, 0, z - 0.045), V(x + 0.045, 1.15 + (i % 2) * 0.05, z + 0.045)), M.wood); }
          b.add(new THREE.BoxGeometry(Math.abs(bx - ax) + 0.05, 0.06, Math.abs(bz - az) + 0.05).translate((ax + bx) / 2, 0.85, (az + bz) / 2), M.woodD);
          b.add(new THREE.BoxGeometry(Math.abs(bx - ax) + 0.05, 0.06, Math.abs(bz - az) + 0.05).translate((ax + bx) / 2, 0.3, (az + bz) / 2), M.woodD);
        }
        b.add(boxGeo(V(yx - 8.4, 0, yz - 9.4), V(yx - 5.2, 2.3, yz - 6.6), 2), M.shed);
        b.add(quad(V(yx - 8.6, 2.2, yz - 9.6), V(yx - 5, 2.2, yz - 9.6), V(yx - 5, 2.7, yz - 8), V(yx - 8.6, 2.7, yz - 8)), M.roof);
        b.add(quad(V(yx - 5, 2.2, yz - 6.4), V(yx - 8.6, 2.2, yz - 6.4), V(yx - 8.6, 2.7, yz - 8), V(yx - 5, 2.7, yz - 8)), M.roof);
        for (const z of [yz - 5, yz + 5]) b.add(new THREE.CylinderGeometry(0.04, 0.04, 2.1, 6).translate(yx + 5, 1.05, z), M.woodD);
        b.add(new THREE.CylinderGeometry(0.006, 0.006, 10, 4).rotateX(Math.PI / 2).translate(yx + 5, 2.0, yz), M.iron);
        const shirt = lam("laundry", () => ({ color: "#d8d2c4", side: THREE.DoubleSide }));
        for (const z of [yz - 3, yz - 1.6, yz + 1.2]) b.add(new THREE.PlaneGeometry(0.7, 0.8).rotateY(Math.PI / 2).translate(yx + 5, 1.6, z), shirt);
        b.add(boxGeo(V(-15.8, 0, yz - 1), V(-15.2, 0.3, yz + 1)), M.curb); }
      // the family's house
      this.buildHome(b, M);
      // the house across the street whose door slams (left side, z -110.5): a real door leaf
      b.build(T);
    }
    // emissive meshes: windows, lamps, lanterns, lit rooms
    this.wins.build();
    this.bulbs = new Emissive(T); this.cones = new Emissive(T, true); this.pools = new Emissive(T, true);
    for (const [x, y, z] of this.lamps) {
      this.bulbs.add(new THREE.SphereGeometry(0.15, 12, 8).scale(1, 0.6, 1).translate(x, y - 0.06, z), [4.2, 2.9, 1.5]);
      this.cones.add(new THREE.CylinderGeometry(0.2, 2.4, y - 0.1, 24, 4, true).translate(x, (y - 0.1) / 2, z), [0.16, 0.11, 0.06]);
      this.pools.add(new THREE.CircleGeometry(3.4, 32).rotateX(-Math.PI / 2).translate(x * 0.8, 0.17, z), [0.5, 0.33, 0.16]);
    }
    this.bulbs.build(); this.cones.build((y) => Math.pow(THREE.MathUtils.clamp(y / 5, 0, 1), 1.4)); this.pools.build();
    // pools fade radially: rebuild their gradient from the distance to each lamp
    { const g = this.pools.mesh.geometry.attributes.position as THREE.BufferAttribute;
      const gr = (this.pools as unknown as { grad: Float32Array }).grad;
      this.pools.items.forEach((it, i) => { const [x, , z] = this.lamps[i]; for (let v = it.v0; v < it.v1; v++) { const d = Math.hypot(g.getX(v) - x * 0.8, g.getZ(v) - z) / 3.4; gr[v] = Math.max(0, 1 - d) ** 1.6; } }); }
    // lantern strings over Mill Street (z -48 .. -132) + a few on the house fronts
    {
      const b = new Batch(); this.lans = new Emissive(T);
      const hue = [[4.0, 2.4, 0.9], [4.2, 1.6, 0.6], [4.0, 3.0, 1.2], [4.2, 1.3, 0.8]] as [number, number, number][];
      let k = 0;
      for (let z = -48; z >= -132; z -= 7) {
        const pts: THREE.Vector3[] = [];
        for (let i = 0; i <= 16; i++) { const u = i / 16, x = -7.4 + 14.8 * u; pts.push(V(x, 6.2 - 1.1 * Math.sin(Math.PI * u), z + 1.2 * Math.sin(u * 3 + z))); }
        for (let i = 0; i < 16; i++) { const a = pts[i], c = pts[i + 1], L = a.distanceTo(c); b.add(new THREE.CylinderGeometry(0.012, 0.012, L, 4).translate(0, L / 2, 0).applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), c.clone().sub(a).normalize()))).translate(a.x, a.y, a.z), M.iron); }
        for (let i = 1; i < 16; i += 2) { const p = pts[i]; this.lans.add(new THREE.SphereGeometry(0.2, 12, 8).scale(1, 1.25, 1).translate(p.x, p.y - 0.32, p.z), hue[k % 4]); this.lanPos.push([p.x, p.y - 0.32, p.z]); k++; }
      }
      b.build(T); this.lans.build();
      // step ladders for the old men hanging the lanterns (lantern night only)
      const lb = new Batch(), lw = lam("ladderWood", () => ({ color: "#9a7048" }));
      for (let i = 0; i < 3; i++) {
        const x = -6.2 + (i % 2) * 0.3, z = -82.6 - i * 3.4;
        for (const s2 of [-1, 1]) for (const d of [-1, 1]) lb.add(new THREE.BoxGeometry(0.06, 2.3, 0.06).rotateZ(d * 0.16).translate(x + d * 0.2, 1.1, z + s2 * 0.28), lw);
        for (let k = 1; k <= 4; k++) for (const d of [-1, 1]) lb.add(new THREE.BoxGeometry(0.06, 0.04, 0.6).translate(x + d * (0.36 - k * 0.07), k * 0.52, z), lw);
        lb.add(new THREE.BoxGeometry(0.42, 0.06, 0.62).translate(x, 2.12, z), lw);
      }
      lb.build(this.ladders); T.add(this.ladders);
    }
    this.rooms.build();
    // =============== the school corridor ===============
    {
      const b = new Batch(), [sx, , sz] = SCHOOL, L = 30;
      b.add(boxGeo(V(sx - 2.6, -0.2, sz - L), V(sx + 2.6, 0, sz + L), 0), M.tile);
      b.add(boxGeo(V(sx - 2.9, 3.4, sz - L), V(sx + 2.9, 3.6, sz + L)), M.ceil);
      for (const s of [-1, 1]) {
        b.add(boxGeo(V(s < 0 ? sx - 2.9 : sx + 2.6, 0, sz - L), V(s < 0 ? sx - 2.6 : sx + 2.9, 1.0, sz + L)), M.swallLo);
        b.add(boxGeo(V(s < 0 ? sx - 2.9 : sx + 2.6, 1.0, sz - L), V(s < 0 ? sx - 2.6 : sx + 2.9, 3.4, sz + L)), M.swall);
        // lockers in runs, a classroom door + bulletin board between runs
        for (let z = sz - L + 2; z < sz + L - 2; z += 0.52) {
          if (Math.abs(((z - sz + 100) % 9) - 4.5) < 1.1) continue;
          const col = ["#c8453c", "#3a6ab0", "#e0a030", "#3a8a5a"][Math.floor((z - sz + 100) / 9) % 4];
          const x0 = s < 0 ? sx - 2.6 : sx + 2.15, x1 = s < 0 ? sx - 2.15 : sx + 2.6;
          b.add(boxGeo(V(x0, 0.05, z), V(x1, 1.95, z + 0.5)), lam("lockM" + col, () => ({ map: lockerTex(col) })));
        }
        for (let z = sz - L + 6.5; z < sz + L; z += 9) {
          const x = s < 0 ? sx - 2.58 : sx + 2.58;
          b.add(boxGeo(V(x - 0.04, 0, z - 0.55), V(x + 0.04, 2.2, z + 0.55)), M.woodD);
          b.add(boxGeo(V(x - 0.05, 2.2, z - 0.65), V(x + 0.05, 2.3, z + 0.65)), M.trim);
          b.add(quad(V(x - s * 0.07, 2.4, z + 0.8 * s), V(x - s * 0.07, 2.4, z - 0.8 * s), V(x - s * 0.07, 3.1, z - 0.8 * s), V(x - s * 0.07, 3.1, z + 0.8 * s)), lam("poster" + Math.round(z), () => ({ map: posterTex(Math.round(z)) })));
        }
      }
      b.add(boxGeo(V(sx - 2.9, 0, sz - L - 0.3), V(sx + 2.9, 3.4, sz - L)), M.swall);
      b.add(boxGeo(V(sx - 2.9, 0, sz + L), V(sx + 2.9, 3.4, sz + L + 0.3)), M.swall);
      b.build(this.groups.school);
      const em = new Emissive(this.groups.school);
      for (let z = sz - L + 1.5; z < sz + L; z += 3) em.add(new THREE.PlaneGeometry(1.2, 0.6).rotateX(Math.PI / 2).translate(sx, 3.39, z), [2.2, 2.2, 2.1]);
      for (const zz of [sz - L + 0.01, sz + L - 0.01]) for (const x of [-1.5, 0, 1.5]) em.add(new THREE.PlaneGeometry(1.2, 1.8).rotateY(zz > sz ? Math.PI : 0).translate(sx + x, 1.9, zz), [2.6, 2.7, 2.9]);
      em.build(); em.set(() => 1);
    }
    // =============== home: hallway + kitchen ===============
    {
      const b = new Batch(), [hx, , hz] = HALL, [kx, , kz] = KITCH;
      // hallway x hx-1.5..hx+1.5, z hz-3..hz+6, h 2.7, front door opening in the z = hz+6 wall at x hx-0.55..hx+0.55
      b.add(boxGeo(V(hx - 1.6, -0.1, hz - 3), V(hx + 1.6, 0, hz + 6)), M.floorW);
      b.add(boxGeo(V(hx - 1.6, 2.7, hz - 3), V(hx + 1.6, 2.8, hz + 6)), M.ceil);
      b.add(boxGeo(V(hx - 1.7, 0, hz - 3), V(hx - 1.5, 2.7, hz + 6)), M.paperH);
      b.add(boxGeo(V(hx + 1.5, 0, hz - 3), V(hx + 1.7, 2.7, hz + 6)), M.paperH);
      b.add(boxGeo(V(hx - 1.6, 0, hz - 3.2), V(hx + 1.6, 2.7, hz - 3)), M.paperH);
      b.add(boxGeo(V(hx - 1.6, 0, hz + 6), V(hx - 0.55, 2.7, hz + 6.2)), M.paperH);
      b.add(boxGeo(V(hx + 0.55, 0, hz + 6), V(hx + 1.6, 2.7, hz + 6.2)), M.paperH);
      b.add(boxGeo(V(hx - 0.55, 2.2, hz + 6), V(hx + 0.55, 2.7, hz + 6.2)), M.paperH);
      for (const s of [-1, 1]) b.add(boxGeo(V(hx + s * 1.5 - (s > 0 ? 0.05 : 0), 0, hz - 3), V(hx + s * 1.5 + (s < 0 ? 0.05 : 0), 0.15, hz + 6)), M.woodD); // skirting
      // coat rack + hooks, a side table, picture frames, the clock (9:55)
      b.add(new THREE.CylinderGeometry(0.03, 0.04, 1.85, 8).translate(hx + 1.25, 0.93, hz + 4.4), M.woodD);
      for (let k = 0; k < 4; k++) b.add(new THREE.CylinderGeometry(0.012, 0.012, 0.25, 5).rotateZ(1.0).rotateY(k * 1.57).translate(hx + 1.25, 1.78, hz + 4.4), M.woodD);
      b.add(boxGeo(V(hx - 1.5, 0, hz + 1.2), V(hx - 1.05, 0.8, hz + 2.4)), M.woodD);
      b.add(quad(V(hx - 1.49, 1.75, hz + 4.3), V(hx - 1.49, 1.75, hz + 3.6), V(hx - 1.49, 2.15, hz + 3.6), V(hx - 1.49, 2.15, hz + 4.3)), lam("clock955", () => ({ map: clockTex(), alphaTest: 0.5 })));
      for (const [z, s] of [[hz - 0.6, 0], [hz + 0.6, 1]] as const) b.add(quad(V(hx + 1.49, 1.4, z - 0.25), V(hx + 1.49, 1.4, z + 0.25), V(hx + 1.49, 2.05, z + 0.25), V(hx + 1.49, 2.05, z - 0.25)), lam("frame" + s, () => ({ map: frameTex(s) })));
      // outside the door: the front step and a dark street backdrop (lamp glow in the stage)
      b.add(boxGeo(V(hx - 3, -0.2, hz + 6.2), V(hx + 3, -0.05, hz + 8)), M.pave);
      b.add(quad(V(hx + 30, -2, hz + 40), V(hx - 30, -2, hz + 40), V(hx - 30, 20, hz + 40), V(hx + 30, 20, hz + 40)), lam("nightBack", () => ({ color: "#1a2240" })));
      // kitchen x kx-3..kx+3, z kz-3..kz+3.5; window in the x = kx+3 wall (z kz-0.2..kz+1.4) and the z = kz-3 wall (x kx+0.4..kx+2)
      b.add(boxGeo(V(kx - 3.1, -0.1, kz - 3.1), V(kx + 3.1, 0, kz + 3.6)), M.floorW);
      b.add(boxGeo(V(kx - 3.1, 2.7, kz - 3.1), V(kx + 3.1, 2.8, kz + 3.6)), M.ceil);
      b.add(boxGeo(V(kx - 3.2, 0, kz - 3.1), V(kx - 3, 2.7, kz + 3.6)), M.paperK);
      b.add(boxGeo(V(kx - 3.1, 0, kz + 3.5), V(kx + 3.1, 2.7, kz + 3.7)), M.paperK);
      const wx = kx + 3, wz0 = kz - 0.2, wz1 = kz + 1.4;
      b.add(boxGeo(V(wx, 0, kz - 3.1), V(wx + 0.2, 2.7, wz0)), M.paperK); b.add(boxGeo(V(wx, 0, wz1), V(wx + 0.2, 2.7, kz + 3.6)), M.paperK);
      b.add(boxGeo(V(wx, 0, wz0), V(wx + 0.2, 1.0, wz1)), M.paperK); b.add(boxGeo(V(wx, 2.2, wz0), V(wx + 0.2, 2.7, wz1)), M.paperK);
      const bz = kz - 3, bx0 = kx + 0.4, bx1 = kx + 2.0;
      b.add(boxGeo(V(kx - 3.1, 0, bz - 0.2), V(bx0, 2.7, bz)), M.paperK); b.add(boxGeo(V(bx1, 0, bz - 0.2), V(kx + 3.1, 2.7, bz)), M.paperK);
      b.add(boxGeo(V(bx0, 0, bz - 0.2), V(bx1, 1.0, bz)), M.paperK); b.add(boxGeo(V(bx0, 2.2, bz - 0.2), V(bx1, 2.7, bz)), M.paperK);
      for (const [x0, x1, z0, z1] of [[wx - 0.02, wx + 0.05, wz0, wz1], [bx0, bx1, bz - 0.05, bz + 0.02]] as const) { // window frames + cross bars
        b.add(boxGeo(V(x0, 1.0, z0), V(x1, 1.06, z1)), M.white); b.add(boxGeo(V(x0, 2.14, z0), V(x1, 2.2, z1)), M.white);
        b.add(boxGeo(V(x0, 1.0, (z0 + z1) / 2 - 0.02), V(x1, 2.2, (z0 + z1) / 2 + 0.02)), M.white);
        if (x1 - x0 > 0.5) b.add(boxGeo(V((x0 + x1) / 2 - 0.02, 1.0, z0), V((x0 + x1) / 2 + 0.02, 2.2, z1)), M.white);
        b.add(boxGeo(V(x0, 1.56, z0), V(x1, 1.6, z1)), M.white);
      }
      // cabinets + counter along the back wall, the table, two chairs
      b.add(boxGeo(V(kx - 3, 0, kz + 2.9), V(kx + 1.2, 0.9, kz + 3.5)), M.cab);
      b.add(boxGeo(V(kx - 3, 0.9, kz + 2.85), V(kx + 1.2, 0.95, kz + 3.5)), M.white);
      b.add(boxGeo(V(kx - 3, 1.6, kz + 3.1), V(kx + 1.2, 2.3, kz + 3.5)), M.cab);
      b.add(boxGeo(V(kx - 2.95, 0, kz - 2.95), V(kx - 2.2, 1.9, kz - 2.2)), M.white); // fridge
      b.add(boxGeo(V(kx - 0.75, 0.72, kz - 0.5), V(kx + 0.75, 0.78, kz + 0.5)), M.table);
      b.add(boxGeo(V(kx - 0.78, 0.775, kz - 0.53), V(kx + 0.78, 0.79, kz + 0.53)), M.cloth);
      for (const [x, z] of [[-0.68, -0.43], [0.68, -0.43], [-0.68, 0.43], [0.68, 0.43]]) b.add(boxGeo(V(kx + x - 0.04, 0, kz + z - 0.04), V(kx + x + 0.04, 0.72, kz + z + 0.04)), M.table);
      for (const s of [-1, 1]) { const cx = kx + s * 1.1; b.add(boxGeo(V(cx - 0.22, 0.42, kz - 0.22), V(cx + 0.22, 0.47, kz + 0.22)), M.woodD); b.add(boxGeo(V(cx + s * 0.18, 0.47, kz - 0.22), V(cx + s * 0.22, 1.0, kz + 0.22)), M.woodD); }
      // plates, a bread board, a pendant lamp
      b.add(new THREE.CylinderGeometry(0.13, 0.13, 0.015, 20).translate(kx - 0.45, 0.8, kz), M.white);
      b.add(new THREE.CylinderGeometry(0.13, 0.13, 0.015, 20).translate(kx + 0.45, 0.8, kz - 0.2), M.white);
      b.add(new THREE.CylinderGeometry(0.008, 0.008, 0.9, 4).translate(kx, 2.25, kz), M.iron);
      b.add(new THREE.ConeGeometry(0.28, 0.22, 16, 1, true).translate(kx, 1.72, kz), lam("lampShade", () => ({ color: "#3a5a4a", side: THREE.DoubleSide })));
      // the morning outside the windows: pale fog backdrops
      b.build(this.groups.home);
      this.kWin = new Emissive(this.groups.home);
      this.kWin.add(new THREE.PlaneGeometry(1.6, 1.2).rotateY(-Math.PI / 2).translate(wx + 0.12, 1.6, (wz0 + wz1) / 2), [1.9, 1.95, 2.05]);
      this.kWin.add(new THREE.PlaneGeometry(1.6, 1.2).translate((bx0 + bx1) / 2, 1.6, bz - 0.12), [1.8, 1.85, 1.95]);
      this.kWin.add(new THREE.PlaneGeometry(0.18, 0.18).rotateX(Math.PI / 2).translate(kx, 1.62, kz), [3, 2.6, 1.8]); // lamp bulb
      this.kWin.add(new THREE.SphereGeometry(0.12, 12, 8).translate(hx, 2.55, hz + 2.5), [3.2, 2.4, 1.4]); // hallway ceiling bulb
      this.kWin.build();
      // the hallway door leaf (opens inward, hinge at x hx+0.55)
      this.hallDoor = new THREE.Group(); this.hallDoor.position.set(hx + 0.55, 0, hz + 6);
      const leaf = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.2, 0.06).translate(-0.55, 1.1, -0.03), lam("doorLeaf", () => ({ color: "#6a3e2a" })));
      leaf.castShadow = true; leaf.receiveShadow = true; this.hallDoor.add(leaf); this.groups.home.add(this.hallDoor);
    }
  }

  /** emissive window quads matching facadeHD's layout on the front (+ back) of a house() */
  private houseWins(x: number, z: number, yaw: number, w: number, d: number, h: number, r: () => number, backOnly = false) {
    if (!this.wins) this.wins = new Emissive(this.groups.town);
    const m = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, 0, z);
    const floors = Math.max(1, Math.floor(h / 2.8));
    const faces: [number, boolean][] = backOnly ? [[1, false]] : [[1, true], [-1, false]];
    for (const [side, door] of faces) {
      const len = side > 0 ? w : 8, n = Math.max(1, Math.floor(len / 2.2));
      for (let fl = 0; fl < floors; fl++) for (let i = 0; i < n; i++) {
        if (door && fl === 0 && i === Math.floor(n / 2)) continue;
        const lx = side > 0 ? -w / 2 + ((i + 0.5) / n) * w : w / 2 - ((i + 0.5) / n) * w;
        const g = new THREE.PlaneGeometry(0.85, 1.25); if (side < 0) g.rotateY(Math.PI);
        g.translate(lx, fl * 2.8 + 0.9 + 0.625, side * (d / 2 + 0.025));
        const warm = r(); const c: [number, number, number] = warm < 0.7 ? [2.1, 1.35, 0.6] : warm < 0.9 ? [1.6, 1.25, 0.85] : [0.8, 1.0, 1.6];
        this.wins.add(g, c, m); this.winR.push(r()); this.winO.push(r());
      }
    }
  }

  /** the family's house: real window / door openings with lit rooms behind them, a door leaf and curtains */
  private buildHome(b: Batch, M: Record<string, THREE.Material>) {
    const fx = HOME.front, x1 = HOME.x - 4, z0 = HOME.z - 5, z1 = HOME.z + 5, H = 6.2, t = 0.25, xi = fx - t;
    const wall = (za: number, zb: number, ya: number, yb: number) => b.add(boxGeo(V(xi, ya, za), V(fx, yb, zb), 2), M.plaster);
    const dz0 = HOME.doorZ - 0.55, dz1 = HOME.doorZ + 0.55, wz0 = HOME.winZ - 0.7, wz1 = HOME.winZ + 0.7, cz0 = HOME.curtZ - 0.7, cz1 = HOME.curtZ + 0.7;
    const wy0 = HOME.winY, wy1 = HOME.winY + 1.35;
    // front wall pieces around the three openings
    wall(z0, wz0, 0, H); wall(wz1, z1, 2.9, H); wall(wz0, wz1, 0, wy0); wall(wz0, wz1, wy1, H);
    wall(wz1, dz0, 0, 2.9); wall(dz0, dz1, 2.2, 2.9); wall(dz1, cz0, 0, 2.9); wall(cz0, cz1, 0, 1.0); wall(cz0, cz1, 2.3, 2.9); wall(cz1, z1, 0, 2.9);
    // sides, back, the floor between storeys, gable roof (ridge along z)
    b.add(boxGeo(V(x1, 0, z0), V(fx, H, z0 + t), 2), M.plaster); b.add(boxGeo(V(x1, 0, z1 - t), V(fx, H, z1), 2), M.plaster); b.add(boxGeo(V(x1, 0, z0), V(x1 + t, H, z1), 2), M.plaster);
    const rh = 2.6, o = 0.4, xm = (fx + x1) / 2;
    b.add(quad(V(fx + o, H - 0.2, z1 + o), V(fx + o, H - 0.2, z0 - o), V(xm, H + rh, z0 - o), V(xm, H + rh, z1 + o), 3, 2), M.roof);
    b.add(quad(V(x1 - o, H - 0.2, z0 - o), V(x1 - o, H - 0.2, z1 + o), V(xm, H + rh, z1 + o), V(xm, H + rh, z0 - o), 3, 2), M.roof);
    b.add(tri(V(fx, H, z0), V(x1, H, z0), V(xm, H + rh, z0)), M.plaster); b.add(tri(V(x1, H, z1), V(fx, H, z1), V(xm, H + rh, z1)), M.plaster);
    b.add(boxGeo(V(xm - 0.4, H + 0.6, z0 + 2), V(xm + 0.4, H + rh + 1.0, z0 + 2.8)), lam("chimB", () => ({ color: "#8a4a3a" })));
    // trims: plinth, cornice, window sills + frames, the door step + hood
    b.add(boxGeo(V(fx - 0.02, 0, z0), V(fx + 0.08, 0.45, z1)), M.curb);
    b.add(boxGeo(V(fx, H - 0.5, z0 - 0.1), V(fx + 0.15, H - 0.25, z1 + 0.1)), M.trim);
    for (const [za, zb, ya, yb] of [[wz0, wz1, wy0, wy1], [cz0, cz1, 1.0, 2.3]] as const) {
      b.add(boxGeo(V(fx - 0.02, ya - 0.1, za - 0.12), V(fx + 0.14, ya, zb + 0.12)), M.trim);
      for (const [a, c] of [[za - 0.08, za], [zb, zb + 0.08]]) b.add(boxGeo(V(fx - 0.02, ya, a), V(fx + 0.05, yb, c)), M.white);
      b.add(boxGeo(V(fx - 0.02, yb, za - 0.08), V(fx + 0.05, yb + 0.08, zb + 0.08)), M.white);
      b.add(boxGeo(V(fx - 0.03, ya, (za + zb) / 2 - 0.025), V(fx - 0.0, yb, (za + zb) / 2 + 0.025)), M.white); // mullion
      b.add(boxGeo(V(fx - 0.03, (ya + yb) / 2 - 0.025, za), V(fx - 0.0, (ya + yb) / 2 + 0.025, zb)), M.white);
    }
    b.add(boxGeo(V(fx, 0, dz0 - 0.25), V(fx + 0.6, 0.18, dz1 + 0.25)), M.curb);
    b.add(boxGeo(V(fx, 2.3, dz0 - 0.2), V(fx + 0.45, 2.38, dz1 + 0.2)), M.trim);
    // the rooms behind the openings (floor, back, sides, ceiling); lit by an emissive back panel
    this.rooms = new Emissive(this.groups.town);
    const room = (za: number, zb: number, ya: number, yb: number, col: [number, number, number], wallKey: string, wallCol: string) => {
      const mat = lam(wallKey, () => ({ map: rep(wallpaperTex(wallKey + "T", wallCol, mix2(wallCol)), 2, 1) }));
      b.add(boxGeo(V(xi - 3.2, ya - 0.1, za), V(xi, ya, zb)), M.floorW);
      b.add(boxGeo(V(xi - 3.3, ya, za), V(xi - 3.2, yb, zb)), mat);
      b.add(boxGeo(V(xi - 3.2, ya, za - 0.1), V(xi, yb, za)), mat); b.add(boxGeo(V(xi - 3.2, ya, zb), V(xi, yb, zb + 0.1)), mat);
      b.add(boxGeo(V(xi - 3.2, yb, za), V(xi, yb + 0.1, zb)), M.trim);
      const back = new THREE.PlaneGeometry(zb - za - 0.1, (yb - ya) * 0.9).rotateY(Math.PI / 2).translate(xi - 3.18, ya + (yb - ya) * 0.5, (za + zb) / 2);
      const s0 = new THREE.PlaneGeometry(3.1, (yb - ya) * 0.9).translate(xi - 1.6, ya + (yb - ya) * 0.5, za + 0.02);
      const s1 = new THREE.PlaneGeometry(3.1, (yb - ya) * 0.9).rotateY(Math.PI).translate(xi - 1.6, ya + (yb - ya) * 0.5, zb - 0.02);
      return this.rooms.add(mergeGeometries([back, s0, s1].map((g) => g.toNonIndexed()), false)!, col);
    };
    const mix2 = (c: string) => { const n = parseInt(c.slice(1), 16), k = 0.88; return "#" + [16, 8, 0].map((s) => Math.round(((n >> s) & 255) * k).toString(16).padStart(2, "0")).join(""); };
    room(HOME.winZ - 2.2, HOME.winZ + 2.6, 3.0, 5.9, [1.3, 0.95, 0.6], "boyRoom", "#5a6a8a");
    room(HOME.curtZ - 1.6, HOME.curtZ + 1.9, 0, 2.85, [1.6, 1.05, 0.55], "livingRoom", "#8a6a4a");
    room(dz0 - 0.4, dz1 + 0.4, 0, 2.85, [1.4, 0.95, 0.5], "hallRoom", "#7a5c40");
    // bed + poster in the boy's room
    b.add(boxGeo(V(xi - 3.1, 3.0, HOME.winZ + 0.9), V(xi - 1.2, 3.5, HOME.winZ + 2.5)), lam("bedQuilt", () => ({ color: "#3a6ab0" })));
    b.add(quad(V(xi - 3.19, 4.0, HOME.winZ - 1.2), V(xi - 3.19, 4.0, HOME.winZ - 0.4), V(xi - 3.19, 5.1, HOME.winZ - 0.4), V(xi - 3.19, 5.1, HOME.winZ - 1.2)), lam("posterBoy", () => ({ map: posterTex(5) })));
    // door leaf (hinge at the -z jamb, swings inward)
    this.homeDoor = new THREE.Group(); this.homeDoor.position.set(fx - 0.12, 0, dz0);
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.2, 1.1).translate(0, 1.1, 0.55), lam("homeDoorM", () => ({ color: "#2f5f6a" })));
    leaf.castShadow = true; leaf.receiveShadow = true; this.homeDoor.add(leaf); this.groups.town.add(this.homeDoor);
    // curtains in the living-room window (two panels that slide shut)
    const cm = new THREE.MeshLambertMaterial({ map: curtainTex(), side: THREE.DoubleSide });
    for (const s of [-1, 1]) { const c = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 1.35).rotateY(Math.PI / 2), cm); c.position.set(xi - 0.08, 1.65, HOME.curtZ + s * 1.0); c.userData.side = s; c.layers.set(NOINK); this.curtains.push(c); this.groups.town.add(c); }
    // the slamming door across the street (left side, z -110.5): a real leaf + a warm hall behind it
    this.slamDoor = new THREE.Group(); this.slamDoor.position.set(-7.45, 0, -111.06);
    const sl = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.1, 1.12).translate(0, 1.05, 0.56), lam("slamDoorM", () => ({ color: "#5a2a2a" })));
    sl.castShadow = true; this.slamDoor.add(sl); this.groups.town.add(this.slamDoor);
  }

  private shotSun(id: number): THREE.Vector3 {
    let v = this.sunCache.get(id);
    if (v) return v;
    const s = SHOTS[id - 1], L = LIGHTS[s.light];
    if (s.loc === "home" && s.light === "kitchen") v = new THREE.Vector3(1, 0.55, -0.35).normalize();
    else if (s.loc === "home") v = new THREE.Vector3(-0.4, 0.8, 0.3).normalize();
    else if (s.loc === "school") v = new THREE.Vector3(0.5, 0.8, 0.3).normalize();
    else {
      let fx = 0, fz = 0;
      for (let f = s.a; f < s.b; f += 3) { const c = camAt(id, f), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1; fx += x / n; fz += z / n; }
      const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
      const az = THREE.MathUtils.degToRad(s.sunAz ?? L.az), el = THREE.MathUtils.degToRad(s.sunEl ?? L.el);
      const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az);
      v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    }
    this.sunCache.set(id, v);
    return v;
  }

  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private wide(i: number) { while (this.wides.length <= i) this.wides.push(new Actor(this.root, WIDE)); return this.wides[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene, renderH: number) {
    const t = f / FPS, s = SHOTS[id - 1], L = LIGHTS[s.light], SK = SKIES[s.sky];
    const c = camAt(id, f, Q().shake);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.05; cam.far = 9000; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);
    for (const k of Object.keys(this.groups) as Loc[]) this.groups[k].visible = k === s.loc;
    const sunDir = this.shotSun(id);
    this.hemi.intensity = 0.3;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    const indoor = s.loc !== "town";
    const Rr = indoor ? 12 : THREE.MathUtils.clamp(dist * 1.2 + 10, 14, 160);
    const sc0 = indoor ? V(cam.position.x, 1.5, cam.position.z) : focus;
    this.sun.position.copy(sc0).addScaledVector(sunDir, indoor ? 40 : 500); this.sun.target.position.copy(sc0);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = indoor ? 1 : 50; sc.far = indoor ? 90 : 1200; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...LOOK[s.light].bounce); TONE.uSat.value = LOOK[s.light].sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    CARD_K.uGain.value = 1.03 * (L.charGain ?? 1);
    // sky, fog
    const su = this.skyMat.uniforms;
    SK.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = SK.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position); this.sky.visible = s.sky !== "none";
    untone(s.fog, this.fog.color); this.fog.near = s.fogNear; this.fog.far = s.fogFar;
    scene.fog = this.fog; scene.background = null;
    const night = s.sky === "night" || s.sky === "dark" || s.sky === "fest";
    this.moon.visible = night;
    if (night) this.moon.position.copy(cam.position).addScaledVector(MOON_DIR, 1500);
    // town light state
    const glows: Glow[] = [];
    if (s.loc === "town") {
      const near = id === 1 ? 1 : id === 15 ? 8 : -1;
      const lv = this.lamps.map((_, i) => lampsAt(id, t, i === near));
      this.bulbs.set((i) => 0.012 + 0.988 * lv[i]); this.cones.set((i) => lv[i]); this.pools.set((i) => lv[i]);
      for (let i = 0; i < this.lamps.length; i++) if (lv[i] > 0.02) {
        const [x, y, z] = this.lamps[i];
        if (Math.abs(z - cam.position.z) > 140) continue;
        glows.push({ x, y: y - 0.08, z, w: 1.6, r: 2.4 * lv[i], g: 1.6 * lv[i], b: 0.8 * lv[i], a: 0.8 });
        glows.push({ x, y: y - 0.3, z, w: 6, r: 0.5 * lv[i], g: 0.34 * lv[i], b: 0.18 * lv[i], a: 0.6 });
      }
      const wv = windowsAt(id, t);
      this.wins.set((i) => {
        const on = this.winR[i] < wv.frac && !(wv.wave >= 0 && this.winO[i] < wv.wave);
        return on ? 0.75 + 0.25 * Math.sin(this.winO[i] * 40) : s.light === "morning" ? 0.16 : 0.025;
      });
      this.ladders.visible = id === 8;
      const lan = lanternsAt(id);
      this.lans.set((i) => lan ? 0.85 + 0.15 * Math.sin(t * 2.3 + i * 1.7) : 0.05);
      if (lan) for (let i = 0; i < this.lanPos.length; i++) { const [x, y, z] = this.lanPos[i]; if (Math.abs(z - cam.position.z) > 160) continue; glows.push({ x, y, z, w: 1.5, r: 1.6, g: 0.9, b: 0.4, a: 0.75 }); }
      // the family's rooms: boy's room lit while he watches; the living room on lantern night
      const boyRoom = id === 10 ? 1 : id === 12 || id === 13 ? 1 : id === 24 ? 0.55 : id === 14 ? 0.5 : 0.1;
      const living = id === 10 ? 1 : id === 12 ? (t > W.mom - 0.5 ? 1 : 0.3) : id === 13 ? 1 : 0.08;
      const hall = id === 14 ? 0.9 : id === 12 ? (t > W.bed && t < W.bed + 2 ? 1 : 0.1) : 0.1;
      this.rooms.set((i) => [boyRoom, living, hall][i]);
      // doors + curtains
      this.homeDoor.rotation.y = id === 12 ? 1.3 * smoothW((t - W.bed - 0.3) / 0.5) * (1 - smoothW((t - W.bed - 1.6) / 0.5)) : id === 14 ? 1.3 * smoothW((t - W.followed + 0.5) / 0.6) * (1 - smoothW((t - W.other + 0.2) / 0.5)) : 0;
      this.slamDoor.rotation.y = id === 20 ? -1.25 * (1 - smoothW((t - (W.slam - 0.4)) / 0.4)) : 0;
      const shut = id === 13 ? smoothW((t - W.curtains - 0.3) / 1.4) : 0;
      for (const cu of this.curtains) cu.position.z = HOME.curtZ + cu.userData.side * (1.0 - 0.62 * shut);
    }
    if (s.loc === "home") {
      const k = s.light === "kitchen";
      this.kWin.set((i) => (i === 3 ? (k ? 0 : 1) : i === 2 ? (k ? 0.7 : 0) : k ? 1 : 0));
      this.hallDoor.rotation.y = s.light === "homeN" ? 1.35 * smoothW((t - 123.6) / 0.6) : 0;
    }
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0), up = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 1);
    const st = stage(id, t, { pos: cam.position, right, up, fov: c.fov, sun: sunDir, renderH });
    // particles
    this.add2.set(st.pts, cam, renderH); this.dark2.set(st.dark, cam, renderH);
    const sp: Pt[] = [];
    if (night && s.sky !== "fest") stars(sp, cam.position.x, cam.position.z, Math.round(500 * Math.min(1, Q().particles + 0.3)), t);
    this.starPts.set(sp, cam, renderH);
    this.glows.set([...glows, ...st.glows]);
    // cards
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    let ai = 0, wi = 0;
    const used: Actor[] = [];
    for (const p of st.places) {
      const sc2 = p.scale ?? 1;
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y + 1.1 * sc2, p.z), 1.8 * sc2 + 1))) continue;
      const a = p.wide ? this.wide(wi++) : this.actor(ai++);
      const [w, h, k] = p.size ?? [300, 500, 0.5];
      a.r = this.pool.req(p.key, w, h, k, p.draw);
      a.mesh.visible = true;
      a.mesh.position.set(p.x, p.y, p.z);
      a.mesh.rotation.set(p.pitch ?? 0, p.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.roll ?? 0);
      a.mesh.scale.set(p.mirror ? -sc2 : sc2, sc2, sc2);
      a.mesh.castShadow = !!p.shadow || L.actorShadow;
      used.push(a);
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;
    for (let i = wi; i < this.wides.length; i++) this.wides[i].mesh.visible = false;
    let fi = 0;
    const fused: Fx[] = [];
    const lk = L.charTint, gain = (L.charGain ?? 1) * 0.92;
    for (const p of st.fx) {
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y, p.z), Math.max(Math.abs(p.w), p.h)))) continue;
      const ef = this.fx(fi++);
      const k = p.k ?? 1;
      ef.r = this.pool.req(p.key, Math.round(p.cw * k), Math.round(p.ch * k), k, p.draw);
      ef.use(!!p.soft);
      ef.mesh.visible = true;
      ef.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) ef.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      else if (p.yaw !== undefined) ef.mesh.rotation.set(0, p.yaw, p.rot ?? 0);
      else { ef.mesh.quaternion.copy(cam.quaternion); ef.mesh.rotateZ(p.rot ?? 0); }
      ef.mesh.scale.set(p.w, p.h, 1);
      if (p.hdr) ef.mat.color.setScalar(p.hdr);
      else if (p.lit) ef.mat.color.setRGB(lk[0] * gain * p.lit, lk[1] * gain * p.lit, lk[2] * gain * p.lit);
      else ef.mat.color.setScalar(1);
      ef.soft.color.copy(p.soft ? new THREE.Color(1, 1, 1).multiplyScalar(Math.min(1, 0.5 + gain * 0.5)) : ef.mat.color);
      if (p.alpha !== undefined) ef.soft.opacity = p.alpha; else ef.soft.opacity = 1;
      fused.push(ef);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (const a of used) a.bind();
    for (const ef of fused) ef.bind();
    return focus;
  }
}
const smoothW = (x: number) => { const u = Math.max(0, Math.min(1, x)); return u * u * (3 - 2 * u); };
void cobbleHD; void stoneHD;
