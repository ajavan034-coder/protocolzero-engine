// Particles (GPU points, soft discs, HDR colour so the bloom picks up embers / sparks / glows) and big glow sprites.
// Everything here is unlit, fog-free, on the NOINK layer, and is a pure function of the frame (deterministic).
import * as THREE from "three";
import { NOINK } from "./ink";

export type Pt = { x: number; y: number; z: number; s: number; r: number; g: number; b: number; a: number };

const VS = /* glsl */ `
attribute float size; attribute vec4 col; uniform float uScale; uniform float uMax; varying vec4 vCol;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = clamp(size * uScale / max(-mv.z, 0.05), 1.5, uMax);
  vCol = col;
}`;
const FS = /* glsl */ `
varying vec4 vCol; uniform float uHard;
void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  float a = vCol.a * pow(clamp(1.0 - d, 0.0, 1.0), mix(1.6, 0.35, uHard));
  if (a < 0.003) discard;
  gl_FragColor = vec4(vCol.rgb, a);
}`;

export class Particles {
  pts: THREE.Points; private geo = new THREE.BufferGeometry(); mat: THREE.ShaderMaterial;
  private pos: Float32Array; private size: Float32Array; private col: Float32Array;
  constructor(parent: THREE.Object3D, private max: number, additive: boolean, hard = 0) {
    this.pos = new Float32Array(max * 3); this.size = new Float32Array(max); this.col = new Float32Array(max * 4);
    this.geo.setAttribute("position", new THREE.BufferAttribute(this.pos, 3));
    this.geo.setAttribute("size", new THREE.BufferAttribute(this.size, 1));
    this.geo.setAttribute("col", new THREE.BufferAttribute(this.col, 4));
    this.mat = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, depthTest: true,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { uScale: { value: 1000 }, uMax: { value: 512 }, uHard: { value: hard } } });
    this.pts = new THREE.Points(this.geo, this.mat);
    this.pts.frustumCulled = false; this.pts.layers.set(NOINK); this.pts.renderOrder = additive ? 5 : 4;
    parent.add(this.pts);
  }
  /** renderH = drawing-buffer height in px */
  set(list: Pt[], cam: THREE.PerspectiveCamera, renderH: number) {
    const n = Math.min(list.length, this.max);
    for (let i = 0; i < n; i++) {
      const p = list[i];
      this.pos[i * 3] = p.x; this.pos[i * 3 + 1] = p.y; this.pos[i * 3 + 2] = p.z; this.size[i] = p.s;
      this.col[i * 4] = p.r; this.col[i * 4 + 1] = p.g; this.col[i * 4 + 2] = p.b; this.col[i * 4 + 3] = p.a;
    }
    this.geo.setDrawRange(0, n);
    (["position", "size", "col"] as const).forEach((k) => { (this.geo.attributes[k] as THREE.BufferAttribute).needsUpdate = true; });
    this.mat.uniforms.uScale.value = renderH / (2 * Math.tan((cam.fov * Math.PI) / 360));
    this.pts.visible = n > 0;
  }
}

// ---------------- glow sprites ----------------
const radial = (() => {
  const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d")!;
  const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.18, "rgba(255,255,255,0.55)"); gr.addColorStop(0.45, "rgba(255,255,255,0.16)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
})();
const ring = (() => {
  const c = document.createElement("canvas"); c.width = c.height = 512; const g = c.getContext("2d")!;
  const gr = g.createRadialGradient(256, 256, 0, 256, 256, 256);
  gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.36, "rgba(255,255,255,0)"); gr.addColorStop(0.4, "rgba(255,255,255,1)");
  gr.addColorStop(0.46, "rgba(255,255,255,0.45)"); gr.addColorStop(0.7, "rgba(255,255,255,0.1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
})();
const discT = (() => {
  const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d")!;
  g.fillStyle = "#fff"; g.beginPath(); g.arc(128, 128, 124, 0, Math.PI * 2); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
})();
export type Glow = { x: number; y: number; z: number; w: number; h?: number; r: number; g: number; b: number; a?: number; tex?: "radial" | "ring" | "disc" | THREE.Texture; normal?: boolean; order?: number; rot?: number };
export class Glows {
  private list: THREE.Sprite[] = [];
  constructor(private parent: THREE.Object3D) {}
  set(gs: Glow[]) {
    while (this.list.length < gs.length) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: radial, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false }));
      s.layers.set(NOINK); s.frustumCulled = false; this.parent.add(s); this.list.push(s);
    }
    gs.forEach((g, i) => {
      const s = this.list[i], m = s.material as THREE.SpriteMaterial;
      s.visible = true; s.position.set(g.x, g.y, g.z); s.scale.set(g.w, g.h ?? g.w, 1);
      m.map = g.tex === "ring" ? ring : g.tex === "disc" ? discT : g.tex && typeof g.tex !== "string" ? g.tex : radial;
      m.blending = g.normal ? THREE.NormalBlending : THREE.AdditiveBlending;
      m.color.setRGB(g.r, g.g, g.b); m.opacity = g.a ?? 1; m.rotation = g.rot ?? 0;
      s.renderOrder = g.order ?? 6;
    });
    for (let i = gs.length; i < this.list.length; i++) this.list[i].visible = false;
  }
}

