// Cast + effects of the FUTURE short: our own original characters as lit flat cards in the 3D world (card engine from
// Death Note / Dragon), bikes + dog on wide cards, hologram panels (additive), props. stage(id, t, cam) is pure in shot + time.
import * as THREE from "three";
import { Pen, bodySide, bodyFront, Outfit, Expr, FrontOpts, fxContact, handsOf } from "./toon";
import { fxSteam } from "./giants";
import { NOINK } from "./ink";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";
import { folkCard, Extra, bust2 } from "./chars";
import { HERO, LEO, SIS, MOM, MOM_DAY, DAD, AUNT, LOST, bedHead, monster, monsterPeek, momGrinBust, nailHands, lightStreak, tears } from "./moonchars";
import { Pt, Glow, hh, motes } from "./fx3d";
import { Q } from "./quality";
import { FPS, V3, W, smooth, clamp01, SHOTS, SH, moonAt, PILLOW, WIN, DOOR, CHAIR, LIV, LWIN, HALL, HDOOR, BTABLE, LUNAR, LEO_X, LEO9 } from "./story";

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

// ---------------- MOON helpers ----------------
const blinkL = (t: number, i: number) => lidAt(t, i);
/** a free card (unlit HDR or lit) facing the camera */
const card = (out: Stage, key: string, cw: number, ch: number, draw: (p: Pen) => void, x: number, y: number, z: number, w: number, h: number, o: Partial<FxPlace> = {}) =>
  out.fx.push({ key, cw, ch, draw, x, y, z, w, h, ...o });
/** halo + lamp-post glows near the camera on night streets */
const streetGlows = (out: Stage, cam: CamInfo, id: number, t: number) => {
  for (const sx of [-92, -46, 0, 46, 92]) for (const s of [-1, 1]) for (let z = -90; z <= 90; z += 18) {
    const x = sx + s * 5.3, zz = z + 5.2 * (s < 0 ? 1 : -1), d = Math.hypot(cam.pos.x - x, cam.pos.z - zz);
    if (d < 140) out.glows.push({ x, y: 3.98, z: zz, w: 2.2, r: 1.6, g: 1.15, b: 0.55, a: 0.7 });
  }
  const mp = moonAt(id, t);
  if (mp) {
    out.glows.push({ x: mp.pos[0], y: mp.pos[1], z: mp.pos[2], w: mp.r * 4.2, r: 0.55, g: 0.68, b: 1.0, a: 0.55, order: -0.5 });
    out.glows.push({ x: mp.pos[0], y: mp.pos[1], z: mp.pos[2], w: mp.r * 2.6, r: 0.9, g: 0.92, b: 0.85, a: 0.35, order: -0.5 });
  }
};
const bed = (out: Stage, cam: CamInfo, key: string, b: Parameters<typeof bedHead>[1], scale = 0.42, dx = 0) => {
  const [x, y, z] = PILLOW;
  bust(out, cam, `bed|${key}`, (p) => bedHead(p, b), x + dx, y - 0.12, z + 0.05, scale);
};
const lampGlow = (out: Stage) => { out.glows.push({ x: 799.2, y: 0.86, z: -2.72, w: 1.1, r: 1.6, g: 1.05, b: 0.45, a: 0.8 }); out.glows.push({ x: 799.2, y: 0.9, z: -2.7, w: 3.2, r: 0.8, g: 0.5, b: 0.2, a: 0.35 }); };
const moonBeam = (out: Stage, k = 1) => { out.glows.push({ x: WIN[0], y: WIN[1], z: -2.9, w: 1.8 * k, h: 1.4 * k, r: 0.5, g: 0.62, b: 1.0, a: 0.35 }); };

