// Cast of the wall short: our own original characters as lit flat cards in the 3D world (template engine).
import * as THREE from "three";
import { Pen, bodyFront, townsfolk, KID, Outfit, Expr, FrontOpts, fxBurst, fxPuff, fxContact } from "./toon";
import { NOINK } from "./ink";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";
import { FPS, V3, SHOTS, MARKET, YARD, STREET, BREACH, WALL_H, KICK_T, PLUG_T, HERO12, smooth, clamp01, WALL_T } from "./story";
import { giant, GiantOpts, fxHand, fxBlock, fxSteam, fxBolt, fxFlame, fxTear, fxFist, fxBird, GIANT_SKINS } from "./giants";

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
  }
}

// ---------------- sprite meshes ----------------
const blank = (() => { const c = document.createElement("canvas"); c.width = c.height = 2; return new THREE.CanvasTexture(c); })();
export const SU = 0.00216; // metres per design unit: 1000 units = 2.16 m
export const SU_SWING = 2.3 / 1830; // swing canvas: rope of 1830 units = 2.3 m
const BODY = (() => { const g = new THREE.PlaneGeometry(600 * SU, 1000 * SU); g.translate(0, (975 - 500) * SU, 0); return g; })();
const CARD = new THREE.PlaneGeometry(1, 1);
/** world roots that hold actors (to find the scene's sun when world.ts does not pass it) */
const ROOTS = new Set<THREE.Object3D>();

/** lit flat character: cardShade() material, receives shadows (dims to the bright floor only), casts its silhouette
 *  when world.ts says so (golden). Drawn after the contact blobs (renderOrder 1). */
export class Actor {
  mesh: THREE.Mesh; mat: THREE.MeshLambertMaterial; dmat: THREE.MeshDepthMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D, geo: THREE.BufferGeometry = BODY) {
    this.mat = cardShade(new THREE.MeshLambertMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide }));
    this.mat.alphaToCoverage = false; // A2C + MSAA left 1 px sky-depth seams on blurred far cards (POST)
    this.dmat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.customDepthMaterial = this.dmat;
    // rim width is in output pixels: tell the card shader the render height (1920 = 1080 x 1920 frame)
    this.mesh.onBeforeRender = (r) => { const rt = r.getRenderTarget(); CARD_K.uPx.value = (rt ? rt.height : r.domElement.height) / 1920; };
    this.mesh.castShadow = false; this.mesh.receiveShadow = true; this.mesh.visible = false;
    this.mesh.rotation.order = "YXZ"; this.mesh.renderOrder = 1; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
    ROOTS.add(parent);
  }
  bind() { const t = this.r?.tex; if (t) { this.mat.map = t; this.dmat.map = t; } }
}
/** unlit effect card: hard cut-out (ink drawings), soft see-through (dust, mist) or a multiply ground blob */
export class Fx {
  mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; soft: THREE.MeshBasicMaterial; blob: THREE.MeshBasicMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D) {
    this.mat = new THREE.MeshBasicMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mat.alphaToCoverage = false; // A2C + MSAA left 1 px sky-depth seams on blurred far cards (POST)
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
      // no mipmaps: at grazing views the mip chain averages the blob with its white surround and it fades out
      if (t.generateMipmaps) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; }
      this.blob.map = t; this.mesh.material = this.blob; this.mesh.renderOrder = 0.5;
    }
    else { this.mat.map = t; this.soft.map = t; this.mesh.renderOrder = 0; }
  }
}

// ---------------- placements ----------------
export type Place = {
  key: string; draw: (p: Pen) => void; x: number; y: number; z: number;
  scale?: number; mirror?: boolean; yaw?: number; roll?: number; size?: [number, number, number]; shadow?: boolean;
};
export type FxPlace = { key: string; cw: number; ch: number; draw: (p: Pen) => void; x: number; y: number; z: number; w: number; h: number; flat?: boolean; rot?: number; soft?: boolean };
export type CamInfo = { pos: THREE.Vector3; right: THREE.Vector3; fov: number; sun: THREE.Vector3 };
export type Stage = { places: Place[]; fx: FxPlace[]; ropes: [V3, V3][]; boulder?: V3; hole: "intact" | "open" | "plugged" };

