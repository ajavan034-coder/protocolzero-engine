// Cast + effects of the Quarry short: our own original characters as lit flat cards in the 3D world (template engine),
// effect cards, particles and glows. stage(id, t, cam) is a pure function of shot + time.
import * as THREE from "three";
import { Pen, bodyFront, Outfit, Expr, FrontOpts, handsOf, fxContact } from "./toon";
import { fxSteam } from "./giants";
import { NOINK } from "./ink";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";
import { OLDMAN, OLDMAN_HOME, BOY, BOY_PJ, TEEN as TEEN_O, LOSTBOY, KIDS, ADULT, ELDER, fxCreatureSide, fxCreatureFront, fxBigHand, fxWisp, fxShoes, fxLantern, fxMug, fxOldHand, fxHat } from "./chars";
import { Pt, Glow, motes, hh } from "./fx3d";
import { Q } from "./quality";
import {
  FPS, V3, W, smooth, clamp01, LAMPS, RIM_Z, FENCE_Z, HOME, MAILBOX, YARD, SCHOOL, HALL, KITCH, KNOCKS,
  CR4, BOY5, SHOES1, OM12, OM_LEAVE, BOY14, OM15, BOY15, OM16, CR16, BOY_HIDE, OM17, CR17, TEEN, CATCH20, CR20, lampsAt,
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
  flat?: boolean; rot?: number; soft?: boolean; lit?: number; hdr?: number; yaw?: number; alpha?: number };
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


