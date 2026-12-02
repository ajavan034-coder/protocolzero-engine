// chars3d face rig: the face is painted on a transparent canvas mapped onto a shell that hugs the front of the head
// (+-75 deg around, chin..forehead), so it wraps the surface and reads correctly from front, 3/4 and side.
// Expressions = swapping brow / eye / mouth shapes (no blending, by design: snap like the 2D shorts). Blink and gaze
// are part of the texture key. Textures are cached (LRU) and shared by characters with the same face spec + head shape.
import * as THREE from "three";
import type { Expression, FaceSpec } from "./types";
import { headR, type HeadShape } from "./geo";

export const FACE_A = 1.31;            // shell half angle (75 deg)
export const FACE_Y: [number, number] = [0.06, 0.82]; // shell height range (fraction of head height)
const CW = 1024, CH = 820; // was 640x512 (headphone short: sharper faces in close-ups; drawing is resolution-independent)

type Eye = "oval" | "wide" | "small" | "squint" | "happyArc" | "closed" | "line" | "half";
type Mouth = "line" | "smile" | "smirk" | "frown" | "wavy" | "o" | "O" | "bigGrin" | "openWavy" | "gritted" | "shout" | "creep" | "tiny";
type ExprDef = { eye: Eye; brow: [number, number]; browY?: number; mouth: Mouth };
/** brow [inner dy, outer dy] in head units (+ = down) */
export const EXPR: Record<Expression, ExprDef> = {
  neutral: { eye: "oval", brow: [0, 0], mouth: "line" },
  happy: { eye: "oval", brow: [-2, -1], mouth: "smile" },
  grin: { eye: "happyArc", brow: [-3, -2], mouth: "bigGrin" },
  worried: { eye: "oval", brow: [-4.5, 2], mouth: "wavy" },
  scared: { eye: "small", brow: [-5.5, 1.5], browY: -1.5, mouth: "openWavy" },
  sad: { eye: "half", brow: [-3.5, 2.5], mouth: "frown" },
  angry: { eye: "squint", brow: [4.5, -2.5], mouth: "gritted" },
  surprised: { eye: "wide", brow: [-6, -5], mouth: "O" },
  sleeping: { eye: "closed", brow: [1, 1], mouth: "tiny" },
  creep: { eye: "small", brow: [2.5, -3.5], mouth: "creep" },
  smirk: { eye: "oval", brow: [1, -3], mouth: "smirk" },
  shout: { eye: "squint", brow: [4, -2], mouth: "shout" },
};

type Ctx = CanvasRenderingContext2D;
const ell = (g: Ctx, x: number, y: number, rx: number, ry: number) => { g.beginPath(); g.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), 0, 0, Math.PI * 2); };
const quad = (g: Ctx, x0: number, y0: number, cx: number, cy: number, x1: number, y1: number) => { g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(cx, cy, x1, y1); };

