// Cast + effects of the Berserk short: our own original characters as lit flat cards in the 3D world (template engine),
// effect cards, particles and glows. stage(id, t, cam) is a pure function of shot + time.
import * as THREE from "three";
import { Pen, bodyFront, Outfit, Expr, FrontOpts, handsOf, fxContact, fxBurst } from "./toon";
import { fxSteam, fxFlame } from "./giants";
import { NOINK } from "./ink";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";
import { SWORDSMAN, SWORDSMAN_BRANDED, LEADER, PRISONER, GODLIKE, CAPTAIN, MERC, FOE, fxSword, fxPendant, fxHorse, fxWings, fxDemon, fxShadowHand, fxHawkBanner, fxDebris } from "./chars";
import { Pt, Glow, embers, sparks, motes, vortex, hh } from "./fx3d";
import { Q } from "./quality";
import {
  FPS, V3, W, smooth, clamp01, ALTAR, ALTAR_TOP, FIELD, FIELD2, CAMP, BALC, FARC, ROAD, CELL, RUINS, NIGHT, GUTS2, G3, GR3, G4, GR4, TRIO5,
  GRIFF_ALTAR, RIDER_Y, G_CELL, G13, ROAD_WALK, NIGHT_WALK,
} from "./story";

// ---------------- canvas pool ----------------
type Entry = { cv: HTMLCanvasElement; tex: THREE.CanvasTexture; w: number; h: number };
export type Req = { key: string; w: number; h: number; k: number; draw: (p: Pen) => void; tex?: THREE.CanvasTexture };
const makeEntry = (w: number, h: number): Entry => {
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return { cv, tex, w, h };
};
export class Pool {
  private live = new Map<string, Entry>();
  private free: Entry[] = [];
  private reqs: Req[] = [];
  req(key: string, w: number, h: number, k: number, draw: (p: Pen) => void) {
    const r: Req = { key: `${w}x${h}|${key}`, w, h, k, draw };
    this.reqs.push(r);
    return r;
  }
  flush() {
    const want = new Map<string, Req[]>();
    for (const r of this.reqs) { const l = want.get(r.key); if (l) l.push(r); else want.set(r.key, [r]); }
    for (const [key, e] of this.live) if (!want.has(key)) { this.live.delete(key); this.free.push(e); }
    for (const [key, rs] of want) {
      let e = this.live.get(key);
      if (!e) {
        const r = rs[0], i = this.free.findIndex((x) => x.w === r.w && x.h === r.h);
        e = i >= 0 ? this.free.splice(i, 1)[0] : makeEntry(r.w, r.h);
        const g = e.cv.getContext("2d")!;
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, e.w, e.h); g.setTransform(r.k, 0, 0, r.k, 0, 0);
        r.draw(new Pen(g));
        e.tex.needsUpdate = true;
        this.live.set(key, e);
      }
      for (const r of rs) r.tex = e.tex;
    }
    this.reqs = [];
    if (this.free.length > 120) this.free.splice(0, this.free.length - 120);
  }
}

// ---------------- sprite meshes ----------------
const blank = (() => { const c = document.createElement("canvas"); c.width = c.height = 2; return new THREE.CanvasTexture(c); })();
export const SU = 0.00216; // metres per design unit: 1000 units = 2.16 m
const BODY = (() => { const g = new THREE.PlaneGeometry(600 * SU, 1000 * SU); g.translate(0, (975 - 500) * SU, 0); return g; })();
/** horse card: 1000 x 800 design, 2.5 x 2.0 m, hooves at the bottom */
export const WIDE = (() => { const g = new THREE.PlaneGeometry(2.5, 2.0); g.translate(0, 1.0 - 0.025, 0); return g; })();
const CARD = new THREE.PlaneGeometry(1, 1);

export class Actor {
  mesh: THREE.Mesh; mat: THREE.MeshLambertMaterial; dmat: THREE.MeshDepthMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D, geo: THREE.BufferGeometry = BODY) {
    this.mat = cardShade(new THREE.MeshLambertMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide }));
    this.mat.alphaToCoverage = false;
    this.dmat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.customDepthMaterial = this.dmat;
    this.mesh.onBeforeRender = (r) => { const rt = r.getRenderTarget(); CARD_K.uPx.value = (rt ? rt.height : r.domElement.height) / 1920; };
    this.mesh.castShadow = false; this.mesh.receiveShadow = true; this.mesh.visible = false;
    this.mesh.rotation.order = "YXZ"; this.mesh.renderOrder = 1; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  bind() { const t = this.r?.tex; if (t) { this.mat.map = t; this.dmat.map = t; } }
}
/** unlit effect card: hard cut-out, soft see-through, or a multiply ground blob; `tint` lets world.ts light it */
export class Fx {
  mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; soft: THREE.MeshBasicMaterial; blob: THREE.MeshBasicMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D) {
    this.mat = new THREE.MeshBasicMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.soft = new THREE.MeshBasicMaterial({ map: blank, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    this.blob = blobMaterial(blank);
    this.mesh = new THREE.Mesh(CARD, this.mat);
    this.mesh.visible = false; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  use(soft: boolean) { this.mesh.material = soft ? this.soft : this.mat; }
  bind() {
    const t = this.r?.tex;
    if (!t) return;
    if (this.r!.key.includes("|blob|")) {
      if (t.generateMipmaps) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; }
      this.blob.map = t; this.mesh.material = this.blob; this.mesh.renderOrder = 0.5;
    }
    else { this.mat.map = t; this.soft.map = t; this.mesh.renderOrder = this.mesh.material === this.soft ? 3 : 0; }
  }
}

// ---------------- placements ----------------
export type Place = {
  key: string; draw: (p: Pen) => void; x: number; y: number; z: number;
  scale?: number; mirror?: boolean; yaw?: number; roll?: number; pitch?: number; size?: [number, number, number]; shadow?: boolean; wide?: boolean;
};
export type FxPlace = { key: string; cw: number; ch: number; k?: number; draw: (p: Pen) => void; x: number; y: number; z: number; w: number; h: number;
  flat?: boolean; rot?: number; soft?: boolean; lit?: number; hdr?: number; yaw?: number };
export type CamInfo = { pos: THREE.Vector3; right: THREE.Vector3; up: THREE.Vector3; fov: number; sun: THREE.Vector3; renderH: number };
export type Stage = { places: Place[]; fx: FxPlace[]; pts: Pt[]; dark: Pt[]; glows: Glow[]; door: number; gate: number; crown: number };

const q = (v: number, n = 120) => Math.round(v * n) / n;
const tmp = new THREE.Vector3();
const KS = [0.12, 0.2, 0.32, 0.5, 0.75, 1.1, 1.5, 2.0];
const tierFor = (cam: CamInfo, x: number, y: number, z: number, scale: number, base = 1000): [number, number, number] => {
  const d = Math.max(0.3, cam.pos.distanceTo(tmp.set(x, y, z)));
  const px = (2.16 * scale) / (2 * d * Math.tan((cam.fov * Math.PI) / 360)) * cam.renderH;
  const want = (px * 1.25) / base;
  const ks = KS.filter((v) => v <= Q().maxCardTier + 1e-6);
  const k = ks.find((v) => v >= want) ?? ks[ks.length - 1];
  return [Math.round(600 * k), Math.round(1000 * k), k];
};
const light2D = (cam: CamInfo) => {
  const sx = cam.sun.dot(cam.right), sy = -cam.sun.y;
  return Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) * (Math.PI / 4);
};
const LID = [0.5, 1, 1, 0.5];
const lidAt = (t: number, i: number) => {
  const f = Math.round(t * FPS);
  let s = Math.round(-60 * hh(i, 9));
  for (let n = 0; s <= f && n < 400; n++) {
    const k = f - s;
    if (k >= 0 && k < 4) return LID[k];
    s += Math.round(30 + 70 * hh(i * 31 + n, 13));
  }
  return 0;
};
const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v) : v));

