// Cast + effects of the Death Note short: our own original characters as lit flat cards in the 3D world (template
// engine from Quarry), effect cards, particles and glows. stage(id, t, cam) is a pure function of shot + time.
import * as THREE from "three";
import { Pen, bodyFront, Outfit, Expr, FrontOpts, handsOf, fxContact, fxCloud } from "./toon";
import { fxSteam } from "./giants";
import { NOINK } from "./ink";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";
import {
  STUDENT, STUDENT_SUIT, STUDENT_COAT, GIRL, BOYW, CRIMINAL, COP, PEDESTRIAN, studentSide, detective, spirit, SPIRIT_EYES, type SideOpts, type DetOpts,
  fxNotebook, fxPage, pageTip, PEN_TIP, fxWriteHand, fxReachHand, fxName, nearTop,
} from "./chars";
import { Pt, Glow, motes, hh } from "./fx3d";
import { Q } from "./quality";
import {
  FPS, V3, W, smooth, clamp01, easeOut, NB_LAND, CRIM, CRIM6, ROOF_EDGE, MISA, DESK2, CLASS, SEAT4, PAGE, DET9, CHESS, DET12, STU12, DET13, STU13,
  NROOM, WARE, STU16, NEAR16, RUN17, FALL17, LAND_T, ROOF_Y, DET14, STU14,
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

// ---------------- Death Note helpers ----------------
const ph = (t: number, rate: number, n = 16) => q((t * rate) % 1, n);
/** a custom profile card (draw faces screen-right): mirrored when the character faces screen-left */
const sideCard = (out: Stage, cam: CamInfo, key: string, draw: (p: Pen) => void, x: number, y: number, z: number, face: [number, number], o: { scale?: number; roll?: number; shadow?: boolean } = {}) => {
  const scale = o.scale ?? 1, [w, h, k] = tierFor(cam, x, y + 1, z, scale);
  const left = face[0] * cam.right.x + face[1] * cam.right.z < 0;
  out.places.push({ key: `S|${key}|${q(light2D(cam), 8)}`, x, y, z, scale, mirror: left, roll: (o.roll ?? 0) * (left ? -1 : 1), draw, size: [w, h, k] });
  if (o.shadow !== false) contact(out, x, 0, z, scale * 1.2);
};
const card = (out: Stage, cam: CamInfo, key: string, draw: (p: Pen) => void, x: number, y: number, z: number, o: { scale?: number; roll?: number; mirror?: boolean; shadow?: boolean } = {}) => {
  const scale = o.scale ?? 1, [w, h, k] = tierFor(cam, x, y + 1, z, scale);
  out.places.push({ key: `C|${key}`, x, y, z, scale, roll: o.roll, mirror: o.mirror, draw, size: [w, h, k] });
  if (o.shadow !== false) contact(out, x, 0, z, scale * 1.2);
};
const facingOf = (cam: CamInfo, x: number, z: number, face: [number, number]): -1 | 0 | 1 => {
  const s = face[0] * cam.right.x + face[1] * cam.right.z, tc = tmp.set(cam.pos.x - x, 0, cam.pos.z - z).normalize(), fr = face[0] * tc.x + face[1] * tc.z;
  return Math.abs(fr) > 0.85 ? 0 : s > 0 ? 1 : -1;
};
/** seated front card (bodyFront sit) */
const seatF = (out: Stage, cam: CamInfo, who: Who, p: V3, fo: FrontOpts, face: [number, number]) =>
  person(out, cam, who, p[0], 0.36, p[2], { mode: "sit", facing: facingOf(cam, p[0], p[2], face), ...fo }, { face, shadow: false });
const cloudDraw = (seed: number) => (p: Pen) => fxCloud(p, seed);
const tuft = (p: Pen) => { // a grass tuft (300 x 200)
  for (let k = 0; k < 14; k++) { const x = 30 + k * 18, h = 110 + 70 * Math.sin(k * 2.3 + 1) ** 2, b = (k % 3 - 1) * 26; p.poly([[x - 9, 200], [x + 9, 200], [x + b + 2, 200 - h]], ["#5a8a46", "#4e7e3e", "#68984e"][k % 3], 3); }
};
const beamDraw = (p: Pen) => { // a soft light shaft (128 x 512), bright at the top
  const g = p.g, gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, "rgba(255,255,255,0.55)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.beginPath(); g.moveTo(34, 0); g.lineTo(94, 0); g.lineTo(128, 512); g.lineTo(0, 512); g.closePath(); g.fill();
};
const splashDraw = (p: Pen) => { const g = p.g; g.strokeStyle = "rgba(220,230,255,0.9)"; g.lineWidth = 6; g.beginPath(); g.ellipse(64, 64, 54, 18, 0, 0, 7); g.stroke(); };
const walker = (out: Stage, cam: CamInfo, t: number, i: number, x: number, z: number, dir: number, o: { freezeAt?: number; look?: [number, number]; shock?: boolean; speed?: number } = {}) => {
  const v = o.speed ?? 1.1 + 0.3 * hh(i, 3), te = o.freezeAt !== undefined ? Math.min(t, o.freezeAt) : t, zz = z + dir * v * te, fz = o.freezeAt !== undefined && t >= o.freezeAt + 0.15 * hh(i, 5);
  const ou = PEDESTRIAN(i);
  const face: [number, number] = fz && o.look ? [o.look[0] - x, o.look[1] - zz] : [0, dir];
  person(out, cam, { i: 300 + i, o: ou, okey: "ped" + (i % 16) }, x, 0, zz, fz ? { mode: "stand", expr: o.shock ? "shock" : "nervous", blink: 0, pose: i % 3 === 0 ? "spread" : "limp" }
    : { mode: "stroll", phase: ph(te + hh(i, 4), 0.9), lift: 26, expr: "neutral", blink: lidAt(t, 300 + i) }, { face });
};

// ---------------- the shots ----------------
export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [], pts: [], dark: [], glows: [] };
  const L2 = light2D(cam);
  // 1: the notebook tumbling out of the storm (world.ts moves it); clouds, wind-blown leaves, a far lightning glow
  if (id === 1) {
    for (let i = 0; i < 16; i++) {
      const a = hh(i, 1) * Math.PI * 2, r = 12 + 40 * hh(i, 2), x = NB_LAND[0] + Math.cos(a) * r + 3 * t, z = NB_LAND[2] + Math.sin(a) * r, y = 55 + 45 * hh(i, 3);
      out.fx.push({ key: `cloud${i % 5}`, cw: 600, ch: 320, draw: cloudDraw(i % 5), soft: true, x, y, z, w: 30 + 20 * hh(i, 4), h: 16 + 10 * hh(i, 5), lit: 0.26 + 0.14 * hh(i, 6), alpha: 0.95 });
    }
    for (let i = 0; i < N(40); i++) { const u = (t * 0.3 + hh(i, 7)) % 1; out.pts.push({ x: NB_LAND[0] - 12 + 24 * u, y: 1 + 14 * hh(i, 8) + 2 * Math.sin(t + i), z: NB_LAND[2] - 10 + 20 * hh(i, 9), s: 0.06, r: 0.5, g: 0.55, b: 0.4, a: 0.6 }); }
    if (t > 2.2 && t < 2.6) out.glows.push({ x: NB_LAND[0] - 40, y: 80, z: NB_LAND[2] - 60, w: 120, r: 0.8, g: 0.85, b: 1.0, a: 0.5 * (1 - Math.abs(t - 2.4) / 0.2) });
    if (t >= LAND_T) for (let i = 0; i < N(30); i++) { const d = t - LAND_T, a = hh(i, 11) * 6.28, v = 0.4 + hh(i, 12); out.pts.push({ x: NB_LAND[0] + Math.cos(a) * v * d * 0.8, y: 0.02 + Math.max(0, v * d * 1.4 - 3 * d * d), z: NB_LAND[2] + Math.sin(a) * v * d * 0.8, s: 0.015, r: 0.6, g: 0.6, b: 0.5, a: 0.7 * Math.max(0, 1 - d) }); }
  }
  // 2: the classroom: the student, chin on hand, bored; classmates behind
  if (id === 2) {
    const bored = t >= W.tired;
    sideCard(out, cam, `stuChin|${q(lidAt(t, 1) || (bored ? 0.6 : 0.35), 4)}|${bored}`, (p) => studentSide(p, STUDENT, { pose: "chin", expr: bored ? "sad" : "neutral", lid: lidAt(t, 1) || (bored ? 0.6 : 0.35), light: L2 }), DESK2[0], 0, DESK2[2], [1, 0], { shadow: false });
    for (let i = 0; i < 6; i++) { const x = CLASS[0] - 3.2 + (i % 3) * 1.7, z = CLASS[2] - 3 + Math.floor(i / 3) * 1.6; seatF(out, cam, { i: 40 + i, o: { ...COP(i), jacket: "#2f5563", build: "slim" }, okey: "cls" + i }, [x, 0, z], { expr: "neutral", blink: lidAt(t, 40 + i) }, [0, -1]); }
    motes(out.pts, t, [DESK2[0] + 0.6, 1.6, DESK2[2]], 1.2, 0.9, 1.4, N(70), [1.6, 1.6, 1.6], 0.35, 0.01, 41);
  }
  // 3: the notebook on the grass; the cover catches the light; a hand reaches in from the right
  if (id === 3) {
    for (let i = 0; i < 9; i++) { const a = hh(i, 2) * 6.28, r = 0.35 + 0.9 * hh(i, 3), x = NB_LAND[0] + Math.cos(a) * r, z = NB_LAND[2] + Math.sin(a) * r; out.fx.push({ key: "tuft", cw: 300, ch: 200, draw: tuft, x, y: 0.045, z, w: 0.22, h: 0.15, lit: 1, yaw: Math.atan2(cam.pos.x - x, cam.pos.z - z) }); }
    const gl = clamp01((t - W.black + 0.2) / 1.2);
    if (gl > 0 && gl < 1) out.glows.push({ x: NB_LAND[0] - 0.09 + 0.18 * gl, y: 0.04, z: NB_LAND[2] - 0.1 + 0.2 * gl, w: 0.12, r: 1.4, g: 1.5, b: 1.7, a: 0.8 * Math.sin(Math.PI * gl) });
    const reach = smooth((t - (W.front - 0.3)) / 1.1);
    if (t >= W.front - 0.3) {
      const k = 0.12 - 0.3 * reach, base = [NB_LAND[0], 0.075, NB_LAND[2]];
      out.fx.push({ key: "reachHand", cw: 640, ch: 300, k: 1.2, draw: (p) => fxReachHand(p, STUDENT.skin, STUDENT.jacket), x: base[0] + cam.right.x * (k + 0.1), y: base[1] + 0.03 * (1 - reach), z: base[2] + cam.right.z * (k + 0.1), w: 0.26, h: 0.12, lit: 1.05 });
    }
    motes(out.pts, t, [NB_LAND[0], 0.5, NB_LAND[2]], 1.4, 0.5, 1.4, N(30), [1.2, 1.2, 1.1], 0.3, 0.008, 33);
  }
  // 4: the dark room: the spirit looms behind the student, grinning, eyes glowing
  if (id === 4) {
    const turned = t >= W.dropped;
    sideCard(out, cam, `stu4|${turned}|${q(lidAt(t, 2), 4)}`, (p) => studentSide(p, STUDENT, { pose: "sit", expr: turned ? "shock" : "nervous", lid: lidAt(t, 2), light: L2, tilt: turned ? -8 : 0 }), SEAT4[0], 0, SEAT4[2], [0, -1], { shadow: false });
    const grin = t >= W.fun ? 0.7 + 0.3 * Math.abs(Math.sin((t - W.fun) * 7)) : 0.45, lean = 0.6 + 0.2 * Math.sin(t * 0.8), arm = smooth((t - W.dropped) / 0.8) * 0.8;
    const sp: V3 = [SEAT4[0] + 0.75, 0, SEAT4[2] + 0.3], sc = 1.32;
    card(out, cam, `spirit|${q(grin, 10)}|${q(lean, 10)}|${q(arm, 10)}`, (p) => spirit(p, q(grin, 10), q(lean, 10), q(arm, 10)), sp[0], sp[1], sp[2], { scale: sc, shadow: false });
    for (const e of SPIRIT_EYES(q(lean, 10))) { const w = onCard(cam, sp[0], sp[1], sp[2], e[0], e[1], sc), g = toward(cam, w, 0.08); out.glows.push({ x: g[0], y: g[1], z: g[2], w: 0.22, r: 1.6, g: 2.0, b: 0.5, a: 0.75 }); out.glows.push({ x: g[0], y: g[1], z: g[2], w: 0.07, r: 2.4, g: 2.6, b: 1.4, a: 0.9 }); }
    motes(out.pts, t, [SEAT4[0], 1.6, SEAT4[2] - 0.3], 1.4, 1.2, 1.2, N(60), [0.5, 0.6, 1.1], 0.4, 0.01, 44);
    for (let i = 0; i < N(26); i++) { const u = (t * 0.2 + hh(i, 4)) % 1; out.dark.push({ x: sp[0] + (hh(i, 5) - 0.5) * 1.2, y: 1.8 + 1.4 * u, z: sp[2] + (hh(i, 6) - 0.5) * 0.6, s: 0.12, r: 0.06, g: 0.05, b: 0.1, a: 0.35 * (1 - u) }); }
  }
  // 5: the rule: the open notebook, the pen writing a name; his face over the page
  if (id === 5) {
    const prog = clamp01((t - W.name) / 3.0), pq = q(prog, 48);
    out.fx.push({ key: `page|${pq}`, cw: 1024, ch: 700, draw: (p) => fxPage(p, pq), x: PAGE[0], y: PAGE[1] + 0.003, z: PAGE[2], w: 0.38, h: 0.26, flat: true, lit: 1.15 });
    const [tx, ty] = pageTip(pq), tip: V3 = [PAGE[0] + (tx / 1024 - 0.5) * 0.38, PAGE[1] + 0.006, PAGE[2] + (ty / 700 - 0.5) * 0.26];
    const lift = t < W.name ? 0.03 : t > W.name + 3.0 ? 0.02 * smooth((t - W.name - 3) / 0.5) : 0.003 * Math.abs(Math.sin(t * 22));
    const hw = 0.17, hhh = 0.143, off = [(0.5 - PEN_TIP[0] / 500) * hw, (PEN_TIP[1] / 420 - 0.5) * hhh];
    const faceShot = t >= W.face && t < W.dies;
    if (!faceShot) {
      const c = toward(cam, [tip[0] + cam.right.x * off[0] + cam.up.x * off[1], tip[1] + lift + cam.right.y * off[0] + cam.up.y * off[1], tip[2] + cam.right.z * off[0] + cam.up.z * off[1]], 0.012);
      out.fx.push({ key: "writeHand", cw: 500, ch: 420, k: 1.4, draw: (p) => fxWriteHand(p, STUDENT.skin, STUDENT.jacket), x: c[0], y: c[1], z: c[2], w: hw, h: hhh, lit: 1.1 });
    }
    if (faceShot) sideCard(out, cam, `stu5|${q(lidAt(t, 2), 4)}`, (p) => studentSide(p, STUDENT, { pose: "write", expr: "stern", lid: lidAt(t, 2) * 0.5 + 0.3, light: L2 }), SEAT4[0], 0, SEAT4[2], [0, -1], { shadow: false });
    motes(out.pts, t, [PAGE[0], PAGE[1] + 0.3, PAGE[2]], 0.5, 0.3, 0.4, N(40), [2, 1.6, 1.0], 0.4, 0.004, 55);
  }
  // 6: the street from above: the criminal clutches his chest and falls; the bystanders freeze
  if (id === 6) {
    const c = CRIM6(t), clutch = t >= W.eyes, fallK = easeIn(clamp01((t - W.crDies) / 0.55));
    const fo: FrontOpts = clutch ? { mode: "stand", pose: "clap", expr: fallK > 0.5 ? "hollow" : "shock", blink: fallK >= 1 ? 1 : 0, headTilt: 8 + 10 * fallK } : { mode: "march", phase: ph(t, 0.95), lift: 30, expr: "stern", pose: "pockets", blink: lidAt(t, 6) };
    const shakeX = clutch && fallK === 0 ? 0.01 * Math.sin(t * 60) : 0;
    const f2: FrontOpts = { ...fo, light: L2, seed: 4 };
    const [w, h, k] = tierFor(cam, c[0], 1, c[2], 1);
    out.places.push({ key: `F|crim|${fkey(f2)}`, x: c[0] + shakeX, y: 0, z: c[2], roll: 1.2 * fallK, pitch: -1.42 * fallK, draw: (p) => bodyFront(p, CRIMINAL, f2), size: [w, h, k] });
    contact(out, c[0], 0, c[2], 1.1 + 0.8 * fallK);
    const pos: [number, number, number][] = [[-3.2, -40, 1], [-2.0, -18, -1], [2.8, -42, 1], [4.0, -20, -1], [-4.2, -30, 1], [0.6, -46, 1], [-1.0, -12, -1], [3.2, -28, -1], [5.6, -36, 1], [-5.6, -22, -1], [2.0, -14, -1], [-2.6, -50, 1]];
    pos.forEach(([x, z, d], i) => walker(out, cam, t - W.first, i, x, z - d * 5, d, { freezeAt: W.crDies - W.first + 0.1, look: [c[0], c[2]], shock: i % 2 === 0 }));
  }
  // 7: the rooftop at dusk: seen from behind, the city below; calm and determined
  if (id === 7) {
    const e = ROOF_EDGE;
    person(out, cam, { i: 1, o: STUDENT, okey: "stu" }, e[0], ROOF_Y, e[2], { mode: "stand", pose: "pockets", expr: t >= W.clean ? "stern" : "calm", blink: lidAt(t, 1), look: 0.3 }, { face: [1, 0] });
    out.glows.push({ x: e[0] + 400, y: e[1] + 25, z: e[2] - 120, w: 160, r: 1.4, g: 0.7, b: 0.3, a: 0.6 });
    for (let i = 0; i < 4; i++) { const u = (t * 0.05 + i * 0.25) % 1; out.fx.push({ key: "bird", cw: 120, ch: 60, draw: (p) => { p.stroke([[10, 40], [60, 20 + 20 * Math.sin(t * 9 + i)], [110, 40]], 8, "#1a1420"); }, x: e[0] + 30 + 60 * u, y: e[1] + 8 + 4 * i, z: e[2] - 40 + 20 * i, w: 1.2, h: 0.6 }); }
  }
  // 8: the night street: crowds look up at the screens, talking, pointing
  if (id === 8) {
    for (let i = 0; i < 26; i++) {
      const x = -5.6 + 11.2 * hh(i, 1), z = -72 - 26 * hh(i, 2), side = hh(i, 3);
      const face: [number, number] = side < 0.5 ? [0, -1] : side < 0.75 ? [-1, -0.4] : [1, -0.4];
      const talk = Math.floor((t + hh(i, 6) * 3) * 3) % 2 === 0;
      person(out, cam, { i: 500 + i, o: PEDESTRIAN(i), okey: "cr" + (i % 18) }, x, 0, z, { mode: "stand", pose: i % 4 === 1 ? "raise" : i % 4 === 2 ? "pockets" : "limp", expr: t >= W.kira && i % 3 === 0 ? "shock" : talk ? "laugh" : "neutral", blink: lidAt(t, 500 + i), headTilt: -6 }, { face });
    }
  }
  // 9: the detective crouched on his chair, a sweet in hand, monitors behind
  if (id === 9) {
    const eat = t < W.greatest ? 0.3 : 0.5 + 0.5 * Math.sin((t - W.greatest) * 2.4);
    card(out, cam, `det9|${q(eat, 8)}|${q(lidAt(t, 9), 4)}`, (p) => detective(p, { view: "front", eat: q(eat, 8), expr: t >= W.attract ? "stern" : "smile", lid: lidAt(t, 9), light: L2 }), DET9[0], 0, DET9[2], { shadow: false });
  }
  // 10: chess: both profiles, the board between them
  if (id === 10) {
    sideCard(out, cam, `det10|${q(lidAt(t, 9), 4)}`, (p) => detective(p, { view: "side", expr: "stern", lid: lidAt(t, 9), light: L2, lean: 0.3 }), CHESS[0] - 0.57, 0, CHESS[2], [1, 0], { shadow: false });
    sideCard(out, cam, `stu10|${q(lidAt(t, 1), 4)}`, (p) => studentSide(p, STUDENT, { pose: "sit", expr: t >= W.each ? "smile" : "calm", lid: lidAt(t, 1), light: L2 }), CHESS[0] + 0.57, 0, CHESS[2], [-1, 0], { shadow: false });
  }
  // 11: the blonde woman: close-up, the black notebook at her chest, the eyes glow; the crowd with floating names
  if (id === 11) {
    const glow = clamp01((t - W.eyesG) / 0.4), wide = t >= W.look;
    const fo: FrontOpts = { mode: "stand", pose: "clap", expr: t >= W.eyesG ? "stern" : t >= W.love ? "smile_closed" : "smile", blink: t >= W.eyesG ? 0 : lidAt(t, 11), look: 0, headTilt: t >= W.love && t < W.eyesG ? 6 : 0 };
    const f2 = person(out, cam, { i: 11, o: GIRL, okey: "girl" }, MISA[0], 0, MISA[2], fo, { face: wide ? [0, -1] : [0, 1] });
    const hd = handsOf(GIRL, { ...fo }), hc = (hd.crown + hd.chin) / 2;
    if (!wide) {
      const np = toward(cam, onCard(cam, MISA[0], 0, MISA[2], (hd.l[0] + hd.r[0]) / 2, (hd.l[1] + hd.r[1]) / 2 - 10), 0.06);
      out.fx.push({ key: "nbCard", cw: 300, ch: 400, draw: fxNotebook, x: np[0], y: np[1], z: np[2], w: 0.2, h: 0.27, lit: 1 });
    }
    if (glow > 0 && !wide) for (const s of [-1, 1]) { const e = toward(cam, onCard(cam, MISA[0], 0, MISA[2], 300 + s * 29, hc - 46), 0.05); out.glows.push({ x: e[0], y: e[1], z: e[2], w: 0.09 * glow, r: 2.4, g: 0.3, b: 0.3, a: 0.9 }); out.glows.push({ x: e[0], y: e[1], z: e[2], w: 0.03, r: 3, g: 1.2, b: 1.1, a: 1 }); }
    for (let i = 0; i < 16; i++) {
      const x = -5 + 10 * hh(i, 1), z = MISA[2] - 5 - 12 * hh(i, 2), d = hh(i, 3) < 0.5 ? 1 : -1, zz = z + d * 0.9 * (t - W.middle) * 0.5;
      person(out, cam, { i: 600 + i, o: PEDESTRIAN(i + 3), okey: "mc" + (i % 14) }, x, 0, zz, { mode: "stroll", phase: ph(t + hh(i, 4), 0.9), lift: 24, expr: "neutral", blink: lidAt(t, 600 + i) }, { face: [0, d] });
      if (wide) { const a = clamp01((t - W.look - 0.1 * (i % 5)) / 0.4); if (a > 0) out.fx.push({ key: `name${i}`, cw: 512, ch: 128, draw: (p) => fxName(p, i), soft: true, add: true, x, y: 2.2 + 0.03 * Math.sin(t * 2 + i), z: zz, w: 1.9, h: 0.48, hdr: 2.4, alpha: a }); }
    }
  }
  // 12: the long table: the detective (from behind) watches the student
  if (id === 12) {
    card(out, cam, "det12", (p) => detective(p, { view: "back", light: L2 }), DET12[0], 0, DET12[2], { shadow: false });
    sideCard(out, cam, `stu12|${q(lidAt(t, 1), 4)}`, (p) => studentSide(p, STUDENT_SUIT, { pose: "sit", expr: t >= W.inside ? "smile" : "calm", lid: lidAt(t, 1), light: L2 }), STU12[0], 0, STU12[2], [-1, 0], { shadow: false });
    const seats: [number, number, [number, number]][] = [[1.2, 803.5, [1, 0]], [2.8, 803.5, [-1, 0]], [1.2, 806.4, [1, 0]], [1.2, 810.2, [1, 0]], [2.8, 810.2, [-1, 0]], [2.0, 813.1, [0, -1]]];
    seats.forEach(([x, z, face], i) => seatF(out, cam, { i: 70 + i, o: COP(i), okey: "cop" + i }, [x, 0, z], { expr: i % 2 ? "stern" : "neutral", blink: lidAt(t, 70 + i), look: 0.3 }, face));
  }
  // 13: tight two-shot: the detective leans in, suspicious; the student meets his gaze, calm
  if (id === 13) {
    const lean = smooth((t - W.L3) / 1.8) * 0.8 + (t >= W.isKira ? 0.25 * smooth((t - W.isKira) / 0.3) : 0);
    sideCard(out, cam, `det13|${q(lean, 10)}|${q(lidAt(t, 9), 4)}`, (p) => detective(p, { view: "side", expr: "stern", lid: lidAt(t, 9), light: L2, lean: q(lean, 10) }), DET13[0], 0, DET13[2], [1, 0], { shadow: false });
    sideCard(out, cam, `stu13|${q(lidAt(t, 1), 4)}`, (p) => studentSide(p, STUDENT_SUIT, { pose: "sit", expr: t >= W.but2 ? "smile" : "calm", lid: lidAt(t, 1), light: L2 }), STU13[0], 0, STU13[2], [-1, 0], { shadow: false });
  }
  // 14: before the monitors: the detective collapses out of his chair toward the floor camera, reaching out;
  //     behind him the student slowly stands up
  if (id === 14) {
    const fall = smooth((t - (W.dies3 - 0.7)) / 1.0), drop = easeIn(clamp01((t - (W.dies3 + 0.05)) / 0.55));
    const [w, h, k] = tierFor(cam, DET14[0], 1, DET14[2], 1);
    out.places.push({ key: `C|det14|${q(fall, 12)}`, x: DET14[0], y: 0, z: DET14[2] + 0.2 * drop, pitch: 1.2 * drop, roll: 0.15 * drop, size: [w, h, k],
      draw: (p) => detective(p, { view: "front", expr: fall > 0.45 ? "hollow" : fall > 0.05 ? "shock" : "stern", lid: fall > 0.85 ? 0.7 : 0, light: L2, fall: q(fall, 12) }) });
    const up = t >= W.light4 + 0.5;
    person(out, cam, { i: 1, o: STUDENT_SUIT, okey: "stuS" }, STU14[0], 0, STU14[2], { mode: "stand", kneel: !up, expr: up ? "smile" : "calm", blink: lidAt(t, 1), pose: up ? "pockets" : "limp", look: -0.2 }, { face: [0, 1], shadow: false });
    for (let i = 0; i < 5; i++) out.glows.push({ x: -3.3 + i * 1.65, y: 2.5, z: 789.5, w: 3.4, r: 0.12, g: 0.3, b: 0.55, a: 0.8 });
  }
  // 15: top-down: the white-haired boy arranging toy figures and dice like a plan
  if (id === 15) {
    const reach = t < W.plan ? 0.5 + 0.5 * Math.sin((t - W.notOver) * 1.6) : smooth((t - W.plan) / 0.6) * (1 - smooth((t - W.plan - 1.4) / 0.8));
    out.fx.push({ key: `nearTop|${q(reach, 10)}`, cw: 600, ch: 600, k: 1.2, draw: (p) => nearTop(p, q(reach, 10)), x: NROOM[0] - 0.05, y: 0.014, z: NROOM[2] + 0.02, w: 1.1, h: 1.1, flat: true, rot: 0.15, lit: 1 });
    out.fx.push({ key: "blob|contact", cw: 128, ch: 128, draw: (p) => fxContact(p, "#c8ccd8"), x: NROOM[0] - 0.05, y: 0.006, z: NROOM[2] + 0.05, w: 1.0, h: 1.0, flat: true });
  }
  // 16: the warehouse: the boy points at the student; everyone turns to him
  if (id === 16) {
    const point = t >= W.lightX - 0.1, turned = t >= W.everyone;
    person(out, cam, { i: 16, o: BOYW, okey: "boyw" }, NEAR16[0], 0, NEAR16[2], { mode: "stand", pose: point ? "offer" : "limp", expr: "stern", blink: lidAt(t, 16) }, { face: [STU16[0] - NEAR16[0], STU16[2] - NEAR16[2]] });
    person(out, cam, { i: 1, o: STUDENT_SUIT, okey: "stuS" }, STU16[0], 0, STU16[2], { mode: "stand", pose: turned ? "spread" : "limp", expr: turned ? "shock" : point ? "nervous" : "calm", blink: turned ? 0 : lidAt(t, 1) }, { face: [0, 1] });
    for (let i = 0; i < 8; i++) {
      const a = (-178 + i * 25) * (Math.PI / 180), r = 4.0 + 0.7 * (i % 2), x = STU16[0] + Math.cos(a) * r * 1.15, z = STU16[2] + Math.sin(a) * r * 0.85 + 0.6;
      const face: [number, number] = turned ? [STU16[0] - x, STU16[2] - z] : [NEAR16[0] - x, NEAR16[2] - z];
      person(out, cam, { i: 80 + i, o: COP(i + 2), okey: "copw" + i }, x, 0, z, { mode: "stand", pose: turned && i % 3 === 0 ? "fist" : "limp", expr: turned ? "stern" : "neutral", blink: lidAt(t, 80 + i) }, { face });
    }
    for (let k = 0; k < 5; k++) { const x = WARE[0] - 13 + 1.5 * k, z = WARE[2] + 3 - k * 6; out.fx.push({ key: "beam", cw: 128, ch: 512, draw: beamDraw, soft: true, add: true, x: x + 4, y: 4.0, z, w: 3.2, h: 8.5, rot: 0.42, hdr: 0.35, alpha: 0.5 }); }
    motes(out.pts, t, [WARE[0] - 6, 4, WARE[2] - 8], 6, 3.5, 10, N(160), [1.3, 1.35, 1.4], 0.35, 0.02, 66);
  }
  // 17: the rainy street: he runs, stumbles, falls, lies still; the crane pulls up and away
  if (id === 17) {
    const r = RUN17(t), down = t >= W.hit + 0.1, fk = easeIn(clamp01((t - W.hit - 0.1) / 0.45));
    const fo: FrontOpts = down ? { mode: fk < 1 ? "fall" : "stand", expr: fk < 1 ? "pained" : "hollow", blink: fk >= 1 ? 1 : 0.5 } : { mode: "march", phase: ph(t, 2.6), lift: 90, expr: "pained", pose: "fist", blink: 0 };
    const f2: FrontOpts = { ...fo, light: L2, seed: 3, back: cam.pos.z > r[2] && !down };
    const [w, h, k] = tierFor(cam, r[0], 1, r[2], 1);
    out.places.push({ key: `F|stuC|${fkey(f2)}`, x: r[0], y: 0, z: r[2], roll: -0.5 * fk, pitch: -1.45 * fk, draw: (p) => bodyFront(p, STUDENT_COAT, f2), size: [w, h, k] });
    contact(out, r[0], 0, r[2], 1 + fk);
    if (t >= W.hit) for (let i = 0; i < N(40); i++) { const d = t - W.hit, a = hh(i, 21) * 6.28, v = 0.8 + hh(i, 22) * 1.5; if (d < 1.2) out.pts.push({ x: r[0] + Math.cos(a) * v * d, y: 0.05 + Math.max(0, v * d * 2 - 5 * d * d), z: r[2] + Math.sin(a) * v * d, s: 0.03, r: 0.8, g: 0.85, b: 1.0, a: 0.8 * (1 - d / 1.2) }); }
    // splashes around the camera's view of the street
    const fx0 = cam.pos.x, fz0 = cam.pos.z;
    for (let i = 0; i < N(70); i++) {
      const u = (t * 2.2 + hh(i, 31)) % 1, x = fx0 + (hh(i, 32) - 0.5) * 18 * (1 + cam.pos.y / 10), z = fz0 - 2 - hh(i, 33) * 16 * (1 + cam.pos.y / 10);
      out.fx.push({ key: "splash", cw: 128, ch: 128, draw: splashDraw, soft: true, add: true, x, y: 0.03, z, w: 0.12 + 0.25 * u, h: 0.12 + 0.25 * u, flat: true, hdr: 0.6, alpha: 0.7 * (1 - u) });
    }
    void FALL17;
  }
  return out;
};
const easeIn = (u: number) => u * u * u;
void DET12; void CRIM; void W; export type { SideOpts, DetOpts, Expr, Outfit };