function drawEye(g: Ctx, e: Eye, x: number, y: number, f: Required<Pick<FaceSpec, "eyeColor" | "eyeSize" | "ink">> & FaceSpec, side: number) {
  const s = f.eyeSize, col = f.eyeColor;
  g.fillStyle = col; g.strokeStyle = f.ink; g.lineCap = "round"; g.lineJoin = "round";
  const hl = (rx: number, ry: number) => { g.fillStyle = "rgba(255,255,255,0.92)"; ell(g, x - rx * 0.32, y - ry * 0.38, rx * 0.3, ry * 0.22); g.fill(); g.fillStyle = col; };
  switch (e) {
    case "oval": ell(g, x, y, 2.6 * s, 3.9 * s); g.fill(); hl(2.6 * s, 3.9 * s); break;
    case "wide": ell(g, x, y - 0.6, 3.1 * s, 4.7 * s); g.fill(); hl(3.1 * s, 4.7 * s); break;
    case "small": ell(g, x, y, 1.9 * s, 2.7 * s); g.fill(); break;
    case "half": ell(g, x, y + 1.0 * s, 2.6 * s, 2.5 * s); g.fill(); hl(2.6 * s, 2.5 * s); break;
    case "squint": g.save(); g.beginPath(); g.rect(x - 5, y - 1.2 * s + (side > 0 ? 0.6 : 0.6), 10, 10); g.clip(); ell(g, x, y + 0.4, 2.7 * s, 3.4 * s); g.fill(); g.restore(); break;
    case "happyArc": g.lineWidth = 1.9 * s; quad(g, x - 3 * s, y + 1.2, x, y - 4.2 * s, x + 3 * s, y + 1.2); g.stroke(); break;
    case "closed": g.lineWidth = 1.6 * s; quad(g, x - 3 * s, y - 0.2, x, y + 3.0 * s, x + 3 * s, y - 0.2); g.stroke(); break;
    case "line": g.lineWidth = 1.7 * s; quad(g, x - 3 * s, y + 0.2, x, y + 1.4, x + 3 * s, y + 0.2); g.stroke(); break;
  }
  if (f.lashes && e !== "small") {
    g.lineWidth = 1.0; const top = e === "closed" || e === "line" ? y : y - 3.4 * s;
    g.beginPath(); g.moveTo(x + side * 2.2 * s, top + 0.6); g.lineTo(x + side * 3.6 * s, top - 1.3); g.stroke();
    g.beginPath(); g.moveTo(x + side * 1.0 * s, top); g.lineTo(x + side * 1.9 * s, top - 2.0); g.stroke();
  }
}

