// Cast staging for JonSnowSheet: the northern swordsman (chars.ts northman) as a lit flat card, the white wolf on a
// wide card, glows (red wolf eyes), frosty breath puffs. Same card engine as deathnote/cast.ts (Pool, Actor, Fx,
// tierFor), plus two extra canvas tiers (3.0, 4.0) so a face close-up stays crisp. stage(id, t, cam) is pure.
import * as THREE from "three";
import { Pen, fxContact } from "./toon";
import { fxSteam } from "./giants";
import { NOINK } from "./ink";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";
import { northman, whiteWolf, northMouth, wolfEye, type NorthOpts, type WolfOpts } from "./chars";
import { Pt, Glow, hh } from "./fx3d";
import { Q } from "./quality";
import { FPS, V3, JON, WOLF_AT } from "./story";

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
  req(key: string, w: number, h: number, k: number, draw: (p: Pen) => void) { const r: Req = { key: `${w}x${h}|${key}`, w, h, k, draw }; this.reqs.push(r); return r; }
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
    if (this.free.length > 40) this.free.splice(0, this.free.length - 40);
  }
}

// ---------------- sprite meshes ----------------
const blank = (() => { const c = document.createElement("canvas"); c.width = c.height = 2; return new THREE.CanvasTexture(c); })();
export const SU = 0.00216; // metres per design unit: 1000 units = 2.16 m
const BODY = (() => { const g = new THREE.PlaneGeometry(600 * SU, 1000 * SU); g.translate(0, (975 - 500) * SU, 0); return g; })();
/** wide card (animals): 1000 x 800 design, 2.5 x 2.0 m, paws at the bottom */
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
    } else { this.mat.map = t; this.soft.map = t; this.mesh.renderOrder = this.mesh.material === this.soft ? 3 : 0; }
  }
}

// ---------------- placements ----------------
export type Place = { key: string; draw: (p: Pen) => void; x: number; y: number; z: number;
  scale?: number; mirror?: boolean; yaw?: number; roll?: number; pitch?: number; size?: [number, number, number]; shadow?: boolean; wide?: boolean };
export type FxPlace = { key: string; cw: number; ch: number; k?: number; draw: (p: Pen) => void; x: number; y: number; z: number; w: number; h: number;
  flat?: boolean; rot?: number; soft?: boolean; lit?: number; hdr?: number; yaw?: number; alpha?: number; add?: boolean };
export type CamInfo = { pos: THREE.Vector3; right: THREE.Vector3; up: THREE.Vector3; fov: number; sun: THREE.Vector3; renderH: number };
export type Stage = { places: Place[]; fx: FxPlace[]; pts: Pt[]; dark: Pt[]; glows: Glow[] };

const q = (v: number, n = 120) => Math.round(v * n) / n;
const tmp = new THREE.Vector3();
const KS = [0.12, 0.2, 0.32, 0.5, 0.75, 1.1, 1.5, 2.0, 3.0, 4.0];
/** canvas tier for a card of height `hM` metres drawn at `base` design units tall */
const tierFor = (cam: CamInfo, x: number, y: number, z: number, hM: number, base: number): number => {
  const d = Math.max(0.3, cam.pos.distanceTo(tmp.set(x, y, z)));
  const px = hM / (2 * d * Math.tan((cam.fov * Math.PI) / 360)) * cam.renderH;
  const want = (px * 1.25) / base;
  const ks = KS.filter((v) => v <= Q().maxCardTier + 1e-6);
  return ks.find((v) => v >= want) ?? ks[ks.length - 1];
};
/** 2D canvas angle the light comes from, snapped to 45 deg */
const light2D = (cam: CamInfo) => { const sx = cam.sun.dot(cam.right), sy = -cam.sun.y; return Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) * (Math.PI / 4); };
const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v) : v));
const contact = (out: Stage, x: number, y: number, z: number, w = 0.7, h = 0.45) =>
  out.fx.push({ key: "blob|contact", cw: 128, ch: 128, draw: (p) => fxContact(p, "#7c86a8"), x, y: y + 0.025, z, w, h, flat: true });
/** world position of a design point on a camera-facing card at (x, y, z); `cw`/`ch` = card size in design units and metres */
const onCard = (cam: CamInfo, at: V3, dx: number, dy: number, o: { cw?: number; wM?: number; ch?: number; hM?: number; foot?: number; mirror?: boolean } = {}): V3 => {
  const cw = o.cw ?? 600, ch = o.ch ?? 1000, wM = o.wM ?? 600 * SU, hM = o.hM ?? 1000 * SU, foot = o.foot ?? 975;
  const yaw = Math.atan2(cam.pos.x - at[0], cam.pos.z - at[2]), rx = Math.cos(yaw), rz = -Math.sin(yaw);
  const ox = ((dx - cw / 2) / cw) * wM * (o.mirror ? -1 : 1), oy = ((foot - dy) / ch) * hM;
  return [at[0] + rx * ox, at[1] + oy, at[2] + rz * ox];
};
const toward = (cam: CamInfo, p: V3, d: number): V3 => { tmp.set(cam.pos.x - p[0], cam.pos.y - p[1], cam.pos.z - p[2]).normalize(); return [p[0] + tmp.x * d, p[1] + tmp.y * d, p[2] + tmp.z * d]; };

