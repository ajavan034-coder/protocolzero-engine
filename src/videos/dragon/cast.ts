// Cast + effects of the Sleeping Dragon short: our own original characters as lit flat cards in the 3D world (card engine
// from Death Note), effect cards, particles and glows. stage(id, t, cam) is a pure function of shot + time.
import * as THREE from "three";
import { Pen, bodySide, bodyFront, Outfit, Expr, FrontOpts, fxContact } from "./toon";
import { fxSteam, fxFlame } from "./giants";
import { NOINK } from "./ink";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";
import { THEO, LILY, MAYOR, GUARD, FOLK, RICH, KIDF, folkCard, Extra, theoBust, TheoBust, lilyBust, LilyBust, fxLock, fxNoteD, fxShard, fxLaundry, fxCandle, fxSoot } from "./chars";
import { Pt, Glow, motes, hh, embers } from "./fx3d";
import { Q } from "./quality";
import {
  FPS, V3, W, smooth, clamp01, easeOut, easeIn, THEO_SQ, LILY_HUG, STAGE, MANSION, THEO_HOUSE, PARTY, GLASSH, POLE, SCHOOL, ROOM, BED, DOOR, SEAT9_T, SEAT9_L, THEO13,
  CAR0, CARZ, SOCKZ, RUNX, RUN15, LILY22, LILY13, HICS, headPose, headPt, NOSE_L, EYE_L,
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
  flat?: boolean; rot?: number; soft?: boolean; lit?: number; hdr?: number; yaw?: number; alpha?: number; add?: boolean };
export type CamInfo = { pos: THREE.Vector3; right: THREE.Vector3; up: THREE.Vector3; fov: number; sun: THREE.Vector3; renderH: number };
export type Stage = { places: Place[]; fx: FxPlace[]; pts: Pt[]; dark: Pt[]; glows: Glow[] };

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
const smoke = (out: Stage, t: number, x: number, y: number, z: number, s: number, n = 4, seed = 0, col = "70,64,70", rise = 0.8) => {
  const N = Math.max(1, Math.round(n * Q().smoke));
  for (let i = 0; i < N; i++) {
    const u = ((t * 0.18 + hh(i, seed + 1)) % 1);
    out.fx.push({ key: `steam${q(u, 20)}|${col}`, cw: 300, ch: 300, draw: (p) => fxSteam(p, q(u, 20), col), soft: true,
      x: x + (hh(i, seed + 2) - 0.5) * s * 1.2 + u * s * 0.3, y: y + u * s * rise, z: z + (hh(i, seed + 3) - 0.5) * s * 0.5, w: s * (0.7 + u), h: s * (0.7 + u) });
  }
};
const R = (i: number, s: number) => hh(i, s);
const N = (n: number) => Math.max(1, Math.round(n * Q().particles));