const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const q = (v: number, n = 120) => Math.round(v * n) / n;
const tmp = new THREE.Vector3();
/** render buffer height (the final is rendered at 540 x 960 and upscaled; see NOTES.md) */
export const RENDER_H = 1280;
/** canvas size by on-screen size: k = design-to-canvas scale, quantised so canvases are shared */
const KS = [0.12, 0.2, 0.32, 0.5, 0.75, 1.1];
const tierFor = (cam: CamInfo, x: number, y: number, z: number, scale: number): [number, number, number] => {
  const d = Math.max(0.5, cam.pos.distanceTo(tmp.set(x, y, z)));
  const px = (2.16 * scale) / (2 * d * Math.tan((cam.fov * Math.PI) / 360)) * RENDER_H;
  const want = (px * 1.25) / 1000;
  const k = KS.find((v) => v >= want) ?? KS[KS.length - 1];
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
    s += Math.round(15 + 54 * hh(i * 31 + n, 13));
  }
  return 0;
};
const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v) : v));

// ---- our cast (original designs) ----
export const HERO_KID: Outfit = { jacket: "#3f6fb5", pants: "#4a3a2e", boots: "#5a3b2a", hat: "hair", hair: "#2a2131", build: "kid" };
export const MOTHER: Outfit = { jacket: "#8c3b4a", pants: "#3b3f52", boots: "#4a3426", hat: "bonnet", dress: "#d9a441", skin: "#f5c9a0" };
const CADET = (hair: string, skin?: string): Outfit => ({ jacket: "#5d6b4a", pants: "#e3d6b8", boots: "#3a2a22", belt: "#d9c9a0", buttons: "#d9dde0", hat: "hair", hair, skin });
export const HERO_CADET = CADET("#2a2131");
export const FRIEND_GIRL = CADET("#7a3020", "#f5c9a0");
export const FRIEND_BOY = CADET("#c8642c", "#ffe2c2");
const GUARD = (v: number): Outfit => ({ jacket: "#7a2f36", pants: "#3b3f52", boots: "#2a201a", belt: "#e9e2cf", buttons: "#e8c45a", hat: "cap", cap: "#3a3d47", rifle: true,
  skin: ["#ffe2c2", "#f5c9a0", "#ecd0b6", "#c99067"][v % 4], moustache: v % 3 === 1 ? "#4a3426" : undefined });
const FOLK = [0, 1, 2, 3, 4, 5].map((v) => townsfolk(v));

type Who = { i: number; o: Outfit; okey: string };
const person = (out: Stage, cam: CamInfo, who: Who, x: number, y: number, z: number, fo: FrontOpts, scale = 1, shadow = true) => {
  const [w, h, k] = tierFor(cam, x, y + 1, z, scale);
  const f2: FrontOpts = { ...fo, light: light2D(cam), seed: ((who.i * 5 + 3) % 7) + 1 };
  out.places.push({ key: `F|${who.okey}|${fkey(f2)}`, x, y, z, scale, draw: (p) => bodyFront(p, who.o, f2), size: [w, h, k] });
  if (shadow) contact(out, x, y, z, scale);
};
const giantAt = (out: Stage, cam: CamInfo, i: number, x: number, y: number, z: number, scale: number, go: GiantOpts) => {
  const [w, h, k] = tierFor(cam, x, y + scale, z, scale);
  const g2: GiantOpts = { ...go, light: light2D(cam), seed: go.seed ?? i };
  out.places.push({ key: `G|${fkey(g2)}`, x, y, z, scale, draw: (p) => giant(p, g2), size: [w, h, k], shadow: true });
  if (y < 0.5) contact(out, x, 0, z, scale * 1.4);
};
const contact = (out: Stage, x: number, y: number, z: number, sc = 1) =>
  out.fx.push({ key: "blob|contact", cw: 128, ch: 128, draw: (p) => fxContact(p, "#6a6488"), x, y: y + 0.02 + 0.002 * sc, z, w: 0.6 * sc, h: 0.42 * sc, flat: true });