type Who = { i: number; o: Outfit; okey: string };
type POpt = { scale?: number; shadow?: boolean; pitch?: number; face?: [number, number]; yaw?: number; mirror?: boolean };
/** a character card; `face` = the direction the character faces (x, z): seen from behind, the back view is drawn */
const person = (out: Stage, cam: CamInfo, who: Who, x: number, y: number, z: number, fo: FrontOpts, po: POpt = {}) => {
  const scale = po.scale ?? 1;
  const [w, h, k] = tierFor(cam, x, y + 1, z, scale);
  const back = po.face ? (cam.pos.x - x) * po.face[0] + (cam.pos.z - z) * po.face[1] < 0 : false;
  const f2: FrontOpts = { ...fo, back: fo.back ?? back, light: light2D(cam), seed: ((who.i * 5 + 3) % 7) + 1 };
  out.places.push({ key: `F|${who.okey}|${fkey(f2)}`, x, y, z, scale, pitch: po.pitch, yaw: po.yaw, mirror: po.mirror, draw: (p) => bodyFront(p, who.o, f2), size: [w, h, k] });
  if (po.shadow !== false && !po.pitch) contact(out, x, y, z, scale);
  return f2;
};
const contact = (out: Stage, x: number, y: number, z: number, sc = 1) =>
  out.fx.push({ key: "blob|contact", cw: 128, ch: 128, draw: (p) => fxContact(p, "#5a5068"), x, y: y + 0.02 + 0.002 * sc, z, w: 0.7 * sc, h: 0.45 * sc, flat: true });
/** world position of a design-space point on a camera-facing card at (x, y, z) */
const onCard = (cam: CamInfo, x: number, y: number, z: number, dx: number, dy: number, scale = 1): V3 => {
  const yaw = Math.atan2(cam.pos.x - x, cam.pos.z - z), rx = Math.cos(yaw), rz = -Math.sin(yaw);
  const ox = (dx - 300) * SU * scale, oy = (975 - dy) * SU * scale;
  return [x + rx * ox, y + oy, z + rz * ox];
};
const toward = (cam: CamInfo, p: V3, d: number): V3 => { tmp.set(cam.pos.x - p[0], cam.pos.y - p[1], cam.pos.z - p[2]).normalize(); return [p[0] + tmp.x * d, p[1] + tmp.y * d, p[2] + tmp.z * d]; };
/** a blade card held at grip g; rot = screen angle (0 = point up, + = counter-clockwise); depth = toward the lens */
const blade = (out: Stage, cam: CamInfo, g: V3, rot: number, len: number, depth: number, big = true, lit = 1, glint = 0) => {
  const c = 0.45 * len, ux = -Math.sin(rot) * c, uy = Math.cos(rot) * c;
  const p = toward(cam, [g[0] + cam.right.x * ux + cam.up.x * uy, g[1] + cam.right.y * ux + cam.up.y * uy, g[2] + cam.right.z * ux + cam.up.z * uy], depth);
  const k = Math.min(2, Math.max(0.5, tierFor(cam, p[0], p[1], p[2], len / 2.16)[2] * 1.4));
  if (big) out.fx.push({ key: `sword${q(glint, 10)}`, cw: 200, ch: 1000, k, draw: (pp) => fxSword(pp, glint), x: p[0], y: p[1], z: p[2], w: len * 0.2, h: len, rot, lit });
  else out.fx.push({ key: "saber", cw: 100, ch: 1000, k, draw: saberDraw, x: p[0], y: p[1], z: p[2], w: len * 0.1, h: len, rot, lit });
};
/** the great sword carried diagonally on the back: hilt over the right shoulder, blade down to the left */
const onBack = (out: Stage, cam: CamInfo, g: V3, fo: FrontOpts, back: boolean) => {
  const h = handsOf(SWORDSMAN, fo);
  blade(out, cam, onCard(cam, g[0], 0, g[2], back ? 215 : 385, h.chin - 25, 1.08), back ? -2.55 : 2.55, 2.45, back ? 0.05 : -0.07);
};
const saberDraw = (p: Pen) => {
  p.poly([[42, 760], [50, 30], [58, 760]], "#dfe5ee", 6);
  p.stroke([[50, 60], [50, 750]], 2, "#9aa4b4");
  p.poly([[14, 760], [86, 760], [84, 784], [16, 784]], "#d9b257", 6);
  p.poly([[40, 784], [60, 784], [58, 900], [42, 900]], "#3b3640", 5);
  p.ell(50, 914, 14, 13, "#d9b257", 5);
};
const smoke = (out: Stage, t: number, x: number, y: number, z: number, s: number, n = 4, seed = 0, col = "70,64,70", rise = 0.8) => {
  const N = Math.max(1, Math.round(n * Q().smoke));
  for (let i = 0; i < N; i++) {
    const u = ((t * 0.18 + hh(i, seed + 1)) % 1);
    out.fx.push({ key: `steam${q(u, 20)}|${col}`, cw: 300, ch: 300, draw: (p) => fxSteam(p, q(u, 20), col), soft: true,
      x: x + (hh(i, seed + 2) - 0.5) * s * 1.2 + u * s * 0.3, y: y + u * s * rise, z: z + (hh(i, seed + 3) - 0.5) * s * 0.5, w: s * (0.7 + u), h: s * (0.7 + u) });
  }
};
const flames = (out: Stage, t: number, pts: V3[], s = 0.7) => pts.forEach(([x, y, z], i) => {
  const u = q((t * 2.6 + hh(i, 4)) % 1, 10);
  out.fx.push({ key: `flame${u}`, cw: 200, ch: 300, draw: (p) => fxFlame(p, u), x, y: y + s * 0.7, z, w: s, h: s * 1.5, hdr: 2.2 });
});
const banner = (out: Stage, t: number, x: number, y: number, z: number, h: number, i: number, cloth = "#24396e", torn = 0, yaw?: number) => {
  const wv = q((t * 0.8 + hh(i, 5)) % 1, 12);
  out.fx.push({ key: `hawk${wv}|${cloth}|${torn}`, cw: 300, ch: 420, draw: (p) => fxHawkBanner(p, wv, cloth, torn), x, y: y + h - 0.52, z, w: 0.75, h: 1.05, lit: 1, yaw });
};
const R = (i: number, s: number) => hh(i, s);
const P = MERC, Fo = FOE;
const N = (n: number) => Math.max(1, Math.round(n * Q().particles));