// ---------------- Sleeping Dragon helpers ----------------
const ph = (t: number, rate: number, n = 16) => q((t * rate) % 1, n);
const facingOf = (cam: CamInfo, x: number, z: number, face: [number, number]): -1 | 0 | 1 => {
  const s = face[0] * cam.right.x + face[1] * cam.right.z, tc = tmp.set(cam.pos.x - x, 0, cam.pos.z - z).normalize(), fr = face[0] * tc.x + face[1] * tc.z;
  return Math.abs(fr) > 0.8 ? 0 : s > 0 ? 1 : -1;
};
type FP = { scale?: number; face?: [number, number]; shadow?: boolean; pitch?: number; roll?: number; yaw?: number; turn?: boolean; seed?: number; maxK?: number };
/** a townsperson card (bodyFront + extras); `face` = the direction the character faces; seen from behind = back view */
const fp = (out: Stage, cam: CamInfo, key: string, o: Outfit, x: number, y: number, z: number, fo: FrontOpts, ex: Extra = {}, po: FP = {}) => {
  const scale = po.scale ?? 1;
  let [w, h, k] = tierFor(cam, x, y + 1, z, scale);
  if (po.maxK && k > po.maxK) { k = po.maxK; w = Math.round(600 * k); h = Math.round(1000 * k); }
  const back = po.face ? (cam.pos.x - x) * po.face[0] + (cam.pos.z - z) * po.face[1] < 0 : false;
  const facing = fo.facing ?? (po.turn && po.face ? facingOf(cam, x, z, po.face) : 0);
  const f2: FrontOpts = { ...fo, back: fo.back ?? back, light: light2D(cam), seed: po.seed ?? 3, facing };
  out.places.push({ key: `P|${key}|${fkey(f2)}|${fkey(ex)}`, x, y, z, scale, pitch: po.pitch, roll: po.roll, yaw: po.yaw, draw: (p) => folkCard(p, o, f2, ex), size: [w, h, k] });
  if (po.shadow !== false && !po.pitch) contact(out, x, y, z, scale * (o.build === "kid" ? 0.7 : 1));
  return f2;
};
/** a profile card drawn facing screen-right (bodySide): mirrored when it faces screen-left */
const side = (out: Stage, cam: CamInfo, key: string, draw: (p: Pen) => void, x: number, y: number, z: number, face: [number, number], o: { scale?: number; shadow?: boolean } = {}) => {
  const scale = o.scale ?? 1, [w, h, k] = tierFor(cam, x, y + 1, z, scale);
  const left = face[0] * cam.right.x + face[1] * cam.right.z < 0;
  out.places.push({ key: `S|${key}|${q(light2D(cam), 8)}`, x, y, z, scale, mirror: left, draw, size: [w, h, k] });
  if (o.shadow !== false) contact(out, x, y, z, scale);
};
/** a close-up bust card: tier capped high (busts fill the frame) */
const bust = (out: Stage, cam: CamInfo, key: string, draw: (p: Pen) => void, x: number, y: number, z: number, scale: number, o: { roll?: number; mirror?: boolean; yaw?: number } = {}) => {
  const [w, h, k] = tierFor(cam, x, y + 1, z, scale * 1.4);
  out.places.push({ key: `B|${key}`, x, y, z, scale, roll: o.roll, mirror: o.mirror, yaw: o.yaw, draw, size: [w, h, k] });
};
/** hiccup pop: a small white ring at the mouth */
const hicPop = (out: Stage, t: number, p: V3, size = 0.4) => {
  for (const h0 of HICS) { const u = (t - h0) / 0.45; if (u > 0 && u < 1) out.glows.push({ x: p[0], y: p[1], z: p[2], w: size * (0.4 + 1.6 * u), r: 1.4, g: 1.5, b: 1.7, a: 0.9 * (1 - u), tex: "ring" }); }
};
const hicJolt = (t: number) => { let j = 0; for (const h0 of HICS) { const u = (t - h0) / 0.25; if (u > 0 && u < 1) j += Math.sin(Math.PI * u); } return j; };
const steam = (out: Stage, t: number, x: number, y: number, z: number, s: number, n = 4, seed = 0, rise = 0.8, dir: V3 = [0, 1, 0], col = "238,236,240") => {
  const NN = Math.max(1, Math.round(n * Q().smoke));
  for (let i = 0; i < NN; i++) {
    const u = ((t * 0.22 + hh(i, seed + 1)) % 1);
    out.fx.push({ key: `steam${q(u, 20)}|${col}`, cw: 300, ch: 300, draw: (p) => fxSteam(p, q(u, 20), col), soft: true,
      x: x + (hh(i, seed + 2) - 0.5) * s * 0.6 + dir[0] * u * s * rise, y: y + dir[1] * u * s * rise, z: z + (hh(i, seed + 3) - 0.5) * s * 0.4 + dir[2] * u * s * rise, w: s * (0.6 + u), h: s * (0.6 + u), lit: 1 });
  }
};
/** the square crowd: deterministic spots (x -13..8, within r 21), variant per spot */
const CROWD: [number, number, number][] = (() => {
  const out: [number, number, number][] = [];
  let i = 0;
  for (let x = -13; x <= 7.5; x += 1.3) for (let z = -19.5; z <= 19.5; z += 1.25) {
    const jx = (hh(i, 41) - 0.5) * 0.7, jz = (hh(i, 42) - 0.5) * 0.6, X = x + jx, Z = z + jz; i++;
    if (Math.hypot(X, Z) > 21.5 || (Math.abs(Z) < 1.2 && X > 2)) continue;
    out.push([X, Z, i]);
  }
  return out;
})();
const crowd = (out: Stage, cam: CamInfo, t: number, faceOf: (x: number, z: number, i: number) => [number, number], o: { expr?: (i: number) => Expr; maxK?: number; every?: number; pose?: (i: number) => FrontOpts["pose"] } = {}) => {
  const ev = o.every ?? 1;
  for (const [x, z, i] of CROWD) {
    if (i % ev) continue;
    const v = i % 14, face = faceOf(x, z, i);
    fp(out, cam, "cr" + v, FOLK(v), x, 0, z, { mode: "stand", expr: o.expr ? o.expr(i) : "neutral", blink: 0, pose: o.pose ? o.pose(i) : "limp" }, {}, { face, maxK: o.maxK ?? 0.5, seed: (v % 6) + 1, shadow: hh(i, 3) < 0.5 });
  }
};
const flameAt = (out: Stage, t: number, x: number, y: number, z: number, s: number, i: number, a = 1) =>
  out.fx.push({ key: `flame${q((t * 3 + hh(i, 5)) % 1, 8)}`, cw: 200, ch: 300, draw: (p) => fxFlame(p, q((t * 3 + hh(i, 5)) % 1, 8)), x, y, z, w: s, h: s * 1.5, hdr: 2.2, soft: true, alpha: a, rot: (hh(i, 6) - 0.5) * 0.6 });