// ---------------- deterministic emitters ----------------
export const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
type C3 = [number, number, number];
/** rising, swirling embers in a box around c */
export const embers = (out: Pt[], t: number, c: [number, number, number], rx: number, rz: number, h: number, n: number, col: C3 = [6, 2.2, 0.6], size = 0.05, seed = 1) => {
  for (let i = 0; i < n; i++) {
    const life = 2.5 + 2 * hh(i, seed), u = ((t + hh(i, seed + 1) * life) % life) / life;
    const x = c[0] + (hh(i, seed + 2) - 0.5) * 2 * rx + Math.sin(t * 1.3 + i) * 0.25 * u * h, z = c[2] + (hh(i, seed + 3) - 0.5) * 2 * rz + Math.cos(t * 1.1 + i * 2) * 0.2 * u * h;
    const fl = 0.6 + 0.4 * Math.sin(t * 17 + i * 3.1);
    out.push({ x, y: c[1] + u * h, z, s: size * (0.6 + hh(i, seed + 4)), r: col[0], g: col[1], b: col[2], a: Math.sin(Math.PI * u) * fl });
  }
};
/** spark burst at time t0 from o, ballistic */
export const sparks = (out: Pt[], t: number, t0: number, o: [number, number, number], n: number, speed = 4, seed = 3, col: C3 = [9, 6, 2.5]) => {
  const ts = t - t0;
  if (ts < 0 || ts > 0.9) return;
  for (let i = 0; i < n; i++) {
    const th = hh(i, seed) * Math.PI * 2, ph = (hh(i, seed + 1) - 0.3) * Math.PI * 0.9, v = speed * (0.4 + hh(i, seed + 2));
    for (let k = 0; k < 3; k++) { // short streak: three points along the path
      const tt = Math.max(0, ts - k * 0.012);
      out.push({ x: o[0] + Math.cos(th) * Math.cos(ph) * v * tt, y: o[1] + Math.sin(ph) * v * tt - 4.9 * tt * tt, z: o[2] + Math.sin(th) * Math.cos(ph) * v * tt,
        s: 0.03 * (1 - k * 0.25), r: col[0], g: col[1], b: col[2], a: (1 - ts / 0.9) * (1 - k * 0.3) });
    }
  }
};
/** floating dust / motes */
export const motes = (out: Pt[], t: number, c: [number, number, number], rx: number, ry: number, rz: number, n: number, col: C3, a = 0.5, size = 0.03, seed = 7) => {
  for (let i = 0; i < n; i++) {
    const x = c[0] + (hh(i, seed) - 0.5) * 2 * rx + Math.sin(t * 0.3 + i) * 0.3, y = c[1] + hh(i, seed + 1) * ry + Math.sin(t * 0.5 + i * 1.7) * 0.15, z = c[2] + (hh(i, seed + 2) - 0.5) * 2 * rz + Math.cos(t * 0.27 + i) * 0.3;
    out.push({ x, y, z, s: size * (0.5 + hh(i, seed + 3)), r: col[0], g: col[1], b: col[2], a: a * (0.5 + 0.5 * Math.sin(t * 2 + i)) });
  }
};
/** spiralling vortex around a vertical axis at c */
export const vortex = (out: Pt[], t: number, c: [number, number, number], r0: number, r1: number, h: number, n: number, col: C3, a: number, size: number, spin = 1.2, seed = 11) => {
  for (let i = 0; i < n; i++) {
    const u = (hh(i, seed) + t * 0.12) % 1, r = r1 + (r0 - r1) * u, ang = hh(i, seed + 1) * Math.PI * 2 + t * spin * (1.5 + 2 / (0.3 + r * 0.1));
    out.push({ x: c[0] + Math.cos(ang) * r, y: c[1] + u * h + Math.sin(t * 3 + i) * 0.3, z: c[2] + Math.sin(ang) * r, s: size * (0.5 + hh(i, seed + 2)), r: col[0], g: col[1], b: col[2], a: a * Math.sin(Math.PI * u) });
  }
};
/** star field on a dome around the camera (fixed in world) */
export const stars = (out: Pt[], cx: number, cz: number, n: number, t: number, seed = 21) => {
  for (let i = 0; i < n; i++) {
    const az = hh(i, seed) * Math.PI * 2, el = 0.08 + 1.3 * hh(i, seed + 1) ** 1.4, R = 900;
    const tw = 0.6 + 0.4 * Math.sin(t * (1 + hh(i, seed + 3) * 3) + i);
    out.push({ x: cx + Math.cos(az) * Math.cos(el) * R, y: Math.sin(el) * R, z: cz + Math.sin(az) * Math.cos(el) * R, s: 2.2 + 3.5 * hh(i, seed + 2), r: 1.4, g: 1.5, b: 1.9, a: tw });
  }
};