const steam = (out: Stage, t: number, x: number, y: number, z: number, s: number, n = 5, seed = 0, col = "238,236,240") => {
  for (let i = 0; i < n; i++) {
    const u = ((t * 0.5 + hh(i, seed + 1)) % 1);
    out.fx.push({ key: `steam${q(u, 20)}|${col}`, cw: 300, ch: 300, draw: (p) => fxSteam(p, q(u, 20), col), soft: true,
      x: x + (hh(i, seed + 2) - 0.5) * s * 1.2, y: y + u * s * 0.8, z: z + (hh(i, seed + 3) - 0.5) * s * 0.4, w: s * (0.6 + u), h: s * (0.6 + u) });
  }
};
const flames = (out: Stage, t: number, pts: V3[], s = 2.4) => pts.forEach(([x, y, z], i) => {
  const u = q((t * 2.2 + hh(i, 4)) % 1, 8);
  out.fx.push({ key: `flame${u}`, cw: 200, ch: 300, draw: (p) => fxFlame(p, u), x, y: y + s * 0.7, z, w: s, h: s * 1.5 });
});
const blocks = (out: Stage, t: number, t0: number, o: V3, dir: V3, n: number, spread: number, seed = 0, size = 2.2) => {
  const ts = t - t0;
  if (ts < 0 || ts > 2.2) return;
  for (let i = 0; i < n; i++) {
    const v = 14 + 16 * hh(i, seed), ax = (hh(i, seed + 1) - 0.5) * spread, ay = 6 + 10 * hh(i, seed + 2);
    const x = o[0] + (dir[0] * v + ax) * ts, z = o[2] + dir[2] * v * ts, y = o[1] + (ay + (hh(i, seed + 5) - 0.3) * 8) * ts - 4.9 * ts * ts;
    if (y < 0) continue;
    const k = i % 4, s = size * (0.5 + hh(i, seed + 3));
    out.fx.push({ key: `block${k}`, cw: 200, ch: 200, draw: (p) => fxBlock(p, k), x, y, z, w: s, h: s, rot: ts * (hh(i, seed + 4) - 0.5) * 10 });
  }
};
const crowdShock = (out: Stage, cam: CamInfo, t: number, spots: [number, number][], shockAt: number, base = 300) => spots.forEach(([x, z], i) => {
  const o = FOLK[i % 6], kid = i % 5 === 3;
  const expr: Expr = t >= shockAt ? (i % 2 ? "shock" : "nervous") : (["smile", "neutral", "smile_closed"] as Expr[])[i % 3];
  person(out, cam, { i: base + i, o: kid ? KID : o, okey: kid ? "kid" : `f${i % 6}` }, x, 0, z, { mode: "stand", expr, blink: lidAt(t, base + i) }, kid ? 0.72 : 1);
});
const running = (out: Stage, cam: CamInfo, t: number, n: number, x0: number, z0: number, zr: number, speed: number, t0: number, base = 500) => {
  for (let i = 0; i < n; i++) {
    const kid = i % 4 === 2, sp = speed * (0.8 + 0.4 * hh(i, base)), z = z0 - sp * (t - t0) + hh(i, base + 1) * zr, x = x0 + (hh(i, base + 2) - 0.5) * 12;
    const ph = q(((t - t0) * 2.2 + hh(i, base + 3)) % 1, 16);
    person(out, cam, { i: base + i, o: kid ? KID : FOLK[i % 6], okey: kid ? "kid" : `f${i % 6}` }, x, 0, z, { mode: "march", phase: ph, expr: i % 2 ? "shock" : "nervous", lift: 40 }, kid ? 0.72 : 1);
  }
};