// ---------------- the shots (by shot id; scene = SHOTS[id-1].scene) ----------------
export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [], pts: [], dark: [], glows: [] };
  const L2 = light2D(cam), sc = SHOTS[id - 1].scene, loc = SHOTS[id - 1].loc, night = SHOTS[id - 1].light === "night";
  if (loc === "street" && night) streetGlows(out, cam, id, t);
  // 3: the boy in bed, the small lamp glowing
  if (sc === 3) { bed(out, cam, `3|${q(blinkL(t, 1), 4)}`, { o: HERO, expr: "neutral", lid: blinkL(t, 1), look: 0.3, light: L2 }); lampGlow(out); }
  // 4: the scratched door in faint moonlight
  if (sc === 4) { out.glows.push({ x: 802.6, y: 1.6, z: 1.0, w: 2.4, r: 0.3, g: 0.4, b: 0.75, a: 0.3 }); motes(out.pts, t, [802.2, 1.0, 1.0], 0.8, 1.5, 0.8, N(40), [0.5, 0.6, 1.0], 0.35, 0.01, 3); }
  // 5: the boy before the boarded window, parents behind; Dad checks every board
  if (sc === 5) {
    side(out, cam, `boy5|${q(blinkL(t, 1), 4)}`, (p) => bodySide(p, HERO, { mode: "stand", expr: "nervous", light: L2, seed: 3, blink: blinkL(t, 1) }), LIV + 0.2, 0, -3.35, [0, -1]);
    const dadAt = smooth((t - W.dad5 + 0.2) / 1.0), dx = LIV - 0.1 - 0.5 * dadAt, dz = -2.2 - 1.4 * dadAt;
    fp(out, cam, "dad5", DAD, dx, 0, dz, { mode: dadAt > 0 && dadAt < 1 ? "stroll" : "stand", phase: ph(t, 1.0), expr: "stern", pose: t > W.check5 ? "raise" : "limp", blink: blinkL(t, 3), facing: 1 }, {}, { face: [0.3, -1], seed: 2, turn: true });
    fp(out, cam, "mom5", MOM_DAY, LIV - 0.7, 0, -2.6, { mode: "stand", expr: t < W.dad5 ? "smile_closed" : "calm", pose: "limp", blink: blinkL(t, 5), facing: 1 }, {}, { face: [1, -0.3], seed: 5 });
    out.glows.push({ x: LIV - 2.6, y: 1.62, z: -3.4, w: 1.4, r: 1.6, g: 1.05, b: 0.45, a: 0.7 });
  }
  // 9: Leo runs across his front yard at sunset
  if (sc === 9) {
    const z = LEO9(t);
    side(out, cam, `leo9|${ph(t, 1.6)}`, (p) => bodySide(p, LEO, { mode: "march", phase: ph(t, 1.6), stride: 1.0, expr: "grin", light: L2, seed: 3 }), 10.2, 0, z, [0, 1]);
  }
  // 11: two boys on the sidewalk by day, talking
  if (sc === 11) {
    const talk = Math.floor(t * 5) % 2 === 0;
    fp(out, cam, "hero11", HERO, -4.9, 0.14, -1.0, { mode: "stand", expr: t > W.sad11 ? "worried" : "neutral", pose: "limp", blink: blinkL(t, 1), facing: 1 }, {}, { face: [0.3, 1], seed: 3 });
    fp(out, cam, "leo11", LEO, -4.7, 0.14, 0.4, { mode: "stand", expr: t > W.sad11 ? "sad" : talk ? "grin" : "smile", pose: t > W.said11 ? "offer" : "pockets", blink: blinkL(t, 2), facing: -1 }, {}, { face: [-0.3, -1], seed: 4, mirror: true });
  }
  // 10b (shot 12): Leo's house at night, boards on the lawn; his mother crying on the porch
  if (sc === 10 && id !== SH(10)) {
    fp(out, cam, "aunt10", AUNT, LEO_X - 0.75, 0.3, -0.9, { mode: "sit", expr: "sad", pose: "clap", blink: 0.6, headTilt: 10 }, {}, { face: [-1, 0], shadow: false, seed: 5 });
    out.glows.push({ x: LEO_X - 0.1, y: 2.5, z: 0.9, w: 1.2, r: 1.8, g: 1.3, b: 0.6, a: 0.8 }); // porch lamp
    if (t > W.porch10b) card(out, "tears", 120, 70, tears, LEO_X - 1.05, 1.16, -0.75, 0.12, 0.07, { lit: 1.2 });
  }
  // 12 (shot 13): Leo's mum laughing in the bakery
  if (sc === 12) {
    fp(out, cam, "aunt12", AUNT, BTABLE[0], 0.3, BTABLE[2] - 0.85, { mode: "sit", expr: Math.floor(t * 4) % 2 ? "laugh" : "relief_open", pose: "clapOpen", blink: 0, headTilt: -6 + 4 * Math.sin(t * 6) }, {}, { face: [0, 1], shadow: false, seed: 5 });
    for (const x of [-1.6, 0.4, 2.2]) out.glows.push({ x, y: 2.08, z: 800.2, w: 1.0, r: 1.6, g: 1.15, b: 0.55, a: 0.7 });
  }
  // 15 (shot 16): the sister looks toward the window, the boy in bed
  if (sc === 15) {
    fp(out, cam, "sis15", SIS, 800.4, 0, -1.4, { mode: "stand", expr: "worried", pose: "limp", blink: blinkL(t, 6) }, {}, { face: [-0.2, -1], seed: 5 });
    bed(out, cam, `15|${q(blinkL(t, 1), 4)}`, { o: HERO, expr: "worried", lid: blinkL(t, 1), look: 0.6, light: L2, facing: 1 });
    moonBeam(out);
  }
  // 16 (shot 17): the boy asleep, the father asleep in the chair
  if (sc === 16) {
    bed(out, cam, "16", { o: HERO, expr: "calm", lid: 1, light: L2 });
    fp(out, cam, "dad16", DAD, CHAIR[0], 0.32, CHAIR[2] + 0.05, { mode: "sit", expr: "calm", pose: "limp", blink: 1, headTilt: 16 + 2 * Math.sin(t * 0.8) }, {}, { face: [0, 1], shadow: false, seed: 2 });
    moonBeam(out, 0.8);
  }
  // 17 (shot 18): the worried face, the scratches on the door
  if (sc === 17) {
    bust(out, cam, `boy17|${q(blinkL(t, 1), 4)}`, (p) => bust2(p, { o: HERO, expr: t > W.dog17 ? "nervous" : "worried", lid: blinkL(t, 1), look: 0.8, facing: 1, light: L2 }), 801.585, 0.98, -0.284, 0.22);
    out.glows.push({ x: 802.8, y: 1.6, z: 1.0, w: 2.0, r: 0.3, g: 0.4, b: 0.75, a: 0.25 });
  }
  // 19 (shot 20): Mum in her nightgown hammers the boards on, then kisses him goodnight
  if (sc === 19) {
    const toBed = smooth((t - (W.kiss19 - 0.9)) / 0.9), x = 799.85 - 0.55 * toBed, z = -2.45 + 0.3 * toBed;
    const nails = [W.nail19, W.nail19b, W.nail19c], hk = nails.reduce((a, n) => Math.max(a, clamp01(1 - Math.abs(t - n - 0.15) / 0.18)), 0);
    fp(out, cam, "mom19", MOM, x, 0, z, { mode: toBed > 0.02 && toBed < 0.98 ? "stroll" : "stand", phase: ph(t, 1.0), expr: t > W.night19 ? "smile" : "calm", prop: toBed < 0.05 ? ["hammer", q(hk, 6)] : null, pose: toBed < 0.05 ? undefined : "limp", blink: blinkL(t, 5), facing: -1 }, {}, { face: [-1, -0.3], seed: 5, mirror: true });
    if (toBed < 0.05) card(out, `hammer|${q(hk, 6)}`, 200, 200, hammerCard, x + 0.22, 1.55 + 0.22 * (1 - hk), z + 0.08, 0.3, 0.3, { lit: 1.0, rot: -0.9 + 1.2 * hk });
    bed(out, cam, `19|${q(blinkL(t, 1), 4)}`, { o: HERO, expr: "worried", lid: blinkL(t, 1), look: 0.8, light: L2, facing: 1 });
    lampGlow(out);
  }
  // 20 (shot 21): Mum's far-too-wide grin
  if (sc === 20) {
    const wide = smooth((t - W.wide20) / 1.4);
    bust(out, cam, `mom20|${q(wide, 10)}|${q(blinkL(t, 5), 4)}`, (p) => momGrinBust(p, blinkL(t, 5), L2, wide), 799.25, 1.0, -2.05, 0.5);
  }
  // 21 (shot 22): the dark hallway, the grin peeking round the corner
  if (sc === 21) {
    const a = smooth((t - (W.hall21 + 0.4)) / 1.2) * (1 - smooth((t - (W.hum21 + 2.5)) / 0.8));
    if (a > 0.01) bust(out, cam, `peek|${q(t, 6)}`, (p) => monsterPeek(p, q(t, 6), L2), HALL + 0.45 + 0.3 * (1 - a), 0.35, -5.4, 0.8);
    out.glows.push({ x: HALL + 0.1, y: 1.5, z: -6.8, w: 1.8, r: 0.4, g: 0.5, b: 0.95, a: 0.5 });
  }
  // 22 (shot 23): the child's door, a line of warm light under it; a shadow slides along the floor
  if (sc === 22) {
    out.glows.push({ x: HALL, y: 0.05, z: 5.85, w: 1.6, h: 0.35, r: 1.6, g: 1.2, b: 0.6, a: 0.7 });
    out.glows.push({ x: HALL, y: 1.0, z: 5.5, w: 2.2, h: 2.6, r: 0.25, g: 0.32, b: 0.6, a: 0.25 });
    const sx = HALL - 1.2 + 1.1 * smooth((t - W.sniff22) / 2.5);
    out.fx.push({ key: "blob|shadow", cw: 128, ch: 128, draw: (p) => fxContact(p, "#000000"), x: sx, y: 0.012, z: 5.2, w: 1.4, h: 0.8, flat: true });
  }
  // 23 (shot 24): the hands pull a nail with a screwdriver, silver light through the crack, on the floor
  if (sc === 23) {
    const k = smooth((t - W.pull23) / 1.0);
    card(out, `nail|${q(k, 10)}`, 300, 300, (p) => nailHands(p, k), 800.42, 0.97, -2.85, 0.34, 0.34, { lit: 1.0 });
    const la = smooth((t - (W.light23 - 0.3)) / 0.6);
    if (la > 0.01) {
      out.fx.push({ key: "streak", cw: 512, ch: 64, draw: lightStreak, x: 800.55, y: 0.012, z: -2.2, w: 1.3, h: 1.6 * la, flat: true, rot: 0.1, soft: true, add: true, hdr: 1.6, alpha: la });
      out.glows.push({ x: WIN[0], y: 0.98, z: -2.9, w: 1.4, h: 0.25, r: 0.7, g: 0.8, b: 1.2, a: 0.8 * la });
    }
  }
  // 24 (shot 25): over the shoulder: the boy kneels, the giant eye in the crack looks past him
  if (sc === 24) {
    fp(out, cam, "boy24", HERO, 801.2, 0, -2.48, { mode: "stand", kneel: true, expr: "scared", pose: "limp" }, {}, { face: [-0.1, -1], seed: 3 });
    out.glows.push({ x: WIN[0], y: 0.98, z: -2.9, w: 1.4, h: 0.3, r: 1.0, g: 0.85, b: 0.4, a: 0.7 });
    out.fx.push({ key: "streak", cw: 512, ch: 64, draw: lightStreak, x: 800.55, y: 0.012, z: -2.2, w: 1.3, h: 1.6, flat: true, rot: 0.1, soft: true, add: true, hdr: 1.4 });
  }
  // 25 (shot 26): from the bed: the door creaks open, the tall thin figure in the doorway, moonlight across it
  if (sc === 25) {
    const a = smooth((t - (W.creak25 + 0.4)) / 0.8);
    if (a > 0.01) fp2(out, cam, `mon25|${q(t, 4)}`, (p) => monster(p, { mode: "stand", t: q(t, 4), light: L2 }), 802.88, 0, DOOR[2], 1.0);
    out.glows.push({ x: 803.2, y: 1.2, z: DOOR[2], w: 1.0, h: 2.0, r: 0.3, g: 0.4, b: 0.8, a: 0.12 * a });
  }
  // 26 (shot 27): the monster in the bedroom: arms dragging on the floor, the jaw hanging to its chest
  if (sc === 26) {
    const step = smooth((t - W.gown26) / 6), x = 802.35 - 0.9 * step, z = 1.35 - 0.75 * step;
    fp2(out, cam, `mon26|${q(t, 4)}`, (p) => monster(p, { mode: t > W.jaw26 - 0.2 ? "drag" : "stand", t: q(t, 4), light: L2 }), x, 0, z, 1.12);
    moonBeam(out, 1.3);
  }
  // 27 (shot 28): the white light bursts in; the thing screams and flees; the boards fly; the light lifts the boy
  if (sc === 27) {
    const br = smooth((t - W.hit27) / 0.6), flee = smooth((t - (W.scream27 + 0.3)) / 0.9);
    if (flee < 0.98) fp2(out, cam, `mon27|${q(t, 4)}`, (p) => monster(p, { mode: "recoil", t: q(t, 4), light: L2 }), 801.0 + 1.7 * flee, 0, -0.4 + 1.5 * flee, 1.05);
    const lift = smooth((t - W.lift27) / 2.8);
    if (t < W.lift27) bed(out, cam, `27|${t > W.board27 ? 1 : 0}`, { o: HERO, expr: t > W.board27 ? "shock" : "scared", lid: 0, look: 0.5, light: L2, facing: 1 });
    else fp(out, cam, "boy27", HERO, 798.3 + 1.6 * lift, 0.45 + 1.0 * lift, -2.4 - 0.3 * lift, { mode: "stand", expr: "shock", pose: "spread", blink: 0 }, {}, { face: [0, 1], shadow: false, seed: 3 });
    const k = 0.6 + 1.2 * br;
    out.glows.push({ x: WIN[0], y: WIN[1], z: -2.85, w: 3.0 * k, h: 2.6 * k, r: 0.8, g: 0.85, b: 1.0, a: 0.3 * br + 0.12 });
    out.glows.push({ x: WIN[0], y: WIN[1], z: -2.8, w: 1.3 * k, r: 1.2, g: 1.2, b: 1.4, a: 0.4 * br });
    motes(out.pts, t, [800.4, 1.2, -1.5], 1.8, 1.8, 1.4, N(120), [1.6, 1.7, 2.2], 0.6 * br, 0.012, 9);
  }
  // 28: (aerial) a few warm cracks of light behind the boards
  if (sc === 28) { for (let i = 0; i < 24; i++) { const sx = [-92, -46, 0, 46, 92][i % 5], s = i % 2 ? 1 : -1, z = -84 + 14 * ((i * 7) % 13); out.glows.push({ x: sx + s * 13.1, y: 4.5, z, w: 1.2, r: 1.4, g: 1.0, b: 0.5, a: 0.5 }); } }
  // 30 (shot 31): the thing crawls down the hallway toward a child's door
  if (sc === 30) {
    const z = -2.2 + 0.85 * (t - W.see30);
    fp2(out, cam, `mon30|${q(t, 8)}`, (p) => monster(p, { mode: "crawl", t: q(t, 8), light: L2 }), HALL, 0, z, 0.78);
    out.glows.push({ x: HALL, y: 0.05, z: 5.85, w: 1.6, h: 0.35, r: 1.6, g: 1.2, b: 0.6, a: 0.7 });
  }
  // 31 (shot 32): Leo waves on the moon's surface, the lost children behind, stars and the Earth
  if (sc === 31) {
    const [X, , Z] = LUNAR, wv = 0.5 + 0.5 * Math.sin(t * 7);
    fp(out, cam, "leo31", LEO, X, 0, Z, { mode: "stand", expr: "grin", wave: t > W.wave31 - 0.3 ? q(wv, 8) : undefined, blink: blinkL(t, 2), facing: 0 }, {}, { face: [0, 1], seed: 4 });
    for (let i = 0; i < 7; i++) {
      const x = X + (i - 3) * 0.95 + (i % 2) * 0.3, z = Z - 1.6 - (i % 3) * 0.9, wave = i % 3 === 1 ? q(0.5 + 0.5 * Math.sin(t * 6 + i), 8) : undefined;
      fp(out, cam, "lost" + i, LOST(i + 2), x, 0, z, { mode: "stand", expr: i % 2 ? "smile" : "grin", wave: t > W.kids31 - 0.3 ? wave : undefined, blink: blinkL(t, 10 + i), facing: 0 }, {}, { face: [0, 1], seed: (i % 5) + 1 });
    }
    out.glows.push({ x: X + 30, y: 60, z: Z - 160, w: 50, r: 0.35, g: 0.6, b: 1.2, a: 0.7 });
    out.fx.push({ key: "earth", cw: 256, ch: 256, draw: earthDisc, x: X + 30, y: 60, z: Z - 160, w: 24, h: 24, hdr: 1.3 });
  }
  // 32 (shot 33): the house at night, one window still boarded, glowing faintly
  if (sc === 32) out.glows.push({ x: -12.9, y: 4.55, z: -10 / 3, w: 2.2, r: 1.5, g: 1.05, b: 0.5, a: 0.5 + 0.1 * Math.sin(t * 2) });
  return out;
};
/** the night thing: a tall card (scale) facing the camera */
const fp2 = (out: Stage, cam: CamInfo, key: string, draw: (p: Pen) => void, x: number, y: number, z: number, scale: number) => {
  const [w, h, k] = tierFor(cam, x, y + 1, z, scale);
  out.places.push({ key: `M|${key}|${q(light2D(cam), 8)}`, x, y, z, scale, draw, size: [w, h, k] });
  contact(out, x, y, z, scale);
};
const hammerCard = (p: Pen) => { p.band([[100, 190], [100, 60]], "#8a5a34", 18, 5, "round"); p.poly([[50, 20], [170, 20], [170, 62], [50, 62]], "#8a9098", 6); p.ell(100, 150, 22, 20, "#f3cfae", 5); };
const earthDisc = (p: Pen) => {
  const g = p.g; g.fillStyle = "#3a7ad8"; g.beginPath(); g.arc(128, 128, 118, 0, 7); g.fill();
  g.fillStyle = "#4aa85a"; for (const [x, y, rx, ry] of [[90, 90, 40, 26], [160, 150, 34, 44], [70, 170, 22, 16]]) { g.beginPath(); g.ellipse(x, y, rx, ry, 0.4, 0, 7); g.fill(); }
  g.fillStyle = "rgba(255,255,255,0.75)"; for (const [x, y, rx] of [[120, 60, 40], [180, 110, 26], [60, 130, 30]]) { g.beginPath(); g.ellipse(x, y, rx, 8, 0.2, 0, 7); g.fill(); }
  g.strokeStyle = "#241726"; g.lineWidth = 8; g.beginPath(); g.arc(128, 128, 118, 0, 7); g.stroke();
};
void bodyFront; void folkCard; void HDOOR; void LWIN; void SIS; void MOM; void steam; void smoke; void toward; void onCard; void person;
