// The Death Note short's world: six places built once (each its own group, shown only in its shots):
//   city  — one long city street (concrete towers with per-window lights, shop fronts, street lamps, parked cars,
//           giant TV screens), a schoolyard + school at its north end, a tall building with a rooftop, a skyline.
//   class — a classroom: desks, blackboard, a window wall onto a painted grey city.
//   room  — the student's bedroom at night: desk + lamp, window, bed, shelf.
//   hq    — the investigation HQ: a monitor wall, a chess table, the long table with laptops and files.
//   nroom — the white-haired boy's white room (toy figures, dice, blocks on the floor).
//   ware  — a large empty warehouse with high windows and steel columns.
// update(id, f, camera) poses everything for shot `id` at frame f (pure function of id + f).
import * as THREE from "three";
import { LatheGeometry } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { Batch, boxGeo, V, lam, Kit, setSight, quad } from "./build";
import { ctex, rep, grassHD, planksHD } from "./paint";
import { LIGHTS, LOOK } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { CARD_K } from "./cardshade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage, WIDE } from "./cast";
import { Particles, Glows, Glow, Pt, stars } from "./fx3d";
import { Q } from "./quality";
import { FPS, SHOTS, camAt, V3, Sky, Loc, W, NB_LAND, NBF, SCHOOL_Z, ROOF_Y, CLASS, DESK2, ROOM, SEAT4, PAGE, HQ, DET9, CHESS, TABLE, NROOM, WARE, windowsAt, screensAt, CLACKS, clamp01, smooth } from "./story";

let kitP: Promise<Kit> | null = null;
export const loadKit = () => { if (!kitP) kitP = Promise.resolve({} as Kit); return kitP; };

// ---------------- sky palettes (on-screen colours, 5 stops by elevation in degrees) ----------------
const SKIES: Record<Sky, { c: string[]; e: number[] }> = {
  storm: { c: ["#7a808a", "#666c78", "#4e5462", "#3a3e4c", "#262a36"], e: [0, 5, 14, 30, 70] },
  grey: { c: ["#c8ccd2", "#b4bac4", "#9ea6b4", "#8a94a6", "#76829a"], e: [0, 5, 14, 30, 60] },
  dusk: { c: ["#ffb870", "#f08a6a", "#c0607a", "#6a4a7a", "#2a2850"], e: [0, 4, 10, 22, 50] },
  night: { c: ["#2e3a64", "#222c52", "#18203e", "#10162c", "#080c1c"], e: [0, 4, 10, 22, 50] },
  fest: { c: ["#5a3a5a", "#3e2a48", "#281e38", "#181428", "#0a0816"], e: [0, 4, 10, 22, 50] },
  rain: { c: ["#262c3a", "#1e2430", "#161a26", "#0e121c", "#080a12"], e: [0, 4, 10, 22, 50] },
  none: { c: ["#000000", "#000000", "#000000", "#000000", "#000000"], e: [0, 4, 10, 22, 45] },
};
const MOON_DIR = new THREE.Vector3(-0.35, 0.42, -0.84).normalize();
const rng = (seed: number) => { let s = seed % 2147483647 || 1; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; };