// ---------------- quarry helpers ----------------
const MOM: Outfit = { jacket: "#8a5a6a", pants: "#3b3640", boots: "#3a2a28", hat: "hair", hair: "#5a3a2a", hairStyle: "long", dress: "#7a4a5a", skin: "#f1c6a2" };
const ph = (t: number, rate: number, n = 16) => q((t * rate) % 1, n);
/** soft fog banks drifting across the ground in front of the lens */
const fogDraw = (p: Pen) => {
  const g = p.g;
  for (let i = 0; i < 7; i++) { // every puff stays inside the canvas (no hard card edges)
    const r = 70 + 30 * Math.sin(i * 2.3 + 1), x = 120 + i * 45, y = 128 + 20 * Math.sin(i * 1.7);
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, "rgba(255,255,255,0.42)"); gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 512, 256);
  }
};
const fogBank = (out: Stage, cam: CamInfo, t: number, k = 1, lit = 0.9, n = 10, reach = 40) => {
  const N2 = Math.max(2, Math.round(n * Q().smoke));
  const fx = cam.pos.x, fz = cam.pos.z, d = tmp.set(cam.right.z, 0, -cam.right.x).normalize(); // camera forward on the ground
  for (let i = 0; i < N2; i++) {
    const dist = 4 + (reach - 4) * ((i + 0.5) / N2) + 2 * Math.sin(t * 0.07 + i), side = (hh(i, 3) - 0.5) * dist * 1.2 + Math.sin(t * 0.15 + i) * 1.5;
    const x = fx + d.x * dist + cam.right.x * side, z = fz + d.z * dist + cam.right.z * side;
    out.fx.push({ key: "fogbank", cw: 512, ch: 256, draw: fogDraw, soft: true, x, y: 0.5 + 0.6 * hh(i, 5), z, w: 8 + dist * 0.35, h: 2.2 + dist * 0.05, lit: lit, alpha: 0.5 * k, yaw: Math.atan2(cam.pos.x - x, cam.pos.z - z) });
  }
};
/** moths circling the lit lamps near the camera */
const moths = (out: Stage, cam: CamInfo, t: number, id: number) => {
  LAMPS.forEach(([x, y, z], i) => {
    const on = lampsAt(id, t, false);
    if (on < 0.5 || Math.abs(z - cam.pos.z) > 30) return;
    motes(out.pts, t, [x, y - 0.8, z], 0.7, 1.0, 0.7, N(10), [3, 2.6, 1.8], 0.6, 0.02, 300 + i);
  });
};
type CrOpt = { phase?: number; headUp?: number; lift?: number; view?: "side" | "front" | "back"; wisp?: number; seed?: number; climb?: boolean };
/** the creature: picks its side / front / back drawing from the camera, adds smoke wisps and the two pale eye glints */
const creature = (out: Stage, cam: CamInfo, t: number, p: V3, head: [number, number], o: CrOpt = {}) => {
  const hl = Math.hypot(head[0], head[1]) || 1, hx = head[0] / hl, hz = head[1] / hl;
  const tc = tmp.set(cam.pos.x - p[0], 0, cam.pos.z - p[2]).normalize(), toward2 = hx * tc.x + hz * tc.z;
  const view = o.view ?? (Math.abs(toward2) > 0.72 ? (toward2 > 0 ? "front" : "back") : "side");
  const yaw = Math.atan2(cam.pos.x - p[0], cam.pos.z - p[2]);
  const phase = o.phase ?? 0, seed = o.seed ?? 1;
  if (view === "side") {
    const right = hx * cam.right.x + hz * cam.right.z > 0, hu = q(o.headUp ?? 0, 12), w = 3.4, h = 1.98;
    out.fx.push({ key: `crS|${ph(phase, 1)}|${hu}`, cw: 1200, ch: 700, k: 0.9, draw: (pp) => fxCreatureSide(pp, ph(phase, 1), hu, seed), x: p[0], y: p[1] + h / 2 - 0.03, z: p[2], w: right ? w : -w, h, yaw, lit: 1 });
    const ex = w * ((919 + 29 - 30 * hu - 600) / 1200) * (right ? 1 : -1), ey = p[1] + (690 - (364 - 330 * hu - 6)) * (h / 700);
    const e = toward(cam, [p[0] + cam.right.x * ex, ey, p[2] + cam.right.z * ex], 0.05);
    out.glows.push({ x: e[0], y: e[1], z: e[2], w: 0.08, r: 1.2, g: 1.3, b: 1.7, a: 0.4 });
  } else {
    const w = 2.6, h = 2.3, lf = q(o.lift ?? 0, 10);
    out.fx.push({ key: `crF|${ph(phase, 1, 12)}|${lf}|${view}`, cw: 900, ch: 800, k: 0.8, draw: (pp) => fxCreatureFront(pp, ph(phase, 1, 12), lf, seed, view === "back"), x: p[0], y: p[1] + h / 2 - 0.05, z: p[2], w, h, yaw, lit: 1 });
    if (view === "front") {
      const ey = p[1] + (800 - (454 - 110 * lf)) * (h / 800);
      for (const d of [-1, 1]) { const e = toward(cam, [p[0] + cam.right.x * d * 0.042, ey, p[2] + cam.right.z * d * 0.042], 0.06); out.glows.push({ x: e[0], y: e[1], z: e[2], w: 0.07, r: 1.2, g: 1.3, b: 1.7, a: 0.45 }); }
    }
  }
  // smoke drifting off its body
  const wk = o.wisp ?? 1, nW = Math.max(1, Math.round(5 * wk * Q().smoke));
  for (let i = 0; i < nW; i++) {
    const u = q((t * 0.35 + hh(i, seed + 4)) % 1, 16), along = (hh(i, seed + 5) - 0.5) * (view === "side" ? 2.0 : 0.8);
    out.fx.push({ key: `wisp${u}|${i % 3}`, cw: 200, ch: 400, draw: (pp) => fxWisp(pp, u, i % 3), soft: true, x: p[0] + hx * along - hz * 0.1, y: p[1] + 1.05 + u * 1.1, z: p[2] + hz * along + hx * 0.1, w: 0.55 + 0.4 * u, h: 1.1 + 0.6 * u, alpha: 0.9 * (1 - u) });
  }
  for (let i = 0; i < N(26 * wk); i++) {
    const u = (t * 0.25 + hh(i, seed + 7)) % 1, along = (hh(i, seed + 8) - 0.5) * 2;
    out.dark.push({ x: p[0] + hx * along + (hh(i, seed + 9) - 0.5) * 0.4, y: p[1] + 0.9 + u * 1.6, z: p[2] + hz * along + (hh(i, seed + 10) - 0.5) * 0.4, s: 0.12 + 0.2 * u, r: 0.05, g: 0.05, b: 0.07, a: 0.35 * (1 - u) });
  }
};
/** knock pulse: 1 at a knock, decaying; and how high the hand is lifted between knocks */
const knockAt = (t: number) => { let k = 0; for (const t0 of KNOCKS) { const d = t - t0; if (d >= 0 && d < 0.5) k = Math.max(k, Math.exp(-d * 9)); } return k; };
const liftAt = (t: number) => { let best = 9; for (const t0 of KNOCKS) { const d = t0 - t; if (d >= 0) best = Math.min(best, d); } return best < 0.35 ? smooth(best / 0.35) : 1; };
const dust = (out: Stage, t: number, t0: number, x: number, z: number, s = 0.5, seed = 0, col = "120,118,122") => {
  const d = t - t0; if (d < 0 || d > 1.6) return;
  const u = q(d / 1.6, 16);
  for (let i = 0; i < 3; i++) out.fx.push({ key: "fogbank", cw: 512, ch: 256, draw: fogDraw, soft: true, x: x + (i - 1) * s * 0.4 * (0.5 + u), y: 0.06 + s * 0.35 * u + 0.05 * i, z: z + (hh(i, seed) - 0.5) * 0.2, w: s * (1.0 + 2.2 * u), h: s * (0.45 + 0.8 * u), lit: 0.5, alpha: 0.8 * (1 - u) * (1 - u) });
  void col;
  for (let i = 0; i < N(14); i++) { const a = hh(i, seed + 3) * 6.28, v = 0.6 + hh(i, seed + 4); out.pts.push({ x: x + Math.cos(a) * v * d * 0.6, y: 0.03 + Math.max(0, v * d * 1.2 - 2.5 * d * d), z: z + Math.sin(a) * v * d * 0.6, s: 0.02, r: 0.8, g: 0.78, b: 0.75, a: 0.5 * (1 - d / 1.6) }); }
};
/** a black smoke burst that swallows someone (family-safe: nothing is shown, only smoke) */
const swallow = (out: Stage, t: number, t0: number, p: V3, seed = 0) => {
  const d = t - t0; if (d < 0 || d > 5) return;
  const u = q(Math.min(1, d / 5), 24), k = 1 - u;
  for (let i = 0; i < 6; i++) out.fx.push({ key: `steam${q(Math.min(0.9, 0.15 + u * 0.8), 20)}|14,14,20`, cw: 300, ch: 300, draw: (pp) => fxSteam(pp, q(Math.min(0.9, 0.15 + u * 0.8), 20), "14,14,20"), soft: true,
    x: p[0] + (hh(i, seed) - 0.5) * (1.2 + 2 * u), y: 0.6 + 1.4 * u * hh(i, seed + 1) + 0.4 * i / 6, z: p[2] + (hh(i, seed + 2) - 0.5) * (1 + 1.5 * u), w: 1.6 + 2.4 * u, h: 1.6 + 2.2 * u, alpha: Math.min(1, 1.4 * k) });
  for (let i = 0; i < N(90); i++) { const a = hh(i, seed + 3) * 6.28, v = 0.5 + 2 * hh(i, seed + 4), r2 = v * Math.min(d, 1.2); out.dark.push({ x: p[0] + Math.cos(a) * r2, y: 0.2 + 2.2 * hh(i, seed + 5) + d * 0.3, z: p[2] + Math.sin(a) * r2, s: 0.25 + 0.4 * hh(i, seed + 6), r: 0.03, g: 0.03, b: 0.05, a: 0.6 * k }); }
};
const shoes = (out: Stage, cam: CamInfo, p: V3, kind: number) => {
  out.fx.push({ key: `shoes${kind}`, cw: 400, ch: 240, k: 1.4, draw: (pp) => fxShoes(pp, kind), x: p[0], y: 0.13, z: p[2], w: 0.5, h: 0.3, lit: 1.05, yaw: Math.atan2(cam.pos.x - p[0], cam.pos.z - p[2]) });
  contact(out, p[0], 0, p[2], 0.8);
};
/** a seated person at a table (feet hidden under it) */
const seat = (out: Stage, cam: CamInfo, who: { i: number; o: Outfit; okey: string }, p: V3, fo: FrontOpts, face: [number, number]) =>
  person(out, cam, who, p[0], 0.36, p[2], { mode: "sit", ...fo }, { face, shadow: false });