// ---------------- the shots ----------------
export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [], pts: [], dark: [], glows: [] };
  const L2 = light2D(cam);
  const hp = headPose(t), nose = headPt(hp, NOSE_L);
  // the dragon's slow snore: steam puffs from the nostrils while it sleeps (town shots before the quake)
  if (id <= 8 || id === 11 || id === 14 || id === 15 || id === 16 || id === 17) {
    const n1 = headPt(hp, [39, -0.6, -2.6]), n2 = headPt(hp, [39, -0.6, 2.6]), br = 0.5 + 0.5 * Math.sin(t * 0.8);
    if (Math.hypot(cam.pos.x - n1[0], cam.pos.z - n1[2]) < 260) { steam(out, t, n1[0], n1[1], n1[2] - 1, 3 + 2 * br, 4, 11, 1.4, [0.1, 0.5, -1]); steam(out, t, n2[0], n2[1], n2[2] - 1, 3 + 2 * br, 4, 17, 1.4, [-0.1, 0.5, -1]); }
  }
  // 1: aerial: birds circling, snores
  if (id === 1) {
    for (let i = 0; i < 6; i++) { const a = t * 0.25 + i, rr = 40 + 10 * i; out.fx.push({ key: `bird${q((t * 2 + i * 0.3) % 1, 4)}`, cw: 120, ch: 60, draw: (p) => { p.stroke([[10, 40], [60, 20 + 20 * Math.sin((t * 2 + i * 0.3) * 6.28)], [110, 40]], 9, "#1a1420"); }, x: Math.cos(a) * rr, y: 60 + 6 * i, z: Math.sin(a) * rr, w: 3.0, h: 1.5 }); }
  }
  // 2: the tail wall: a few tiny townsfolk tiptoe by the wall houses; drifting leaves in the 'snore wind'
  if (id === 2) {
    for (let i = 0; i < 5; i++) { const x = -10 + i * 4.5 + 0.6 * (t - W.tail), z = -58 + (i % 2) * 2; fp(out, cam, "tw" + i, FOLK(i + 2), x, 0, z, { mode: "stroll", phase: ph(t + i * 0.3, 0.8), lift: 18, expr: "neutral", blink: lidAt(t, 20 + i) }, {}, { face: [1, 0], turn: true }); }
    for (let i = 0; i < N(50); i++) { const u = (t * 0.25 + hh(i, 2)) % 1; out.pts.push({ x: -20 + 40 * u, y: 1 + 9 * hh(i, 3) + Math.sin(t * 2 + i), z: -45 - 20 * hh(i, 4), s: 0.12, r: 0.9, g: 0.7, b: 0.3, a: 0.8 }); }
  }
  // 3: socks: foot-level tracking of walkers in bright socks
  if (id === 3) {
    const z0 = SOCKZ(t);
    const ws: [number, number, number, number][] = [[0.6, -0.3, 0, 1.05], [-0.3, 0.15, 1, 1.05], [-1.2, 0.55, 2, 1.05], [-2.4, -0.6, 3, 1.05], [-1.8, 1.1, 4, 1.05]];
    for (const [dx, dz, v, sp] of ws) {
      const z = z0 + dz + (sp - 1.05) * (t - W.socks0), o = FOLK(v * 3 + 1);
      side(out, cam, `sock${v}|${ph(t * sp + v * 0.27, 1.3)}`, (p) => bodySide(p, o, { mode: "march", phase: ph(t * sp + v * 0.27, 1.3), stride: 0.85, stomp: 0.7, expr: "neutral", light: L2, seed: v + 1 }), dx, 0, z, [0, -1]);
    }
    fp(out, cam, "kidS", KIDF(2), -1.8, 0, z0 - 3.5, { mode: "stroll", phase: ph(t, 1.4), lift: 20, expr: "smile", blink: 0 }, {}, { face: [0, -1] });
  }
  // 4: the flag for the school bell; kids walk in; then the pushed car
  if (id === 4) {
    fp(out, cam, "teacher", { ...FOLK(5), hat: "bonnet", build: "slim" }, SCHOOL.x1 + 1.6, 0, 46.5, { mode: "stand", pose: "raise", expr: "smile", blink: lidAt(t, 4) }, { flag: ph(t, 1.6), flagDir: 1 }, { face: [1, -0.2], turn: true });
    for (let i = 0; i < 5; i++) { const k = (t - W.bell) * 0.9, x = 6 - k * 1.2 - i * 0.9, z = 46.5 + (i % 2) * 1.2; if (x > SCHOOL.x1 + 1) fp(out, cam, "kid" + i, KIDF(i), x, 0, z, { mode: "stroll", phase: ph(t + i * 0.2, 1.5), lift: 22, expr: "smile", blink: lidAt(t, 40 + i) }, {}, { face: [-1, 0], turn: true, scale: 0.95 }); }
    if (t >= W.cars - 0.4) {
      const cz = CARZ(t);
      for (let i = 0; i < 3; i++) { const o = FOLK(i * 4 + 2), x = CAR0[0] - 0.65 + i * 0.65, z = cz - 2.45 - (i % 2) * 0.15; side(out, cam, `push${i}|${ph(t + i * 0.3, 1.2, 8)}`, (p) => bodySide(p, o, { mode: "push", pose: 0.85 + 0.15 * Math.sin((t + i) * 6), expr: "pained", light: L2, seed: i + 2 }), x, 0, z, [0, 1]); }
      fp(out, cam, "driver", FOLK(9), CAR0[0] - 0.35, 0.55, cz - 0.2, { mode: "sit", expr: "nervous", blink: lidAt(t, 9) }, {}, { face: [0, 1], shadow: false, scale: 0.9 });
    }
  }
  // 5: the birthday party: oven-mitt clapping, a cake with candles
  if (id === 5) {
    const [px, , pz] = PARTY, clapping = t >= W.mitts - 0.3, beat = Math.floor((t - W.mitts) * 5) % 2 === 0;
    const far: [number, number][] = [[-1.9, 0], [-0.85, 1], [0, 2], [0.85, 3], [1.9, 4]];
    for (const [dx, i] of far) {
      const o = i === 2 ? { ...KIDF(5), jacket: "#3f8fd2" } : FOLK(i * 3 + 2), mc = ["#e2453c", "#f2c53a", "#4fae5a", "#3f8fd2", "#e86aa0"][i];
      fp(out, cam, "pg" + i, o, px + dx, 0.3, pz - 1.15, { mode: "sit", pose: clapping ? (beat !== (i % 2 === 0) ? "clap" : "clapOpen") : "clapOpen", expr: i === 2 ? "laugh" : i % 2 ? "smile" : "grin", blink: lidAt(t, 50 + i) }, { mitts: mc, partyHat: i === 2 ? "#f2c53a" : i % 2 ? "#e86aa0" : undefined }, { face: [0, 1], shadow: false, scale: i === 2 ? 0.95 : 1 });
    }
    for (const [dx, i] of [[-1.8, 6], [1.6, 7]] as const) fp(out, cam, "pn" + i, FOLK(i * 2), px + dx, 0.3, pz + 1.15, { mode: "sit", pose: "clap", expr: "smile", blink: 0 }, {}, { face: [0, -1], shadow: false });
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2, x = px + 0.14 * Math.cos(a), z = pz + 0.14 * Math.sin(a), fl = 1 + 0.15 * Math.sin(t * 13 + i);
      out.fx.push({ key: "candle", cw: 64, ch: 128, draw: fxCandle, x, y: 1.27, z, w: 0.035, h: 0.07 * fl, hdr: 2.5, soft: true });
      out.glows.push({ x, y: 1.27, z, w: 0.22, r: 1.6, g: 1.0, b: 0.45, a: 0.7 }); }
    for (let k = 0; k < 9; k++) { const x = px - 5 + k * 1.25, y = 3.4 - 0.4 * Math.sin((k / 8) * Math.PI); out.fx.push({ key: "bunt" + (k % 3), cw: 64, ch: 64, draw: (p) => p.poly([[4, 4], [60, 4], [32, 60]], ["#e2453c", "#f2c53a", "#3f8fd2"][k % 3], 4), x, y, z: pz - 2, w: 0.4, h: 0.4, lit: 1, rot: 0.1 * Math.sin(t * 2 + k) }); }
  }
  // 6: the rich laugh and sing in a glass house: music notes float up inside
  if (id === 6) {
    const cx = (GLASSH.x0 + GLASSH.x1) / 2;
    const ppl: [number, number, number, Expr][] = [[0.4, -37.2, 0, "laugh"], [1.15, -36.4, 1, "whistle"], [1.95, -36.8, 2, "laugh"], [2.7, -37.4, 3, "grin"]];
    for (const [dx, z, i, ex] of ppl) {
      const ha = Math.floor(t * 3 + i) % 2 === 0;
      fp(out, cam, "rich" + i, RICH(i), cx + dx, 0.3, z, { mode: "stand", pose: i === 1 ? "spread" : i === 3 ? "raise" : ha ? "clapOpen" : "spread", expr: ex, blink: lidAt(t, 60 + i), headTilt: 6 * Math.sin(t * 3 + i) }, {}, { face: [0, 1], seed: i + 2 });
      for (let k = 0; k < 2; k++) { const u = (t * 0.6 + k * 0.5 + i * 0.23) % 1; out.fx.push({ key: "note" + ((i + k) % 3), cw: 200, ch: 200, draw: (p) => fxNoteD(p, (i + k) % 3), x: cx + dx + 0.3 * Math.sin(u * 6 + i), y: 2.0 + 2.6 * u, z: z + 0.1, w: 0.32, h: 0.32, lit: 1.15, alpha: 1 - u, soft: true }); }
    }
    // outside: a sock-footed passer-by tiptoes past, finger to lips
    const px = -29.5 + 1.2 * (t - W.rich);
    fp(out, cam, "pass6", FOLK(6), px, 0, -31.6, { mode: "stroll", phase: ph(t, 0.9), lift: 14, expr: "nervous", blink: lidAt(t, 66) }, {}, { face: [1, 0], turn: true });
  }
  // 7: laundry fluttering on the lines by the ear; a woman hangs a shirt
  if (id === 7) {
    const lines: [number, number, number][] = [[30, 41, 12.8], [37, 49, 20.2], [33, 46, 26.6]];
    lines.forEach(([xa, xb, z], li) => { for (let k = 0; k < 6; k++) { const x = xa + ((k + 0.5) / 6) * (xb - xa), kind = (k + li) % 3, col = ["#e2453c", "#f4f1ea", "#3f8fd2", "#f2c53a", "#4fae5a"][(k + li * 2) % 5];
      out.fx.push({ key: `laun${kind}${col}`, cw: 256, ch: 256, draw: (p) => fxLaundry(p, kind, col), x, y: 2.75, z, w: 0.9, h: 0.9, lit: 1, yaw: 0, rot: 0.08 * Math.sin(t * 2.2 + k + li) }); } });
    fp(out, cam, "laundW", { ...FOLK(1), hat: "bonnet", dress: "#8a5a9a" }, 36.5, 0, 13.6, { mode: "stand", pose: "raise", expr: "neutral", blink: lidAt(t, 70) }, {}, { face: [0, -1] });
    fp(out, cam, "kid7", KIDF(3), 39.5, 0, 14.4, { mode: "stand", expr: "smile", blink: lidAt(t, 71) }, {}, { face: [-1, 0], turn: true, scale: 0.95 });
  }
  // 8: Theo at his window
  if (id === 8) {
    const H = THEO_HOUSE;
    bust(out, cam, `theo8|${q(lidAt(t, 1), 4)}|${t >= W.closest}`, (p) => theoBust(p, { expr: t >= W.closest ? "smile" : "neutral", lid: lidAt(t, 1), light: L2, look: 0.2 }), H.x - 2.55, 1.05, H.z, 0.5);
    out.glows.push({ x: H.x - 2.0, y: 1.7, z: H.z, w: 2.4, r: 0.35, g: 0.25, b: 0.12, a: 0.6 });
  }
  // 9: Theo and Lily sit together; Lily signs, Theo watches
  if (id === 9) {
    const sg = t < W.deaf ? "hello" : t < W.hands ? "open" : t < W.pity ? (Math.floor(t * 2.2) % 2 ? "ask" : "open") : t < W.fear ? "warm" : "open";
    const poseL: FrontOpts["pose"] = sg === "hello" ? "raise" : sg === "ask" ? "offer" : "clapOpen";
    fp(out, cam, "lily9", LILY, SEAT9_L[0], 0, SEAT9_L[2], { mode: "sit", pose: poseL, expr: t >= W.fear ? "grin" : t >= W.pity ? "smile" : "smile_closed", blink: lidAt(t, 2), headTilt: 5 * Math.sin(t * 1.3) }, { signs: sg as Extra["signs"] }, { face: [-1, 0], shadow: false, seed: 5, scale: 0.92 });
    fp(out, cam, "theo9", THEO, SEAT9_T[0], 0, SEAT9_T[2], { mode: "sit", expr: t >= W.pity ? "sad" : "smile", blink: lidAt(t, 1), pose: t >= W.hands && t < W.pity ? "clapOpen" : "limp" }, { signs: t >= W.hands && t < W.pity ? "open" : undefined }, { face: [1, 0], shadow: false, seed: 3, turn: true });
    motes(out.pts, t, [ROOM[0] + 2, 1.6, ROOM[2] + 0.2], 1.2, 0.8, 1.0, N(60), [1.6, 1.4, 1.0], 0.35, 0.008, 9);
    out.glows.push({ x: ROOM[0] + 2.95, y: 1.65, z: ROOM[2] + 0.15, w: 2.2, h: 1.8, r: 0.5, g: 0.45, b: 0.3, a: 0.5 });
  }
  // 10: Theo bolts upright in bed with hiccups, eyes wide, hand to mouth
  if (id === 10) {
    const j = hicJolt(t), mouth = t >= W.mouth;
    bust(out, cam, `theo10|${mouth}|${q(lidAt(t, 1), 4)}`, (p) => theoBust(p, { expr: mouth ? "shock" : t < W.hic ? "dazed" : "shock", lid: t < W.hic ? 0.5 : 0, hands: mouth ? "mouth" : "none", blanket: true, light: L2 }), BED[0], 0.5 + 0.025 * j, BED[2] + 0.55, 0.42);
    hicPop(out, t, [BED[0], 0.88, BED[2] + 0.62], 0.25);
  }
  // 11: the guard in fuzzy slippers turns toward Theo, a little red flag
  if (id === 11) {
    const H = THEO_HOUSE, turned = t >= W.turned - 0.1;
    fp(out, cam, "theo11", THEO, H.x - 4.8, 0, H.z + 2.4, { mode: "stand", pose: "limp", expr: "nervous", blink: 0 }, {}, { face: [-1, 0.25] });
    const gx = H.x - 9.5, gz = H.z + 3.6;
    fp(out, cam, "guard11", GUARD(0), gx, 0, gz, { mode: "stand", pose: turned ? "fist" : "limp", expr: turned ? "stern" : "neutral", blink: lidAt(t, 30) }, { flag: turned ? ph(t, 1.2) : undefined }, { face: turned ? [1, -0.3] : [0, 1], turn: true, seed: 2 });
    fp(out, cam, "guard11b", GUARD(1), gx - 6, 0, gz + 3, { mode: "stroll", phase: ph(t, 0.8), lift: 12, expr: "neutral", blink: 0 }, {}, { face: [0, 1], turn: true, seed: 4 });
    hicPop(out, t, [H.x - 4.8, 1.05, H.z + 2.4], 0.3);
  }
  // 12: holds his breath (cheeks puffed), then drinks water upside down, dripping
  if (id === 12) {
    if (t < W.water) bust(out, cam, `theo12a|${q(clamp01((t - W.breath) / 1.0), 8)}`, (p) => theoBust(p, { expr: "pained", puff: q(clamp01((t - W.breath) / 0.4), 8), purple: q(0.35 * clamp01((t - W.breath) / 1.2), 8), light: L2 }), 800.2, 0.45, 1.8, 0.42);
    else {
      bust(out, cam, "theo12b", (p) => theoBust(p, { expr: "smile_closed", hands: "glass", light: L2 }), 800.2, 1.36, 1.8, 0.42, { roll: Math.PI - 0.12 });
      for (let i = 0; i < N(18); i++) { const u = ((t - W.water) * 1.4 + hh(i, 4)) % 1; out.pts.push({ x: 800.2 + (hh(i, 5) - 0.5) * 0.12, y: 0.98 - 0.9 * u * u, z: 1.82 + (hh(i, 6) - 0.5) * 0.05, s: 0.018, r: 0.75, g: 0.88, b: 1.0, a: 0.85 * (1 - u) }); }
      hicPop(out, t, [800.2, 0.95, 1.84], 0.25);
    }
  }
  // 13: Lily jumps out from behind the door, arms up, grinning; the hiccups don't stop
  if (id === 13) {
    const l = LILY13(t), out2 = t >= W.jumped - 0.3, j = hicJolt(t);
    fp(out, cam, "theo13", THEO, THEO13[0], 0.02 * j, THEO13[2], { mode: "stand", pose: t >= W.jumped + 0.2 && t < W.noStop ? "spread" : "limp", expr: t >= W.jumped + 0.15 && t < W.noStop ? "shock" : t >= W.noStop ? "dazed" : "nervous", blink: 0 }, {}, { face: [0.3, 1], turn: true, shadow: true });
    if (out2) fp(out, cam, "lily13", LILY, l[0], l[1], l[2], { mode: "stand", pose: "raise", expr: "grin", blink: 0 }, { signs: "open" }, { face: [0.6, 0.5], turn: true, scale: 0.92, seed: 5 });
    hicPop(out, t, [THEO13[0], 1.05, THEO13[2]], 0.3);
  }
  // 14: the chase: Theo runs, guards in slippers behind him waving red flags
  if (id === 14) {
    const x = RUNX(t), j = hicJolt(t);
    fp(out, cam, `theo14`, THEO, x, 0.03 * j, 0.2, { mode: "march", phase: ph(t, 2.4), lift: 80, pose: "fist", expr: j > 0.2 ? "shock" : "nervous", blink: 0, tilt: -6 }, {}, { face: [-1, 0], turn: true });
    for (let i = 0; i < 3; i++) { const gx = x + 3.0 + i * 1.35, gz = -0.6 + i * 0.9; fp(out, cam, "guard14" + i, GUARD(i), gx, 0, gz, { mode: "march", phase: ph(t + i * 0.31, 2.2), lift: 70, pose: "raise", expr: "stern", blink: 0, tilt: -5 }, { flag: ph(t * 1.3 + i * 0.2, 1) }, { face: [-1, 0], turn: true, seed: i + 2 }); }
    for (let i = 0; i < 5; i++) { const bx = 44 - i * 6.5, bz = 3.4 + (i % 2) * 1.2; fp(out, cam, "by14" + i, FOLK(i * 2 + 3), bx, 0, bz, { mode: "stand", pose: i % 2 ? "spread" : "limp", expr: Math.abs(bx - x) < 5 ? "shock" : "neutral", blink: 0 }, {}, { face: [x - bx, -bz] }); }
    hicPop(out, t, [x, 1.05, 0.2], 0.35);
  }
  // 15: the square: the silent speech, the crowd faces the stage; Theo bursts in
  if (id === 15) {
    const r = RUN15(t), arrived = t >= W.speech;
    const mayorFrozen = t >= W.mayor - 0.2;
    fp(out, cam, "mayor15", MAYOR, STAGE[0] + 0.6, STAGE[1] + 0.12, STAGE[2], { mode: "stand", pose: mayorFrozen ? "raise" : Math.floor(t * 1.5) % 2 ? "spread" : "offer", expr: mayorFrozen ? "shock" : "smile", blink: mayorFrozen ? 0 : lidAt(t, 80) }, {}, { face: [1, 0], seed: 2 });
    crowd(out, cam, t, () => [-1, 0], { maxK: 0.5, expr: (i) => (i % 5 === 0 ? "smile" : "neutral") });
    fp(out, cam, `theo15`, THEO, r[0], 0, r[2], { mode: arrived && t > W.square + 2.4 ? "stand" : "march", phase: ph(t, 2.4), lift: 70, pose: "fist", expr: "nervous", blink: 0 }, {}, { face: [-1, 0] });
    for (let i = 0; i < 2; i++) fp(out, cam, "g15" + i, GUARD(i), r[0] + 5 + i * 1.2, 0, i ? 4.2 : -4.0, { mode: "stand", pose: "fist", expr: "nervous", blink: 0 }, { flag: 0.2 }, { face: [-1, 0], seed: i + 2 });
  }
  // 16: a thousand people turn and stare at Theo (high angle over the crowd)
  if (id === 16) {
    crowd(out, cam, t, (x, z, i) => (t >= W.thousand + 0.15 + 0.9 * hh(i, 7) ? [THEO_SQ[0] - x, THEO_SQ[2] - z] : [-1, 0]), { maxK: 0.32 });
    fp(out, cam, "theo16", THEO, THEO_SQ[0], 0, THEO_SQ[2], { mode: "stand", pose: "limp", expr: "nervous", blink: 0 }, {}, { face: [-1, 0] });
    fp(out, cam, "mayor16", MAYOR, STAGE[0] + 0.6, STAGE[1] + 0.12, STAGE[2], { mode: "stand", pose: "raise", expr: "shock", blink: 0 }, {}, { face: [1, 0], seed: 2 });
  }
  // 17: Theo squeezes his mouth shut, face turning purple
  if (id === 17) {
    const pu = smooth((t - W.shut) / 2.2) * 1.0 + smooth((t - W.purple) / 0.6) * 0.25, j = hicJolt(t) + (t > W.couldnt + 0.9 ? 0.6 * Math.sin((t - W.couldnt) * 30) : 0);
    bust(out, cam, `theo17|${q(pu, 12)}|${q(lidAt(t, 1), 4)}`, (p) => theoBust(p, { expr: t > W.couldnt ? "pained" : "nervous", hands: "squeeze", purple: q(pu, 12), puff: 0.6 + 0.4 * clamp01(pu), lid: lidAt(t, 1), light: L2 }), THEO_SQ[0], 0.42 + 0.01 * j, THEO_SQ[2], 0.42);
  }
  // 18: aerial: the hiccup ring expands over the roofs (world.ts); dust shaken off every roof
  if (id === 18) {
    crowd(out, cam, t, (x, z) => [THEO_SQ[0] - x, THEO_SQ[2] - z], { maxK: 0.12, every: 2 });
    fp(out, cam, "theo18", THEO, THEO_SQ[0], 0, THEO_SQ[2], { mode: "stand", pose: "spread", expr: "shock", blink: 0 }, {}, { face: [-1, 0], maxK: 0.2 });
    for (let i = 0; i < N(260); i++) { const a = hh(i, 1) * 6.28, d = 26 + 32 * hh(i, 2), rt = d / 24 + W.hicBig + 0.1, u = (t - rt) / 1.6; if (u > 0 && u < 1) out.dark.push({ x: Math.cos(a) * d, y: 7 + 3 * u + 2 * hh(i, 3), z: Math.sin(a) * d, s: 0.9 + 1.4 * u, r: 0.55, g: 0.48, b: 0.4, a: 0.45 * (1 - u) }); }
  }
  // 19: the ground shakes; townsfolk in the street look up; dust; the eye opens
  if (id === 19) {
    const near = t < W.slide || t >= W.eye - 0.35;
    if (near) for (let i = 0; i < 5; i++) { const x = 41 + i * 1.5, z = i % 2 ? -9.5 : -2.2; fp(out, cam, "q19" + i, i === 2 ? THEO : FOLK(i * 3 + 1), x, 0, z, { mode: "stand", pose: i % 2 ? "spread" : "limp", expr: "shock", blink: 0, headTilt: -8 }, {}, { face: [1, -0.4], turn: true, scale: i === 2 ? 1 : 1 }); }
    for (let i = 0; i < N(220); i++) { const u = (t * 0.7 + hh(i, 2)) % 1, x = near ? 34 + 30 * hh(i, 3) : -30 + 50 * hh(i, 3), z = near ? -16 + 20 * hh(i, 4) : -66 - 10 * hh(i, 4); out.dark.push({ x, y: 0.2 + 3 * u, z, s: 0.5 + 1.2 * u, r: 0.62, g: 0.55, b: 0.45, a: 0.35 * (1 - u) * clamp01((t - W.ground) / 0.5) }); }
    if (t >= W.eye) { const e = headPt(hp, EYE_L); out.glows.push({ x: e[0] - 3.5, y: e[1], z: e[2], w: 9 * clamp01((t - W.eye) / 1.5), r: 0.9, g: 0.6, b: 0.15, a: 0.4 }); }
  }
  // 20: everyone flees; the mayor runs into his glass mansion and locks the door
  if (id === 20) {
    if (t < W.mayorRun) for (const [x, z, i] of CROWD) {
      if (i % 2) continue;
      const a = Math.atan2(z, x - 2) + (hh(i, 8) - 0.5) * 0.6, sp = 3 + 1.5 * hh(i, 9), d = sp * Math.max(0, t - W.ran - 0.2 * hh(i, 10));
      const X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d;
      if (Math.hypot(X, Z) > 30) continue;
      fp(out, cam, "flee" + (i % 14), FOLK(i % 14), X, 0, Z, { mode: "march", phase: ph(t * 1.0 + hh(i, 4), 2.2), lift: 80, pose: i % 3 ? "raise" : "spread", expr: "shock", blink: 0 }, {}, { face: [Math.cos(a), Math.sin(a)], maxK: 0.5, seed: (i % 6) + 1 });
    }
    if (t >= W.mayorRun && t < W.lock - 0.1) {
      const k = clamp01((t - W.mayorRun) / 1.5), x = -22 - 9.5 * k;
      fp(out, cam, "mayor20", MAYOR, x, 0, 0.4, { mode: "march", phase: ph(t, 2.2), lift: 70, pose: "raise", expr: "shock", blink: 0 }, {}, { face: [-1, 0], seed: 2 });
    }
    if (t >= W.lock - 0.1) {
      const k = smooth((t - W.lock - 0.1) / 0.6);
      out.fx.push({ key: `lock|${q(k, 10)}`, cw: 512, ch: 512, draw: (p) => fxLock(p, q(k, 10)), x: MANSION.x1 + 0.04, y: 1.12, z: 0.2, w: 0.5, h: 0.5, yaw: Math.PI / 2, lit: 1.05 });
      fp(out, cam, "mayor20b", MAYOR, MANSION.x1 - 0.9, 0.5, 0.35, { mode: "stand", pose: "fist", expr: "nervous", blink: 0 }, {}, { face: [1, 0], seed: 2, shadow: false });
    }
  }
  // 21: the head rises over the rooftops; Theo (from behind) and Lily holding his hand
  if (id === 21) {
    fp(out, cam, "theo21", THEO, THEO_SQ[0], 0, THEO_SQ[2], { mode: "stand", pose: "limp", expr: "shock", blink: 0 }, {}, { face: [1, 0] });
    fp(out, cam, "lily21", LILY, THEO_SQ[0] + 0.15, 0, THEO_SQ[2] + 0.72, { mode: "stand", pose: "limp", expr: "neutral", blink: 0 }, {}, { face: [1, 0], scale: 0.92, seed: 5 });
    for (let i = 0; i < N(120); i++) { const u = (t * 0.5 + hh(i, 2)) % 1; out.dark.push({ x: 30 + 30 * hh(i, 3), y: 4 + 12 * u, z: -14 + 28 * hh(i, 4), s: 0.8 + u, r: 0.6, g: 0.55, b: 0.45, a: 0.3 * (1 - u) * clamp01((W.front + 1 - t) / 1) }); }
  }
  // 22: Lily lets go of Theo's hand and walks to the huge nose
  if (id === 22) {
    const l = LILY22(t), walking = t > W.lilyGo - 0.3 && t < W.lilyGo + 2.7;
    fp(out, cam, "theo22", THEO, THEO_SQ[0], 0, THEO_SQ[2], { mode: "stand", pose: t < W.letGo ? "reach" : "limp", expr: "shock", blink: lidAt(t, 1) }, {}, { face: [1, 0], turn: true });
    if (walking) side(out, cam, `lily22|${ph(t, 1.6)}`, (p) => bodySide(p, LILY, { mode: "march", phase: ph(t, 1.6), stride: 0.6, stomp: 0.6, expr: "calm", light: L2, seed: 5 }), l[0], 0, l[2], [1, 0], { scale: 0.92 });
    else fp(out, cam, "lily22s", LILY, l[0], 0, l[2], { mode: "stand", pose: "limp", expr: "calm", blink: lidAt(t, 2) }, {}, { face: [1, 0], turn: true, scale: 0.92, seed: 5 });
  }
  // 23: Lily signs 'hello' (close-up on her hands and face)
  if (id === 23) {
    const k = smooth((t - W.hello + 0.3) / 0.5);
    bust(out, cam, `lily23|${q(k, 10)}|${q(lidAt(t, 2), 4)}`, (p) => lilyBust(p, { expr: "smile", sign: "hello", k: q(k, 10), lid: lidAt(t, 2), light: L2 }), LILY_HUG[0], 0.42, LILY_HUG[2], 0.4);
  }
  // 24: Lily waits before the nose; the claw lifts (dragon3d.ts) and signs back
  if (id === 24) {
    fp(out, cam, "lily24", LILY, LILY_HUG[0], 0, LILY_HUG[2], { mode: "stand", pose: t < W.claw ? "raise" : "limp", expr: t >= W.hello2 ? "laugh" : "smile", blink: lidAt(t, 2) }, { signs: t < W.claw ? "hello" : undefined }, { face: [1, 0], turn: true, scale: 0.92, seed: 5 });
    fp(out, cam, "theo24", THEO, THEO_SQ[0], 0, THEO_SQ[2], { mode: "stand", pose: "limp", expr: t >= W.hello2 ? "relief_open" : "shock", blink: lidAt(t, 1) }, {}, { face: [1, 0], turn: true });
  }
  // 25: Theo turns and screams 'Hey!'; the eye doesn't blink
  if (id === 25) {
    const yell = t >= W.hey - 0.1 && t < W.hey + 0.6;
    if (t < W.blink) {
      fp(out, cam, "theo25", THEO, THEO_SQ[0], 0, THEO_SQ[2], { mode: "stand", pose: yell ? "spread" : "fist", expr: yell ? "roar" : "stern", blink: 0, tilt: yell ? -6 : 0 }, {}, { face: [1, 0], maxK: 1.5 });
      if (yell) out.glows.push({ x: THEO_SQ[0] + 0.3, y: 1.05, z: THEO_SQ[2], w: 0.6 + 2 * (t - W.hey + 0.1), r: 1.4, g: 1.5, b: 1.7, a: 0.8 * (1 - (t - W.hey + 0.1) / 0.7), tex: "ring" });
    }
  }
  // 26: the town turns to look at the mayor in his glass mansion
  if (id === 26) {
    crowd(out, cam, t, (x, z, i) => (t >= W.townTurn + 0.3 + 1.2 * hh(i, 7) ? [-1, 0] : [THEO_SQ[0] + 9 - x, -z]), { maxK: 0.4, every: 2, expr: (i) => (i % 3 ? "stern" : "neutral") });
    fp(out, cam, "mayor26", MAYOR, MANSION.x1 - 1.8, 0.5, 0.6, { mode: "stand", pose: t >= W.sells ? "clap" : "pockets", expr: "nervous", blink: lidAt(t, 80) }, {}, { face: [1, 0], seed: 2, shadow: false });
    out.fx.push({ key: "sockSign", cw: 256, ch: 256, draw: (p) => { p.poly([[90, 20], [170, 20], [170, 150], [230, 180], [230, 236], [90, 236]], "#e8c45a", 10); p.stroke([[90, 60], [170, 60]], 14, "#b8862a"); }, x: MANSION.x1 + 0.25, y: MANSION.h + 2.4, z: 0, w: 2.4, h: 2.4, yaw: Math.PI / 2, lit: 1.1 });
  }
  // 27: Lily asks why; the claw answers; the coil hugs the town; Lily and the eye
  if (id === 27) {
    fp(out, cam, "lily27", LILY, LILY_HUG[0], 0, LILY_HUG[2], { mode: "stand", pose: t < W.answer ? "offer" : "limp", expr: t >= W.sayHello ? "relief_open" : "smile", blink: lidAt(t, 2) }, { signs: t < W.answer ? "ask" : undefined }, { face: [1, 0], turn: true, scale: 0.92, seed: 5 });
    fp(out, cam, "theo27", THEO, THEO_SQ[0], 0, THEO_SQ[2], { mode: "stand", pose: "limp", expr: "smile", blink: lidAt(t, 1) }, {}, { face: [1, 0], turn: true });
  }
  // 28: the hug; the chest fills; the fire blast across the square; the empty-looking glass mansion shatters, the mayor
  //     pops out of the back unhurt (sooty, comic), his top hat spinning away
  if (id === 28) {
    fp(out, cam, "lily28", LILY, LILY_HUG[0] + 0.15, 0, LILY_HUG[2], { mode: "stand", pose: "spread", expr: "smile_closed", blink: 0 }, {}, { face: [1, 0], turn: true, scale: 0.92, seed: 5 });
    fp(out, cam, "theo28", THEO, THEO_SQ[0], 0, THEO_SQ[2], { mode: "stand", pose: t >= W.fire ? "spread" : "limp", expr: t >= W.fire ? "shock" : "smile", blink: lidAt(t, 1) }, {}, { face: [1, 0], turn: true });
    const fk = (t - W.fire - 0.2) / 1.1;
    if (fk > 0) {
      const tgt: V3 = [(MANSION.x0 + MANSION.x1) / 2, 5, 0], n0 = nose;
      const head = Math.min(1, fk), tail = Math.max(0, fk - 1.8);
      for (let i = 0; i < 46; i++) {
        const u = tail + (head - tail) * (i / 45); if (u <= 0) continue;
        const x = n0[0] + (tgt[0] - n0[0]) * u, y = n0[1] + 1.5 + (tgt[1] - n0[1] - 1.5) * u + 9 * Math.sin(Math.PI * u), z = n0[2] + (tgt[2] - n0[2]) * u + 1.2 * Math.sin(i * 1.7 + t * 6);
        const s = 2.6 + 3.4 * Math.sin(Math.PI * Math.min(1, u * 1.2)) + 1.2 * hh(i, 3);
        flameAt(out, t, x, y, z, s, i, Math.min(1, 2.5 * (1 - Math.max(0, (t - W.destroyed) / 0.9))));
        if (i % 5 === 0) out.glows.push({ x, y, z, w: s * 2.4, r: 1.6, g: 0.7, b: 0.18, a: 0.5 * Math.max(0, 1 - Math.max(0, t - W.destroyed)) });
      }
      embers(out.pts, t, [(n0[0] + tgt[0]) / 2, 8, 0], 26, 8, 10, N(260), [6, 2.4, 0.6], 0.18, 5);
    }
    if (t >= W.mansion) {
      const d = t - W.mansion, cx = (MANSION.x0 + MANSION.x1) / 2;
      for (let i = 0; i < 70; i++) {
        const a = hh(i, 21) * 6.28, v = 6 + 10 * hh(i, 22), up = 4 + 9 * hh(i, 23);
        const x = cx + Math.cos(a) * v * d + (hh(i, 24) - 0.5) * 16, z = Math.sin(a) * v * d + (hh(i, 25) - 0.5) * 20, y = Math.max(0.1, 2 + 7 * hh(i, 26) + up * d - 9.8 * d * d);
        out.fx.push({ key: `shard${i % 6}`, cw: 128, ch: 128, draw: (p) => fxShard(p, i % 6), x, y, z, w: 0.6 + 0.8 * hh(i, 27), h: 0.6 + 0.8 * hh(i, 27), rot: d * (4 + 6 * hh(i, 28)) + i, hdr: 1.3, soft: true });
      }
      steam(out, t, cx, 2, 0, 9, 8, 31, 1.2, [0, 1, 0], "70,62,66");
      // the mayor: blown out of the back in a comic arc, unhurt, sooty; the top hat flies off spinning
      const md = Math.min(d, 2.2), mx = -40 - 7 * md, my = 8 + 10 * md - 5 * md * md, mz = -7 * md;
      fp(out, cam, "mayor28", { ...MAYOR, jacket: "#4a3a52", hat: null, skin: "#9a8a88" }, mx, Math.max(0, my), mz, { mode: "fall", expr: "dazed", blink: 0 }, {}, { face: [1, 0], roll: md * 3.2, shadow: false, seed: 2 });
      out.fx.push({ key: "soot0", cw: 512, ch: 512, draw: (p) => fxSoot(p, 0.3), x: mx, y: Math.max(0, my) + 1.1, z: mz, w: 2.2, h: 2.2, soft: true, lit: 1, alpha: Math.max(0, 1 - md / 2) });
      out.fx.push({ key: "hat28", cw: 128, ch: 128, draw: (p) => { p.poly([[34, 10], [94, 10], [94, 96], [34, 96]], "#2a2230", 6); p.poly([[10, 96], [118, 96], [118, 114], [10, 114]], "#2a2230", 6); p.poly([[34, 78], [94, 78], [94, 92], [34, 92]], "#e8c45a", 0); }, x: mx + 1 + 3 * md, y: Math.max(0.2, my + 1.6 + 2 * md - md * md), z: mz + 1, w: 0.6, h: 0.6, rot: md * 9, lit: 1 });
      // townsfolk at the edge of the square cheer
      for (let i = 0; i < 8; i++) { const a = 2.0 + i * 0.22, x = Math.cos(a) * 22, z = Math.sin(a) * 22; fp(out, cam, "cheer" + i, FOLK(i * 5 + 1), x, 0, z, { mode: "stand", pose: Math.floor(t * 4 + i) % 2 ? "raise" : "spread", expr: "laugh", blink: 0 }, {}, { face: [-x, -z], maxK: 0.75, seed: (i % 6) + 1 }); }
    }
  }
  void ROOM; void DOOR; void POLE; void STAGE; void easeIn; void easeOut; void fxSoot; void lilyBust; void theoBust;
  return out;
};
export type { Expr, Outfit, TheoBust, LilyBust };