// ---------------- painted textures ----------------
const asphaltTex = (wet = false) => ctex(wet ? "asphaltWet" : "asphalt", 512, 1024, (g, r) => {
  g.fillStyle = wet ? "#3a3c46" : "#55565e"; g.fillRect(0, 0, 512, 1024);
  for (let i = 0; i < 2600; i++) { g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.07)"; g.fillRect(r() * 512, r() * 1024, 2 + r() * 3, 2 + r() * 3); }
  for (let i = 0; i < 8; i++) { g.strokeStyle = "rgba(20,20,26,0.5)"; g.lineWidth = 2; g.beginPath(); let x = r() * 512, y = r() * 1024; g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - 0.5) * 60; y += 20 + r() * 40; g.lineTo(x, y); } g.stroke(); }
  g.fillStyle = "#e8e4d8"; for (let y = 40; y < 1024; y += 256) g.fillRect(250, y, 12, 140);
  if (wet) for (let i = 0; i < 14; i++) { g.fillStyle = "rgba(140,160,200,0.18)"; g.beginPath(); g.ellipse(r() * 512, r() * 1024, 30 + r() * 60, 12 + r() * 20, 0, 0, 7); g.fill(); }
});
const paveTex = () => ctex("paveC", 512, 512, (g, r) => {
  g.fillStyle = "#9a9894"; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 128) for (let x = 0; x < 512; x += 128) { g.fillStyle = ["#a09d98", "#97948f", "#a5a29c"][Math.floor(r() * 3)]; g.fillRect(x + 3, y + 3, 122, 122); }
});
/** one 3.5 x 3.5 m facade cell: wall, a window with a frame and a sill, a floor band */
const cellTex = (key: string, wall: string, glass: string, lit = false) => ctex("cell" + key + (lit ? "L" : ""), 256, 256, (g, r) => {
  g.fillStyle = wall; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 40; i++) { g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.06)"; g.fillRect(r() * 256, r() * 256, 6 + r() * 20, 3 + r() * 8); }
  g.fillStyle = "rgba(0,0,0,0.22)"; g.fillRect(0, 236, 256, 20);
  g.fillStyle = "#2a2a30"; g.fillRect(72, 50, 112, 136);
  g.fillStyle = lit ? (r() < 0.5 ? "#ffd99a" : "#ffe9c4") : glass; g.fillRect(78, 56, 100, 124);
  if (!lit) { g.fillStyle = "rgba(255,255,255,0.18)"; g.beginPath(); g.moveTo(78, 56); g.lineTo(130, 56); g.lineTo(78, 120); g.fill(); }
  g.fillStyle = "#2a2a30"; g.fillRect(126, 56, 4, 124); g.fillStyle = "#d8d4ca"; g.fillRect(66, 184, 124, 8);
});
const FACADES: [string, string, string][] = [["a", "#b8aa98", "#3e5470"], ["b", "#8e98a4", "#2e4460"], ["c", "#c49a7a", "#3a4a64"], ["d", "#a6a49a", "#46566e"], ["e", "#7a8290", "#2a3a52"], ["f", "#d2c6b0", "#40506a"]];
const schoolTex = () => ctex("schoolFacade", 256, 256, (g) => {
  g.fillStyle = "#e6dcc6"; g.fillRect(0, 0, 256, 256); g.fillStyle = "#c9bea6"; g.fillRect(0, 230, 256, 26);
  g.fillStyle = "#3a4050"; g.fillRect(40, 60, 176, 120); g.fillStyle = "#7f97b0"; g.fillRect(46, 66, 164, 108);
  g.fillStyle = "#3a4050"; for (const x of [96, 150]) g.fillRect(x, 66, 6, 108); g.fillRect(46, 112, 164, 5);
});
const clockTex = () => ctex("schoolClock", 256, 256, (g) => {
  g.fillStyle = "#f4eddc"; g.strokeStyle = "#2a2a32"; g.lineWidth = 14; g.beginPath(); g.arc(128, 128, 110, 0, 7); g.fill(); g.stroke();
  g.lineCap = "round"; g.strokeStyle = "#2a2024";
  for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; g.lineWidth = i % 3 ? 5 : 9; g.beginPath(); g.moveTo(128 + 78 * Math.cos(a), 128 + 78 * Math.sin(a)); g.lineTo(128 + 94 * Math.cos(a), 128 + 94 * Math.sin(a)); g.stroke(); }
  g.lineWidth = 12; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + 50 * Math.cos(-2.2), 128 + 50 * Math.sin(-2.2)); g.stroke();
  g.lineWidth = 7; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + 80 * Math.cos(0.4), 128 + 80 * Math.sin(0.4)); g.stroke();
});
/** grey hazy city seen through windows (classroom by day, bedroom / HQ by night) */
const cityBackdrop = (night: boolean) => ctex(night ? "backNight" : "backDay", 2048, 1024, (g, r) => {
  const sky = g.createLinearGradient(0, 0, 0, 1024);
  if (night) { sky.addColorStop(0, "#0a0e1c"); sky.addColorStop(1, "#1e2848"); } else { sky.addColorStop(0, "#a8b0bc"); sky.addColorStop(1, "#d4d8dc"); }
  g.fillStyle = sky; g.fillRect(0, 0, 2048, 1024);
  for (let layer = 0; layer < 3; layer++) {
    const base = night ? ["#1a2036", "#141a2c", "#0c1020"][layer] : ["#bcc2ca", "#9ea6b2", "#7e8896"][layer];
    for (let x = -20; x < 2048;) {
      const w = 40 + r() * 110, h = 180 + r() * (380 + layer * 120), top = 1024 - h - layer * 30;
      g.fillStyle = base; g.fillRect(x, top, w, 1024);
      for (let y = top + 12; y < 1000; y += 22) for (let xx = x + 6; xx < x + w - 8; xx += 16) {
        if (night) { if (r() < 0.32 - layer * 0.06) { g.fillStyle = r() < 0.7 ? "#ffd48a" : "#cfe0ff"; g.fillRect(xx, y, 8, 10); } }
        else if (r() < 0.6) { g.fillStyle = "rgba(60,70,90,0.18)"; g.fillRect(xx, y, 8, 10); }
      }
      x += w + r() * 20;
    }
    if (!night) { g.fillStyle = "rgba(210,214,220,0.35)"; g.fillRect(0, 0, 2048, 1024); }
  }
});
const screenTex = (kind: number) => ctex("screen" + kind, 1024, 576, (g, r) => {
  // kind 1: breaking news (anchor silhouette + headline bar), 2: KIRA, 3: KIRA in the rain (red)
  const bg = g.createLinearGradient(0, 0, 0, 576);
  bg.addColorStop(0, kind === 1 ? "#1d4a9a" : kind === 2 ? "#1a0e12" : "#2a0808"); bg.addColorStop(1, kind === 1 ? "#0e2452" : "#050306");
  g.fillStyle = bg; g.fillRect(0, 0, 1024, 576);
  if (kind === 1) {
    g.fillStyle = "#e9edf5"; g.beginPath(); g.ellipse(330, 250, 74, 84, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(330, 470, 170, 120, 0, Math.PI, 0); g.fill();
    g.fillStyle = "#c22630"; g.fillRect(0, 410, 1024, 80); g.fillStyle = "#fff"; g.font = "bold 58px Arial, sans-serif"; g.fillText("BREAKING NEWS", 40, 470);
    g.fillStyle = "#101828"; g.fillRect(0, 490, 1024, 86); g.fillStyle = "#ffd24a"; g.font = "bold 44px Arial, sans-serif"; g.fillText("WHO IS KIRA ?", 40, 548);
    g.fillStyle = "#ffffff"; g.fillRect(800, 40, 180, 60); g.fillStyle = "#1d4a9a"; g.font = "bold 40px Arial, sans-serif"; g.fillText("LIVE", 845, 84);
  } else {
    g.fillStyle = "rgba(255,255,255,0.06)"; for (let y = 0; y < 576; y += 6) g.fillRect(0, y, 1024, 2);
    g.font = "900 260px 'Arial Black', Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    g.shadowColor = kind === 2 ? "rgba(255,255,255,0.8)" : "rgba(255,40,40,0.9)"; g.shadowBlur = 30;
    g.fillStyle = kind === 2 ? "#f4f4f8" : "#ff3a3a"; g.fillText("KIRA", 512, 270);
    g.shadowBlur = 0; g.fillStyle = "#c22630"; g.fillRect(0, 470, 1024, 70); g.fillStyle = "#fff"; g.font = "bold 40px Arial, sans-serif"; g.fillText("KIRA  •  KIRA  •  KIRA  •  KIRA", 512, 508);
  }
  void r;
});
/** HQ monitors: case graphics (maps with dots, graphs, faces grid, text lines) */
const monTex = (k: number) => ctex("mon" + k, 512, 320, (g, r) => {
  g.fillStyle = ["#0a2a4a", "#062238", "#0e1e3a", "#08283a", "#101a30", "#0a2236"][k % 6]; g.fillRect(0, 0, 512, 320);
  g.strokeStyle = "rgba(120,200,255,0.18)"; g.lineWidth = 1; for (let x = 0; x < 512; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 320); g.stroke(); } for (let y = 0; y < 320; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); }
  const c = "#7fd6ff";
  if (k % 4 === 0) { g.strokeStyle = c; g.lineWidth = 4; g.beginPath(); g.moveTo(20, 260); for (let x = 20; x < 500; x += 20) g.lineTo(x, 260 - (x / 500) * 180 - 30 * r()); g.stroke(); }
  if (k % 4 === 1) { g.fillStyle = "rgba(127,214,255,0.25)"; g.beginPath(); g.ellipse(256, 160, 200, 110, 0, 0, 7); g.fill(); for (let i = 0; i < 26; i++) { g.fillStyle = "#ff4a4a"; g.beginPath(); g.arc(100 + r() * 320, 80 + r() * 160, 5, 0, 7); g.fill(); } }
  if (k % 4 === 2) for (let i = 0; i < 12; i++) { const x = 30 + (i % 4) * 120, y = 30 + Math.floor(i / 4) * 95; g.fillStyle = "#cfe8ff"; g.fillRect(x, y, 90, 80); g.fillStyle = "#3a5a7a"; g.beginPath(); g.ellipse(x + 45, y + 32, 18, 20, 0, 0, 7); g.fill(); g.fillRect(x + 20, y + 56, 50, 24); if (r() < 0.5) { g.strokeStyle = "#ff3a3a"; g.lineWidth = 5; g.beginPath(); g.moveTo(x + 8, y + 8); g.lineTo(x + 82, y + 72); g.stroke(); } }
  if (k % 4 === 3) { g.fillStyle = c; g.font = "bold 40px 'Courier New', monospace"; g.fillText("CASE: KIRA", 30, 70); g.font = "24px 'Courier New', monospace"; for (let i = 0; i < 7; i++) g.fillText("> " + "x".repeat(6 + Math.floor(r() * 18)).replace(/x/g, () => "abcdefghijklmnop0123456789"[Math.floor(r() * 26)]), 30, 120 + i * 28); }
});
const laptopTex = (k: number) => ctex("lap" + k, 256, 160, (g, r) => {
  g.fillStyle = ["#1a3a5a", "#203048", "#2a2a3e"][k % 3]; g.fillRect(0, 0, 256, 160);
  for (let i = 0; i < 6; i++) { g.fillStyle = "rgba(200,230,255,0.6)"; g.fillRect(16, 16 + i * 22, 60 + r() * 160, 8); }
});
const chessTex = () => ctex("chessboard", 512, 512, (g) => {
  g.fillStyle = "#5a3a24"; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x + y) % 2 ? "#3a2a22" : "#e8dcc0"; g.fillRect(32 + x * 56, 32 + y * 56, 56, 56); }
});
const diceTex = (n: number) => ctex("die" + n, 128, 128, (g) => {
  g.fillStyle = "#f6f4ee"; g.fillRect(0, 0, 128, 128); g.fillStyle = "#1a1a22";
  const P: Record<number, [number, number][]> = { 1: [[64, 64]], 2: [[34, 34], [94, 94]], 3: [[30, 30], [64, 64], [98, 98]], 4: [[34, 34], [94, 34], [34, 94], [94, 94]], 5: [[30, 30], [98, 30], [64, 64], [30, 98], [98, 98]], 6: [[34, 28], [94, 28], [34, 64], [94, 64], [34, 100], [94, 100]] };
  for (const [x, y] of P[n]) { g.beginPath(); g.arc(x, y, 11, 0, 7); g.fill(); }
});
const metalTex = () => ctex("corrugated", 256, 256, (g) => {
  g.fillStyle = "#7c848c"; g.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 16) { g.fillStyle = "rgba(0,0,0,0.16)"; g.fillRect(x, 0, 6, 256); g.fillStyle = "rgba(255,255,255,0.08)"; g.fillRect(x + 8, 0, 3, 256); }
});
const concreteTex = () => ctex("concreteF", 512, 512, (g, r) => {
  g.fillStyle = "#8a8a86"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 60; i++) { g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.07)"; g.beginPath(); g.ellipse(r() * 512, r() * 512, 20 + r() * 60, 10 + r() * 40, r() * 3, 0, 7); g.fill(); }
  g.strokeStyle = "rgba(40,40,40,0.35)"; g.lineWidth = 3; g.strokeRect(0, 0, 512, 512);
});
const tileWTex = () => ctex("whiteTile", 512, 512, (g) => {
  g.fillStyle = "#f2f2f0"; g.fillRect(0, 0, 512, 512); g.strokeStyle = "rgba(150,155,170,0.4)"; g.lineWidth = 3;
  for (let k = 0; k <= 512; k += 128) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, 512); g.moveTo(0, k); g.lineTo(512, k); g.stroke(); }
});
const boardTex = () => ctex("blackboard", 512, 256, (g, r) => {
  g.fillStyle = "#2c4a3c"; g.fillRect(0, 0, 512, 256); g.strokeStyle = "rgba(240,240,230,0.7)"; g.lineWidth = 3;
  for (let l = 0; l < 5; l++) { g.beginPath(); let x = 30; const y = 40 + l * 40; g.moveTo(x, y); for (let k = 0; k < 20; k++) { x += 10 + 6 * r(); g.lineTo(x, y - 4 - 8 * r()); } g.stroke(); }
  g.beginPath(); g.arc(400, 130, 50, 0, 7); g.stroke(); g.beginPath(); g.moveTo(350, 130); g.lineTo(450, 130); g.stroke();
});
const wallTex = (key: string, col: string) => ctex(key, 256, 256, (g, r) => {
  g.fillStyle = col; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 40; i++) { g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.05)"; g.beginPath(); g.ellipse(r() * 256, r() * 256, 10 + r() * 40, 6 + r() * 20, 0, 0, 7); g.fill(); }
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
  build() {
    const n = this.parts.reduce((s, p) => s + p.attributes.position.count, 0), pos = new Float32Array(Math.max(3, n * 3));
    let o = 0; for (const p of this.parts) { pos.set(p.attributes.position.array as Float32Array, o); o += p.attributes.position.count * 3; }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    this.col = new Float32Array(Math.max(3, n * 3)); geo.setAttribute("color", new THREE.BufferAttribute(this.col, 3));
    this.mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, fog: !this.additive, side: THREE.DoubleSide,
      ...(this.additive ? { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false } : {}) }));
    this.mesh.layers.set(NOINK); this.mesh.frustumCulled = false; this.mesh.renderOrder = this.additive ? 4 : 0;
    this.parent.add(this.mesh); this.parts = [];
  }
  set(k: (i: number) => number) {
    const c = this.col!;
    this.items.forEach((it, i) => { const a = k(i); for (let v = it.v0; v < it.v1; v++) { c[v * 3] = it.base[0] * a; c[v * 3 + 1] = it.base[1] * a; c[v * 3 + 2] = it.base[2] * a; } });
    (this.mesh.geometry.attributes.color as THREE.BufferAttribute).needsUpdate = true;
  }
}
/** unlit textured panel (screens, monitors, backdrops); colour scaled per frame for glow */
const panel = (parent: THREE.Object3D, tex: THREE.Texture, w: number, h: number, pos: V3, yaw: number, fog = true) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, fog, toneMapped: true }));
  m.position.set(...pos); m.rotation.y = yaw; m.layers.set(NOINK); parent.add(m); return m;
};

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
  private wins!: Emissive; private winR: number[] = [];
  private bulbs!: Emissive; private lampPos: V3[] = [];
  private skyDay!: THREE.Mesh; private skyNight!: THREE.Mesh;
  private screens: { m: THREE.Mesh; w: number }[] = [];
  private monitors: THREE.Mesh[] = [];
  private notebook!: THREE.Group; private deskLamp!: Emissive; private hqLights!: Emissive; private wareWins!: Emissive;
  private chessMover!: THREE.Group; private rain!: THREE.Mesh; private rainPos!: Float32Array;
  private road!: THREE.Mesh; private roadWet!: THREE.Mesh;
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();
  private sunCache = new Map<number, THREE.Vector3>();

  constructor(kit: Kit) {
    void kit;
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
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 0.3);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(Q().shadowMap, Q().shadowMap);
    R.add(this.hemi, this.sun, this.sun.target);
    const spr = (col: THREE.Color, tex: "radial" | "disc", order: number, add = true) => {
      const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d")!;
      if (tex === "disc") { g.fillStyle = "#fff"; g.beginPath(); g.arc(128, 128, 124, 0, Math.PI * 2); g.fill(); g.fillStyle = "rgba(150,160,190,0.35)"; for (const [x, y, rr] of [[90, 100, 26], [160, 150, 18], [120, 175, 12]]) { g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill(); } }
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
    this.add2 = new Particles(R, Math.round(3000 * Math.max(1, P)), true);
    this.dark2 = new Particles(R, Math.round(1500 * Math.max(1, P)), false);
    this.starPts = new Particles(R, 900, true, 0.8);
    this.glows = new Glows(R);

    const G = (): THREE.Group => { const g = new THREE.Group(); R.add(g); return g; };
    this.groups = { city: G(), class: G(), room: G(), hq: G(), nroom: G(), ware: G() };
    setSight([]);
    const r = rng(11);
    const M = {
      grass: lam("dnGrass", () => ({ map: rep(grassHD(), 1, 1), color: "#8a9a80" })),
      pave: lam("dnPave", () => ({ map: rep(paveTex(), 60, 60) })),
      side: lam("dnSide", () => ({ map: rep(paveTex(), 1, 60) })),
      curb: lam("dnCurb", () => ({ color: "#b0aca4" })),
      iron: lam("dnIron", () => ({ color: "#3a3e46" })),
      white: lam("dnWhite", () => ({ color: "#eeece6" })),
      roofTop: lam("dnRoofTop", () => ({ color: "#6e7076" })),
      tank: lam("dnTank", () => ({ color: "#9aa0a6" })),
      wood: lam("dnWood", () => ({ color: "#8a6444" })),
      woodL: lam("dnWoodL", () => ({ color: "#c49a6a" })),
      floorW: lam("dnFloor", () => ({ map: rep(planksHD(), 2, 2) })),
      dark: lam("dnDark", () => ({ color: "#2a2c34" })),
      black: lam("dnBlack", () => ({ color: "#121216" })),
      paper: lam("dnPaper", () => ({ color: "#f2efe6" })),
      skyline: lam("dnSkyline", () => ({ map: rep(cellTex("sky", "#8c94a0", "#3a4a62"), 1, 1) })),
    };
    // =============== the city ===============
    const C = this.groups.city;
    {
      const b = new Batch(), sb = new Batch();
      const gnd = new THREE.PlaneGeometry(1200, 1200).rotateX(-Math.PI / 2); b.add(gnd, M.pave);
      const grass = new THREE.PlaneGeometry(56, 54).rotateX(-Math.PI / 2).translate(0, 0.01, 93); b.add(grass, M.grass);
      // road + sidewalks
      const road = new THREE.PlaneGeometry(10, 270).rotateX(-Math.PI / 2).translate(0, 0.012, 64 - 135);
      this.road = new THREE.Mesh(road, lam("dnRoad", () => ({ map: rep(asphaltTex(), 1, 26) }))); this.road.receiveShadow = true; C.add(this.road);
      this.roadWet = new THREE.Mesh(road.clone(), lam("dnRoadWet", () => ({ map: rep(asphaltTex(true), 1, 26) }))); this.roadWet.receiveShadow = true; C.add(this.roadWet);
      for (const s of [-1, 1]) {
        b.add(boxGeo(V(s < 0 ? -8 : 5, 0, -206), V(s < 0 ? -5 : 8, 0.12, 64)), M.side);
        b.add(boxGeo(V(s < 0 ? -5.15 : 5, 0, -206), V(s < 0 ? -5 : 5.15, 0.14, 64)), M.curb);
      }
      for (let k = 0; k < 7; k++) b.add(boxGeo(V(-4.6 + k * 1.4, 0, -27.5), V(-4.0 + k * 1.4, 0.02, -24.5)), M.white); // crosswalk
      for (let k = 0; k < 7; k++) b.add(boxGeo(V(-4.6 + k * 1.4, 0, -127.5), V(-4.0 + k * 1.4, 0.02, -124.5)), M.white);
      // street-front towers: fronts at x = +-8; the rooftop tower on the left at z -170 .. -186
      this.wins = new Emissive(C);
      const cellMat = FACADES.map(([k, wall, glass]) => lam("dnCell" + k, () => ({ map: cellTex(k, wall, glass) })));
      const tower = (x0: number, x1: number, z0: number, z1: number, h: number, mi: number, front: number) => {
        sb.add(boxGeo(V(x0, 0, z0), V(x1, h, z1), 3.5), cellMat[mi]);
        sb.add(boxGeo(V(x0 - 0.2, h, z0 - 0.2), V(x1 + 0.2, h + 0.5, z1 + 0.2)), M.roofTop);
        // lit-window quads on the street face, on the 3.5 m grid of the facade cell
        const fx = front > 0 ? x1 + 0.03 : x0 - 0.03, n = Math.floor((z1 - z0) / 3.5), fl = Math.floor(h / 3.5);
        for (let i = 0; i < n; i++) for (let j = 1; j < fl; j++) {
          const zc = z0 + (i + 0.5) * ((z1 - z0) / n) , yc = j * 3.5 + 1.75 - 0.07 * 3.5;
          const g = new THREE.PlaneGeometry(1.37, 1.7).rotateY(front > 0 ? Math.PI / 2 : -Math.PI / 2).translate(fx, yc + 0.15, zc);
          const w = r(); this.wins.add(g, w < 0.7 ? [2.2, 1.5, 0.75] : w < 0.9 ? [1.8, 1.45, 1.0] : [0.9, 1.2, 1.8]); this.winR.push(r());
        }
        // ground floor: shop band + awning
        const sx = front > 0 ? x1 : x0, s2 = front > 0 ? 1 : -1;
        sb.add(boxGeo(V(Math.min(sx, sx + s2 * 0.05), 0, z0 + 0.3), V(Math.max(sx, sx + s2 * 0.05), 3.0, z1 - 0.3)), M.dark);
        const aw = lam("dnAwn" + (mi % 4), () => ({ color: ["#c0453c", "#3a7a6a", "#d9a03a", "#4a5a9a"][mi % 4] }));
        b.add(boxGeo(V(Math.min(sx, sx + s2 * 1.4), 3.0, z0 + 0.6), V(Math.max(sx, sx + s2 * 1.4), 3.25, z1 - 0.6)), aw);
        const sg = new THREE.PlaneGeometry(z1 - z0 - 1.4, 2.2).rotateY(front > 0 ? Math.PI / 2 : -Math.PI / 2).translate(sx + s2 * 0.08, 1.4, (z0 + z1) / 2);
        this.wins.add(sg, [1.6, 1.3, 0.9]); this.winR.push(r() * 0.5);
      };
      for (const s of [-1, 1]) {
        let z = 62;
        while (z > -205) {
          const w = 10 + r() * 8, z1 = z, z0 = z - w;
          if (s < 0 && z0 < -168 && z1 > -188) { z = -188; continue; }
          const h = 12 + r() * 30, d = 14;
          if (s > 0) tower(8, 8 + d, z0, z1, h, Math.floor(r() * 6), -1); else tower(-8 - d, -8, z0, z1, h, Math.floor(r() * 6), 1);
          z = z0 - 0.6;
        }
      }
      // the rooftop tower + the roof details (parapet, water tank, vents, an antenna)
      tower(-25, -8, -186, -170, ROOF_Y - 0.5, 4, 1);
      const ry = ROOF_Y;
      for (const [a, c] of [[V(-25, ry, -186), V(-24.7, ry + 0.45, -170)], [V(-8.3, ry, -186), V(-8, ry + 0.45, -170)], [V(-25, ry, -186), V(-8, ry + 0.45, -185.7)], [V(-25, ry, -170.3), V(-8, ry + 0.45, -170)]] as const) b.add(boxGeo(a, c), M.curb);
      b.add(new THREE.CylinderGeometry(1.4, 1.4, 2.6, 18).translate(-20, ry + 2.6, -182), M.tank);
      for (const [x, z] of [[-21.4, -183.4], [-18.6, -183.4], [-21.4, -180.6], [-18.6, -180.6]]) b.add(boxGeo(V(x - 0.1, ry, z - 0.1), V(x + 0.1, ry + 1.3, z + 0.1)), M.iron);
      for (const [x, z] of [[-14, -184], [-12, -173], [-21, -174]]) b.add(boxGeo(V(x - 0.8, ry, z - 0.6), V(x + 0.8, ry + 1.1, z + 0.6)), M.tank);
      b.add(new THREE.CylinderGeometry(0.05, 0.08, 7, 6).translate(-16, ry + 3.5, -176), M.iron);
      // street lamps
      for (let z = 56; z > -200; z -= 16) for (const s of [-1, 1]) {
        const x = s * 5.7, zz = z + (s > 0 ? 8 : 0);
        b.add(new THREE.CylinderGeometry(0.07, 0.1, 6, 8).translate(x, 3, zz), M.iron);
        b.add(new THREE.CylinderGeometry(0.04, 0.04, 1.4, 6).rotateZ(Math.PI / 2).translate(x - s * 0.7, 6, zz), M.iron);
        this.lampPos.push([x - s * 1.35, 5.92, zz]);
      }
      // parked cars along the curbs
      const car = (x: number, z: number, col: string) => {
        const cm = lam("dnCar" + col, () => ({ color: col }));
        b.add(boxGeo(V(x - 0.9, 0.3, z - 2.1), V(x + 0.9, 1.0, z + 2.1)), cm);
        b.add(boxGeo(V(x - 0.8, 1.0, z - 1.1), V(x + 0.8, 1.55, z + 0.9)), cm);
        b.add(boxGeo(V(x - 0.82, 1.05, z - 1.0), V(x + 0.82, 1.48, z + 0.8)), lam("dnGlass", () => ({ color: "#3a4a5e" })));
        for (const [dx, dz] of [[-0.85, -1.4], [0.85, -1.4], [-0.85, 1.4], [0.85, 1.4]]) b.add(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 14).rotateZ(Math.PI / 2).translate(x + dx, 0.34, z + dz), M.black);
      };
      [[3.8, -8, "#c8453c"], [-3.8, -46, "#3a6a9a"], [3.8, -64, "#e0d8c8"], [-3.8, -108, "#2a2a30"], [3.8, -150, "#6a8a5a"], [-3.8, 20, "#d9b23a"], [3.8, 34, "#5a5a66"]].forEach(([x, z, c]) => car(x as number, z as number, c as string));
      // little street trees in pits
      const leaf = lam("dnLeaf", () => ({ color: "#5a8a4a" })), bark = lam("dnBark", () => ({ color: "#6a4a34" }));
      for (let z = 48; z > -200; z -= 24) for (const s of [-1, 1]) {
        const x = s * 6.6, zz = z - (s > 0 ? 12 : 0); if (Math.abs(zz + 30) < 6 || Math.abs(zz + 140) < 8) continue;
        b.add(new THREE.CylinderGeometry(0.1, 0.14, 2.4, 8).translate(x, 1.2, zz), bark);
        b.add(new THREE.IcosahedronGeometry(1.2, 1).scale(1, 1.2, 1).translate(x, 3.1, zz), leaf);
      }
      // the schoolyard: school building with a clock, a low fence, trees, benches
      sb.add(boxGeo(V(-32, 0, SCHOOL_Z), V(32, 13, SCHOOL_Z + 14), 3.5), lam("dnSchool", () => ({ map: schoolTex() })));
      sb.add(boxGeo(V(-32.4, 13, SCHOOL_Z - 0.4), V(32.4, 13.8, SCHOOL_Z + 14.4)), M.roofTop);
      sb.add(boxGeo(V(-5, 13, SCHOOL_Z), V(5, 17, SCHOOL_Z + 6), 3.5), lam("dnSchool", () => ({ map: schoolTex() })));
      b.add(quad(V(1.6, 13.5, SCHOOL_Z - 0.05), V(-1.6, 13.5, SCHOOL_Z - 0.05), V(-1.6, 16.7, SCHOOL_Z - 0.05), V(1.6, 16.7, SCHOOL_Z - 0.05)), lam("dnClock", () => ({ map: clockTex() })));
      b.add(boxGeo(V(-3, 0, SCHOOL_Z - 2.5), V(3, 0.3, SCHOOL_Z)), M.curb);
      b.add(boxGeo(V(-3.2, 3.6, SCHOOL_Z - 2.6), V(3.2, 3.8, SCHOOL_Z)), M.white);
      for (let x = -27; x <= 27; x += 1.5) b.add(boxGeo(V(x - 0.04, 0, 66), V(x + 0.04, 1.2, 66.08)), M.iron);
      b.add(boxGeo(V(-27, 1.1, 66), V(27, 1.16, 66.08)), M.iron);
      for (const [x, z, h] of [[-14, 104, 7], [-20, 84, 6], [16, 110, 7.5], [21, 80, 6.2], [-7, 74, 5.5], [9, 70, 5]]) {
        b.add(new THREE.CylinderGeometry(0.18, 0.26, h * 0.5, 8).translate(x, h * 0.25, z), bark);
        b.add(new THREE.IcosahedronGeometry(h * 0.32, 1).scale(1, 1.15, 1).translate(x, h * 0.62, z), leaf);
        b.add(new THREE.IcosahedronGeometry(h * 0.22, 1).translate(x + h * 0.18, h * 0.5, z + 0.4), leaf);
      }
      for (const [x, z] of [[-6, 100], [8, 98]]) { b.add(boxGeo(V(x - 1, 0.42, z - 0.25), V(x + 1, 0.5, z + 0.25)), M.woodL); for (const dx of [-0.85, 0.85]) b.add(boxGeo(V(x + dx - 0.05, 0, z - 0.2), V(x + dx + 0.05, 0.42, z + 0.2)), M.iron); }
      // skyline: blocks behind the street, day (lit) and night (unlit, painted windows) twins
      const sky = new Batch(), skyG: THREE.BufferGeometry[] = [];
      for (let i = 0; i < 260; i++) {
        const s = r() < 0.5 ? -1 : 1, x = s * (30 + r() * 210), z = 150 - r() * 470;
        if (Math.abs(x) < 46 && z > 60) continue;
        const w = 10 + r() * 16, d = 10 + r() * 16, h = 18 + r() * 70 + (Math.abs(x) > 120 ? 30 : 0);
        skyG.push(boxGeo(V(x - w / 2, 0, z - d / 2), V(x + w / 2, h, z + d / 2), 3.5)!);
      }
      const sg = mergeGeometries(skyG, false)!;
      sky.add(sg, M.skyline); sky.build(C, false);
      this.skyDay = C.children[C.children.length - 1] as THREE.Mesh;
      this.skyNight = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ map: rep(cellTex("skyN", "#1a2036", "#0e1424", true), 1, 1), color: new THREE.Color(0.55, 0.55, 0.62), fog: true }));
      this.skyNight.layers.set(NOINK); C.add(this.skyNight);
      b.build(C); sb.build(C);
      // TV screens on the facades (left x -7.9 faces +x, right x 7.9 faces -x) + a big one far down the street
      for (const [x, y, z, w, h, yaw] of [[-7.94, 11.5, -86, 9, 5.1, Math.PI / 2], [7.94, 9.5, -96, 8, 4.5, -Math.PI / 2], [-7.94, 7.5, -104, 6, 3.4, Math.PI / 2], [7.94, 14, -79, 10, 5.6, -Math.PI / 2], [0, 18, -206, 20, 11.25, 0]] as const) {
        b.add(boxGeo(V(x - (yaw === 0 ? w / 2 + 0.3 : 0.25), y - h / 2 - 0.3, z - (yaw === 0 ? 0.3 : w / 2 + 0.3)), V(x + (yaw === 0 ? w / 2 + 0.3 : 0.25), y + h / 2 + 0.3, z + (yaw === 0 ? 0 : w / 2 + 0.3))), M.black);
        const m = panel(C, screenTex(1), w, h, [x + (yaw === Math.PI / 2 ? 0.27 : yaw === -Math.PI / 2 ? -0.27 : 0), y, z + (yaw === 0 ? 0.05 : 0)], yaw);
        this.screens.push({ m, w });
      }
      b.build(C);
    }
    this.wins.build();
    this.bulbs = new Emissive(C);
    for (const [x, y, z] of this.lampPos) this.bulbs.add(new THREE.BoxGeometry(0.5, 0.1, 0.24).translate(x, y, z), [4.0, 3.2, 2.2]);
    this.bulbs.build();
    // the notebook (3D): black cover, cream page block
    {
      this.notebook = new THREE.Group();
      const cover = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.024, 0.27), lam("nbCover", () => ({ color: "#141418" })));
      const pages = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.018, 0.262), lam("nbPages", () => ({ color: "#efe8d2" })));
      pages.position.x = 0.006;
      cover.castShadow = true; pages.castShadow = true; cover.receiveShadow = true;
      const spine = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.026, 0.272), lam("nbCover", () => ({ color: "#141418" }))); spine.position.x = -0.1;
      this.notebook.add(pages, cover, spine); cover.scale.set(1, 1, 1); cover.position.y = 0.0;
      // cover = two thin plates around the page block
      cover.geometry = new THREE.BoxGeometry(0.2, 0.003, 0.27); cover.position.y = 0.0105;
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.003, 0.27), lam("nbCover", () => ({ color: "#141418" }))); back.position.y = -0.0105; back.castShadow = true;
      this.notebook.add(back);
      C.add(this.notebook);
    }
    // =============== the classroom ===============
    {
      const CL = this.groups.class, b = new Batch(), f = new Batch(), [cx, , cz] = CLASS;
      const wallM = lam("clWall", () => ({ map: rep(wallTex("clWallT", "#e8e0cc"), 3, 1) })), lowM = lam("clLow", () => ({ color: "#7a9aa8" }));
      b.add(boxGeo(V(cx - 5, -0.1, cz - 6), V(cx + 4.6, 0, cz + 6)), M.floorW);
      b.add(boxGeo(V(cx - 5, 3.3, cz - 6), V(cx + 4.6, 3.4, cz + 6), 0, true), lam("clCeil", () => ({ color: "#ece8dc" })));
      b.add(boxGeo(V(cx - 5.2, 0, cz - 6), V(cx - 5, 3.3, cz + 6)), wallM);
      b.add(boxGeo(V(cx - 5, 0, cz - 6.2), V(cx + 4.6, 3.3, cz - 6)), wallM);
      b.add(boxGeo(V(cx - 5, 0, cz + 6), V(cx + 4.6, 3.3, cz + 6.2)), wallM);
      b.add(boxGeo(V(cx - 5, 0, cz - 5.99), V(cx + 4.6, 0.9, cz - 5.95)), lowM);
      // window wall at x +4.6: sill to 0.9, three big openings z -5..-2, -1.5..1.5, 2..5 up to 2.8
      const xw = cx + 4.6;
      b.add(boxGeo(V(xw, 0, cz - 6), V(xw + 0.25, 0.9, cz + 6)), wallM); b.add(boxGeo(V(xw, 2.8, cz - 6), V(xw + 0.25, 3.3, cz + 6)), wallM);
      for (const [a, c] of [[-6, -5], [-2, -1.5], [1.5, 2], [5, 6]]) b.add(boxGeo(V(xw, 0.9, cz + a), V(xw + 0.25, 2.8, cz + c)), wallM);
      for (const [a, c] of [[-5, -2], [-1.5, 1.5], [2, 5]]) {
        b.add(boxGeo(V(xw - 0.05, 1.82, cz + a), V(xw + 0.05, 1.88, cz + c)), M.white);
        b.add(boxGeo(V(xw - 0.05, 0.9, cz + (a + c) / 2 - 0.03), V(xw + 0.05, 2.8, cz + (a + c) / 2 + 0.03)), M.white);
        b.add(boxGeo(V(xw - 0.2, 0.86, cz + a), V(xw + 0.05, 0.92, cz + c)), M.white);
      }
      // the grey city beyond the glass
      panel(CL, cityBackdrop(false), 96, 48, [cx + 14, 8, cz], -Math.PI / 2, true);
      // blackboard, a clock, posters
      b.add(boxGeo(V(cx - 3, 0.9, cz - 5.98), V(cx + 2.4, 2.4, cz - 5.92)), lam("clBoard", () => ({ map: boardTex() })));
      // desks + chairs (rows facing -z); the student's desk is the one by the window
      const desk = (x: number, z: number) => {
        f.add(boxGeo(V(x - 0.32, 0.72, z - 0.25), V(x + 0.32, 0.76, z + 0.25)), M.woodL);
        for (const [dx, dz] of [[-0.28, -0.21], [0.28, -0.21], [-0.28, 0.21], [0.28, 0.21]]) f.add(boxGeo(V(x + dx - 0.02, 0, z + dz - 0.02), V(x + dx + 0.02, 0.72, z + dz + 0.02)), M.iron);
      };
      const chair = (x: number, z: number) => {
        f.add(boxGeo(V(x - 0.2, 0.43, z - 0.2), V(x + 0.2, 0.46, z + 0.2)), M.woodL);
        f.add(boxGeo(V(x - 0.2, 0.46, z + 0.18), V(x + 0.2, 0.86, z + 0.21)), M.woodL);
        for (const [dx, dz] of [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]]) f.add(boxGeo(V(x + dx - 0.015, 0, z + dz - 0.015), V(x + dx + 0.015, 0.43, z + dz + 0.015)), M.iron);
      };
      for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const x = cx - 3.2 + j * 1.7, z = cz - 3 + i * 1.6; desk(x, z - 0.45); chair(x, z); }
      desk(DESK2[0] + 0.58, DESK2[2] - 0.05);
      f.add(boxGeo(V(DESK2[0] - 0.22, 0.43, DESK2[2] - 0.2), V(DESK2[0] + 0.18, 0.46, DESK2[2] + 0.2)), M.woodL); f.add(boxGeo(V(DESK2[0] - 0.24, 0.46, DESK2[2] - 0.2), V(DESK2[0] - 0.21, 0.86, DESK2[2] + 0.2)), M.woodL);
      for (const [dx, dz] of [[-0.19, -0.17], [0.15, -0.17], [-0.19, 0.17], [0.15, 0.17]]) f.add(boxGeo(V(DESK2[0] + dx - 0.015, 0, DESK2[2] + dz - 0.015), V(DESK2[0] + dx + 0.015, 0.43, DESK2[2] + dz + 0.015)), M.iron);
      f.add(boxGeo(V(DESK2[0] + 0.4, 0.76, DESK2[2] + 0.02), V(DESK2[0] + 0.7, 0.79, DESK2[2] + 0.22)), lam("clBook", () => ({ color: "#c8453c" })));
      b.build(CL, false); f.build(CL);
      const lights = new Emissive(CL);
      for (let i = 0; i < 3; i++) lights.add(new THREE.PlaneGeometry(1.2, 0.4).rotateX(Math.PI / 2).translate(cx - 2 + i * 2, 3.29, cz), [2.2, 2.2, 2.1]);
      lights.build(); lights.set(() => 1);
    }
    // =============== the bedroom ===============
    {
      const RM = this.groups.room, b = new Batch(), f = new Batch(), [rx, , rz] = ROOM;
      const wallM = lam("rmWall", () => ({ map: rep(wallTex("rmWallT", "#5a6a8a"), 2, 1) }));
      b.add(boxGeo(V(rx - 3, -0.1, rz - 2.3), V(rx + 3, 0, rz + 2.7)), M.floorW);
      b.add(boxGeo(V(rx - 3, 3.2, rz - 2.3), V(rx + 3, 3.3, rz + 2.7), 0, true), lam("rmCeil", () => ({ color: "#c8c4bc" })));
      b.add(boxGeo(V(rx - 3.2, 0, rz - 2.3), V(rx - 3, 3.2, rz + 2.7)), wallM);
      b.add(boxGeo(V(rx + 3, 0, rz - 2.3), V(rx + 3.2, 3.2, rz + 2.7)), wallM);
      b.add(boxGeo(V(rx - 3, 0, rz + 2.7), V(rx + 3, 3.2, rz + 2.9)), wallM);
      // back wall (-z) with a window over the desk (x -0.8 .. 0.8, y 1.2 .. 2.5)
      const zb = rz - 2.5;
      b.add(boxGeo(V(rx - 3, 0, zb), V(rx - 0.8, 3.2, zb + 0.2)), wallM); b.add(boxGeo(V(rx + 0.8, 0, zb), V(rx + 3, 3.2, zb + 0.2)), wallM);
      b.add(boxGeo(V(rx - 0.8, 0, zb), V(rx + 0.8, 1.2, zb + 0.2)), wallM); b.add(boxGeo(V(rx - 0.8, 2.5, zb), V(rx + 0.8, 3.2, zb + 0.2)), wallM);
      b.add(boxGeo(V(rx - 0.03, 1.2, zb + 0.1), V(rx + 0.03, 2.5, zb + 0.16)), M.white); b.add(boxGeo(V(rx - 0.8, 1.83, zb + 0.1), V(rx + 0.8, 1.88, zb + 0.16)), M.white);
      panel(RM, cityBackdrop(true), 40, 20, [rx, 4.0, rz - 9], 0, true);
      // desk, chair, shelf with books, bed, poster
      f.add(boxGeo(V(rx - 0.75, 0.73, rz - 2.3), V(rx + 0.75, 0.77, rz - 1.62)), M.wood);
      for (const x of [-0.7, 0.7]) f.add(boxGeo(V(rx + x - 0.04, 0, rz - 2.28), V(rx + x + 0.04, 0.73, rz - 1.66)), M.wood);
      f.add(boxGeo(V(rx + 0.25, 0, rz - 2.26), V(rx + 0.7, 0.72, rz - 1.7)), M.wood);
      const [sx, , sz] = SEAT4;
      f.add(boxGeo(V(sx - 0.22, 0.44, sz - 0.2), V(sx + 0.22, 0.48, sz + 0.24)), M.dark);
      f.add(boxGeo(V(sx - 0.22, 0.48, sz + 0.2), V(sx + 0.22, 1.05, sz + 0.25)), M.dark);
      f.add(new THREE.CylinderGeometry(0.03, 0.03, 0.44, 6).translate(sx, 0.22, sz), M.iron);
      for (let k = 0; k < 2; k++) {
        f.add(boxGeo(V(rx + 1.3, 1.1 + k * 0.5, rz - 2.3), V(rx + 2.6, 1.13 + k * 0.5, rz - 2.05)), M.wood);
        for (let i = 0; i < 9; i++) f.add(boxGeo(V(rx + 1.35 + i * 0.13, 1.13 + k * 0.5, rz - 2.28), V(rx + 1.45 + i * 0.13, 1.43 + k * 0.5 - (i % 3) * 0.04, rz - 2.08)), lam("rmBook" + (i % 4), () => ({ color: ["#8a3a3a", "#3a5a8a", "#c8a04a", "#4a6a4a"][i % 4] })));
      }
      f.add(boxGeo(V(rx - 2.95, 0, rz + 0.4), V(rx - 1.9, 0.5, rz + 2.6)), M.wood);
      f.add(boxGeo(V(rx - 2.92, 0.5, rz + 0.45), V(rx - 1.93, 0.62, rz + 2.55)), lam("rmQuilt", () => ({ color: "#3a4a7a" })));
      // desk lamp: base, arm, shade (+ emissive bulb)
      const lx = rx - 0.55, lz = rz - 2.12;
      f.add(new THREE.CylinderGeometry(0.08, 0.09, 0.03, 14).translate(lx, 0.785, lz), M.iron);
      f.add(new THREE.CylinderGeometry(0.012, 0.012, 0.42, 6).rotateZ(-0.35).translate(lx + 0.07, 0.99, lz), M.iron);
      f.add(new THREE.ConeGeometry(0.1, 0.14, 16, 1, true).rotateZ(2.2).translate(lx + 0.2, 1.17, lz + 0.03), lam("rmShade", () => ({ color: "#2a4a3a", side: THREE.DoubleSide })));
      b.build(RM, false); f.build(RM);
      this.deskLamp = new Emissive(RM); this.deskLamp.add(new THREE.SphereGeometry(0.035, 10, 8).translate(lx + 0.24, 1.13, lz + 0.03), [5, 3.8, 2.2]); this.deskLamp.build();
    }
    // =============== the HQ ===============
    {
      const HQG = this.groups.hq, b = new Batch(), f = new Batch(), [hx, , hz] = HQ;
      const wallM = lam("hqWall", () => ({ map: rep(wallTex("hqWallT", "#3a4250"), 4, 1) }));
      b.add(boxGeo(V(hx - 10, -0.1, hz - 12), V(hx + 8, 0, hz + 15)), lam("hqCarpet", () => ({ map: rep(wallTex("hqCarpetT", "#2c303a"), 8, 8) })));
      b.add(boxGeo(V(hx - 10, 4, hz - 12), V(hx + 8, 4.1, hz + 15), 0, true), lam("hqCeil", () => ({ color: "#2a2e36" })));
      b.add(boxGeo(V(hx - 10.2, 0, hz - 12), V(hx - 10, 4, hz + 15)), wallM);
      b.add(boxGeo(V(hx - 10, 0, hz - 12.2), V(hx + 8, 4, hz - 11)), wallM);
      b.add(boxGeo(V(hx - 10, 0, hz + 15), V(hx + 8, 4, hz + 15.2)), wallM);
      // east wall with tall windows onto the night city
      for (const [a, c] of [[-12, -4], [-1, 0.6], [4, 5.6], [9, 15]]) b.add(boxGeo(V(hx + 8, 0, hz + a), V(hx + 8.2, 4, hz + c)), wallM);
      for (const [a, c] of [[-4, -1], [0.6, 4], [5.6, 9]]) { b.add(boxGeo(V(hx + 8, 0, hz + a), V(hx + 8.2, 0.6, hz + c)), wallM); b.add(boxGeo(V(hx + 8, 3.5, hz + a), V(hx + 8.2, 4, hz + c)), wallM); }
      panel(HQG, cityBackdrop(true), 90, 45, [hx + 20, 8, hz + 2], -Math.PI / 2, true);
      // the monitor wall (z = 789): 5 x 3 monitors over a long counter with keyboards; sweets on a tray by the chair
      const mz = hz - 10.9;
      b.add(boxGeo(V(hx - 4.4, 0.6, mz), V(hx + 4.4, 4, mz + 0.15)), M.black);
      f.add(boxGeo(V(hx - 4, 0, mz + 0.15), V(hx + 4, 0.78, mz + 1.0)), M.dark);
      for (let i = 0; i < 4; i++) f.add(boxGeo(V(hx - 3 + i * 2, 0.78, mz + 0.4), V(hx - 2.5 + i * 2, 0.8, mz + 0.62)), M.black);
      for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) {
        const m = panel(HQG, monTex(i + j * 5), 1.5, 0.92, [hx - 3.3 + i * 1.65, 1.5 + j * 1.0, mz + 0.17], 0);
        this.monitors.push(m);
      }
      const [dx, , dz] = DET9;
      const chairAt = (x: number, z: number, yaw: number, group: Batch) => {
        const m = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, 0, z);
        group.add(boxGeo(V(-0.26, 0.4, -0.26), V(0.26, 0.46, 0.26)), M.dark, m);
        group.add(boxGeo(V(-0.26, 0.46, 0.22), V(0.26, 1.1, 0.28)), M.dark, m);
        group.add(new THREE.CylinderGeometry(0.035, 0.035, 0.4, 6).translate(0, 0.2, 0), M.iron, m);
        group.add(new THREE.CylinderGeometry(0.28, 0.28, 0.04, 10).translate(0, 0.02, 0), M.iron, m);
      };
      chairAt(dx, dz, Math.PI, f);
      f.add(boxGeo(V(dx + 0.6, 0, dz - 0.3), V(dx + 1.1, 0.5, dz + 0.2)), M.dark);
      for (let i = 0; i < 9; i++) f.add(boxGeo(V(dx + 0.65 + (i % 3) * 0.14, 0.5, dz - 0.25 + Math.floor(i / 3) * 0.14), V(dx + 0.75 + (i % 3) * 0.14, 0.56 + 0.03 * (i % 2), dz - 0.17 + Math.floor(i / 3) * 0.14)),
        lam("sweet" + (i % 4), () => ({ color: ["#ff8fb0", "#ffd06a", "#9ad8ff", "#f4f1ea"][i % 4] })));
      // cables on the floor
      for (let k = 0; k < 5; k++) f.add(boxGeo(V(hx - 3 + k * 1.4, 0, mz + 1.0), V(hx - 2.97 + k * 1.4, 0.02, mz + 3.5 + k * 0.5)), M.black);
      // chess table + two chairs (x along the table)
      const [cx, , cz] = CHESS;
      f.add(boxGeo(V(cx - 0.36, 0.7, cz - 0.36), V(cx + 0.36, 0.74, cz + 0.36)), M.wood);
      f.add(new THREE.CylinderGeometry(0.05, 0.05, 0.7, 8).translate(cx, 0.35, cz), M.wood);
      f.add(new THREE.CylinderGeometry(0.25, 0.25, 0.03, 12).translate(cx, 0.015, cz), M.wood);
      f.add(quad(V(cx - 0.3, 0.742, cz + 0.3), V(cx + 0.3, 0.742, cz + 0.3), V(cx + 0.3, 0.742, cz - 0.3), V(cx - 0.3, 0.742, cz - 0.3)), lam("chessBoard", () => ({ map: chessTex() })));
      chairAt(cx - 0.62, cz, -Math.PI / 2, f); chairAt(cx + 0.62, cz, Math.PI / 2, f);
      // chess pieces (lathe pawns / kings / rooks), white and black
      const pawn = new LatheGeometry([[0, 0], [0.018, 0], [0.018, 0.006], [0.011, 0.012], [0.007, 0.03], [0.011, 0.036], [0.0105, 0.045], [0, 0.05]].map(([x, y]) => new THREE.Vector2(x, y)), 12);
      const king = new LatheGeometry([[0, 0], [0.022, 0], [0.022, 0.008], [0.013, 0.016], [0.009, 0.06], [0.015, 0.066], [0.011, 0.08], [0.004, 0.084], [0.004, 0.098], [0, 0.1]].map(([x, y]) => new THREE.Vector2(x, y)), 12);
      const rook = new LatheGeometry([[0, 0], [0.02, 0], [0.02, 0.008], [0.013, 0.014], [0.013, 0.05], [0.017, 0.054], [0.017, 0.068], [0, 0.068]].map(([x, y]) => new THREE.Vector2(x, y)), 12);
      const pw = lam("pieceW", () => ({ color: "#f2ead8" })), pbk = lam("pieceB", () => ({ color: "#26222a" }));
      const sq = (i: number, j: number): [number, number] => [cx - 0.2625 + i * 0.075, cz - 0.2625 + j * 0.075];
      const setup: [number, number, string, boolean][] = [[0, 1, "p", true], [2, 2, "p", true], [3, 3, "p", true], [5, 1, "p", true], [6, 2, "p", true], [4, 0, "k", true], [0, 0, "r", true], [7, 1, "r", true],
        [1, 6, "p", false], [3, 5, "p", false], [4, 4, "p", false], [6, 6, "p", false], [7, 5, "p", false], [3, 7, "k", false], [7, 7, "r", false], [0, 6, "r", false]];
      for (const [i, j, k, w] of setup) { const [x, z] = sq(i, j); f.add((k === "p" ? pawn : k === "k" ? king : rook).clone().translate(x, 0.744, z), w ? pw : pbk); }
      this.chessMover = new THREE.Group();
      const mv = new THREE.Mesh(king.clone().scale(0.9, 0.9, 0.9), lam("pieceW", () => ({ color: "#f2ead8" }))); mv.castShadow = true; this.chessMover.add(mv); HQG.add(this.chessMover);
      // the long table + chairs, papers, laptops, folders, mugs
      const { x0, x1, z0, z1, y } = TABLE;
      f.add(boxGeo(V(x0, y - 0.05, z0), V(x1, y, z1)), lam("hqTable", () => ({ color: "#6a5040" })));
      for (const [x, z] of [[x0 + 0.08, z0 + 0.1], [x1 - 0.08, z0 + 0.1], [x0 + 0.08, z1 - 0.1], [x1 - 0.08, z1 - 0.1], [x0 + 0.08, (z0 + z1) / 2], [x1 - 0.08, (z0 + z1) / 2]]) f.add(boxGeo(V(x - 0.04, 0, z - 0.04), V(x + 0.04, y - 0.05, z + 0.04)), M.dark);
      for (const z of [803.5, 806.4, 808.2, 810.2]) { chairAt(x0 - 0.3, z, -Math.PI / 2, f); chairAt(x1 + 0.3, z, Math.PI / 2, f); }
      chairAt((x0 + x1) / 2, z0 - 0.62, Math.PI, f); chairAt((x0 + x1) / 2, z1 + 0.6, 0, f);
      const lapM = (k: number) => lam("lapScreenM" + k, () => ({ map: laptopTex(k) }));
      for (const [x, z, s] of [[x0 + 0.3, 803.5, 1], [x1 - 0.3, 805.2, -1], [x0 + 0.3, 810.2, 1], [x1 - 0.3, 809.6, -1], [x0 + 0.3, 806.8, 1]]) {
        f.add(boxGeo(V(x - 0.17, y, z - 0.12), V(x + 0.17, y + 0.015, z + 0.12)), M.iron);
        const scr = new THREE.PlaneGeometry(0.22, 0.32).rotateY(s > 0 ? Math.PI / 2 : -Math.PI / 2).rotateZ(0).translate(x + s * 0.17, y + 0.12, z);
        f.add(scr, lapM(Math.round(x * 10 + z) % 3));
      }
      for (let i = 0; i < 16; i++) { const x = x0 + 0.15 + ((i * 37) % 7) / 7 * 0.7, z = z0 + 0.5 + (i * 0.67) % (z1 - z0 - 1); f.add(boxGeo(V(x - 0.1, y, z - 0.14), V(x + 0.1, y + 0.004 + (i % 3) * 0.003, z + 0.14)).rotateY(0), i % 4 ? M.paper : lam("folder", () => ({ color: "#c89a4a" }))); }
      for (const [x, z] of [[x0 + 0.22, 804.6], [x1 - 0.25, 807.3], [x0 + 0.5, 811.4]]) f.add(new THREE.CylinderGeometry(0.04, 0.035, 0.1, 10).translate(x, y + 0.05, z), M.white);
      // a cork board with photos + string on the west wall
      b.add(boxGeo(V(hx - 9.98, 1.0, hz + 2), V(hx - 9.9, 2.8, hz + 7)), lam("cork", () => ({ color: "#a07a50" })));
      for (let i = 0; i < 10; i++) b.add(boxGeo(V(hx - 9.9, 1.2 + (i % 3) * 0.5, hz + 2.4 + (i * 0.47) % 4.2), V(hx - 9.88, 1.55 + (i % 3) * 0.5, hz + 2.7 + (i * 0.47) % 4.2)), M.paper);
      b.build(HQG, false); f.build(HQG);
      this.hqLights = new Emissive(HQG);
      for (let i = 0; i < 4; i++) this.hqLights.add(new THREE.PlaneGeometry(0.6, 1.8).rotateX(Math.PI / 2).translate(2.0, 3.99, 802.5 + i * 3), [2.4, 2.3, 2.1]);
      this.hqLights.add(new THREE.CylinderGeometry(0.25, 0.4, 0.2, 16, 1, true).translate(CHESS[0], 2.4, CHESS[2]), [2.2, 1.8, 1.2]);
      this.hqLights.build();
    }
    // =============== the white room ===============
    {
      const NR = this.groups.nroom, b = new Batch(), f = new Batch(), [nx, , nz] = NROOM;
      b.add(boxGeo(V(nx - 4, -0.1, nz - 4), V(nx + 4, 0, nz + 4)), lam("nrFloor", () => ({ map: rep(tileWTex(), 4, 4) })));
      for (const [a, c] of [[V(nx - 4.2, 0, nz - 4), V(nx - 4, 3, nz + 4)], [V(nx + 4, 0, nz - 4), V(nx + 4.2, 3, nz + 4)], [V(nx - 4, 0, nz - 4.2), V(nx + 4, 3, nz - 4)], [V(nx - 4, 0, nz + 4), V(nx + 4, 3, nz + 4.2)]] as const) b.add(boxGeo(a, c), lam("nrWall", () => ({ color: "#f4f4f2" })));
      // the plan on the floor: white figures closing in on one black figure, dice, blocks for buildings, a puzzle
      const fig = (x: number, z: number, black: boolean, s = 1) => {
        const m = black ? lam("figB", () => ({ color: "#1c1a22" })) : lam("figW", () => ({ color: "#f6f6f2" }));
        f.add(new THREE.CylinderGeometry(0.018 * s, 0.024 * s, 0.05 * s, 10).translate(nx + x, 0.025 * s, nz + z), m);
        f.add(new THREE.SphereGeometry(0.019 * s, 10, 8).translate(nx + x, 0.066 * s, nz + z), m);
      };
      fig(0.58, 0.02, true, 1.3);
      for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2, rr = 0.17 + 0.03 * (i % 2); fig(0.58 + Math.cos(a) * rr, 0.02 + Math.sin(a) * rr, false); }
      for (let i = 0; i < 5; i++) fig(0.3 + i * 0.05, -0.36, false, 0.9);
      const blk = (x: number, z: number, w: number, d: number, h: number, c: string) => f.add(boxGeo(V(nx + x - w / 2, 0, nz + z - d / 2), V(nx + x + w / 2, h, nz + z + d / 2)), lam("blk" + c, () => ({ color: c })));
      blk(0.95, 0.25, 0.12, 0.08, 0.16, "#e8e6e0"); blk(0.95, -0.15, 0.1, 0.1, 0.1, "#dcdad4"); blk(0.36, 0.34, 0.16, 0.07, 0.07, "#f0eeea"); blk(0.82, 0.48, 0.07, 0.07, 0.22, "#e4e2dc");
      for (let k = 0; k < 14; k++) f.add(boxGeo(V(nx - 0.9 + (k % 4) * 0.075, 0, nz - 0.6 + Math.floor(k / 4) * 0.075), V(nx - 0.83 + (k % 4) * 0.075, 0.008, nz - 0.53 + Math.floor(k / 4) * 0.075)), lam("puzzle", () => ({ color: "#ffffff" })));
      b.build(NR, false); f.build(NR);
      this.dice = [];
      for (let i = 0; i < 2; i++) {
        const mats = [1, 6, 2, 5, 3, 4].map((n) => lam("die" + n, () => ({ map: diceTex(n) })));
        const d = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.045, 0.045), mats); d.castShadow = true; NR.add(d); this.dice.push(d);
      }
    }
    // =============== the warehouse ===============
    {
      const WG = this.groups.ware, b = new Batch(), f = new Batch(), [wx, , wz] = WARE;
      b.add(boxGeo(V(wx - 15, -0.1, wz - 26), V(wx + 15, 0, wz + 6)), lam("wrFloor", () => ({ map: rep(concreteTex(), 6, 6) })));
      const met = lam("wrMetal", () => ({ map: rep(metalTex(), 8, 2) }));
      b.add(boxGeo(V(wx - 15.2, 0, wz - 26), V(wx - 15, 7, wz + 6)), met); b.add(boxGeo(V(wx + 15, 0, wz - 26), V(wx + 15.2, 7, wz + 6)), met);
      b.add(boxGeo(V(wx - 15.2, 8.6, wz - 26), V(wx - 15, 12, wz + 6)), met); b.add(boxGeo(V(wx + 15, 8.6, wz - 26), V(wx + 15.2, 12, wz + 6)), met);
      b.add(boxGeo(V(wx - 15, 0, wz - 26.2), V(wx + 15, 12, wz - 26)), met); b.add(boxGeo(V(wx - 15, 0, wz + 6), V(wx + 15, 12, wz + 6.2)), met);
      b.add(boxGeo(V(wx - 15, 12, wz - 26), V(wx + 15, 12.2, wz + 6), 0, true), lam("wrRoof", () => ({ color: "#4a5058" })));
      for (let z = wz + 4; z > wz - 26; z -= 6) {
        b.add(boxGeo(V(wx - 15, 11.2, z - 0.15), V(wx + 15, 11.5, z + 0.15)), M.iron);
        for (const s of [-1, 1]) f.add(boxGeo(V(wx + s * 8 - 0.18, 0, z - 0.18), V(wx + s * 8 + 0.18, 11.2, z + 0.18)), lam("wrCol", () => ({ color: "#5a6470" })));
      }
      const crate = (x: number, z: number, s: number, h = 1) => f.add(boxGeo(V(wx + x - s / 2, 0, wz + z - s / 2), V(wx + x + s / 2, s * h, wz + z + s / 2), 1), lam("wrCrate", () => ({ color: "#9a7a52" })));
      for (const [x, z, s, h] of [[-12, -4, 1.4, 1], [-12, -5.5, 1.4, 1], [-12.6, -4.6, 1.2, 2], [12, -14, 1.6, 1], [11.4, -16, 1.2, 1], [-11, -20, 1.5, 1.5], [12.5, 2, 1.3, 1], [-13, 1.5, 1.2, 1], [13, -22, 1.5, 2]]) crate(x, z, s, h);
      f.add(boxGeo(V(wx - 6, 0, wz - 22), V(wx - 3, 0.15, wz - 20.8)), M.woodL);
      b.build(WG, false); f.build(WG);
      this.wareWins = new Emissive(WG);
      for (let z = wz + 3; z > wz - 25; z -= 3) for (const s of [-1, 1]) this.wareWins.add(new THREE.PlaneGeometry(2.4, 1.5).rotateY(s < 0 ? Math.PI / 2 : -Math.PI / 2).translate(wx + s * 15.05, 7.8, z), [2.0, 2.1, 2.2]);
      this.wareWins.build(); this.wareWins.set(() => 1);
    }
    // rain: thin camera-facing streak quads rebuilt each frame (shot 17)
    {
      const N = Math.round(2600 * Math.max(0.5, Q().particles));
      this.rainPos = new Float32Array(N * 18);
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(this.rainPos, 3));
      this.rain = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color(0.55, 0.62, 0.78), transparent: true, opacity: 0.26, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide }));
      this.rain.frustumCulled = false; this.rain.layers.set(NOINK); this.rain.renderOrder = 7; R.add(this.rain);
    }
  }
  private dice: THREE.Mesh[] = [];

  private shotSun(id: number): THREE.Vector3 {
    let v = this.sunCache.get(id);
    if (v) return v;
    const s = SHOTS[id - 1], L = LIGHTS[s.light];
    let fx = 0, fz = 0;
    for (let f = s.a; f < s.b; f += 3) { const c = camAt(id, f), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1; fx += x / n; fz += z / n; }
    const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
    const AZ: Record<number, [number, number]> = { 2: [70, 30], 4: [150, 35], 5: [-40, 45], 9: [20, 30], 10: [100, 40], 12: [120, 50], 13: [90, 45], 14: [30, 30], 15: [130, 60], 16: [-60, 35] };
    const [az0, el0] = AZ[id] ?? [s.sunAz ?? L.az, s.sunEl ?? L.el];
    const az = THREE.MathUtils.degToRad(az0), el = THREE.MathUtils.degToRad(el0);
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az);
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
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
    cam.fov = c.fov; cam.near = 0.02; cam.far = 9000; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);
    for (const k of Object.keys(this.groups) as Loc[]) this.groups[k].visible = k === s.loc;
    const sunDir = this.shotSun(id);
    this.hemi.intensity = 0.3;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    const indoor = s.loc !== "city";
    const Rr = indoor ? 10 : THREE.MathUtils.clamp(dist * 1.2 + 10, 14, 160);
    const sc0 = indoor ? V(cam.position.x * 0.5 + c.look[0] * 0.5, 1.0, cam.position.z * 0.5 + c.look[2] * 0.5) : focus;
    this.sun.position.copy(sc0).addScaledVector(sunDir, indoor ? 40 : 500); this.sun.target.position.copy(sc0);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = indoor ? 1 : 50; sc.far = indoor ? 90 : 1200; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...LOOK[s.light].bounce); TONE.uSat.value = LOOK[s.light].sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    CARD_K.uGain.value = 1.03 * (L.charGain ?? 1);
    const su = this.skyMat.uniforms;
    SK.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = SK.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position); this.sky.visible = s.sky !== "none";
    untone(s.fog, this.fog.color); this.fog.near = s.fogNear; this.fog.far = s.fogFar;
    scene.fog = this.fog; scene.background = null;
    const night = s.sky === "night" || s.sky === "fest" || s.sky === "rain";
    this.moon.visible = s.sky === "night";
    if (this.moon.visible) this.moon.position.copy(cam.position).addScaledVector(MOON_DIR, 1500);
    const glows: Glow[] = [];
    // ---- city state ----
    if (s.loc === "city") {
      const frac = windowsAt(id);
      this.wins.set((i) => (this.winR[i] < frac ? 0.8 + 0.2 * Math.sin(i * 7.3) : id === 7 ? 0.06 : 0.0));
      this.wins.mesh.visible = frac > 0 || id === 7;
      const lampOn = id === 8 || id === 11 || id === 17 || id === 7 ? 1 : 0;
      this.bulbs.set(() => 0.03 + lampOn);
      if (lampOn) for (const [x, y, z] of this.lampPos) { if (Math.abs(z - cam.position.z) > 90) continue; glows.push({ x, y: y - 0.1, z, w: 1.4, r: 2.0, g: 1.6, b: 1.0, a: 0.8 }); glows.push({ x, y: y - 0.5, z, w: 5, r: 0.45, g: 0.35, b: 0.22, a: 0.6 }); if (id === 17) glows.push({ x: x * 0.8, y: 0.03, z: z + 0.5, w: 3.2, h: 1.2, r: 0.35, g: 0.32, b: 0.3, a: 0.6 }); }
      this.skyDay.visible = !night && id !== 7; this.skyNight.visible = night || id === 7;
      (this.skyNight.material as THREE.MeshBasicMaterial).color.setScalar(id === 7 ? 0.45 : 0.55);
      this.road.visible = id !== 17; this.roadWet.visible = id === 17;
      const sk = screensAt(id, t);
      for (const sc2 of this.screens) {
        const m = sc2.m.material as THREE.MeshBasicMaterial;
        m.map = sk === 0 ? screenTex(1) : screenTex(sk);
        m.color.setScalar(sk === 0 ? 0.25 : sk === 2 && t < W.kira + 0.25 ? 2.2 : 1.35);
        if (sk && Math.abs(sc2.m.position.z - cam.position.z) < 160) glows.push({ x: sc2.m.position.x * 0.96, y: sc2.m.position.y, z: sc2.m.position.z, w: sc2.w * 1.6, h: sc2.w, r: sk === 1 ? 0.25 : 0.5, g: sk === 1 ? 0.35 : 0.22, b: sk === 1 ? 0.7 : 0.24, a: 0.5 });
      }
      // the notebook: falling (1), on the grass (3), hidden elsewhere
      const nb = this.notebook;
      nb.visible = id === 1 || id === 3;
      if (id === 1) { const n = NBF(t); nb.position.set(...n.p); nb.rotation.set(n.rx, n.ry, n.rz); if (t >= 6.45) nb.position.y = 0.014; }
      if (id === 3) { nb.position.set(NB_LAND[0], 0.014, NB_LAND[2]); nb.rotation.set(0, 0.5, 0); }
      nb.scale.setScalar(id === 1 && t < 4.5 ? 1.25 : 1);
    }
    if (s.loc === "room") {
      this.deskLamp.set(() => (id === 5 ? 1 : 0.35));
      const lp = new THREE.Vector3(ROOM[0] - 0.31, 1.13, ROOM[2] - 2.09);
      glows.push({ x: lp.x, y: lp.y, z: lp.z, w: id === 5 ? 0.7 : 0.35, r: 1.6, g: 1.1, b: 0.6, a: 0.8 });
      if (id === 5) glows.push({ x: PAGE[0] - 0.1, y: PAGE[1] + 0.02, z: PAGE[2], w: 1.2, h: 0.7, r: 0.35, g: 0.25, b: 0.12, a: 0.6 });
    }
    if (s.loc === "hq") {
      const dim = id === 14 ? 0.5 : id === 9 || id === 10 ? 0.35 : 1;
      this.hqLights.set((i) => (i < 4 ? dim : id === 10 ? 1 : 0.3));
      for (let i = 0; i < this.monitors.length; i++) {
        const m = this.monitors[i].material as THREE.MeshBasicMaterial;
        m.color.setScalar(1.1 + 0.15 * Math.sin(t * 3 + i * 1.7) + (i % 4 === 1 ? 0.1 * Math.sin(t * 17 + i) : 0));
      }
      if (id === 9 || id === 10 || id === 14) for (let i = 0; i < 5; i++) glows.push({ x: HQ[0] - 3.3 + i * 1.65, y: 2.5, z: HQ[2] - 10.6, w: 3.4, r: 0.12, g: 0.3, b: 0.55, a: 0.8 });
      if (id === 10) glows.push({ x: CHESS[0], y: 2.25, z: CHESS[2], w: 1.0, r: 1.4, g: 1.1, b: 0.7, a: 0.7 });
      // the moving chess piece: lifted and set down on each clack
      const [cx, , cz] = CHESS; let px = cx - 0.2625 + 4 * 0.075, pz = cz - 0.2625 + 2 * 0.075, py = 0.744;
      if (id === 10) for (const [k, t0] of CLACKS.entries()) {
        const u = clamp01((t - (t0 - 0.7)) / 0.7), from: [number, number] = k === 0 ? [4, 2] : [2, 4], to: [number, number] = k === 0 ? [2, 4] : [5, 5];
        if (t >= t0 - 0.7) { const a = from.map((v) => -0.2625 + v * 0.075), b = to.map((v) => -0.2625 + v * 0.075), sm = smooth(u); px = cx + a[0] + (b[0] - a[0]) * sm; pz = cz + a[1] + (b[1] - a[1]) * sm; py = 0.744 + 0.08 * Math.sin(Math.PI * u); }
      }
      this.chessMover.position.set(px, py, pz); this.chessMover.visible = id === 10 || id === 12;
    }
    if (s.loc === "nroom") {
      const roll = clamp01((t - (W.precise - 0.2)) / 0.9);
      this.dice.forEach((d, i) => {
        const x0 = NROOM[0] + 0.32 + i * 0.07, z0 = NROOM[2] + 0.42, x1 = NROOM[0] + 0.72 + i * 0.09, z1 = NROOM[2] + 0.12 - i * 0.07;
        const k = easeO(roll);
        d.position.set(x0 + (x1 - x0) * k, 0.0225 + 0.05 * Math.abs(Math.sin(roll * Math.PI * 3)) * (1 - roll), z0 + (z1 - z0) * k);
        d.rotation.set(roll * 9 + i, roll * 6, roll * 7 + i * 2);
        if (roll >= 1) d.rotation.set(Math.PI / 2 * ((i + 1) % 4), 0.4 + i, 0);
      });
    }
    if (s.loc === "ware") {
      // light shafts are fx cards (cast.ts); the window glow sprites here
      for (let k = 0; k < 5; k++) glows.push({ x: WARE[0] - 15 + 0.3, y: 7.8, z: WARE[2] + 3 - k * 6, w: 4, r: 0.4, g: 0.45, b: 0.5, a: 0.6 });
    }
    // ---- rain ----
    this.rain.visible = id === 17;
    if (id === 17) {
      const N = this.rainPos.length / 18, cx = cam.position.x, cy = cam.position.y, cz = cam.position.z;
      const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
      const span = 9 + 0.4 * cy, wv = 0.0035 * (1 + cy / 10);
      for (let i = 0; i < N; i++) {
        const hx = h1(i, 1), hz = h1(i, 2), sp = 14 + 4 * h1(i, 3);
        let x = cx + (hx - 0.5) * 2 * span, z = cz + (hz - 0.5) * 2 * span; const dd = Math.hypot(x - cx, z - cz); if (dd < 2.2) { x = cx + (x - cx) * (2.2 / (dd + 1e-3)); z = cz + (z - cz) * (2.2 / (dd + 1e-3)); }
        const top = Math.max(cy + 6, 10), y = top - (((t * sp + h1(i, 4) * top) % top));
        const L = 0.45 + 0.25 * h1(i, 5), dxs = -0.04 * L;
        const ax = x - right.x * wv, az = z - right.z * wv, bx = x + right.x * wv, bz = z + right.z * wv;
        const o = i * 18, P = this.rainPos;
        P[o] = ax; P[o + 1] = y; P[o + 2] = az; P[o + 3] = bx; P[o + 4] = y; P[o + 5] = bz; P[o + 6] = bx + dxs; P[o + 7] = y + L; P[o + 8] = bz;
        P[o + 9] = ax; P[o + 10] = y; P[o + 11] = az; P[o + 12] = bx + dxs; P[o + 13] = y + L; P[o + 14] = bz; P[o + 15] = ax + dxs; P[o + 16] = y + L; P[o + 17] = az;
      }
      (this.rain.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    }
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0), up = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 1);
    const st = stage(id, t, { pos: cam.position, right, up, fov: c.fov, sun: sunDir, renderH });
    this.add2.set(st.pts, cam, renderH); this.dark2.set(st.dark, cam, renderH);
    const sp: Pt[] = [];
    if (s.sky === "night") stars(sp, cam.position.x, cam.position.z, Math.round(400 * Math.min(1, Q().particles + 0.3)), t);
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
      ef.soft.color.copy(p.soft ? (p.hdr ? new THREE.Color(p.hdr, p.hdr, p.hdr) : new THREE.Color(1, 1, 1).multiplyScalar(Math.min(1, 0.5 + gain * 0.5) * (p.lit ?? 1))) : ef.mat.color);
      ef.soft.opacity = p.alpha ?? 1;
      ef.soft.blending = p.add ? THREE.AdditiveBlending : THREE.NormalBlending;
      fused.push(ef);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (const a of used) a.bind();
    for (const ef of fused) ef.bind();
    void ROOF_Y; void CLASS; void SEAT4; void DET9;
    return focus;
  }
}
const h1 = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const easeO = (u: number) => 1 - (1 - clamp01(u)) ** 3;
