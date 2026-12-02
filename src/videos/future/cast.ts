// Cast + effects of the FUTURE short: our own original characters as lit flat cards in the 3D world (card engine from
// Death Note / Dragon), bikes + dog on wide cards, hologram panels (additive), props. stage(id, t, cam) is pure in shot + time.
import * as THREE from "three";
import { Pen, bodySide, bodyFront, Outfit, Expr, FrontOpts, fxContact, handsOf } from "./toon";
import { fxSteam } from "./giants";
import { NOINK } from "./ink";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";
import { folkCard, Extra, TEEN, TEEN_W, TEEN_OLD, BRO, DAD, MOM, MAN12, bikeCard, wreckCard, holo, HoloKind, bubbleClass, ghostFall, rpsHand, ticket, phoneHand, dogCard, counterCard, plate, bust2 } from "./chars";
import { Pt, Glow, hh, motes } from "./fx3d";
import { Q } from "./quality";
import { FPS, V3, W, smooth, clamp01, ROOM, SEAT2, DESK, YARD, BENCH, TABLE, GRILL, FRIDGE, DTABLE, SCR, TAXI_X, TAXIZ, TEEN1, BIKE3, TEEN3, BIKE6, BIKE9, FALL9, TEEN12, SHOP_Z } from "./story";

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
type FP = { scale?: number; face?: [number, number]; shadow?: boolean; pitch?: number; roll?: number; yaw?: number; turn?: boolean; seed?: number; maxK?: number; mirror?: boolean };
/** a townsperson card (bodyFront + extras); `face` = the direction the character faces; seen from behind = back view */
const fp = (out: Stage, cam: CamInfo, key: string, o: Outfit, x: number, y: number, z: number, fo: FrontOpts, ex: Extra = {}, po: FP = {}) => {
  const scale = po.scale ?? 1;
  let [w, h, k] = tierFor(cam, x, y + 1, z, scale);
  if (po.maxK && k > po.maxK) { k = po.maxK; w = Math.round(600 * k); h = Math.round(1000 * k); }
  const back = po.face ? (cam.pos.x - x) * po.face[0] + (cam.pos.z - z) * po.face[1] < 0 : false;
  const facing = fo.facing ?? (po.turn && po.face ? facingOf(cam, x, z, po.face) : 0);
  const f2: FrontOpts = { ...fo, back: fo.back ?? back, light: light2D(cam), seed: po.seed ?? 3, facing };
  out.places.push({ key: `P|${key}|${fkey(f2)}|${fkey(ex)}`, x, y, z, scale, pitch: po.pitch, roll: po.roll, yaw: po.yaw, mirror: po.mirror, draw: (p) => folkCard(p, o, f2, ex), size: [w, h, k] });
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
const steam = (out: Stage, t: number, x: number, y: number, z: number, s: number, n = 4, seed = 0, rise = 0.8, dir: V3 = [0, 1, 0], col = "238,236,240") => {
  const NN = Math.max(1, Math.round(n * Q().smoke));
  for (let i = 0; i < NN; i++) {
    const u = ((t * 0.22 + hh(i, seed + 1)) % 1);
    out.fx.push({ key: `steam${q(u, 20)}|${col}`, cw: 300, ch: 300, draw: (p) => fxSteam(p, q(u, 20), col), soft: true,
      x: x + (hh(i, seed + 2) - 0.5) * s * 0.6 + dir[0] * u * s * rise, y: y + dir[1] * u * s * rise, z: z + (hh(i, seed + 3) - 0.5) * s * 0.4 + dir[2] * u * s * rise, w: s * (0.6 + u), h: s * (0.6 + u), lit: 1 });
  }
};

// ---------------- FUTURE helpers ----------------
/** world point of a design-space point on a fp card (handles mirror) */
const cardPt = (cam: CamInfo, x: number, y: number, z: number, d: [number, number], mirror = false, scale = 1): V3 => onCard(cam, x, y, z, mirror ? 600 - d[0] : d[0], d[1], scale);
/** a WIDE profile card (1000 x 800 design = 2.5 x 2 m, bottom on the ground) facing screen-right, mirrored for left */
const wideSide = (out: Stage, cam: CamInfo, key: string, draw: (p: Pen) => void, x: number, y: number, z: number, face: [number, number], o: { roll?: number; shadow?: number } = {}) => {
  const d = Math.max(0.3, cam.pos.distanceTo(tmp.set(x, y + 1, z)));
  const px = 2.0 / (2 * d * Math.tan((cam.fov * Math.PI) / 360)) * cam.renderH, want = (px * 1.25) / 800;
  const ks = KS.filter((v) => v <= Math.min(1.1, Q().maxCardTier) + 1e-6), k = ks.find((v) => v >= want) ?? ks[ks.length - 1];
  const left = face[0] * cam.right.x + face[1] * cam.right.z < 0;
  out.places.push({ key: `WS|${key}|${q(light2D(cam), 8)}`, x, y, z, wide: true, mirror: left, roll: left ? -(o.roll ?? 0) : (o.roll ?? 0), draw, size: [Math.round(1000 * k), Math.round(800 * k), k] });
  if (o.shadow) out.fx.push({ key: "blob|contact", cw: 128, ch: 128, draw: (p) => fxContact(p, "#5a5068"), x, y: y + 0.02, z, w: 1.6 * o.shadow, h: 0.5 * o.shadow, flat: true });
};
/** a hologram panel (additive cyan), w metres wide; appear 0..1 scales it in */
const holoAt = (out: Stage, cam: CamInfo, kind: HoloKind, label: string, x: number, y: number, z: number, w: number, t: number, o: { appear?: number; glitch?: number; dim?: number; u?: number; gain?: number } = {}) => {
  const a = o.appear ?? 1; if (a <= 0.01) return;
  const d = Math.max(0.3, cam.pos.distanceTo(tmp.set(x, y, z))), px = w / (2 * d * Math.tan((cam.fov * Math.PI) / 360)) * cam.renderH * 0.5625;
  const k = px > 700 ? 1 : px > 420 ? 0.75 : 0.5, tq = q(t, 15), u = o.u ?? tq, gl = q(o.glitch ?? 0, 4), dm = q(o.dim ?? 0, 4);
  const s = 0.2 + 0.8 * smooth(a);
  out.fx.push({ key: `holo|${kind}|${label}|${tq}|${q(u, 30)}|${gl}|${dm}`, cw: 1000, ch: 680, k, draw: (p) => holo(p, kind, label, u, gl, dm), x, y, z, w: w * s, h: w * 0.68 * s,
    soft: true, hdr: (o.gain ?? 2.1) * (0.6 + 0.4 * a), alpha: Math.min(1, a * 1.3) });
  out.glows.push({ x, y, z: z + 0.05, w: w * 1.5 * s, h: w * 1.0 * s, r: 0.15, g: 0.55, b: 1.0, a: 0.35 * a * (o.dim ? 0.5 : 1) });
};
const blinkL = (t: number, i: number) => lidAt(t, i);

// ---------------- the shots ----------------
export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [], pts: [], dark: [], glows: [] };
  const L2 = light2D(cam);
  const Y = (x: number, y: number, z: number): V3 => [YARD[0] + x, y, YARD[2] + z];
  // 1: the taxi rushes at the teen in the crosswalk; he takes one step back
  if (id === 1) {
    const x = TEEN1(t), walking = t < 3.55, back = t >= W.step && t < W.step + 0.45, ex: Expr = t < 3.5 ? "neutral" : t < W.step ? "shock" : t < 6.0 ? "nervous" : "relief";
    side(out, cam, `teen1|${walking ? ph(t, 1.0) : back ? "b" + ph(t, 2.2, 8) : "s"}|${ex}|${q(blinkL(t, 1), 4)}`, (p) => {
      const g = p.g; g.fillStyle = "#2f7fd8"; g.strokeStyle = "#241726"; g.lineWidth = 9; g.beginPath(); g.roundRect(192, 452, 78, 190, 22); g.fill(); g.stroke(); // backpack
      g.fillStyle = "#2a62b0"; g.beginPath(); g.roundRect(182, 560, 40, 70, 10); g.fill(); g.stroke();
      bodySide(p, TEEN, walking || back ? { mode: "march", phase: walking ? ph(t, 1.0) : 1 - ph(t, 2.2, 8), stride: 0.8, expr: ex, light: L2, seed: 3, blink: blinkL(t, 1) } : { mode: "stand", expr: ex, light: L2, seed: 3, blink: blinkL(t, 1) });
      g.strokeStyle = "#1e4a90"; g.lineWidth = 12; g.beginPath(); g.moveTo(262, 470); g.lineTo(300, 520); g.stroke(); // strap
    }, x, 0, 0.35, [walking ? -1 : back ? -1 : -1, 0]);
    const tz = TAXIZ(t);
    for (const dx of [-0.6, 0.6]) out.glows.push({ x: TAXI_X + dx, y: 0.82, z: tz - 2.35, w: 0.9, r: 2.2, g: 2.0, b: 1.6, a: 0.8 });
    // pedestrians far down the street for scale
    for (let i = 0; i < 4; i++) { const z = -18 - i * 9, xx = i % 2 ? 6.8 : -6.6; fp(out, cam, "ped" + i, [MAN12, MOM, { ...MAN12, jacket: "#8a3a3a", hat: "hair", hair: "#3a2a20" }, { ...MOM, dress: "#2f8a4a" }][i], xx, 0.15, z + (i % 2 ? 1 : -1) * 0.8 * t, { mode: "stroll", phase: ph(t + i * 0.3, 0.9), lift: 16, expr: "neutral", blink: 0 }, {}, { face: [0, i % 2 ? 1 : -1], maxK: 0.32, seed: i + 2 }); }
  }
  // 2: at the desk at night, the math quiz on the screen, tomorrow's classroom in a thought bubble
  if (id === 2) {
    fp(out, cam, "teen2", TEEN, SEAT2[0], 0.62, SEAT2[2], { mode: "sit", expr: "neutral", pose: "offer", blink: 0, headTilt: 4 * Math.sin(t * 1.2) }, {}, { face: [1, 0], shadow: false });
    const a = smooth((t - (W.tomorrow - 0.2)) / 0.6), bob = 0.02 * Math.sin(t * 2);
    if (a > 0.01) out.fx.push({ key: "bubble2", cw: 900, ch: 720, k: 0.75, draw: bubbleClass, x: DESK[0] + 0.1, y: 1.92 + bob, z: DESK[2] + 0.42, w: 1.05 * (0.3 + 0.7 * a), h: 0.84 * (0.3 + 0.7 * a), lit: 1.25, soft: true, alpha: a });
    out.glows.push({ x: DESK[0] + 0.45, y: 1.21, z: DESK[2], w: 1.9, h: 1.2, r: 0.25, g: 0.45, b: 0.9, a: 0.55 });
    out.glows.push({ x: DESK[0] + 0.55, y: 1.15, z: DESK[2] + 0.8, w: 0.9, r: 1.4, g: 0.9, b: 0.45, a: 0.7 });
  }
  // 3: the little brother wobbles on his bike; a ghost of the fall; the teen catches the bike
  if (id === 3) {
    const x = BIKE3(t), caught = t >= W.catch3 - 0.05, wob = caught ? 0 : smooth((t - 13.2) / 0.5) * (0.09 * Math.sin(t * 10) + 0.18 * smooth((t - 14.6) / 0.8));
    const ex: Expr = t < 13.4 ? "grin" : caught ? (t > W.catch3 + 0.6 ? "relief" : "shock") : "nervous";
    wideSide(out, cam, `bike3|${ph(t, caught ? 0 : 1.1, 8)}|${ex}`, (p) => bikeCard(p, { kind: "bike", o: BRO, phase: caught ? 0.25 : ph(t, 1.1, 8), expr: ex, light: L2, blink: 0 }), x, 0, 2.6, [1, 0], { roll: -wob, shadow: 0.8 });
    const ga = smooth((t - 13.45) / 0.3) * (1 - smooth((t - 15.0) / 0.4));
    if (ga > 0.01) out.fx.push({ key: "ghost3", cw: 1000, ch: 800, k: 0.6, draw: ghostFall, x: x + 1.55, y: 1.0, z: 2.75, w: 2.5, h: 2.0, soft: true, hdr: 1.25, alpha: 0.42 * ga });
    const tx = TEEN3(t), run = t > W.catch3 - 0.8 && t < W.catch3;
    fp(out, cam, "teen3", TEEN, Math.max(tx, x + 0.75), 0, 2.15, { mode: run ? "march" : "stand", phase: ph(t, 2.2), expr: caught ? "relief" : t > 13.5 ? "nervous" : "neutral", pose: caught ? "reach" : "limp", blink: blinkL(t, 1), facing: -1 }, {}, { face: [-1, 0] });
  }
  // 4: rock paper scissors at the fridge, the dishes chart on the door
  if (id === 4) {
    const zc = 798.85, pump = t < W.scissors ? Math.abs(Math.sin((t - W.never4) * Math.PI * 1.6)) : 0, rev = t >= W.scissors;
    fp(out, cam, "teen4", TEEN, FRIDGE[0] - 0.45, 0, zc, { mode: "stand", expr: rev ? "grin" : "smile", pose: "offer", blink: blinkL(t, 1), facing: 1 }, {}, { face: [1, 0.2] });
    fp(out, cam, "bro4", BRO, FRIDGE[0] + 0.5, 0, zc + 0.05, { mode: "stand", expr: t >= W.bro4 ? "sad" : rev ? "shock" : "nervous", pose: "offer", blink: blinkL(t, 2), facing: 1 }, {}, { face: [-1, 0.2], mirror: true });
    const th = handsOf(TEEN, { mode: "stand", pose: "offer", facing: 1, seed: 3 }), bh = handsOf(BRO, { mode: "stand", pose: "offer", facing: 1, seed: 3 });
    const tp = cardPt(cam, FRIDGE[0] - 0.45, 0, zc, th.r), bp = cardPt(cam, FRIDGE[0] + 0.5, 0, zc + 0.05, bh.r, true);
    out.fx.push({ key: "rpsT0", cw: 300, ch: 300, draw: (p) => rpsHand(p, 0, TEEN.skin!, "#e8713a"), x: tp[0] + 0.07, y: tp[1] + 0.1 * pump, z: tp[2] + 0.05, w: 0.24, h: 0.24, lit: 1.05 });
    out.fx.push({ key: rev ? "rpsB2" : "rpsB0", cw: 300, ch: 300, draw: (p) => rpsHand(p, rev ? 2 : 0, BRO.skin!, "#d9453c"), x: bp[0] - 0.07, y: bp[1] + 0.1 * pump, z: bp[2] + 0.05, w: -0.22, h: 0.22, lit: 1.05 });
  }
  // 5: bored on the white bench with a lottery ticket, looking at the sky
  if (id === 5) {
    const fo: FrontOpts = { mode: "sit", expr: t > W.friday + 0.3 ? "smile" : "neutral", pose: "offer", blink: 0.42, headTilt: -6, look: 0.2 };
    fp(out, cam, "teen5", TEEN, BENCH[0], 0.36, BENCH[2], fo, {}, { face: [0, 1], shadow: false });
    const h = handsOf(TEEN, { ...fo, seed: 3 }), hp = cardPt(cam, BENCH[0], 0.36, BENCH[2], h.r), glow = t > W.friday ? 1 : 0;
    out.fx.push({ key: "ticket" + glow, cw: 300, ch: 200, draw: (p) => ticket(p, glow), x: hp[0] + 0.03, y: hp[1] + 0.05, z: hp[2] + 0.04, w: 0.24, h: 0.16, lit: 1.1, rot: 0.15 });
    if (glow) out.glows.push({ x: hp[0], y: hp[1] + 0.05, z: hp[2] + 0.06, w: 0.5 + 0.1 * Math.sin(t * 9), r: 1.6, g: 1.3, b: 0.5, a: 0.6 });
  }
  // 6: the brother rides past; a big hologram above shows a motorbike: IN 20 YEARS
  if (id === 6) {
    fp(out, cam, "teen6", TEEN, YARD[0] - 1.1, 0, 8.4, { mode: "stand", expr: "neutral", pose: "limp", blink: 0 }, {}, { face: [0, -1] });
    const x = BIKE6(t);
    wideSide(out, cam, `bike6|${ph(t, 1.3, 8)}`, (p) => bikeCard(p, { kind: "bike", o: BRO, phase: ph(t, 1.3, 8), expr: "grin", light: L2 }), x, 0, 3.4, [1, 0], { shadow: 0.8 });
    holoAt(out, cam, "moto20", "IN 20 YEARS", YARD[0] - 0.7, 3.35, 1.0, 3.2, t, { appear: smooth((t - (W.twenty - 0.25)) / 0.5) });
  }
  // 7: the vision: a motorbike wreck on wet asphalt at night (no rider shown)
  if (id === 7) {
    out.fx.push({ key: "wreck7", cw: 1000, ch: 600, k: 1, draw: wreckCard, x: 0.9, y: 0.03, z: 60.2, w: 2.6, h: 1.56, lit: 0.95, flat: true, rot: 0.45 });
    out.glows.push({ x: 1.75, y: 0.12, z: 59.6, w: 0.9, r: 2.4, g: 2.2, b: 1.6, a: 0.9 }); // headlight still on
    for (const [x, z, w, r0, g0, b0] of [[1.8, 61.6, 2.2, 0.4, 0.7, 1.4], [-0.6, 59.0, 3.0, 1.0, 0.6, 0.3], [2.6, 58.4, 1.6, 0.4, 0.7, 1.4]] as const) out.glows.push({ x, y: 0.03, z, w, h: w * 0.3, r: r0, g: g0, b: b0, a: 0.55, normal: true });
    for (let i = 0; i < N(260); i++) { const u = (t * 1.6 + hh(i, 5)) % 1; out.pts.push({ x: -2 + 6 * hh(i, 1), y: 4.5 - 4.5 * u, z: 57 + 6 * hh(i, 2), s: 0.02, r: 0.6, g: 0.8, b: 1.4, a: 0.6 }); }
  }
  // 8: the hologram: the older brother riding fast at night, three small visions of his past falls below
  if (id === 8) {
    fp(out, cam, "teen8", TEEN, YARD[0] - 0.8, 0, 7.6, { mode: "stand", expr: "shock", pose: "limp", blink: 0 }, {}, { face: [0, -1] });
    holoAt(out, cam, "rider", "", YARD[0], 3.3, 1.2, 3.4, t, { appear: smooth((t - W.hurt + 0.1) / 0.4) });
    (["fall1", "fall2", "fall3"] as HoloKind[]).forEach((k, i) => holoAt(out, cam, k, "", YARD[0] + (i - 1) * 1.2, 1.6, 1.5, 1.05, t, { appear: smooth((t - (35.8 + i * 0.9)) / 0.35), gain: 1.9 }));
    motes(out.pts, t, [YARD[0], 2.4, 1.5], 3, 2, 1, N(80), [0.4, 1.0, 2.0], 0.5, 0.012, 3);
  }
  // 9: the brother rides toward the teen, who stands still, hands in his pockets; the bike tips over
  if (id === 9) {
    const fall = FALL9(t), x = BIKE9(t), wob = smooth((t - W.falls9) / 0.5) * 0.1 * Math.sin(t * 9) * (1 - fall);
    const ex: Expr = fall > 0.05 ? "shock" : t > W.falls9 ? "nervous" : "grin";
    wideSide(out, cam, `bike9|${ph(t, fall > 0 ? 0 : 1.0, 8)}|${ex}`, (p) => bikeCard(p, { kind: "bike", o: BRO, phase: fall > 0 ? 0.3 : ph(t, 1.0, 8), expr: ex, light: L2 }), x, 0, 3.0, [1, 0], { roll: -(wob + 1.25 * fall), shadow: 0.8 });
    const pk = t >= W.hands - 0.1;
    fp(out, cam, "teen9", TEEN, YARD[0] + 0.45, 0, 3.0, { mode: "stand", expr: pk ? "stern" : "neutral", pose: pk ? "pockets" : "limp", blink: blinkL(t, 1), facing: -1 }, {}, { face: [-1, 0] });
  }
  // 10: dinner: the brother with a white cast looks away; the teen blurred behind
  if (id === 10) {
    const ex: Expr = t < W.yells ? "sad" : t < W.understand ? "fierce" : "sad";
    bust(out, cam, `bro10|${ex}|${q(blinkL(t, 2), 4)}`, (p) => bust2(p, { o: BRO, expr: ex, lid: blinkL(t, 2), look: 0.7, facing: 1, cast: true, light: L2 }), DTABLE[0] + 0.05, 0.62, DTABLE[2] - 1.05, 0.45);
    fp(out, cam, "teen10", TEEN, DTABLE[0] + 1.0, 0, DTABLE[2] - 2.25, { mode: "stand", expr: "sad", pose: "limp", blink: 0, facing: -1 }, {}, { face: [-1, 1] });
    out.glows.push({ x: DTABLE[0], y: 1.6, z: DTABLE[2], w: 1.6, r: 1.2, g: 0.8, b: 0.4, a: 0.45 });
  }
  // 11: night: the brother alone on the porch steps; a dark hologram of a motorbike and a car on a street
  if (id === 11) {
    fp(out, cam, "bro11", BRO, YARD[0], 0.2, -9.45, { mode: "sit", expr: "sad", pose: "limp", blink: blinkL(t, 2) }, {}, { face: [0, 1], shadow: false });
    holoAt(out, cam, "motoCar", "AT 28", YARD[0], 3.75, -8.3, 3.3, t, { appear: smooth((t - W.but) / 0.5), dim: t < W.survives ? 1 : 0, gain: t < W.survives ? 1.6 : 2.2 });
    out.glows.push({ x: YARD[0] + 1.7, y: 2.2, z: -9.9, w: 1.2, r: 1.8, g: 1.3, b: 0.6, a: 0.8 }); // porch lamp
  }
  // 12: the street outside the shop with the OPEN sign; the teen walks past a man; a small hologram: IN 50 YEARS
  if (id === 12) {
    const z = TEEN12(t), lookM = z < SHOP_Z + 2 && z > SHOP_Z - 2.5;
    side(out, cam, `teen12|${ph(t, 0.95)}`, (p) => bodySide(p, TEEN, { mode: "march", phase: ph(t, 0.95), stride: 0.75, expr: lookM ? "nervous" : "neutral", light: L2, seed: 3 }), -6.2, 0.15, z, [0, -1]);
    fp(out, cam, "man12", MAN12, -7.6, 0.15, SHOP_Z - 0.6, { mode: "stand", expr: "neutral", pose: "pockets", blink: blinkL(t, 7) }, {}, { face: [1, 0.2], turn: true });
    holoAt(out, cam, "house50", "IN 50 YEARS", -7.55, 2.75, SHOP_Z - 0.6, 1.3, t, { appear: smooth((t - (W.fifty - 0.4)) / 0.4) });
    out.glows.push({ x: -8.3, y: 2.05, z: SHOP_Z + 1.2, w: 2.2, h: 1.0, r: 1.6, g: 0.3, b: 0.6, a: 0.6 });
    for (let zz = -150; zz <= 150; zz += 16) for (const s of [-1, 1]) if (Math.abs(zz - z) < 40 && Math.abs(zz) > 3) out.glows.push({ x: s * 4.75, y: 4.4, z: zz, w: 1.4, r: 1.6, g: 1.2, b: 0.6, a: 0.7 });
  }
  // 13: two versions of the boy face each other; holograms above: a house and a car (the car glitches)
  if (id === 13) {
    fp(out, cam, "young13", TEEN_W, -0.95, 0, -50, { mode: "stand", expr: t > W.breaks13 ? "shock" : "neutral", pose: "limp", blink: blinkL(t, 1), facing: 1 }, {}, { face: [1, 0] });
    fp(out, cam, "old13", TEEN_OLD, 0.95, 0, -50, { mode: "stand", expr: t > W.breaks13 ? "sad" : "stern", pose: "pockets", blink: blinkL(t, 4), facing: 1 }, {}, { face: [-1, 0], mirror: true });
    holoAt(out, cam, "house", "", -0.68, 2.95, -50, 1.25, t, { appear: smooth((t - W.fix) / 0.4) });
    holoAt(out, cam, "car", "", 0.68, 2.95, -50, 1.25, t, { appear: smooth((t - W.other) / 0.4), glitch: t > W.breaks13 ? 0.5 + 0.5 * Math.abs(Math.sin(t * 7)) : 0 });
  }
  // 14: the wall of screens: every future version; the counter runs into the millions and stops
  if (id === 14) {
    fp(out, cam, "teen14", TEEN, SCR[0], 0, SCR[2] - 0.6, { mode: "stand", expr: "neutral", pose: "limp", blink: 0 }, {}, { face: [0, -1] });
    const stop = t >= W.exist, n = Math.round(2400 * Math.pow(Math.max(0, Math.min(t, W.exist) - W.months + 0.4) * 2.2, 3.1));
    out.fx.push({ key: `counter|${n}|${stop}`, cw: 1000, ch: 220, k: 0.75, draw: (p) => counterCard(p, n, stop), x: SCR[0], y: 6.35, z: SCR[2] - 6.3, w: 4.4, h: 0.97, hdr: 1.3, soft: true });
    out.glows.push({ x: SCR[0], y: 0.04, z: SCR[2] - 4.5, w: 14, h: 4, r: 0.3, g: 0.5, b: 0.9, a: 0.35, normal: true });
  }
  // 15: tight close-up of the older boy's face in cold blue light, hollow
  if (id === 15) {
    const lid = t > W.ends ? 0.45 : blinkL(t, 4) * 0.8;
    bust(out, cam, `old15|${q(lid, 4)}`, (p) => bust2(p, { o: TEEN_OLD, expr: "hollow", lid, look: 0, collar: "#f2efe8", light: L2, seed: 3 }), SCR[0], 1.06, SCR[2] - 0.95, 0.5);
  }
  // 16 / 17: the father at the grill; hologram above: AT 71 (heart line goes flat) / AT 93 (alone in a chair)
  if (id === 16 || id === 17) {
    fp(out, cam, "dad16", DAD, GRILL[0] + 0.3, 0, GRILL[2] - 0.6, { mode: "stand", expr: "smile", pose: "offer", blink: blinkL(t, 3), facing: -1 }, {}, { face: [-1, 0.4] });
    steam(out, t, GRILL[0], 1.1, GRILL[2], 0.7, 5, 21, 1.6, [0.1, 1, 0], "220,220,226");
    if (id === 16) holoAt(out, cam, "dad71", "AT 71", GRILL[0] + 0.1, 3.15, GRILL[2] - 0.5, 2.4, t, { appear: smooth((t - (W.heart - 0.2)) / 0.45), u: clamp01((t - W.heart) / 2.2) });
    else holoAt(out, cam, "dad93", "AT 93", GRILL[0] + 0.1, 3.15, GRILL[2] - 0.5, 2.4, t, { appear: smooth((t - (W.at93 - 0.3)) / 0.45) });
    out.glows.push({ x: GRILL[0], y: 0.98, z: GRILL[2], w: 0.8, r: 1.6, g: 0.6, b: 0.2, a: 0.5 });
  }
  // 18 / 19: golden hour, the family around the picnic table, string lights, the dog
  if (id === 18 || id === 19) {
    const [tx, , tz] = TABLE;
    fp(out, cam, "mom18", MOM, tx - 0.45, 0.32, tz - 0.85, { mode: "sit", expr: "laugh", pose: "clapOpen", blink: blinkL(t, 5) }, {}, { face: [0, 1], shadow: false, seed: 5 });
    fp(out, cam, "dad18", DAD, tx + 0.55, 0.32, tz - 0.85, { mode: "sit", expr: "grin", pose: "offer", blink: blinkL(t, 3) }, {}, { face: [0, 1], shadow: false, seed: 2 });
    fp(out, cam, "teen18", TEEN, tx - 1.0, 0.32, tz + 0.85, { mode: "sit", expr: "neutral", pose: "limp", blink: 0 }, {}, { face: [0, -1], shadow: false });
    fp(out, cam, "bro18", BRO, tx + 1.05, 0.32, tz + 0.85, { mode: "sit", expr: "smile", pose: "limp", blink: 0 }, {}, { face: [0, -1], shadow: false });
    wideSide(out, cam, `dog|${ph(t, 2.0, 6)}`, (p) => dogCard(p, ph(t, 2.0, 6)), tx - 1.5, 0, tz + 1.45, [1, 0], { shadow: 0.6 });
    if (id === 19) {
      const press = 0.55 * smooth((t - (W.decide - 0.3)) / 0.6);
      out.fx.push({ key: `phone|${q(press, 10)}`, cw: 600, ch: 1000, k: 0.75, draw: (p) => phoneHand(p, press), x: tx - 0.95, y: 1.0, z: tz + 1.72, w: 0.27, h: 0.45, lit: 1.08, yaw: 0 });
      out.glows.push({ x: tx - 0.95, y: 1.03, z: tz + 1.74, w: 0.4, r: 0.6, g: 0.7, b: 0.9, a: 0.3 });
    }
  }
  // 20: the father, older, in a green shirt and cap, holds a plate and looks at the teen at the picnic table
  if (id === 20) {
    const [tx, , tz] = TABLE;
    fp(out, cam, "teen20", TEEN, tx - 0.25, 0.32, tz + 0.85, { mode: "sit", expr: "sad", pose: "limp", blink: blinkL(t, 1), facing: 1 }, {}, { face: [0, -1], shadow: false });
    const fo: FrontOpts = { mode: "stand", expr: "calm", pose: "offer", blink: blinkL(t, 3), facing: 1 };
    fp(out, cam, "dad20", { ...DAD, moustache: "#9a8a7a", wrinkles: true }, tx + 1.5, 0, tz + 0.75, fo, {}, { face: [-1, -0.3], mirror: true, seed: 2 });
    const h = handsOf(DAD, { ...fo, seed: 2 }), hp = cardPt(cam, tx + 1.5, 0, tz + 0.75, h.r, true);
    out.fx.push({ key: "plate", cw: 300, ch: 160, draw: plate, x: hp[0] - 0.04, y: hp[1] + 0.03, z: hp[2] - 0.05, w: 0.34, h: 0.18, lit: 1.05 });
  }
  return out;
};