// ---------------- the shots ----------------
export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [], pts: [], dark: [], glows: [], door: 0, gate: 0, crown: 0 };
  const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

  // ---- the eclipse altar (shots 1 and 12) ----
  const altarCrowd = (shockAt: number) => {
    for (let i = 0; i < 16; i++) {
      const row = i % 2, x = -7.5 + (i >> 1) * 2.1 + R(i, 1) * 0.6, z = 15.2 + row * 2.4 + R(i, 2) * 0.8;
      const sh = t >= shockAt + R(i, 3) * 0.3;
      person(out, cam, { i: 300 + i, o: P(i), okey: `m${i % 5}` }, ALTAR[0] + x, 0, ALTAR[2] + z, { mode: "stand", kneel: true, pose: sh ? "spread" : "limp", expr: sh ? "shock" : (["sad", "nervous", "neutral"] as Expr[])[i % 3], blink: sh ? 0 : lidAt(t, 300 + i), headTilt: sh ? 0 : 6 });
      const rise = smooth((t - shockAt + 0.25 - R(i, 4) * 0.3) / 0.5);
      if (rise > 0) for (const s of [-1, 1]) out.fx.push({ key: `shand${i % 3}|${q(1 - rise, 4)}`, cw: 300, ch: 500, draw: (p) => fxShadowHand(p, i % 3, 1 - rise), x: ALTAR[0] + x + s * 0.38, y: -0.75 + 1.35 * rise, z: ALTAR[2] + z + 0.12, w: 0.62, h: 1.05, rot: s * 0.25 });
    }
  };
  const altarFx = (k: number) => {
    embers(out.pts, t, add(ALTAR, [0, 0, 4]), 14, 14, 12, N(160 * k), [7, 1.2, 0.5], 0.06, 2);
    vortex(out.dark, t, add(ALTAR, [0, 0.5, 0]), 6, 26, 22, N(320 * k), [0.02, 0.0, 0.03], Math.min(0.95, 0.85 * k), 1.1, 0.8, 3);
    vortex(out.pts, t, add(ALTAR, [0, 1, 0]), 5, 22, 20, N(120 * k), [5, 0.6, 0.5], 0.5 * k, 0.07, 1.1, 5);
  };
  if (id === 1) {
    person(out, cam, { i: 1, o: LEADER, okey: "leader" }, GRIFF_ALTAR[0], GRIFF_ALTAR[1], GRIFF_ALTAR[2], { mode: "stand", pose: "spread", expr: "calm", blink: lidAt(t, 1), capeWave: q(0.5 * Math.sin(t * 2.2), 10) });
    altarCrowd(W.sacrifice);
    altarFx(0.6);
    out.glows.push({ x: GRIFF_ALTAR[0], y: GRIFF_ALTAR[1] + 1.2, z: GRIFF_ALTAR[2] - 0.4, w: 6, r: 1.2, g: 0.15, b: 0.12, a: 0.6 });
  }
  if (id === 12) {
    const k = smooth((t - 61.05) / 0.6);
    altarFx(0.6 + 0.9 * k);
    altarCrowd(61.2);
    const god = t >= W.became;
    if (!god) person(out, cam, { i: 1, o: PRISONER, okey: "pris" }, GRIFF_ALTAR[0], GRIFF_ALTAR[1], GRIFF_ALTAR[2], { mode: "stand", kneel: true, pose: "limp", expr: "hollow", headTilt: 10 });
    else {
      const rise = smooth((t - W.became) / 1.4), sp = smooth((t - W.became - 0.15) / 1.1);
      const y = GRIFF_ALTAR[1] + 0.9 * rise;
      out.fx.push({ key: `wings${q(sp, 12)}`, cw: 1200, ch: 800, k: 1.2, draw: (p) => fxWings(p, q(sp, 12)), ...pos3(toward(cam, [GRIFF_ALTAR[0], y + 1.25, GRIFF_ALTAR[2]], -0.25)), w: 5.2, h: 3.47, hdr: 1.25 + 0.5 * sp });
      person(out, cam, { i: 1, o: GODLIKE, okey: "god" }, GRIFF_ALTAR[0], y, GRIFF_ALTAR[2], { mode: "stand", pose: "spread", expr: "calm", blink: t > W.god + 0.5 ? lidAt(t, 1) : 0, capeWave: q(0.6 * Math.sin(t * 1.7), 10) }, { shadow: false });
      out.glows.push({ x: GRIFF_ALTAR[0], y: y + 1.3, z: GRIFF_ALTAR[2] - 0.6, w: 9 * (0.4 + 0.6 * sp), r: 2.2, g: 2.0, b: 3.2, a: 0.7 });
      out.glows.push({ x: GRIFF_ALTAR[0], y: y + 1.3, z: GRIFF_ALTAR[2] - 0.7, w: 22 * sp, r: 1.0, g: 0.7, b: 1.6, a: 0.35, tex: "ring" });
      motes(out.pts, t, [GRIFF_ALTAR[0], y, GRIFF_ALTAR[2]], 2.5, 3.5, 1.5, N(70), [4, 4, 6], 0.8 * sp, 0.04, 9);
    }
    // the demons sweep through the kneeling soldiers
    if (t >= W.sacrifice2 - 0.2) for (let i = 0; i < 7; i++) {
      const u = (t - (W.sacrifice2 - 0.25) - i * 0.2) / 1.6;
      if (u < 0 || u > 1) continue;
      const dir = i % 2 ? 1 : -1, x = ALTAR[0] + 1 - dir * (6 - 12 * u), z = ALTAR[2] + 15.4 + (i % 3) * 1.4, y = 0.4 + 0.9 * Math.sin(u * Math.PI) + (i % 2) * 0.4;
      out.fx.push({ key: `demon${i % 4}|${q((t * 2) % 1, 6)}`, cw: 400, ch: 600, draw: (p) => fxDemon(p, i % 4, q((t * 2) % 1, 6)), x, y: y + 1.2, z, w: 1.9, h: 2.85, rot: dir * 0.35 });
      for (let k2 = 0; k2 < N(14); k2++) out.dark.push({ x: x + dir * (k2 * 0.35 + R(k2, i) * 0.3), y: y + 0.6 + (R(k2, i + 9) - 0.5) * 1.2, z: z + (R(k2, i + 4) - 0.5) * 0.6, s: 0.5 - k2 * 0.025, r: 0.02, g: 0, b: 0.03, a: 0.6 * (1 - k2 / 14) });
      out.glows.push({ x: x, y: y + 2.05, z: z + 0.05, w: 0.6, r: 6, g: 0.8, b: 0.6, a: 0.8 });
    }
  }

  // ---- the battlefield (shots 2-5) ----
  const fieldDressing = (cx: number, cz: number, seed: number, fallen = 6) => {
    for (let i = 0; i < fallen; i++) { // fallen soldiers lie still (no gore): eyes closed, laid back on the ground
      const x = cx + (R(i, seed) - 0.5) * 22, z = cz - 3 - R(i, seed + 1) * 14;
      person(out, cam, { i: 400 + i, o: i % 3 ? Fo(i) : P(i), okey: `fl${i % 4}` }, x, 0.05, z, { mode: "stand", pose: "limp", expr: "neutral", blink: 1 }, { pitch: -1.45, shadow: false, yaw: R(i, seed + 2) * 6 });
      out.fx.push({ key: `debris${i % 2}`, cw: 300, ch: 200, draw: (p) => fxDebris(p, i), x: x + 1.2, y: 0.03, z: z + 0.6, w: 0.9, h: 0.6, flat: true, rot: R(i, seed + 3) * 6, lit: 1 });
    }
    for (let i = 0; i < 5; i++) banner(out, t, cx - 12 + i * 6 + R(i, seed + 4) * 2, 0, cz - 8 - R(i, seed + 5) * 10, 2.6, i, i % 2 ? "#6e2a2e" : "#24396e", 0.6 + 0.4 * R(i, 9), R(i, 3) * 3);
    for (let i = 0; i < 4; i++) smoke(out, t, cx - 16 + i * 10 + R(i, seed + 6) * 4, 0, cz - 14 - R(i, seed + 7) * 10, 5, 4, seed + i, "60,54,58", 1.4);
    embers(out.pts, t, [cx, 0, cz - 4], 12, 10, 6, N(90), [5, 2, 0.6], 0.04, seed);
    motes(out.pts, t, [cx, 0.2, cz], 8, 3, 6, N(60), [0.9, 0.8, 0.7], 0.35, 0.03, seed + 3);
  };
  if (id === 2) {
    const g = GUTS2(t), walk = q((t * 0.85) % 1, 16), hoist = t >= W.bigger;
    const fo: FrontOpts = { mode: "march", phase: walk, lift: 30, expr: t > W.alone ? "sad" : "stern", blink: lidAt(t, 2), pose: hoist ? "hilt" : "limp", strap: true };
    person(out, cam, { i: 2, o: SWORDSMAN, okey: "guts" }, g[0], 0, g[2], fo, { scale: 1.08 });
    const hd = handsOf(SWORDSMAN, fo), hand = hoist ? hd.r : hd.l;
    const gp = onCard(cam, g[0], 0, g[2], hand[0], hand[1], 1.08);
    if (!hoist) {
      blade(out, cam, gp, 2.0, 2.45, 0.03, true, 1, (t * 0.5) % 1);
      const tip: V3 = [gp[0] - 2.1 * cam.right.x, 0.05, gp[2] - 2.1 * cam.right.z];
      sparks(out.pts, t, Math.floor(t * 6) / 6, tip, N(8), 1.6, Math.floor(t * 6));
      smoke(out, t, tip[0], 0, tip[2], 0.6, 2, 31, "150,130,110", 0.5);
    } else blade(out, cam, gp, 0.62, 2.45, -0.06, true);
    fieldDressing(FIELD[0], FIELD[2], 11, 7);
  }
  if (id === 3) {
    // chaos: duelling pairs and smoke
    for (let i = 0; i < (t < W.leader ? 6 : 0); i++) {
      const x = FIELD[0] + 2 + i * 1.9, z = -1 - (i % 3) * 2.2, ph = (t * 1.6 + i * 0.4) % 1, hit = ph > 0.5;
      const a: FrontOpts = { mode: "stand", pose: hit ? "raise" : "fist", expr: "roar", blink: 0 }, b: FrontOpts = { mode: "stand", pose: "fist", expr: hit ? "shock" : "fierce" };
      person(out, cam, { i: 500 + i, o: P(i), okey: `m${i % 5}` }, x, 0, z, a);
      person(out, cam, { i: 520 + i, o: Fo(i), okey: `foe${i % 4}` }, x + 0.9, 0, z - 0.2, b);
      const ha = handsOf(P(i), a), hb = handsOf(Fo(i), b);
      blade(out, cam, onCard(cam, x, 0, z, (hit ? ha.l : ha.r)[0], (hit ? ha.l : ha.r)[1]), hit ? -0.7 : -0.4, 0.95, 0.03, false);
      blade(out, cam, onCard(cam, x + 0.9, 0, z - 0.2, hb.r[0], hb.r[1]), 0.5, 0.95, 0.03, false);
      if (hit) sparks(out.pts, t, Math.floor(t * 1.6 + i * 0.4) / 1.6 - i * 0.4 / 1.6 + 0.5 / 1.6, [x + 0.45, 1.5, z - 0.1], N(10), 2.5, i);
    }
    // the white rider
    const capeW = q(0.5 + 0.3 * Math.sin(t * 2.6), 10);
    out.places.push({ key: `horse|${q((t * 0.2) % 1, 8)}`, draw: (p) => fxHorse(p, 0.08 * Math.sin(t)), x: GR3[0], y: 0, z: GR3[2], mirror: true, wide: true, size: [1000, 800, 1], shadow: true });
    contact(out, GR3[0], 0, GR3[2], 3.2);
    const riderPos = toward(cam, [GR3[0], RIDER_Y, GR3[2]], -0.06);
    person(out, cam, { i: 3, o: LEADER, okey: "leader" }, riderPos[0], riderPos[1], riderPos[2], { mode: "stand", noLegs: true, pose: "helm", expr: t > W.loved ? "smile" : "calm", blink: lidAt(t, 3), capeWave: capeW }, { shadow: false });
    const fo: FrontOpts = { mode: "stand", pose: "hilt", expr: "stern", blink: lidAt(t, 2), strap: true };
    person(out, cam, { i: 2, o: SWORDSMAN, okey: "guts" }, G3[0], 0, G3[2], fo, { scale: 1.08 });
    blade(out, cam, onCard(cam, G3[0], 0, G3[2], handsOf(SWORDSMAN, fo).r[0], handsOf(SWORDSMAN, fo).r[1], 1.08), 0.62, 2.45, -0.06);
    if (t >= W.loved - 0.3) for (let i = 0; i < 9; i++) { // the band cheers behind its leader
      const x = GR3[0] - 2.5 + i * 0.9 + R(i, 7) * 0.4, z = GR3[2] - 2.2 - (i % 3) * 1.1, cheer = t >= W.loved + R(i, 2) * 0.2;
      const fo2: FrontOpts = { mode: "stand", pose: cheer ? "raise" : "fist", expr: cheer ? "laugh" : "grin", blink: lidAt(t, 600 + i) };
      person(out, cam, { i: 600 + i, o: P(i + 2), okey: `m${(i + 2) % 5}` }, x, cheer ? 0.06 * Math.abs(Math.sin(t * 8 + i)) : 0, z, fo2);
      if (i % 2) banner(out, t, x + 0.3, 0, z - 0.3, 3.0, i);
    }
    fieldDressing(FIELD[0] + 6, FIELD[2] - 2, 21, 5);
  }
  if (id === 4) {
    const pre = t < W.beat - 0.35, swing = t >= W.beat - 0.35 && t < W.beat, down = t >= W.beat + 0.4;
    const gf: FrontOpts = { mode: "stand", kneel: down, pose: pre ? "grip" : swing ? "raise" : down ? "limp" : "grip", expr: down ? (t > W.forced ? "sad" : "pained") : "roar", blink: down ? lidAt(t, 2) : 0, strap: true };
    person(out, cam, { i: 2, o: SWORDSMAN, okey: "guts" }, G4[0], 0, G4[2], gf, { scale: 1.08 });
    const gh = handsOf(SWORDSMAN, gf);
    const grip = onCard(cam, G4[0], 0, G4[2], gh.r[0], gh.r[1], 1.08);
    const sw = pre ? -0.55 : swing ? 0.5 : down ? Math.PI - 0.15 : -1.05 - 0.25 * smooth((t - W.beat) / 0.2);
    blade(out, cam, down ? onCard(cam, G4[0], 0, G4[2], gh.l[0] - 40, gh.l[1], 1.08) : grip, sw, 2.45, swing ? -0.05 : 0.04);
    const offer = t >= W.forced;
    const rf: FrontOpts = { mode: "stand", pose: offer ? "offer" : "fist", expr: offer ? "smile" : "calm", blink: lidAt(t, 3), capeWave: q(Math.sin(t * 2.4) * 0.7 + 0.2, 10) };
    person(out, cam, { i: 3, o: LEADER, okey: "leader" }, GR4[0], 0, GR4[2], rf, { mirror: offer });
    if (!offer) { const rh = handsOf(LEADER, rf).r; blade(out, cam, onCard(cam, GR4[0], 0, GR4[2], rh[0], rh[1]), t >= W.beat ? 0.85 : 0.35, 1.05, 0.05, false); }
    const clash: V3 = [FIELD[0] + 8.0, 1.8, -3 + 0.1];
    sparks(out.pts, t, W.beat, clash, N(70), 5.5, 41); sparks(out.pts, t, W.beat + 0.05, clash, N(30), 3, 43, [8, 8, 6]);
    if (t >= W.beat && t < W.beat + 0.22) { const u = q((t - W.beat) / 0.22, 8); out.fx.push({ key: `burst${u}`, cw: 500, ch: 500, draw: (p) => fxBurst(p, u), x: clash[0], y: clash[1], z: clash[2] + 0.2, w: 0.75, h: 0.75, hdr: 1.8 }); }
    if (t >= W.beat - 0.02 && t < W.beat + 0.3) out.glows.push({ x: clash[0], y: clash[1], z: clash[2] + 0.2, w: 0.9 * (1 - (t - W.beat) / 0.3), r: 4, g: 3.4, b: 2 });
    if (t >= W.beat + 0.4) smoke(out, t, G4[0], 0, G4[2] + 0.2, 0.8, 3, 51, "160,140,120", 0.4);
    fieldDressing(FIELD[0] + 8, FIELD[2] - 4, 31, 5);
  }
  if (id === 5) {
    if (t < W.band) {
      const p5 = TRIO5(t), run = q((t * 2.1) % 1, 16);
      const big = t >= W.fought, sw = big ? smooth((t - W.fought) / 0.3) : 0;
      const gf: FrontOpts = { mode: "march", phase: run, lift: 55, pose: "grip", expr: "roar", blink: 0, strap: true };
      person(out, cam, { i: 2, o: SWORDSMAN, okey: "guts" }, p5.g[0], 0, p5.g[2], gf, { scale: 1.08 });
      const gh = handsOf(SWORDSMAN, gf).r;
      blade(out, cam, onCard(cam, p5.g[0], 0, p5.g[2], gh[0], gh[1], 1.08), big ? -0.9 + 2.6 * sw : -0.6, 2.45, 0.04, true, 1, sw);
      const rf: FrontOpts = { mode: "march", phase: (run + 0.3) % 1, lift: 50, pose: "fist", expr: "fierce", capeWave: q(0.8, 10) };
      person(out, cam, { i: 3, o: LEADER, okey: "leader" }, p5.gr[0], 0, p5.gr[2], rf);
      const rh = handsOf(LEADER, rf).r; blade(out, cam, onCard(cam, p5.gr[0], 0, p5.gr[2], rh[0], rh[1]), 0.6, 1.05, 0.05, false);
      const cf: FrontOpts = { mode: "march", phase: (run + 0.6) % 1, lift: 55, pose: t >= W.casca + 0.3 ? "raise" : "fist", expr: "fierce", blink: 0 };
      person(out, cam, { i: 4, o: CAPTAIN, okey: "casca" }, p5.c[0], 0, p5.c[2], cf);
      const ch = handsOf(CAPTAIN, cf); const chand = t >= W.casca + 0.3 ? ch.l : ch.r;
      blade(out, cam, onCard(cam, p5.c[0], 0, p5.c[2], chand[0], chand[1]), t >= W.casca + 0.3 ? -0.9 + 1.8 * smooth((t - W.casca - 0.3) / 0.25) : 0.7, 1.0, 0.05, false);
      if (t >= W.casca + 0.4) sparks(out.pts, t, W.casca + 0.45, add(p5.c, [0.6, 1.4, 0.7]), N(30), 3, 61);
      // foes ahead, knocked back by the great sword
      for (let i = 0; i < 8; i++) {
        const x = p5.g[0] - 1.3 - (i % 4) * 0.85 - R(i, 3) * 0.3, z0 = p5.g[2] + 0.5 + (i >> 2) * 1.1 - (i % 4) * 0.3, hitT = W.fought + 0.12 + (i % 4) * 0.06;
        const hit = t >= hitT, u = clamp01((t - hitT) / 0.6);
        const ff: FrontOpts = hit ? { mode: "fall", expr: "dazed", tilt: (i % 2 ? 1 : -1) * 50 * u } : { mode: "stand", pose: "fist", expr: "shock" };
        person(out, cam, { i: 700 + i, o: Fo(i), okey: `foe${i % 4}` }, x - (hit ? 2.4 * u : 0), hit ? 0.9 * Math.sin(Math.PI * u) : 0, z0 - (hit ? 1.2 * u : 0), ff, { shadow: !hit });
        if (hit) sparks(out.pts, t, hitT, [x, 1.3, z0], N(16), 3.5, 70 + i);
      }
      smoke(out, t, p5.g[0], 0, p5.g[2] + 1.5, 1.4, 3, 71, "150,130,115", 0.4);
      fieldDressing(FIELD2[0], FIELD2[2] + 2, 41, 4);
    } else { // the band grows: ranks of mercenaries under hawk banners
      const n = t < W.grew ? 24 : t < W.grew2 ? 60 : 120;
      for (let i = 0; i < n; i++) {
        const col = i % 12, row = Math.floor(i / 12), x = FIELD2[0] - 8.5 + col * 1.5 + (row % 2) * 0.7 + R(i, 5) * 0.3, z = FIELD2[2] - 2 - row * 1.6 - R(i, 6) * 0.3;
        const fo: FrontOpts = { mode: "march", phase: q((t * 1.4 + R(i, 7)) % 1, 12), lift: 40, pose: i % 3 ? undefined : "fist", expr: (["grin", "stern", "laugh"] as Expr[])[i % 3] };
        person(out, cam, { i: 800 + i, o: P(i), okey: `m${i % 5}` }, x, 0, z, fo);
        if (i % 7 === 3) banner(out, t, x + 0.4, 0, z - 0.2, 3.2, i);
      }
      const lead: V3 = [FIELD2[0], 0, FIELD2[2] + 0.5];
      person(out, cam, { i: 3, o: LEADER, okey: "leader" }, lead[0], 0, lead[2], { mode: "stand", pose: "raise", expr: "smile", capeWave: q(0.6 * Math.sin(t * 2), 10) });
      person(out, cam, { i: 2, o: SWORDSMAN, okey: "guts" }, lead[0] - 1.3, 0, lead[2] + 0.3, { mode: "stand", pose: "hilt", expr: "grin", strap: true }, { scale: 1.08 });
      blade(out, cam, onCard(cam, lead[0] - 1.3, 0, lead[2] + 0.3, handsOf(SWORDSMAN, { pose: "hilt" }).r[0], handsOf(SWORDSMAN, { pose: "hilt" }).r[1], 1.08), 0.62, 2.45, -0.06);
      person(out, cam, { i: 4, o: CAPTAIN, okey: "casca" }, lead[0] + 1.2, 0, lead[2] + 0.2, { mode: "stand", pose: "fist", expr: "grin" });
      motes(out.pts, t, [FIELD2[0], 0.3, FIELD2[2] - 6], 12, 4, 10, N(80), [1.2, 1.0, 0.8], 0.4, 0.04, 44);
      for (let i = 0; i < 3; i++) smoke(out, t, FIELD2[0] - 14 + i * 14, 0, FIELD2[2] - 30, 8, 3, 80 + i, "120,104,100", 1.2);
    }
  }

  // ---- the camp at dusk ----
  if (id === 6) {
    const C0 = CAMP, laugh = t >= W.family;
    const F0 = add(C0, [0.9, 0, 0.6]);
    flames(out, t, [add(F0, [0, 0.05, 0]), add(F0, [-0.18, 0.03, 0.08]), add(F0, [0.16, 0.04, -0.05])], 0.42);
    out.glows.push({ x: F0[0], y: 0.45, z: F0[2] + 0.1, w: 2.0 + 0.15 * Math.sin(t * 13), r: 3.2, g: 1.3, b: 0.35, a: 0.55 });
    embers(out.pts, t, add(F0, [0, 0.4, 0]), 0.25, 0.25, 3.2, N(80), [7, 2.6, 0.6], 0.03, 61);
    const seat = (i: number, o: Outfit, key: string, x: number, expr: Expr, sc = 1) =>
      person(out, cam, { i, o, okey: key }, C0[0] + x, 0.28, C0[2] - 1.25, { mode: "sit", expr, blink: lidAt(t, i), capeWave: 0.1 }, { scale: sc, shadow: false });
    seat(2, SWORDSMAN, "guts", -0.78, laugh ? "laugh" : "smile_closed", 1.08);
    seat(3, LEADER, "leader", 0.02, laugh ? "laugh" : "smile");
    seat(4, CAPTAIN, "casca", 0.8, laugh ? "laugh" : "grin");
    for (let i = 0; i < 12; i++) { // the band around the other fires
      const fire = [[-5, -6], [5, -7], [0, -12]][i % 3], a = (i / 12) * Math.PI * 2 + i, x = C0[0] + fire[0] + Math.cos(a) * 1.4, z = C0[2] + fire[1] + Math.sin(a) * 1.2;
      person(out, cam, { i: 900 + i, o: P(i), okey: `m${i % 5}` }, x, 0, z, { mode: "sit", expr: (["laugh", "grin", "smile_closed"] as Expr[])[(i + Math.floor(t * 1.5)) % 3], blink: lidAt(t, 900 + i) });
    }
    for (const [fx, fz] of [[-5, -6], [5, -7], [0, -12]]) {
      flames(out, t, [add(C0, [fx, 0.05, fz])], 0.6);
      out.glows.push({ x: C0[0] + fx, y: 0.5, z: C0[2] + fz, w: 3, r: 4, g: 1.5, b: 0.4, a: 0.8 });
      embers(out.pts, t, add(C0, [fx, 0.4, fz]), 0.3, 0.3, 3, N(30), [7, 2.6, 0.6], 0.035, 62 + fx);
    }
    for (let i = 0; i < 4; i++) banner(out, t, C0[0] - 7 + i * 4.6, 0, C0[2] - 9 - (i % 2) * 3, 3.4, i);
  }

  // ---- ambition on the balcony ----
  if (id === 7) {
    const fist = t >= W.anyCost;
    person(out, cam, { i: 3, o: LEADER, okey: "leader" }, BALC[0], BALC[1], BALC[2], { mode: "stand", pose: fist ? "fist" : "limp", expr: fist ? "stern" : t >= W.dream ? "calm" : "neutral", blink: lidAt(t, 3), capeWave: q(0.35 * Math.sin(t * 1.4), 10) }, { face: [0, -1] });
    out.crown = smooth((t - W.king) / 0.6);
    motes(out.pts, t, [BALC[0], BALC[1] + 0.2, BALC[2] - 1], 4, 3, 4, N(40), [1.2, 1.3, 1.8], 0.35, 0.025, 71);
  }

  // ---- the dawn road ----
  if (id === 8) {
    const g = ROAD_WALK(t), walking = t >= W.left;
    const fo: FrontOpts = { mode: walking ? "march" : "stand", phase: q((t * 0.9) % 1, 16), lift: 28, expr: t >= W.tool ? "sad" : "stern", blink: lidAt(t, 2), strap: true, pose: "limp" };
    person(out, cam, { i: 2, o: SWORDSMAN, okey: "guts" }, g[0], 0, g[2], fo, { scale: 1.08, face: walking || t >= W.tool ? [0, -1] : [0, -1] });
    const back = (cam.pos.z - g[2]) * -1 < 0;
    onBack(out, cam, g, fo, back);
    // the camp behind him: the leader holds his sword up to the cheering band
    if (!walking || t < W.left + 2) {
      const L0 = add(ROAD, [0.8, 0, 15]);
      const lf: FrontOpts = { mode: "stand", pose: "raise", expr: "laugh", capeWave: q(0.5 * Math.sin(t * 2), 10) };
      person(out, cam, { i: 3, o: LEADER, okey: "leader" }, L0[0], 0, L0[2], lf);
      const lh = handsOf(LEADER, lf).l; blade(out, cam, onCard(cam, L0[0], 0, L0[2], lh[0], lh[1]), 0.1, 1.05, 0.04, false);
      for (let i = 0; i < 10; i++) person(out, cam, { i: 950 + i, o: P(i), okey: `m${i % 5}` }, L0[0] - 3.5 + i * 0.8, 0, L0[2] + 1.2 + (i % 2) * 0.8, { mode: "stand", pose: i % 2 ? "raise" : "fist", expr: "laugh", blink: lidAt(t, 950 + i) });
    }
    motes(out.pts, t, [g[0], 0.3, g[2] - 4], 5, 2.5, 8, N(90), [3, 2.2, 1.2], 0.45, 0.03, 81);
    out.glows.push({ x: g[0] + 20, y: 9, z: g[2] - 240, w: 70, r: 3.2, g: 2.0, b: 1.0, a: 0.8 });
  }

  // ---- the cell (shots 9-11) ----
  if (id >= 9 && id <= 11) {
    out.gate = id === 9 ? (t < W.fell ? 3.3 : 3.3 * (1 - smooth((t - W.fell) / 0.14))) : -1;
    out.door = id === 9 ? 0 : t < W.back ? 0 : smooth((t - W.back) / 0.28);
    const pendant = id === 11 && t >= 59.15;
    const pf: FrontOpts = { mode: "stand", kneel: true, pose: pendant ? "pendant" : "chained", expr: id === 9 && t < W.torture ? "sad" : "hollow", blink: id === 9 && t < W.caught ? 1 : 0, headTilt: pendant ? -4 : 9 };
    person(out, cam, { i: 3, o: PRISONER, okey: "pris" }, G_CELL[0], 0, G_CELL[2], pf);
    if (pendant) {
      const h = handsOf(PRISONER, pf).r, hp = onCard(cam, G_CELL[0], 0, G_CELL[2], h[0], h[1]);
      const crack = clamp01((t - W.demonic) / (W.activate - W.demonic));
      const pp = toward(cam, [hp[0], hp[1] - 0.07, hp[2]], 0.04);
      out.fx.push({ key: `pend${q(crack, 8)}`, cw: 200, ch: 260, k: 2, draw: (p) => fxPendant(p, q(crack, 8)), x: pp[0], y: pp[1], z: pp[2], w: 0.1, h: 0.13, lit: 1.4, hdr: crack > 0 ? 1 + crack : undefined });
      out.glows.push({ x: pp[0], y: pp[1], z: pp[2] + 0.01, w: 0.25 + 1.2 * crack, r: 5, g: 0.5, b: 0.3, a: 0.3 + 0.7 * crack });
      vortex(out.dark, t, [pp[0], pp[1] - 0.4, pp[2]], 0.15, 1.2, 0.8, N(120), [0.02, 0, 0.03], 0.5 + 0.4 * crack, 0.06, 2, 91);
      vortex(out.pts, t, [pp[0], pp[1] - 0.3, pp[2]], 0.1, 0.8, 0.6, N(50), [6, 0.6, 0.4], 0.6 * crack, 0.012, 2.4, 93);
    }
    // the swordsman comes through the door and kneels beside him
    if (id >= 10) {
      const inT = clamp01((t - W.back - 0.25) / (W.save - W.back - 0.25)), kneel = t >= W.save;
      const p0: V3 = add(CELL, [0, 0, 2.6]), p1: V3 = add(CELL, [-0.75, 0, -1.45]);
      const gp: V3 = kneel ? p1 : [p0[0], 0, p0[2] - 1.3 * inT];
      const gf: FrontOpts = { mode: kneel ? "stand" : "march", kneel, phase: q((t * 1.6) % 1, 16), lift: 40, pose: "limp", expr: t >= W.notSame ? "sad" : "stern", blink: lidAt(t, 2), strap: true };
      person(out, cam, { i: 2, o: SWORDSMAN, okey: "guts" }, gp[0], 0, gp[2], gf, { scale: 1.08, face: kneel ? [0.66, -0.75] : [0, -1] });
      const back = (cam.pos.x - gp[0]) * (kneel ? 0.66 : 0) + (cam.pos.z - gp[2]) * (kneel ? -0.75 : -1) < 0;
      onBack(out, cam, gp, gf, back);
    }
    motes(out.pts, t, add(CELL, [1.2, 0.3, -2.0]), 1.6, 3.4, 0.6, N(90), [1.6, 2.0, 3.0], 0.5, 0.012, 95);
    if (id === 9 && t >= W.fell) smoke(out, t - W.fell, CELL[0], 0, CELL[2] + 1.6, 1.6, 4, 97, "120,130,150", 0.3);
    if (id === 10 && t >= W.back) smoke(out, t - W.back, CELL[0], 0.4, CELL[2] + 2.6, 1.6, 4, 99, "200,160,120", 0.4);
  }

  // ---- survived: ruins ----
  if (id === 13) {
    const gf: FrontOpts = { mode: "stand", pose: "grip", expr: t >= W.eye ? "fierce" : "pained", blink: t >= W.eye ? 0 : lidAt(t, 2), strap: true };
    person(out, cam, { i: 2, o: SWORDSMAN_BRANDED, okey: "guts2" }, G13[0], 0, G13[2], gf, { scale: 1.08 });
    const h = handsOf(SWORDSMAN_BRANDED, gf);
    blade(out, cam, onCard(cam, G13[0], 0, G13[2], (h.l[0] + h.r[0]) / 2, (h.l[1] + h.r[1]) / 2 - 20, 1.08), Math.PI, 2.45, 0.05);
    const nk = onCard(cam, G13[0], 0, G13[2], 253, h.chin + 22, 1.08);
    const flare = t >= W.mark ? 1 + 1.3 * Math.exp(-(t - W.mark) * 2.5) : 0.6;
    const pl = 0.75 + 0.25 * Math.sin(t * 5);
    out.glows.push({ ...pos3(toward(cam, nk, 0.03)), w: 0.06 * flare * pl, r: 6, g: 0.5, b: 0.35, a: 0.9 });
    out.glows.push({ ...pos3(toward(cam, nk, 0.03)), w: 0.2 * flare, r: 2.2, g: 0.15, b: 0.1, a: 0.45 });
    for (let i = 0; i < 9; i++) {
      const x = G13[0] - 9 + i * 2.1 + R(i, 1), z = G13[2] - 2 - R(i, 2) * 7;
      person(out, cam, { i: 1000 + i, o: P(i), okey: `fl${i % 4}` }, x, 0.05, z, { mode: "stand", pose: "limp", expr: "neutral", blink: 1 }, { pitch: -1.45, shadow: false, yaw: R(i, 3) * 6 });
      out.fx.push({ key: `debris${i % 2}`, cw: 300, ch: 200, draw: (p) => fxDebris(p, i + 1), x: x + 1, y: 0.03, z: z + 0.9, w: 0.9, h: 0.6, flat: true, rot: R(i, 4) * 6, lit: 1 });
    }
    banner(out, t, G13[0] + 3, 0, G13[2] - 3.5, 2.2, 3, "#24396e", 1, 0.6);
    for (let i = 0; i < 5; i++) smoke(out, t, G13[0] - 8 + i * 4, 0, G13[2] - 5 - R(i, 9) * 5, 3.5, 4, 110 + i, "50,44,48", 1.2);
    embers(out.pts, t, add(G13, [0, 0, -2]), 6, 5, 5, N(140), [6, 1.6, 0.5], 0.04, 111);
  }

  // ---- the lone road at night ----
  if (id === 14) {
    const g = NIGHT_WALK(t), face: [number, number] = [0.95, -0.32];
    const gf: FrontOpts = { mode: "march", phase: q((t * 0.85) % 1, 16), lift: 28, pose: "limp", expr: t >= W.revenge ? "roar" : "fierce", blink: t > W.goal ? 0 : lidAt(t, 2), strap: true };
    const f2 = person(out, cam, { i: 2, o: SWORDSMAN_BRANDED, okey: "guts2" }, g[0], 0, g[2], gf, { scale: 1.08, face });
    const back = !!f2.back;
    onBack(out, cam, g, gf, back);
    if (!back) {
      const h = handsOf(SWORDSMAN_BRANDED, gf), nk = onCard(cam, g[0], 0, g[2], 253, h.chin + 22, 1.08);
      const flare = t >= W.revenge ? 1 + 1.6 * Math.exp(-(t - W.revenge) * 2) : 0.55 + 0.15 * Math.sin(t * 4);
      out.glows.push({ ...pos3(toward(cam, nk, 0.03)), w: 0.055 * flare, r: 6, g: 0.5, b: 0.35, a: 0.9 });
      out.glows.push({ ...pos3(toward(cam, nk, 0.03)), w: 0.18 * flare, r: 2.2, g: 0.15, b: 0.1, a: 0.45 });
    }
    motes(out.pts, t, [g[0], 0.3, g[2]], 10, 3, 10, N(80), [0.9, 1.1, 1.6], 0.3, 0.03, 121);
  }
  return out;
};
const pos3 = (p: V3) => ({ x: p[0], y: p[1], z: p[2] });
export { BALC, FARC, ALTAR_TOP };