function drawMouth(g: Ctx, m: Mouth, x: number, y: number, f: FaceSpec & { ink: string }) {
  const w = f.mouthW ?? 1, ink = f.ink, inside = "#5a1a24", tongue = "#e0707a", teeth = "#fbf6ea";
  g.strokeStyle = ink; g.lineCap = "round"; g.lineJoin = "round"; g.lineWidth = 1.6;
  const fillOpen = (path: () => void, teethTop: number | null, tongueY: number | null) => {
    path(); g.fillStyle = inside; g.fill();
    g.save(); path(); g.clip();
    if (teethTop !== null) { g.fillStyle = teeth; g.fillRect(x - 30, teethTop - 20, 60, 20 + 2.0); }
    if (tongueY !== null) { g.fillStyle = tongue; ell(g, x, tongueY, 4.2 * w, 2.6); g.fill(); }
    g.restore(); path(); g.lineWidth = 1.5; g.stroke();
  };
  switch (m) {
    case "line": quad(g, x - 4.5 * w, y, x, y + 0.6, x + 4.5 * w, y); g.stroke(); break;
    case "tiny": quad(g, x - 2.2 * w, y, x, y + 0.8, x + 2.2 * w, y); g.stroke(); break;
    case "smile": quad(g, x - 6 * w, y - 1.6, x, y + 4.4, x + 6 * w, y - 1.6); g.stroke(); break;
    case "smirk": quad(g, x - 4.5 * w, y + 0.8, x + 1, y + 2.2, x + 6 * w, y - 2.6); g.stroke(); break;
    case "frown": quad(g, x - 5 * w, y + 2.2, x, y - 2.8, x + 5 * w, y + 2.2); g.stroke(); break;
    case "wavy": g.beginPath(); for (let i = 0; i <= 16; i++) { const t = i / 16, px = x + (t - 0.5) * 10 * w, py = y + Math.sin(t * Math.PI * 3) * 0.9; if (i) g.lineTo(px, py); else g.moveTo(px, py); } g.stroke(); break;
    case "o": fillOpen(() => ell(g, x, y + 0.5, 2.1 * w, 2.7), null, null); break;
    case "O": fillOpen(() => ell(g, x, y + 1.2, 3.6 * w, 5.0), null, y + 4.2); break;
    case "bigGrin": fillOpen(() => { g.beginPath(); g.moveTo(x - 8 * w, y - 1.6); g.quadraticCurveTo(x, y + 0.2, x + 8 * w, y - 1.6); g.quadraticCurveTo(x + 6 * w, y + 9, x, y + 9.2); g.quadraticCurveTo(x - 6 * w, y + 9, x - 8 * w, y - 1.6); g.closePath(); }, y + 1.8, y + 7.4); break;
    case "openWavy": fillOpen(() => { g.beginPath(); g.moveTo(x - 4.2 * w, y + 0.2); for (let i = 1; i <= 8; i++) { const t = i / 8; g.lineTo(x + (t - 0.5) * 8.4 * w, y + 0.2 + (i % 2 ? -0.7 : 0.4)); } g.quadraticCurveTo(x + 3 * w, y + 5.2, x, y + 5.0); g.quadraticCurveTo(x - 3 * w, y + 5.2, x - 4.2 * w, y + 0.2); g.closePath(); }, null, y + 4.0); break;
    case "gritted": fillOpen(() => { g.beginPath(); g.roundRect(x - 5.6 * w, y - 1.6, 11.2 * w, 4.4, 1.6); }, y + 3.0, null);
      g.lineWidth = 0.8; g.beginPath(); g.moveTo(x - 5.4 * w, y + 0.6); g.lineTo(x + 5.4 * w, y + 0.6); for (let i = -2; i <= 2; i++) { g.moveTo(x + i * 2.1 * w, y - 1.5); g.lineTo(x + i * 2.1 * w, y + 2.7); } g.stroke(); break;
    case "shout": fillOpen(() => { g.beginPath(); g.moveTo(x - 6 * w, y - 1.5); g.lineTo(x + 6 * w, y - 1.5); g.quadraticCurveTo(x + 4.5 * w, y + 8, x, y + 8.4); g.quadraticCurveTo(x - 4.5 * w, y + 8, x - 6 * w, y - 1.5); g.closePath(); }, y + 0.6, y + 6.6); break;
    case "creep": {
      const W = 21 * (f.grinW ?? 1);
      const path = () => { g.beginPath(); g.moveTo(x - W, y - 6); g.quadraticCurveTo(x, y + 5, x + W, y - 6); g.quadraticCurveTo(x + W * 0.6, y + 11, x, y + 11); g.quadraticCurveTo(x - W * 0.6, y + 11, x - W, y - 6); g.closePath(); };
      path(); g.fillStyle = f.redGrin ? "#7a0a14" : "#2a0e18"; g.fill();
      g.save(); path(); g.clip(); g.fillStyle = teeth; g.strokeStyle = f.redGrin ? "#5a0610" : "#2a0e18"; g.lineWidth = 0.7;
      for (let j = -9; j <= 9; j++) { const tx = x + j * (W / 9.6), ty = y - 6 + 11 * (1 - (j / 9.6) ** 2) * 0.5; g.beginPath(); g.moveTo(tx - 1.0, ty - 3); g.lineTo(tx + 1.0, ty - 3); g.lineTo(tx + 0.6, ty + 2.8); g.lineTo(tx - 0.6, ty + 2.8); g.closePath(); g.fill(); g.stroke(); }
      for (let j = -7; j <= 7; j++) { const tx = x + j * (W / 8.6) * 0.85, ty = y + 11 * (1 - (j / 8.6) ** 2) - 0.6; g.beginPath(); g.moveTo(tx - 0.9, ty + 1); g.lineTo(tx + 0.9, ty + 1); g.lineTo(tx + 0.5, ty - 2.8); g.lineTo(tx - 0.5, ty - 2.8); g.closePath(); g.fill(); g.stroke(); }
      g.restore();
      if (f.redGrin) { g.strokeStyle = "#d0182a"; g.lineWidth = 3.2; path(); g.stroke(); }
      g.strokeStyle = ink; g.lineWidth = 1.4; path(); g.stroke();
      break;
    }
  }
}

export type FaceState = { expr: Expression; blink: number; gaze: [number, number] };
type Entry = { tex: THREE.CanvasTexture; used: number };
const CACHE = new Map<string, Entry>();
let tick = 0;
const MAX = 64;