const crowd = (out: Stage, cam: CamInfo, t: number, z0: number, n: number, clapFrom: number, seed = 0, spread = 12) => {
  for (let i = 0; i < n; i++) {
    const x = -5.2 + 10.4 * hh(i, seed + 1), z = z0 - spread * hh(i, seed + 2), kid = i % 4 === 3;
    const o = kid ? KIDS(i) : ADULT(i + seed);
    const clap = t >= clapFrom + 0.15 * hh(i, seed + 3), beat = Math.floor((t + hh(i, seed + 4)) * 4.6) % 2;
    person(out, cam, { i: 400 + i, o, okey: (kid ? "kid" : "ad") + (i % 7) }, x, 0, z, { mode: "stand", pose: clap ? (beat ? "clap" : "clapOpen") : "limp", expr: clap ? "smile" : "neutral", blink: lidAt(t, 400 + i), look: -0.3 + 0.6 * hh(i, 9) }, { face: [0, 1] });
  }
};
const shoeAt = (o: V3) => o;

// ---------------- the shots ----------------
export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [], pts: [], dark: [], glows: [] };
  const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const town = id <= 8 || id === 10 || (id >= 12 && id <= 21) || id === 24;
  if (town) {
    const morning = id === 6 || id === 21;
    const lamp = id === 1 || id === 10 || id === 14 || id === 15, fest = id === 8 || id === 13 || id === 24;
    const low = id === 3 || id === 18 || id === 6 || id === 21 ? 0.45 : 1;
    fogBank(out, cam, t, (morning ? 1.1 : fest ? 0.5 : 0.8) * low, morning ? 0.95 : fest ? 0.42 : lamp ? 0.3 : 0.2, 10, morning ? 30 : 45);
    if (!morning) moths(out, cam, t, id);
  }

  // 1: the town; lamps and windows die (handled by world.ts); one cat-sized nothing: just fog + moths
  if (id === 1) {
    for (let i = 0; i < 3; i++) out.fx.push({ key: "fogbank", cw: 512, ch: 256, draw: fogDraw, soft: true, x: -2 + i * 3, y: 1.2, z: -40 - i * 25, w: 26, h: 5, lit: 0.35, alpha: 0.45, yaw: 0 });
  }
  // 2: the quarry: it climbs out over the rim on all fours
  if (id === 2) {
    const rise = smooth((t - 21.4) / 2.4), crawl = clamp01((t - W.before) / 2.4);
    const p: V3 = [0.2, -1.9 + 1.9 * rise, RIM_Z - 0.4 + 2.2 * crawl];
    if (t >= 21.0) creature(out, cam, t, p, [0, 1], { view: "front", phase: t * 0.7, lift: 0.4 + 0.4 * Math.sin(t * 0.8), wisp: 1.2 });
    fogBank(out, cam, t, 0.5, 0.16, 6, 30);
  }
  // 3: knock, knock, knock: the long hands on the road, dust rising
  if (id === 3) {
    const k = knockAt(t), lift = liftAt(t);
    const hands: [number, number, number][] = [[0.75, -20.2, 0], [-0.05, -20.0, 1]];
    hands.forEach(([x, z, s], i) => {
      const my = (KNOCKS.findIndex((t0) => t0 > t) % 2) === i; // the hand about to knock lifts
      const y = 0.27 + (my ? 0.16 * lift * (1 - k) : 0.02);
      out.fx.push({ key: `bighand${q(my ? k : 0.3, 8)}`, cw: 700, ch: 420, k: 1.2, draw: (pp) => fxBigHand(pp, my ? k : 0.3, s), x, y, z, w: i ? -0.95 : 0.95, h: 0.57, lit: 1, yaw: Math.atan2(cam.pos.x - x, cam.pos.z - z) });
    });
    for (const t0 of KNOCKS) if (t0 < 33.6) { const i = KNOCKS.indexOf(t0) % 2; dust(out, t, t0, hands[i][0] + 0.25, hands[i][1] + 0.05, 0.6, i * 7); }
    for (let i = 0; i < 3; i++) { const u = q((t * 0.3 + i / 3) % 1, 16); out.fx.push({ key: `wisp${u}|${i}`, cw: 200, ch: 400, draw: (pp) => fxWisp(pp, u, i), soft: true, x: 0.4 + (i - 1) * 0.5, y: 0.7 + u, z: -20.6, w: 0.6, h: 1.2, alpha: 0.8 * (1 - u) }); }
  }
  // 4: long and black like a burnt branch, smoke drifting off it; its breath
  if (id === 4) {
    const c = CR4(t);
    creature(out, cam, t, c, [0, 1], { phase: t * 0.85, headUp: 0.05 + 0.05 * Math.sin(t * 1.3), wisp: 1.4 });
    if (t >= W.breath) for (let i = 0; i < 4; i++) { const tb = W.breath + i * 0.6; if (t < tb) continue; const d = (t - tb) % 2.4, u = q(d / 2.4, 16); out.fx.push({ key: `steam${u}|170,180,200`, cw: 300, ch: 300, draw: (p) => fxSteam(p, u, "170,180,200"), soft: true, x: c[0] + 0.05, y: 1.05 + 0.2 * u, z: c[2] + 1.25 + 0.5 * u, w: 0.3 + 0.5 * u, h: 0.3 + 0.4 * u, alpha: 0.7 }); }
  }
  // 5: walk and it walks right behind you; run and it gets you, always
  if (id === 5) {
    const b = BOY5(t), running = t >= W.run, gone = t >= W.catch + 0.12;
    if (!gone) {
      const fo: FrontOpts = running ? { mode: "march", phase: ph(t, 2.4), lift: 85, expr: "shock", pose: "spread" } : { mode: "stroll", phase: ph(t, 0.9), lift: 26, expr: t >= W.cant ? "nervous" : "neutral", blink: lidAt(t, 5), look: t > W.close ? -0.6 : 0 };
      person(out, cam, { i: 5, o: LOSTBOY, okey: "lost" }, b[0], 0, b[2], fo, { face: [0, 1] });
    }
    const lunge = clamp01((t - W.run) / (W.catch - W.run + 0.1));
    const cz = b[2] - 1.25 + (running ? 1.1 * lunge : 0);
    if (t < W.catch + 0.6) creature(out, cam, t, [b[0] + 0.1, 0, cz], [0, 1], { phase: running ? t * 2.2 : t * 0.9, headUp: running ? 0.2 : 0.12, wisp: 1.1 });
    swallow(out, t, W.catch, [b[0], 0, b[2] + 0.2], 5);
    if (t >= W.catch + 0.8) shoes(out, cam, SHOES1, 0);
  }
  // 6: morning, the empty shoes, laces tied
  if (id === 6) shoes(out, cam, SHOES1, 0);
  // 7: the rule; blindfold practice in a dark backyard; the walking team
  if (id === 7) {
    const team = t >= W.team;
    if (!team) {
      const kids: [number, number][] = [[0, 0.6], [-3.2, -1.6], [3.0, -2.4]];
      kids.forEach(([dx, dz], i) => {
        const z = YARD[2] + dz - 2.2 + 0.11 * (t - 67.7), x = YARD[0] + dx + 0.12 * Math.sin(t * 0.7 + i);
        const scared = i === 0 && t >= W.never && t < W.elders + 2;
        person(out, cam, { i: 20 + i, o: KIDS(i, true), okey: "bk" + i }, x, 0, z, { mode: "stroll", phase: ph(t, 0.35), lift: 14, expr: scared ? "nervous" : "neutral", pose: "reach" }, { face: [0, 1] });
        const crouch = i === 0 && t >= W.dad - 0.6;
        person(out, cam, { i: 30 + i, o: ADULT(i), okey: "dad" + i }, x + 0.08, 0, z - (crouch ? 0.55 : 0.85), { mode: "stand", kneel: crouch, pose: "limp", expr: crouch ? "grin" : "stern", blink: lidAt(t, 30 + i), headTilt: crouch ? 14 : 4 }, { face: [0, 1] });
        if (crouch) for (let k = 0; k < 3; k++) { const d = (t - W.dad + k * 0.8) % 2.4, u = q(d / 2.4, 16); out.fx.push({ key: `steam${u}|190,200,215`, cw: 300, ch: 300, draw: (p) => fxSteam(p, u, "190,200,215"), soft: true, x: x + 0.05, y: 0.62 + 0.1 * u, z: z - 0.35 + 0.15 * u, w: 0.2 + 0.3 * u, h: 0.2 + 0.25 * u, alpha: 0.55 }); }
      });
    } else {
      for (let i = 0; i < 5; i++) { // the walking team: in a line, elbows pumping, nobody runs
        const z = YARD[2] - 5 + 0.9 * (t - W.team) - i * 1.4 - (i === 4 ? 0.7 * (t - W.team) : 0), x = YARD[0] + 0.5 * Math.sin(i * 2.1);
        person(out, cam, { i: 40 + i, o: { ...KIDS(i + 1), jacket: "#2f6a9a" }, okey: "team" + i }, x, 0, z, { mode: "march", phase: ph(t + i * 0.2, 1.5), lift: 30, expr: i === 4 ? "pained" : "stern", pose: "fist" }, { face: [0, 1] });
      }
    }
  }
  // 8: lantern night: old men hang the lanterns, everyone claps
  if (id === 8) {
    for (let i = 0; i < 3; i++) {
      const x = -6.2 + (i % 2) * 0.3, z = -82.6 - i * 3.4, y = 2.15; // standing on the step ladders (world.ts)
      person(out, cam, { i: 50 + i, o: ELDER(i), okey: "eld" + i }, x, y, z, { mode: "stand", pose: "raise", expr: "smile", blink: lidAt(t, 50 + i), look: 0.4 }, { face: [1, 0] });
      const hp = onCard(cam, x, y, z, handsOf(ELDER(i), { pose: "raise" }).l[0] + 20, handsOf(ELDER(i), { pose: "raise" }).l[1]);
      out.fx.push({ key: `lan${i % 4}`, cw: 200, ch: 300, draw: (pp) => fxLantern(pp, i), x: hp[0], y: hp[1] + 0.12, z: hp[2], w: 0.36, h: 0.54, hdr: 1.4 });
      out.glows.push({ x: hp[0], y: hp[1] + 0.1, z: hp[2], w: 0.8, r: 1.6, g: 0.9, b: 0.35, a: 0.7 });
    }
    crowd(out, cam, t, -90.5, 18, W.clap, 3);
  }
  // 9: the school hallway: the boy with the brace; kids running past
  if (id === 9) {
    const [sx, , sz] = SCHOOL;
    person(out, cam, { i: 9, o: BOY, okey: "boy" }, sx - 0.1, 0, sz, { mode: "stand", pose: "pockets", expr: t >= W.slowest ? "sad" : "neutral", blink: lidAt(t, 9), look: t >= W.neverRan ? -0.5 : 0 }, { face: [0, 1] });
    for (let i = 0; i < 9; i++) {
      const dir = i % 2 ? 1 : -1, v = 4.5 + 1.5 * hh(i, 2), x = sx + (i % 3 - 1) * 1.3 + 0.3 * hh(i, 4);
      const z = sz + dir * (((t * v + hh(i, 3) * 40) % 40) - 20);
      if (Math.abs(x - sx + 0.1) < 0.5 && Math.abs(z - sz) < 0.8) continue;
      person(out, cam, { i: 60 + i, o: KIDS(i + 2), okey: "sk" + i }, x, 0, z, { mode: "march", phase: ph(t + i * 0.3, 2.6), lift: 75, expr: (["laugh", "grin", "fierce"] as Expr[])[i % 3] }, { face: [0, dir] });
    }
  }
  // 10: home: mom and grandpa at the window
  if (id === 10) {
    person(out, cam, { i: 11, o: MOM, okey: "mom" }, HOME.front - 0.8, 0, HOME.curtZ - 0.3, { mode: "stand", expr: "smile", blink: lidAt(t, 11) }, { face: [1, 0], shadow: false });
    person(out, cam, { i: 12, o: OLDMAN_HOME, okey: "gpH" }, HOME.front - 0.9, 0, HOME.curtZ + 0.45, { mode: "stand", expr: "neutral", blink: lidAt(t, 12) }, { face: [1, 0], shadow: false });
  }
  // 11: 9:55: coat, hat, out into the dark
  if (id === 11) {
    const [hx, , hz] = HALL;
    const stage1 = t < W.coat, hatOn = t >= 123.75, walk = t >= W.goesOut;
    const wp: V3 = walk ? [hx + 0.55 - 0.55 * smooth((t - W.goesOut) / 1.2), 0, hz + 4.5 + 2.2 * smooth((t - W.goesOut) / 1.6)] : [hx + 0.55, 0, hz + 4.3];
    const o = stage1 ? OLDMAN_HOME : hatOn ? OLDMAN : { ...OLDMAN, hat: "hair", hair: "#d4d1cc" };
    const fo: FrontOpts = walk ? { mode: "march", phase: ph(t, 0.6), lift: 14, expr: "neutral" } : { mode: "stand", pose: stage1 ? "reach" : hatOn ? "limp" : "pendant", expr: "neutral", blink: lidAt(t, 12), headTilt: stage1 ? -4 : 2 };
    if (t < W.goesOut + 1.75) person(out, cam, { i: 12, o, okey: stage1 ? "gpH" : hatOn ? "gp" : "gpC" }, wp[0], 0, wp[2], fo, { face: walk ? [0, 1] : stage1 ? [1, 0] : [-0.5, -0.85] });
    if (!stage1 && !hatOn) { const h = handsOf(OLDMAN, { pose: "pendant" }).r, hp = onCard(cam, wp[0], 0, wp[2], h[0], h[1]); const pp = toward(cam, hp, 0.05); out.fx.push({ key: "hat", cw: 300, ch: 200, draw: (p) => fxHat(p), x: pp[0], y: pp[1] + 0.04, z: pp[2], w: 0.34, h: 0.22, lit: 1 }); }
    if (stage1) out.fx.push({ key: "hatRack", cw: 300, ch: 200, draw: (p) => fxHat(p), x: hx + 1.25, y: 1.86, z: hz + 4.4, w: 0.32, h: 0.21, lit: 1 });
    out.glows.push({ x: hx + 2.6, y: 3.6, z: hz + 16, w: 6, r: 1.2, g: 0.8, b: 0.4, a: 0.8 }); // the streetlamp outside
    out.glows.push({ x: hx - 1.0, y: 1.2, z: hz + 1.8, w: 2.5, r: 0.8, g: 0.5, b: 0.25, a: 0.5 }); // table lamp
    fogBank(out, cam, t, 0.4, 0.4, 4, 14);
  }
  // 12: 10:10: he walks home slowly, straight to bed; the boy watches; mom worries; each night he goes out
  if (id === 12) {
    if (t < 131.0) { const o = OM12(t); person(out, cam, { i: 12, o: OLDMAN, okey: "gp" }, o[0], 0, o[2], { mode: "march", phase: ph(t, 0.55), lift: 12, expr: "sad", blink: lidAt(t, 12) }, { face: t < 129.6 ? [0, 1] : [-0.6, 0.8] }); }
    person(out, cam, { i: 9, o: BOY_PJ, okey: "boyPJ" }, HOME.front - 0.55, 3.0, HOME.winZ, { mode: "stand", expr: t >= W.nevSays ? "nervous" : "neutral", blink: lidAt(t, 9), look: t < W.nevSays ? -0.6 : 0 }, { face: [1, 0], shadow: false });
    if (t >= W.mom - 0.6) person(out, cam, { i: 11, o: MOM, okey: "mom" }, HOME.front - 0.7, 0, HOME.curtZ, { mode: "stand", expr: "sad", blink: lidAt(t, 11), pose: "clap" }, { face: [1, 0], shadow: false });
    if (t >= W.eachNight) { const o = OM_LEAVE(t); person(out, cam, { i: 12, o: OLDMAN, okey: "gp" }, o[0], 0, o[2], { mode: "march", phase: ph(t, 0.55), lift: 12, expr: "neutral" }, { face: [0, -1] }); }
  }
  // 13: lantern night: everyone claps, grandpa draws the curtains
  if (id === 13) {
    crowd(out, cam, t, -96, 20, 141.0, 11, 14);
    person(out, cam, { i: 12, o: OLDMAN_HOME, okey: "gpH" }, HOME.front - 0.75, 0, HOME.curtZ, { mode: "stand", pose: t < W.curtains + 1.6 ? "reach" : "limp", expr: "sad", blink: lidAt(t, 12) }, { face: [1, 0], shadow: false });
    person(out, cam, { i: 9, o: BOY_PJ, okey: "boyPJ" }, HOME.front - 0.55, 3.0, HOME.winZ, { mode: "stand", expr: t >= W.thought ? "stern" : "neutral", blink: lidAt(t, 9), look: 0.5 }, { face: [1, 0], shadow: false });
  }
  // 14: so I followed him; every other kid would run; I can't run
  if (id === 14) {
    const b = BOY14(t);
    person(out, cam, { i: 9, o: BOY, okey: "boy" }, b[0], 0, b[2], { mode: "stroll", phase: ph(t, 0.6), lift: t < W.other ? 18 : 24, expr: t >= W.iCant ? "sad" : "nervous", blink: lidAt(t, 9) }, { face: t < W.other ? [1, 0] : [0, -1] });
  }
  // 15: a block behind; the lights die; the moon; the knocks from the quarry
  if (id === 15) {
    const o = OM15(t), b = BOY15(t), stopped = t >= W.lightsOff;
    person(out, cam, { i: 12, o: OLDMAN, okey: "gp" }, o[0], 0, o[2], { mode: "march", phase: ph(t, 0.55), lift: 12, expr: "neutral" }, { face: [0, -1] });
    person(out, cam, { i: 9, o: BOY, okey: "boy" }, b[0], 0, b[2], stopped ? { mode: "stand", expr: t >= W.quarrySound ? "shock" : "nervous", blink: t >= W.quarrySound ? 0 : lidAt(t, 9) } : { mode: "stroll", phase: ph(t, 0.6), lift: 24, expr: "nervous", blink: lidAt(t, 9) }, { face: [0, -1] });
  }
  // 16: the last streetlight by the fence; "Eli, I'm here"; it climbs over, right in front of him
  if (id === 16) {
    person(out, cam, { i: 12, o: OLDMAN, okey: "gp" }, OM16[0], 0, OM16[2], { mode: "stand", expr: t >= W.said && t < W.climbed ? "calm" : "sad", blink: lidAt(t, 12), pose: "limp" }, { face: [0, -1] });
    if (t >= W.climbed - 0.3) {
      const c = CR16(t);
      creature(out, cam, t, c.p, [0, 1], { view: t < 185.9 ? "front" : undefined, phase: t * 0.9, lift: 0.5 + 0.5 * c.climb, headUp: 0.5, wisp: 1 });
    }
    person(out, cam, { i: 9, o: BOY, okey: "boy" }, BOY_HIDE[0], 0, BOY_HIDE[2], { mode: "stand", kneel: true, expr: "shock", blink: 0, look: -0.4 }, { face: [-0.3, -1] });
  }
  // 17: home, slowly; it crawls right behind him; the boy behind the mailbox; the smell of smoke
  if (id === 17) {
    const o = OM17(t), c = CR17(t), turning = t < W.home + 0.6;
    person(out, cam, { i: 12, o: OLDMAN, okey: "gp" }, o[0], 0, o[2], turning ? { mode: "stand", expr: "sad" } : { mode: "march", phase: ph(t, 0.55), lift: 12, expr: "sad", blink: lidAt(t, 12) }, { face: turning ? [0.7, 0.7] : [0, 1] });
    if (t >= W.home + 0.3) creature(out, cam, t, c, [0, 1], { phase: t * 0.55, headUp: 0.1, wisp: 1.2 });
    person(out, cam, { i: 9, o: BOY, okey: "boy" }, BOY_HIDE[0], 0, BOY_HIDE[2], { mode: "stand", kneel: true, expr: t >= W.smell ? "pained" : "shock", blink: t >= W.smell ? 0.5 : 0, look: -0.5 }, { face: [-1, 0.2] });
    if (t >= W.smell - 0.4) for (let i = 0; i < 4; i++) { const u = q((t * 0.3 + i / 4) % 1, 16); out.fx.push({ key: `wisp${u}|${i % 3}`, cw: 200, ch: 400, draw: (pp) => fxWisp(pp, u, i % 3), soft: true, x: MAILBOX[0] - 0.4 + i * 0.25, y: 0.9 + u * 0.8, z: MAILBOX[2] + 0.3 + 0.2 * i, w: 0.5, h: 1.0, alpha: 0.6 * (1 - u) }); }
  }
  // 18: the long black hands touch the road inches from his heels
  if (id === 18) {
    const o = OM17(t), c = CR17(t);
    person(out, cam, { i: 12, o: OLDMAN, okey: "gp" }, o[0], 0, o[2], { mode: "march", phase: ph(t, 0.55), lift: 12, expr: "sad" }, { face: [0, 1] });
    creature(out, cam, t, c, [0, 1], { phase: t * 0.55, headUp: 0.1, wisp: 0.8 });
    for (let k = 0; k < 2; k++) { const tk = 204.4 + k * 0.9; const u = ((t - tk) % 1.8 + 1.8) % 1.8; if (u < 0.4) dust(out, t, t - u, o[0] - 0.12 + k * 0.22, o[2] - 0.38, 0.35, 40 + k); }
  }
  // 19: it lifts its head close to his back and speaks with a child's voice; he never turns
  if (id === 19) {
    const o = OM17(t), c = CR17(t), hu = smooth((t - 209.96) / 1.9) * 0.88;
    person(out, cam, { i: 12, o: OLDMAN, okey: "gp" }, o[0], 0, o[2], { mode: "march", phase: ph(t, 0.55), lift: 12, expr: t >= W.chet ? "sad" : "neutral", blink: t >= W.chet && t < 218 ? 0 : lidAt(t, 12) }, { face: [0, 1] });
    creature(out, cam, t, [c[0], 0, c[2] + 0.62 * hu], [0, 1], { phase: t * 0.55, headUp: hu, lift: hu, wisp: 1 });
    if (t >= W.spoke && t < 218.4) { // its breath fogging by his ear
      for (let k = 0; k < 3; k++) { const d = (t - W.spoke + k * 0.7) % 2.1, u = q(d / 2.1, 16); out.fx.push({ key: `steam${u}|170,180,200`, cw: 300, ch: 300, draw: (p) => fxSteam(p, u, "170,180,200"), soft: true, x: o[0] + 0.05, y: 1.75 + 0.1 * u, z: o[2] - 0.35 + 0.2 * u, w: 0.22 + 0.3 * u, h: 0.2 + 0.25 * u, alpha: 0.6 }); }
    }
  }
  // 20: the door slams; the fastest kid runs; four steps; the breathing stops; grandpa walks home
  if (id === 20) {
    const o = OM17(t), c = CR20(t), p = TEEN(t), ranNow = t >= 236.3;
    person(out, cam, { i: 12, o: OLDMAN, okey: "gp" }, o[0], 0, o[2], { mode: "march", phase: ph(t, 0.55), lift: 12, expr: "sad", blink: lidAt(t, 12) }, { face: [0, 1] });
    if (t < W.caught + 0.1) person(out, cam, { i: 14, o: TEEN_O, okey: "teen" }, p[0], 0, p[2], ranNow ? { mode: "march", phase: ph(t, 2.8), lift: 90, expr: "shock", pose: "fist" } : t >= W.saw ? { mode: "stand", expr: "shock", blink: 0, pose: "spread" } : { mode: "march", phase: ph(t, 0.9), lift: 24, expr: "neutral", pose: "pockets", blink: lidAt(t, 14) }, { face: ranNow ? [0.2, 1] : [0, -1] });
    const chase = t >= W.left;
    if (t < W.caught + 0.4) creature(out, cam, t, c, chase ? [CATCH20[0] - c[0], CATCH20[2] - c[2]] : [0, 1], { phase: chase ? t * (1.2 + 1.4 * clamp01((t - W.left) / 3)) : t * 0.55, headUp: chase ? 0 : 0.1, wisp: chase ? 1.5 : 1 });
    swallow(out, t, W.caught, CATCH20, 9);
    if (t >= W.caught + 1.0) shoes(out, cam, CATCH20, 1);
    if (t >= W.slam - 0.4 && t < W.slam + 0.2) out.glows.push({ x: -7.3, y: 1.3, z: -110.5, w: 2.4 * (1 - clamp01((t - W.slam + 0.4) / 0.6)), r: 1.6, g: 1.0, b: 0.5, a: 0.8 });
    if (chase) for (const t0 of KNOCKS) if (t0 > 240) dust(out, t, t0, CR20(t0)[0] + 0.3, CR20(t0)[2] + 1.0, 0.5, Math.round(t0));
  }
  // 21: morning: the sneakers
  if (id === 21) shoes(out, cam, shoeAt(CATCH20), 1);
  // 22 + 23: breakfast; the coffee; his hand shook; Eli Cobb; the town made him
  if (id === 22 || id === 23) {
    const [kx, , kz] = KITCH;
    seat(out, cam, { i: 9, o: BOY_PJ, okey: "boyPJ" }, [kx - 1.0, 0, kz], { expr: id === 22 ? (t < W.coffee ? "nervous" : "shock") : t >= W.wasKid ? "sad" : "neutral", blink: lidAt(t, 9), look: 0.2 }, [1, 0]);
    const sad = id === 23 || t >= W.knows + 0.5;
    seat(out, cam, { i: 12, o: OLDMAN_HOME, okey: "gpH" }, [kx + 1.0, 0, kz], { expr: sad ? "sad" : "neutral", blink: lidAt(t, 12) * (id === 23 ? 1 : 1), headTilt: id === 23 && t >= W.meets ? -10 : sad ? 6 : 0, look: id === 23 && t >= W.meets ? -0.8 : 0 }, [-1, 0]);
    const down = id === 22 ? smooth((t - W.coffee) / 0.7) : 1, shake = id === 22 && t >= W.shook ? 0.006 * Math.sin(t * 61) + 0.004 * Math.sin(t * 37) : id === 23 ? 0.0015 * Math.sin(t * 47) : 0;
    const mp: V3 = [kx + 0.45 + shake, 0.86 + 0.16 * (1 - down) + shake * 0.5, kz + 0.1];
    out.fx.push({ key: "mug", cw: 260, ch: 260, k: 1.2, draw: (p) => fxMug(p), x: mp[0], y: mp[1], z: mp[2], w: 0.13, h: 0.13, lit: 1, yaw: Math.atan2(cam.pos.x - mp[0], cam.pos.z - mp[2]) });
    if (id === 22) out.fx.push({ key: "oldhand", cw: 300, ch: 200, k: 1.2, draw: (p) => fxOldHand(p), x: mp[0] + 0.1 + shake, y: mp[1] - 0.005, z: mp[2] + 0.02, w: -0.2, h: 0.13, lit: 1, yaw: Math.atan2(cam.pos.x - mp[0], cam.pos.z - mp[2]) });
    for (let k = 0; k < 3; k++) { const u = q((t * 0.25 + k / 3) % 1, 16); out.fx.push({ key: `steam${u}|240,240,240`, cw: 300, ch: 300, draw: (p) => fxSteam(p, u, "240,240,240"), soft: true, x: mp[0], y: mp[1] + 0.1 + 0.25 * u, z: mp[2], w: 0.08 + 0.12 * u, h: 0.1 + 0.15 * u, alpha: 0.5 }); }
    out.fx.push({ key: "mug", cw: 260, ch: 260, k: 1.2, draw: (p) => fxMug(p), x: kx - 0.4, y: 0.86, z: kz - 0.25, w: 0.12, h: 0.12, lit: 1, yaw: Math.atan2(cam.pos.x - kx + 0.4, cam.pos.z - kz + 0.25) });
    motes(out.pts, t, [kx + 1.5, 1.0, kz + 0.6], 1.4, 1.4, 1.0, N(60), [1.4, 1.4, 1.5], 0.3, 0.008, 501);
  }
  // 24: the boy at his window at night; the lanterns far down Mill Street
  if (id === 24) {
    person(out, cam, { i: 9, o: BOY_PJ, okey: "boyPJ" }, HOME.front - 0.55, 3.0, HOME.winZ, { mode: "stand", expr: t >= W.now ? "stern" : "sad", blink: lidAt(t, 9), look: 0.6, pose: "pockets" }, { face: [0.75, -0.66], shadow: false });
  }
  return out;
};
const stoolDraw = (p: Pen) => { // a wooden step stool in card design space (600 x 1000, floor at y 975, 0.45 m tall)
  p.poly([[190, 767], [410, 767], [400, 792], [200, 792]], "#7a5a40", 7);
  for (const x of [215, 385]) p.stroke([[x, 792], [x + (x < 300 ? -18 : 18), 972]], 16, "#5a4030");
  p.stroke([[205, 880], [395, 880]], 10, "#5a4030");
};
void FENCE_Z;