/** the swordsman card; side view faces screen-right unless `left` */
export const swordsman = (out: Stage, cam: CamInfo, at: V3, o: NorthOpts, left = false) => {
  const f2: NorthOpts = { ...o, light: light2D(cam) };
  if (left && f2.light !== undefined) f2.light = Math.PI - f2.light; // the mirrored card is lit from the other side
  const k = tierFor(cam, at[0], at[1] + 1, at[2], 2.16, 1000);
  out.places.push({ key: `N|${fkey(f2)}`, x: at[0], y: at[1], z: at[2], mirror: left, draw: (p) => northman(p, f2), size: [Math.round(600 * k), Math.round(1000 * k), k] });
  contact(out, at[0], at[1], at[2], 0.95, 0.55);
  return f2;
};
/** the white wolf (profile card), red eye glow; faces screen-left when `left` */
export const wolf = (out: Stage, cam: CamInfo, at: V3, o: WolfOpts, left: boolean) => {
  const f2: WolfOpts = { ...o, light: left ? Math.PI - light2D(cam) : light2D(cam) };
  const k = tierFor(cam, at[0], at[1] + 0.8, at[2], 2.0, 800);
  out.places.push({ key: `W|${fkey(f2)}`, x: at[0], y: at[1], z: at[2], mirror: left, wide: true, draw: (p) => whiteWolf(p, f2), size: [Math.round(1000 * k), Math.round(800 * k), k] });
  contact(out, at[0], at[1], at[2], 1.9, 0.6);
  const e = toward(cam, onCard(cam, at, wolfEye(o.pose)[0], wolfEye(o.pose)[1], { cw: 1000, ch: 800, wM: 2.5, hM: 2.0, foot: 790, mirror: left }), 0.04);
  out.glows.push({ x: e[0], y: e[1], z: e[2], w: 0.16, r: 2.2, g: 0.15, b: 0.12, a: 0.85 });
  out.glows.push({ x: e[0], y: e[1], z: e[2], w: 0.05, r: 3.0, g: 0.9, b: 0.7, a: 0.9 });
};
/** frosty breath: soft puffs drifting from the mouth (design point on the card) */
const breath = (out: Stage, cam: CamInfo, t: number, at: V3, mouth: [number, number], dir: number, s = 0.22, mirror = false) => {
  const m = toward(cam, onCard(cam, at, mouth[0], mouth[1], { mirror }), 0.05);
  for (let i = 0; i < 3; i++) {
    const u = ((t * 0.45 + i / 3) % 1), key = `steam${q(u, 20)}|232,238,252`;
    out.fx.push({ key, cw: 300, ch: 300, draw: (p) => fxSteam(p, q(u, 20), "232,238,252"), soft: true, lit: 1.1, alpha: 0.55 * (1 - u),
      x: m[0] + cam.right.x * dir * (0.3 + 0.35 * u), y: m[1] - 0.02 + 0.08 * u, z: m[2] + cam.right.z * dir * (0.3 + 0.35 * u), w: s * (0.5 + 1.1 * u), h: s * (0.45 + 0.9 * u) });
  }
};

// ---------------- the shots ----------------
export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [], pts: [], dark: [], glows: [] };
  const wave = 0.18 * Math.sin(t * 1.3);
  if (id === 1) { // hero: front, hand on the hilt, the wolf at his side facing the same way
    swordsman(out, cam, JON, { view: "front", facing: 0, expr: "stern", hand: "hilt", wave: 0.35 + wave });
    wolf(out, cam, WOLF_AT[1], { pose: "sit", lift: 6 }, false);
    breath(out, cam, t + 0.3, JON, northMouth("front", 0), -1, 0.16);
  }
  if (id === 2) swordsman(out, cam, JON, { view: "front", facing: -1, expr: "stern", hand: "hilt", wave: 0.2 + wave });
  if (id === 3) swordsman(out, cam, JON, { view: "side", expr: "stern", hand: "hilt", wave: 0.3 + wave });
  if (id === 4) { swordsman(out, cam, JON, { view: "back", wave: 0.3 + wave }); wolf(out, cam, WOLF_AT[4], { pose: "sit", lift: 10 }, true); }
  if (id === 5) { swordsman(out, cam, JON, { view: "front", facing: 0, expr: "stern", hand: "hilt", wave: 0.2 }); breath(out, cam, t + 0.5, JON, northMouth("front", 0), -1, 0.13); }
  void hh; void FPS;
  return out;
};