/** px per head unit (1 hu = 1 % head height) at the eye line, horizontally and vertically */
const mapping = (s: HeadShape, eyeY: number) => {
  const rEye = headR(eyeY, s) * s.w * 0.5;           // metres from the axis at the eye line (front)
  const hu = s.h / 100;
  const kx = (hu / rEye) * (CW / (2 * FACE_A));
  const ky = CH / ((FACE_Y[1] - FACE_Y[0]) * 100);
  return { kx, ky, y0: ((FACE_Y[1] - eyeY) / (FACE_Y[1] - FACE_Y[0])) * CH };
};

export function faceTexture(face: FaceSpec | undefined, s: HeadShape, st: FaceState): THREE.CanvasTexture {
  const f = { eyeColor: "#1a1014", eyeSize: 1, ink: "#1a0f12", ...(face ?? {}) };
  const eyeY = f.eyeY ?? 0.44;
  const bq = st.blink >= 0.75 ? 1 : st.blink >= 0.25 ? 0.5 : 0;
  const gq: [number, number] = [Math.round(st.gaze[0] * 2) / 2, Math.round(st.gaze[1] * 2) / 2];
  const key = JSON.stringify([f, eyeY, s.w / s.h, s.d / s.h, s.chin, s.p, st.expr, bq, gq]);
  const hit = CACHE.get(key);
  if (hit) { hit.used = ++tick; return hit.tex; }
  const S = f.redGrin || f.redEyes ? 2 : 1; // blink short: double-resolution faces for the monster / close-up boy
  const cv = document.createElement("canvas"); cv.width = CW * S; cv.height = CH * S;
  const g = cv.getContext("2d")!;
  const { kx, ky, y0 } = mapping(s, eyeY);
  g.setTransform(kx * S, 0, 0, ky * S, (CW * S) / 2, y0 * S);
  const d = EXPR[st.expr], gap = f.eyeGap ?? 15;
  // cheeks / freckles first (under the lines)
  if (f.blush !== null) {
    const bc = f.blush ?? "rgba(240,120,120,0.38)";
    for (const sd of [-1, 1]) { g.fillStyle = bc; ell(g, sd * (gap + 5.5), 9.5, 4.2, 2.4); g.fill(); }
  }
  if (f.freckles) { g.fillStyle = "rgba(150,80,50,0.7)"; for (const sd of [-1, 1]) for (const [fx, fy] of [[gap + 2, 7], [gap + 5, 8.5], [gap + 3.5, 10.5], [gap + 7, 6.5]]) { ell(g, sd * fx, fy, 0.55, 0.5); g.fill(); } }
  // eyes (+ gaze), blink overrides open shapes
  let eye: Eye = d.eye;
  if (bq === 1 && eye !== "closed" && eye !== "happyArc") eye = "line";
  else if (bq === 0.5 && (eye === "oval" || eye === "wide" || eye === "small")) eye = "half";
  const gx = gq[0] * 2.2, gy = -gq[1] * 1.8;
  if (f.redEyes) for (const sd of [-1, 1]) {
    const k = f.redEyes, ex = sd * gap; g.fillStyle = `rgba(225,60,60,${0.45 * k})`; ell(g, ex, 0.4, 5.6, 6.6); g.fill();
    g.fillStyle = `rgba(255,236,232,${0.9})`; ell(g, ex, 0, 4.0, 5.1); g.fill();
    g.strokeStyle = `rgba(200,30,40,${0.85 * k})`; g.lineWidth = 0.45;
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.3; g.beginPath(); g.moveTo(ex + Math.cos(a) * 4.0, Math.sin(a) * 5.0); g.lineTo(ex + Math.cos(a + 0.2) * 2.9, Math.sin(a + 0.25) * 3.7); g.stroke(); }
    g.strokeStyle = `rgba(190,30,40,${0.9 * k})`; g.lineWidth = 0.9; ell(g, ex, 0, 4.0, 5.1); g.stroke();
  }
  if (f.emptyEyes && !f.redEyes) for (const sd of [-1, 1]) { g.fillStyle = "rgba(250,248,240,0.95)"; ell(g, sd * gap, 0, 3.6, 4.6); g.fill(); g.strokeStyle = f.ink; g.lineWidth = 0.8; g.stroke(); }
  for (const sd of [-1, 1]) drawEye(g, eye, sd * gap + gx, gy, f, sd);
  if (f.tears) for (const sd of [-1, 1]) {
    const L = 4 + 22 * f.tears, ex = sd * (gap + 1.5);
    g.fillStyle = "rgba(150,205,255,0.85)"; g.strokeStyle = "rgba(60,120,190,0.9)"; g.lineWidth = 0.6;
    g.beginPath(); g.moveTo(ex - 1.1, 4.2); g.quadraticCurveTo(ex - 1.6 + sd * 0.5, 4.2 + L * 0.6, ex + sd * 1.2, 4.2 + L); g.lineTo(ex + sd * 1.2 + 1.4, 4.2 + L); g.quadraticCurveTo(ex + 0.6 + sd * 0.5, 4.2 + L * 0.5, ex + 1.1, 4.2); g.closePath(); g.fill(); g.stroke();
    ell(g, ex + sd * 1.2 + 0.7, 4.2 + L + 0.6, 1.3, 1.7); g.fill(); g.stroke();
  }
  if (f.tape) for (const sd of [-1, 1]) {
    g.save(); g.translate(sd * gap, -6.2); g.rotate(sd * 0.25); g.fillStyle = "rgba(240,232,200,0.92)"; g.strokeStyle = "rgba(150,140,110,0.9)"; g.lineWidth = 0.5;
    g.fillRect(-4.2, -2.2, 8.4, 3.4); g.strokeRect(-4.2, -2.2, 8.4, 3.4); g.restore();
  }
  // brows
  g.strokeStyle = f.brow ?? "#2a1a14"; g.lineCap = "round"; g.lineWidth = 2.6 * (f.browW ?? 1);
  const by = -11.5 * (f.eyeSize ?? 1) + (d.browY ?? 0);
  for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(sd * (gap - 4.6), by + d.brow[0]); g.lineTo(sd * (gap + 4.4), by + d.brow[1]); g.stroke(); }
  // moustache / beard
  if (f.beard) { g.fillStyle = f.beard; g.beginPath(); g.moveTo(-18, 13); g.quadraticCurveTo(0, 40, 18, 13); g.quadraticCurveTo(10, 30, 0, 30); g.quadraticCurveTo(-10, 30, -18, 13); g.fill(); }
  drawMouth(g, d.mouth, 0, 20, { ...f, ink: f.ink });
  if (f.moustache) {
    g.fillStyle = f.moustache; g.strokeStyle = f.ink; g.lineWidth = 1.0;
    g.beginPath(); g.moveTo(0, 14.5); g.quadraticCurveTo(-4, 11.5, -8.5, 15.5); g.quadraticCurveTo(-4, 18.2, 0, 16.4); g.quadraticCurveTo(4, 18.2, 8.5, 15.5); g.quadraticCurveTo(4, 11.5, 0, 14.5); g.closePath(); g.fill(); g.stroke();
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; tex.needsUpdate = true;
  CACHE.set(key, { tex, used: ++tick });
  if (CACHE.size > MAX) {
    let old: string | null = null, u = Infinity;
    for (const [k, e] of CACHE) if (e.used < u) { u = e.used; old = k; }
    if (old) { CACHE.get(old)!.tex.dispose(); CACHE.delete(old); }
  }
  return tex;
}

/** deterministic blink from time (s) + per-character seed: 0 open, 0.5 half, 1 closed. Blinks every ~2.6-4.6 s, 0.15 s. */
export function blinkAt(t: number, seed = 0): number {
  const P = 3.6, k = Math.floor(t / P), h = (n: number) => { const x = Math.sin(n * 127.1 + seed * 311.7) * 43758.5453; return x - Math.floor(x); };
  for (const kk of [k - 1, k]) {
    const t0 = kk * P + h(kk) * 2.0; const dt = t - t0;
    if (dt >= 0 && dt < 0.15) return dt < 0.04 || dt > 0.11 ? 0.5 : 1;
  }
  return 0;
}