export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [], ropes: [], hole: t >= KICK_T ? (id === 12 && t >= PLUG_T ? "plugged" : id === 13 ? "plugged" : "open") : "intact" };
  const Zi = BREACH[2] - WALL_T / 2, Zo = BREACH[2] + WALL_T / 2;
  if (id === 1) {
    const spots: [number, number][] = [];
    for (let i = 0; i < 12; i++) spots.push([-10 + i * 1.9 + hh(i) * 1.2, 246 + hh(i, 2) * 12]);
    crowdShock(out, cam, t, spots, 3.62);
    blocks(out, t, 3.66, [0, 30, Zi - 1], [0, 0, -0.12], 10, 14, 3, 1.4);
  }
  if (id === 2) for (let i = 0; i < 7; i++) {
    const fl = Math.sin(t * 9 + i * 1.7) * 0.5 + 0.5;
    out.fx.push({ key: `bird${q(fl, 6)}`, cw: 120, ch: 60, draw: (p) => fxBird(p, q(fl, 6)), x: 60 + i * 9 + t * 6, y: 300 + hh(i) * 30, z: 470 - i * 7 + hh(i, 3) * 10, w: 5, h: 2.5 });
  }
  if (id === 3) {
    const G: [number, number, number][] = [[-22, 330, 5.2], [-3, 338, 6.0], [16, 326, 4.6], [30, 342, 5.6], [-38, 344, 4.8]];
    G.forEach(([x, z, s], i) => giantAt(out, cam, i, x * 0.8 + Math.sin(t * 0.3 + i) * 0.5, 0, z + 14 + 0.25 * (t - 10), s, { kind: "grin", phase: q((t * 0.35 + hh(i)) % 1, 24), seed: i + 1, look: i % 2 ? 1 : -1 }));
    person(out, cam, { i: 90, o: GUARD(0), okey: "g0" }, 6, WALL_H + 1, BREACH[2] - 1, { mode: "stand", expr: "stern" }, 1.5, false);
    person(out, cam, { i: 91, o: GUARD(1), okey: "g1" }, -9, WALL_H + 1, BREACH[2] - 1, { mode: "stand", expr: "nervous" }, 1.5, false);
  }
  if (id === 4) {
    const spots: [number, number][] = [[-6, 258], [5.5, 259], [-8, 252], [7.5, 251], [-3.5, 262], [3, 263], [9, 257]];
    spots.forEach(([x, z], i) => person(out, cam, { i: 200 + i, o: FOLK[i % 6], okey: `f${i % 6}` }, x, 0, z, { mode: "stand", expr: (["smile", "grin", "smile_closed", "laugh"] as Expr[])[i % 4], blink: lidAt(t, 200 + i) }));
    for (let i = 0; i < 4; i++) { // kids playing tag around the fountain
      const a = t * 1.2 + i * 1.57, x = MARKET[0] + 3.0 * Math.cos(a), z = MARKET[2] + 2.0 * Math.sin(a), hop = Math.abs(Math.sin(t * 7 + i)) * 0.12;
      person(out, cam, { i: 220 + i, o: KID, okey: "kid" }, x, hop, z - 2, { mode: "march", phase: q((t * 2.4 + i * 0.25) % 1, 16), expr: i % 2 ? "laugh" : "grin", lift: 50 }, 0.72);
    }
  }
  if (id === 5) {
    const spots: [number, number][] = [];
    for (let i = 0; i < 10; i++) spots.push([-10 + i * 2.6 + hh(i, 5), 250 + hh(i, 6) * 14]);
    crowdShock(out, cam, t, spots, 22.7, 320);
    if (t >= 22.72) {
      const rise = smooth((t - 22.72) / 0.9);
      giantAt(out, cam, 1, 3, -45 + 43 * rise, Zo + 10, 55, { kind: "ember", pose: "stand", open: t > KICK_T - 0.4 && t < KICK_T + 0.6 ? 0.8 : 0.2, seed: 4 });
      steam(out, t, -30, 50, Zo + 18, 16, 3, 2, "255,236,224"); steam(out, t, 36, 50, Zo + 18, 16, 3, 5, "255,236,224");
    }
    if (t >= KICK_T) {
      blocks(out, t, KICK_T, [0, 9, Zi - 1], [0, 0, -1], 22, 22, 7, 2.6);
      steam(out, t, 0, 4, Zi - 6, 14, 6, 9, "226,206,180");
      if (t < KICK_T + 0.25) { const u = q((t - KICK_T) / 0.25, 8); out.fx.push({ key: `burst${u}`, cw: 500, ch: 500, draw: (p) => fxBurst(p, u), x: 0, y: 9, z: Zi - 2, w: 26, h: 26 }); }
    }
  }
  if (id === 6) {
    const G: [number, number, number, number][] = [[-4, 291, 5.0, 0], [6, 297, 6.0, 1], [-1, 306, 4.6, 2]];
    G.forEach(([x, z, s, i]) => giantAt(out, cam, i, x, 0, z - 3.2 * (t - 26.7), s, { kind: "grin", phase: q((t * 0.7 + i * 0.3) % 1, 24), seed: i + 2 }));
    running(out, cam, t, 12, 2, 262, 12, 4.5, 26.7);
    steam(out, t, -7, 1, 292, 7, 3, 4, "226,206,180");
  }
  if (id === 7 || id === 8) {
    const S = STREET, bx = S[0] + 0.5, bz = S[2] - 2.5;
    if (id === 7) {
      const cry = t > 32.4;
      person(out, cam, { i: 1, o: HERO_KID, okey: "hero" }, bx, 0, bz, { mode: "sit", expr: cry ? "pained" : "shock", blink: lidAt(t, 1) }, 0.95);
      if (t < 32.5) person(out, cam, { i: 2, o: MOTHER, okey: "mom" }, S[0] - 0.7, 0, S[2] + 1.6, { mode: "sit", expr: "pained", blink: lidAt(t, 2) }, 1);
      if (t > 31.5 && t < 32.5) {
        const u = smooth((t - 31.5) / 0.8);
        out.fx.push({ key: `hand${q(u > 0.85 ? 1 : 0, 2)}`, cw: 600, ch: 700, draw: (p) => fxHand(p, GIANT_SKINS[1], u > 0.85 ? 1 : 0), x: S[0] - 0.7, y: 8.5 - 5.9 * u, z: S[2] + 1.9, w: 2.2, h: 2.6 });
      }
      if (cry) for (let i = 0; i < 2; i++) {
        const u = ((t - 32.4) * 1.6 + i * 0.5) % 1;
        out.fx.push({ key: "tear", cw: 60, ch: 90, draw: fxTear, x: bx + (i ? 0.07 : -0.07), y: 0.8 - u * 0.14, z: bz - 0.06, w: 0.045, h: 0.065 });
      }
      flames(out, t, [[S[0] - 6, 3.2, S[2] + 4], [S[0] - 4, 7.5, S[2] + 6], [S[0] + 6, 4, S[2] + 5], [S[0] - 1.8, 0.2, S[2] + 2.6], [S[0] + 3, 0.1, S[2] + 3]], 2.2);
      steam(out, t, S[0], 8, S[2] + 8, 10, 4, 6, "90,80,92");
    } else {
      person(out, cam, { i: 1, o: HERO_KID, okey: "hero" }, bx, 0, bz, { mode: "stand", expr: "stern", blink: t > 34.3 && t < 34.45 ? 1 : 0 }, 0.95);
      const rise = smooth((t - 34.2) / 0.5);
      if (false) out.fx.push({ key: "fist", cw: 300, ch: 300, draw: (p) => fxFist(p, "#ffe2c2", "#3f6fb5"), x: bx + 0.3, y: 0.42 + 0.22 * rise, z: bz - 0.35, w: 0.17, h: 0.17 });
      flames(out, t, [[S[0] - 6, 3.2, S[2] + 4], [S[0] + 6, 4, S[2] + 5]], 2.2);
    }
  }
  if (id === 9) {
    const Y = YARD;
    person(out, cam, { i: 10, o: HERO_CADET, okey: "hc" }, Y[0], 0, Y[2], { mode: "stand", expr: "stern", blink: lidAt(t, 10) });
    person(out, cam, { i: 11, o: FRIEND_GIRL, okey: "fg" }, Y[0] - 1.15, 0, Y[2] + 0.4, { mode: "stand", expr: "neutral", blink: lidAt(t, 11) });
    person(out, cam, { i: 12, o: FRIEND_BOY, okey: "fb" }, Y[0] + 1.15, 0, Y[2] + 0.3, { mode: "stand", expr: "smile", blink: lidAt(t, 12) });
    for (let i = 0; i < 10; i++) {
      const hair = ["#5a3b2a", "#2a201a", "#d9a441", "#7a3020"][i % 4];
      person(out, cam, { i: 30 + i, o: CADET(hair, ["#ffe2c2", "#f5c9a0", "#ecd0b6", "#c99067"][i % 4]), okey: `c${i % 4}` }, Y[0] - 6 + (i % 5) * 3 + hh(i) * 0.6, 0, Y[2] + 5 + (i >> 1) % 2 * 3 + hh(i, 2),
        { mode: "march", phase: q((t * 1.0 + i * 0.13) % 1, 16), expr: "stern", lift: 40 });
    }
  }
  if (id === 10) {
    const G: [number, number, number][] = [[-8, 276, 5.6], [10, 284, 6.2], [2, 292, 5.0]];
    G.forEach(([x, z, s], i) => giantAt(out, cam, i + 5, x, 0, z - 0.8 * (t - 41), s, { kind: "grin", phase: q((t * 0.6 + i * 0.4) % 1, 24), seed: i + 5, pose: i === 1 ? "reach" : "walk" }));
    // soldiers swinging on ropes between the roofs
    const swings: [V3, number, number][] = [[[-14, 18, 262], 9, 0], [[4, 20, 258], 10, 0.4], [[16, 17, 270], 8, 0.8]];
    swings.forEach(([A, L, ph], i) => {
      const a = Math.sin((t - 41) * 1.6 + ph * 6) * 1.0, x = A[0] + L * Math.sin(a), y = A[1] - L * Math.cos(a) + 2, z = A[2] - 3 + i;
      out.ropes.push([A, [x, y + 1.6, z]]);
      person(out, cam, { i: 60 + i, o: CADET(["#5a3b2a", "#2a201a", "#7a3020"][i]), okey: `rc${i}` }, x, y, z, { mode: "fall", expr: "stern", tilt: -a * 30 }, 1, false);
    });
    steam(out, t, -2, 6, 290, 16, 6, 11, "120,110,120");
    flames(out, t, [[-18, 9, 282], [20, 8, 288]], 4);
  }
  if (id === 11) {
    if (t < 47.34) {
      const open = t < 46.3 ? 1 : 1 - smooth((t - 46.3) / 0.15);
      giantAt(out, cam, 8, 0, 0, 262, 5.5, { kind: "grin", pose: "stand", open, seed: 8, look: 0 });
      if (t < 46.4) { // a tiny cadet flung toward the mouth (we cut away before anything happens)
        const u = clamp01((t - 45.4) / 1.0);
        person(out, cam, { i: 70, o: HERO_CADET, okey: "hc" }, 1.2 - 1.1 * u, 9.6 + 0.6 * u, 255 + 5.6 * u, { mode: "fall", expr: "shock", tilt: 30 * u }, 1, false);
      }
    } else {
      const rise = smooth((t - 49.22) / 0.9);
      if (t >= 49.22) {
        giantAt(out, cam, 9, 0, -12 + 12 * rise, 262, 7.2, { kind: "hero", pose: "roar", open: t > 49.6 ? 1 : 0.4, seed: 3 });
        steam(out, t, -9, 1, 266, 9, 3, 13); steam(out, t, 9, 1, 266, 9, 3, 17);
      } else steam(out, t, 0, 1, 262, 10, 4, 14, "180,170,180");
      if (t >= 49.12 && t < 49.6) for (let k = 0; k < 3; k++)
        out.fx.push({ key: `bolt${k}`, cw: 300, ch: 1000, draw: (p) => fxBolt(p, k + 1), x: -4 + k * 4, y: 14, z: 262 - k, w: 4, h: 30, rot: (k - 1) * 0.25 });
    }
  }
  if (id === 12) {
    const P = HERO12(t), carrying = t < PLUG_T;
    giantAt(out, cam, 9, P[0], 0, P[2], 7.2, { kind: "hero", pose: carrying ? "lift" : "roar", phase: q((t * 0.5) % 1, 24), open: carrying ? 0.3 : 1, seed: 3 });
    if (carrying) out.boulder = [P[0], 22.5, P[2] + 5];
    const roofs: [number, number, number][] = [[10, 0, 258], [12.5, 0, 257], [15, 0, 259], [8, 0, 262], [17, 0, 256], [3, 0, 272], [-1, 0, 274]];
    roofs.forEach(([x, y, z], i) => person(out, cam, { i: 80 + i, o: i < 4 ? CADET(["#5a3b2a", "#2a201a", "#7a3020", "#d9a441"][i]) : GUARD(i), okey: `r${i}` }, x, y, z,
      { mode: "stand", expr: t > 55.5 ? (i % 2 ? "laugh" : "grin") : "shock", wave: t > 55.5 ? q(Math.sin(t * 9 + i), 20) : undefined, blink: lidAt(t, 80 + i) }, 1, y < 2));
    if (t >= PLUG_T) steam(out, t, 0, 4, Zi - 4, 14, 6, 15, "226,206,180");
  }
  if (id === 13 && t < 61.33) {
    const M: V3 = [MARKET[0], 0, MARKET[2] - 8];
    person(out, cam, { i: 10, o: HERO_CADET, okey: "hc" }, M[0], 0, M[2], { mode: "stand", expr: t > 59.1 ? "stern" : "nervous", blink: lidAt(t, 10), look: t < 59 ? Math.round(Math.sin(t * 2)) : 0 });
    for (let i = 0; i < 9; i++) {
      const a = Math.PI * (0.15 + 0.7 * (i / 8)) + Math.PI, x = M[0] + 6.5 * Math.cos(a) * -1, z = M[2] + 6.5 * Math.sin(a) * -1;
      person(out, cam, { i: 100 + i, o: GUARD(i), okey: `g${i % 4}` }, x, 0, z, { mode: "stand", expr: "stern", blink: lidAt(t, 100 + i), facing: x > M[0] ? -1 : 1 });
    }
  }
  return out;
};
