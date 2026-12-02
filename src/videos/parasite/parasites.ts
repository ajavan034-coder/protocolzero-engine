// PARASITE short: the gooey glowing blob parasites (true 3D, original designs), the giant rainbow blob monster with
// tendrils, a procedural car (door / roof can be ripped / flattened) and small props (posters, photo, phone, chocolate,
// power bars). Everything is a pure function of the state passed to apply() each frame (no clocks).
import * as THREE from "three";
import { toonMat, hullMats, addHull, type HullMats } from "../../chars3d/mat";
import { STK } from "../../look/outline";

type V3 = [number, number, number];
const v3 = (a: V3 | THREE.Vector3) => (a instanceof THREE.Vector3 ? a.clone() : new THREE.Vector3(a[0], a[1], a[2]));
export const hsh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };

// ---------------- tapered tube along a polyline (fixed vertex count, rebuilt in place) ----------------
export class TaperTube {
  readonly geo = new THREE.BufferGeometry();
  private pos: Float32Array; private nor: Float32Array;
  constructor(private n = 24, private seg = 10) {
    const vc = (n + 1) * (seg + 1) + 2;
    this.pos = new Float32Array(vc * 3); this.nor = new Float32Array(vc * 3);
    const uv = new Float32Array(vc * 2), idx: number[] = [];
    for (let i = 0; i <= n; i++) for (let j = 0; j <= seg; j++) { const k = i * (seg + 1) + j; uv[k * 2] = j / seg; uv[k * 2 + 1] = i / n; }
    for (let i = 0; i < n; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + seg + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    const tip = (n + 1) * (seg + 1), base = tip + 1;
    for (let j = 0; j < seg; j++) { idx.push(n * (seg + 1) + j, n * (seg + 1) + j + 1, tip); idx.push(base, j + 1, j); }
    this.geo.setAttribute("position", new THREE.BufferAttribute(this.pos, 3));
    this.geo.setAttribute("normal", new THREE.BufferAttribute(this.nor, 3));
    this.geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    this.geo.setIndex(idx);
  }
  /** pts: control points (>= 2), r0 base radius, r1 tip radius */
  update(pts: THREE.Vector3[], r0: number, r1: number) {
    const curve = new THREE.CatmullRomCurve3(pts, false, "centripetal");
    const { n, seg } = this;
    const fr = curve.computeFrenetFrames(n, false);
    const P = new THREE.Vector3(), N = new THREE.Vector3();
    for (let i = 0; i <= n; i++) {
      const u = i / n; curve.getPointAt(u, P);
      const r = r0 + (r1 - r0) * Math.pow(u, 0.9);
      for (let j = 0; j <= seg; j++) {
        const a = (j / seg) * Math.PI * 2, k = i * (seg + 1) + j;
        N.copy(fr.normals[i]).multiplyScalar(Math.cos(a)).addScaledVector(fr.binormals[i], Math.sin(a));
        this.pos[k * 3] = P.x + N.x * r; this.pos[k * 3 + 1] = P.y + N.y * r; this.pos[k * 3 + 2] = P.z + N.z * r;
        this.nor[k * 3] = N.x; this.nor[k * 3 + 1] = N.y; this.nor[k * 3 + 2] = N.z;
      }
    }
    const tip = (n + 1) * (seg + 1), base = tip + 1, T = fr.tangents;
    curve.getPointAt(1, P); this.pos.set([P.x + T[n].x * r1, P.y + T[n].y * r1, P.z + T[n].z * r1], tip * 3); this.nor.set([T[n].x, T[n].y, T[n].z], tip * 3);
    curve.getPointAt(0, P); this.pos.set([P.x, P.y, P.z], base * 3); this.nor.set([-T[0].x, -T[0].y, -T[0].z], base * 3);
    this.geo.attributes.position.needsUpdate = true; this.geo.attributes.normal.needsUpdate = true;
    this.geo.computeBoundingSphere();
  }
}

// ---------------- small blob parasites ----------------
export type Mood = "neutral" | "happy" | "sad" | "angry" | "snarl" | "munch" | "scared" | "proud" | "strain" | "closed";
export type BlobState = {
  t: number; pos: V3 | THREE.Vector3; r: number; color?: string; glow?: number;
  /** extra stretch [x, y, z] */ stretch?: V3; yaw?: number; lookAt?: V3 | THREE.Vector3 | null;
  mood?: Mood; wobble?: number; visible?: boolean;
  /** world points of the two stubby arms' hands (null = arms tucked away) */ arms?: [V3 | null, V3 | null] | null;
  /** 0..1 how much of the face shows (1 = eyes + mouth) */ face?: number;
  /** eye size multiplier */ eyes?: number;
  /** tilt back (- = face turned up) */ pitch?: number;
};
const SPH = new THREE.SphereGeometry(1, 40, 28);
export class Blob {
  readonly group = new THREE.Group();
  private body: THREE.Mesh; private geo: THREE.BufferGeometry; private base: Float32Array;
  private mat: THREE.MeshToonMaterial;
  private eyeW: THREE.Mesh[] = []; private pupil: THREE.Mesh[] = []; private spec: THREE.Mesh[] = []; private brow: THREE.Mesh[] = []; private lid: THREE.Mesh[] = [];
  private mouth: THREE.Mesh; private teeth: THREE.Mesh[] = []; private choc: THREE.Mesh;
  private arms: { tube: TaperTube; mesh: THREE.Mesh }[] = [];
  private hull: HullMats;
  private rims: THREE.Mesh[] = [];
  constructor(readonly color: string, private seed = 1, layer?: number) {
    this.geo = SPH.clone(); this.base = (this.geo.attributes.position.array as Float32Array).slice();
    this.mat = toonMat(color); this.mat.emissive = new THREE.Color(color); this.mat.emissiveIntensity = 0.35;
    this.hull = hullMats(1.0, 0.25);
    this.body = new THREE.Mesh(this.geo, this.mat); this.body.castShadow = true; addHull(this.body, this.hull, true); this.group.add(this.body);
    const white = toonMat("#fbfbff"), black = toonMat("#0a0a12"), hi = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.2, 2.2) });
    const lidM = toonMat(color); lidM.emissive = new THREE.Color(color); lidM.emissiveIntensity = 0.35;
    const browM = toonMat("#14101a");
    for (let i = 0; i < 2; i++) {
      const e = new THREE.Mesh(SPH, white); addHull(e, this.hull, false); this.group.add(e); this.eyeW.push(e);
      const p = new THREE.Mesh(SPH, black); this.group.add(p); this.pupil.push(p);
      const s = new THREE.Mesh(SPH, hi); this.group.add(s); this.spec.push(s);
      const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.5, 1.4, 4, 8).rotateZ(Math.PI / 2), browM); this.group.add(b); this.brow.push(b);
      const l = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), lidM); this.group.add(l); this.lid.push(l);
    }
    this.mouth = new THREE.Mesh(SPH, toonMat("#2a0a18")); this.group.add(this.mouth);
    for (let i = 0; i < 4; i++) { const tt = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1, 6), white); this.group.add(tt); this.teeth.push(tt); }
    const chocM = toonMat("#5a3018");
    this.choc = new THREE.Mesh(new THREE.BoxGeometry(1, 0.22, 0.5), chocM); addHull(this.choc, this.hull, false);
    const wrap = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.26, 0.54), toonMat("#c8282a")); wrap.position.x = 0.3; this.choc.add(wrap); this.group.add(this.choc);
    for (let i = 0; i < 2; i++) { const tb = new TaperTube(14, 8); const m = new THREE.Mesh(tb.geo, this.mat); m.frustumCulled = false; addHull(m, this.hull, true); this.group.add(m); this.arms.push({ tube: tb, mesh: m }); }
    this.group.traverse((o) => { if ((o as unknown as { _c3hull?: string })._c3hull === "rim") this.rims.push(o as THREE.Mesh); });
    if (layer !== undefined) this.group.traverse((o) => o.layers.set(layer));
  }
  setColor(c: string) { this.mat.color.set(c); this.mat.emissive.set(c); (this.lid[0].material as THREE.MeshToonMaterial).color.set(c); (this.lid[0].material as THREE.MeshToonMaterial).emissive.set(c); }
  /** world point on the body surface (local dir) */
  surface(dir: V3) { const d = v3(dir).normalize(); return this.body.localToWorld(d.clone()); }
  apply(s: BlobState) {
    const g = this.group, t = s.t, r = s.r, sd = this.seed;
    g.visible = s.visible !== false; if (!g.visible) return this;
    g.position.copy(v3(s.pos)); g.rotation.set(s.pitch ?? 0, s.yaw ?? 0, 0, "YXZ");
    if (s.color) this.setColor(s.color);
    this.mat.emissiveIntensity = s.glow ?? 0.35;
    // body: squashy wobble on the CPU so the outline hull follows
    const st = s.stretch ?? [1, 1, 1], wob = s.wobble ?? 1;
    const bob = Math.sin(t * 3.1 + sd) * 0.04 * wob;
    const P = this.geo.attributes.position.array as Float32Array, B = this.base;
    for (let i = 0; i < P.length; i += 3) {
      const x = B[i], y = B[i + 1], z = B[i + 2];
      const w = 1 + wob * (0.045 * Math.sin(3 * x + t * 2.3 + sd) * Math.sin(2.5 * y + t * 1.7) + 0.035 * Math.sin(4 * z - t * 2.9 + y * 2 + sd * 2));
      const flat = y < -0.55 ? 1 - (y + 0.55) * -0.35 : 1; // a flatter bottom (sits on things)
      P[i] = x * w * st[0] * (1 + bob * 0.5); P[i + 1] = Math.max(-0.78, y * w) * st[1] * (1 - bob) * (y < 0 ? flat : 1) + 0.05; P[i + 2] = z * w * st[2] * (1 + bob * 0.5);
    }
    this.geo.attributes.position.needsUpdate = true; this.geo.computeVertexNormals(); this.geo.computeBoundingSphere();
    this.body.scale.setScalar(r); this.body.position.set(0, r * 0.78 * st[1], 0);
    const cy = r * 0.78 * st[1];
    // face toward +z (yaw) with pupils toward lookAt
    const face = s.face ?? 1, es = (s.eyes ?? 1) * r, mood = s.mood ?? "neutral";
    const look = s.lookAt ? g.worldToLocal(v3(s.lookAt)) : new THREE.Vector3(0, cy + r * 0.2, 10);
    for (let i = 0; i < 2; i++) {
      const sx = i ? 1 : -1, ex = sx * 0.36 * r * st[0], ey = cy + r * 0.22 * st[1], ez = r * 0.86 * st[2];
      const eR = 0.27 * es;
      const e = this.eyeW[i]; e.visible = face > 0.5; e.position.set(ex, ey, ez); e.scale.set(eR, eR * (mood === "happy" || mood === "proud" ? 0.85 : 1.08), eR * 0.7);
      const dir = look.clone().sub(e.position).normalize();
      const pR = eR * (mood === "scared" ? 0.42 : 0.6);
      const pp = e.position.clone().add(new THREE.Vector3(dir.x * eR * 0.42, dir.y * eR * 0.42, eR * 0.55));
      this.pupil[i].visible = e.visible; this.pupil[i].position.copy(pp); this.pupil[i].scale.set(pR, pR * 1.1, pR * 0.5);
      this.spec[i].visible = e.visible; this.spec[i].position.copy(pp).add(new THREE.Vector3(-pR * 0.35, pR * 0.4, pR * 0.4)); this.spec[i].scale.setScalar(pR * 0.32);
      // lids: sad / angry / closed / strain cover the top of the eye
      const lidK = mood === "closed" ? 1.0 : mood === "sad" ? 0.42 : mood === "angry" || mood === "snarl" ? 0.38 : mood === "strain" ? 0.55 : mood === "munch" ? 0.3 : 0;
      const l = this.lid[i]; l.visible = e.visible && lidK > 0;
      l.position.copy(e.position).add(new THREE.Vector3(0, eR * (1.05 - 2.0 * lidK) * 0 , 0.0));
      l.scale.set(eR * 1.08, eR * 1.1 * lidK * 2, eR * 0.8); l.position.y = e.position.y + eR * 1.12 - eR * 1.1 * lidK * 2 * 0.5 - eR * 0.1;
      l.rotation.set(Math.PI / 2 * 0, 0, (mood === "sad" ? -0.35 : mood === "angry" || mood === "snarl" ? 0.4 : 0) * sx);
      if (mood === "closed") { l.scale.set(eR * 1.08, eR * 2.3, eR * 0.8); l.position.y = e.position.y - eR * 1.05; }
      const b = this.brow[i], show = mood === "angry" || mood === "snarl" || mood === "sad" || mood === "scared" || mood === "strain" || mood === "proud";
      b.visible = e.visible && show; b.scale.setScalar(eR * 0.32); b.position.set(ex, ey + eR * (mood === "scared" ? 1.6 : 1.25), ez + eR * 0.25);
      b.rotation.set(0, 0, (mood === "angry" || mood === "snarl" || mood === "strain" ? -0.5 : mood === "sad" || mood === "scared" ? 0.45 : 0.15) * sx);
    }
    // mouth
    const mo = this.mouth; mo.visible = face > 0.5 && mood !== "neutral" && mood !== "closed";
    const munch = mood === "munch" ? 0.5 + 0.5 * Math.sin(t * 14) : 0;
    const mw = mood === "snarl" ? 0.42 : mood === "happy" || mood === "proud" ? 0.28 : mood === "munch" ? 0.18 : mood === "scared" ? 0.16 : mood === "strain" ? 0.24 : 0.16;
    const mh = mood === "snarl" ? 0.2 : mood === "happy" || mood === "proud" ? 0.12 : mood === "munch" ? 0.05 + 0.1 * munch : mood === "scared" ? 0.16 : mood === "strain" ? 0.05 : 0.05;
    mo.position.set(0, cy - r * 0.22 * st[1], r * 0.93 * st[2]); mo.scale.set(mw * r, mh * r, 0.08 * r);
    this.teeth.forEach((tt, k) => {
      tt.visible = mo.visible && (mood === "snarl");
      const x = (-0.75 + k * 0.5) * mw * r * 0.9;
      tt.position.set(x, mo.position.y + mh * r * 0.62, mo.position.z + 0.02 * r); tt.rotation.set(0, 0, Math.PI); tt.scale.set(0.11 * r, 0.16 * r, 0.11 * r);
    });
    this.choc.visible = mood === "munch";
    this.choc.position.set(r * 0.18, mo.position.y - r * 0.05, mo.position.z + r * 0.12); this.choc.scale.setScalar(r * 0.7); this.choc.rotation.set(0.2, -0.3, 0.25 + 0.1 * munch);
    // arms
    this.arms.forEach((a, i) => {
      const hand = s.arms ? s.arms[i] : null;
      a.mesh.visible = !!hand;
      if (!hand) return;
      const sx = i ? 1 : -1, root = new THREE.Vector3(sx * r * 0.75 * st[0], cy - r * 0.05, r * 0.2);
      const h = g.worldToLocal(v3(hand)), mid = root.clone().lerp(h, 0.5).add(new THREE.Vector3(sx * r * 0.2, r * 0.15 + Math.sin(t * 4 + i) * 0.03 * r, 0));
      a.tube.update([root, mid, h], r * 0.2, r * 0.13);
    });
    const rimOn = STK.uStkOn.value > 0.5 && STK.uStkRimPx.value > 0.01;
    for (const m of this.rims) m.visible = rimOn;
    return this;
  }
  setLayer(n: number) { this.group.traverse((o) => o.layers.set(n)); }
}

// ---------------- the giant rainbow blob (and the rainbow shell) ----------------
const RAINBOW_V = /* glsl */ `
varying vec3 vW; varying vec3 vN; varying vec3 vV; varying vec3 vL;
void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vL = position; vN = normalize(mat3(modelMatrix) * normal); vV = cameraPosition - w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w; }`;
const RAINBOW_F = /* glsl */ `
uniform float uTime, uOpacity, uBlack, uBlackR, uGlow, uGrey; uniform vec3 uBlackO, uKey, uKeyCol; uniform float uScale;
varying vec3 vW; varying vec3 vN; varying vec3 vV; varying vec3 vL;
vec3 hsv(float h, float s, float v){ vec3 k = clamp(abs(fract(h + vec3(0.0, 2.0/3.0, 1.0/3.0)) * 6.0 - 3.0) - 1.0, 0.0, 1.0); return v * mix(vec3(1.0), k, s); }
float n3(vec3 p){ return sin(p.x * 1.7 + sin(p.y * 1.3 + uTime * 0.6)) * sin(p.y * 1.1 + sin(p.z * 1.9 - uTime * 0.5)) * sin(p.z * 1.5 + sin(p.x * 1.2 + uTime * 0.4)); }
void main(){
  vec3 N = normalize(vN), V = normalize(vV);
  vec3 q = vL * 3.0 / max(uScale, 0.001);
  float h = fract(q.y * 0.11 + 0.18 * n3(q * 0.8) + 0.07 * atan(vL.x, vL.z) + uTime * 0.07);
  vec3 col = hsv(h, 0.82, 1.0);
  float nd = dot(N, normalize(uKey)) * 0.5 + 0.5;
  float band = nd > 0.62 ? 1.0 : nd > 0.35 ? 0.78 : 0.58;
  float fr = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 2.2);
  vec3 c = col * band * mix(vec3(1.0), uKeyCol, 0.25) + col * uGlow * 0.55 + fr * (col * 0.8 + 0.35) * 1.4;
  // black spreading from the contact point
  float d = distance(vW, uBlackO) + 0.9 * n3(vW * 0.9) * uScale * 0.15;
  float bm = uBlack * (1.0 - smoothstep(uBlackR - 1.2 * uScale * 0.12, uBlackR, d));
  bm = max(bm, uGrey);
  vec3 blk = vec3(0.025, 0.02, 0.04) + fr * vec3(0.22, 0.12, 0.36) + vec3(0.04, 0.02, 0.07) * band;
  c = mix(c, blk, clamp(bm, 0.0, 1.0));
  gl_FragColor = vec4(c, uOpacity * mix(0.78 + 0.22 * fr, 1.0, bm));
}`;
export const rainbowUniforms = () => ({
  uTime: { value: 0 }, uOpacity: { value: 0.8 }, uBlack: { value: 0 }, uBlackR: { value: 0 }, uBlackO: { value: new THREE.Vector3() }, uGlow: { value: 0.6 },
  uKey: { value: new THREE.Vector3(0.3, 1, 0.4) }, uKeyCol: { value: new THREE.Vector3(1, 0.6, 0.6) }, uScale: { value: 1 }, uGrey: { value: 0 },
});
export const rainbowMat = (u: ReturnType<typeof rainbowUniforms>, opaque = false) => new THREE.ShaderMaterial({
  uniforms: u, vertexShader: RAINBOW_V, fragmentShader: RAINBOW_F, transparent: !opaque, depthWrite: true, side: THREE.FrontSide, fog: false,
});

export type GiantState = {
  t: number; pos: V3; /** height of the body in metres (13 = full giant) */ size: number; opacity?: number; glow?: number;
  mood?: "greed" | "roar" | "scared" | "calm" | "none"; lookAt?: V3 | null; yaw?: number;
  /** tendril tips (world), up to 6; null entries = idle sway */ tips?: (V3 | null)[];
  black?: { o: V3; r: number; k: number } | null; grey?: number; shake?: number; visible?: boolean;
  key?: THREE.Vector3; keyCol?: [number, number, number];
};
export class Giant {
  readonly group = new THREE.Group();
  readonly u = rainbowUniforms();
  readonly tu = rainbowUniforms();
  private body: THREE.Mesh; private geo: THREE.BufferGeometry; private base: Float32Array;
  private eyes: THREE.Mesh[] = []; private pupils: THREE.Mesh[] = []; private brows: THREE.Mesh[] = []; private specs: THREE.Mesh[] = [];
  private mouth: THREE.Mesh; private teeth: THREE.Mesh[] = [];
  private tendrils: { tube: TaperTube; mesh: THREE.Mesh }[] = [];
  private hull = hullMats(1.4, 0.4);
  constructor(layer?: number) {
    this.geo = new THREE.SphereGeometry(1, 72, 48); this.base = (this.geo.attributes.position.array as Float32Array).slice();
    this.body = new THREE.Mesh(this.geo, rainbowMat(this.u)); this.body.renderOrder = 3; this.group.add(this.body);
    const white = toonMat("#fdfcf6"), black = toonMat("#08060c"), hi = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.5, 2.5, 2.5) });
    for (let i = 0; i < 2; i++) {
      const e = new THREE.Mesh(SPH, white); addHull(e, this.hull, false); this.group.add(e); this.eyes.push(e);
      const p = new THREE.Mesh(SPH, black); this.group.add(p); this.pupils.push(p);
      const s = new THREE.Mesh(SPH, hi); this.group.add(s); this.specs.push(s);
      const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.5, 2.2, 4, 8).rotateZ(Math.PI / 2), toonMat("#1a0e22")); addHull(b, this.hull, false); this.group.add(b); this.brows.push(b);
    }
    this.mouth = new THREE.Mesh(SPH, toonMat("#1c0420")); addHull(this.mouth, this.hull, false); this.group.add(this.mouth);
    for (let i = 0; i < 9; i++) { const tt = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1, 7), white); this.group.add(tt); this.teeth.push(tt); }
    const tm = rainbowMat(this.tu, true);
    for (let i = 0; i < 6; i++) { const tb = new TaperTube(30, 10); const m = new THREE.Mesh(tb.geo, tm); m.frustumCulled = false; m.renderOrder = 2; addHull(m, this.hull, false); this.group.add(m); this.tendrils.push({ tube: tb, mesh: m }); }
    if (layer !== undefined) this.group.traverse((o) => o.layers.set(layer));
    // the body writes depth and sits on the INK layer, so the world's screen-space ink pass outlines the giant and does not
    // draw the town's lines through it (people trapped inside are opaque NOINK rigs drawn before it, so they still show)
    this.body.layers.set(0);
  }
  /** world position of tendril i's tip at the last apply */
  tipWorld: THREE.Vector3[] = [];
  apply(s: GiantState) {
    const g = this.group; g.visible = s.visible !== false; if (!g.visible) return this;
    const t = s.t, H = s.size, R = H * 0.42;
    const sh = s.shake ?? 0;
    g.position.set(s.pos[0] + sh * 0.12 * Math.sin(t * 41) * H * 0.05, s.pos[1], s.pos[2] + sh * 0.12 * Math.cos(t * 37) * H * 0.05);
    g.rotation.set(0, s.yaw ?? 0, sh * 0.03 * Math.sin(t * 29));
    for (const u of [this.u, this.tu]) {
      u.uTime.value = t; u.uGlow.value = s.glow ?? 0.6; u.uScale.value = H / 13;
      u.uBlack.value = s.black ? s.black.k : 0; u.uBlackR.value = s.black ? s.black.r : 0; if (s.black) u.uBlackO.value.set(...s.black.o);
      u.uGrey.value = s.grey ?? 0;
      if (s.key) u.uKey.value.copy(s.key); if (s.keyCol) u.uKeyCol.value.set(...s.keyCol);
    }
    this.u.uOpacity.value = s.opacity ?? 0.82; this.tu.uOpacity.value = 1;
    // body: a tall gooey drop, wobbling
    const P = this.geo.attributes.position.array as Float32Array, B = this.base;
    for (let i = 0; i < P.length; i += 3) {
      const x = B[i], y = B[i + 1], z = B[i + 2];
      const w = 1 + 0.05 * Math.sin(3 * x + t * 1.9) * Math.sin(2.2 * y + t * 1.3) + 0.04 * Math.sin(4 * z - t * 2.1 + 2 * y) + 0.03 * Math.sin(7 * y + t * 3);
      const yy = y < 0 ? y * 0.92 : y;
      const k = 1 + 0.22 * Math.max(0, -y) - 0.12 * Math.max(0, y) ** 2; // wider base, narrower top
      P[i] = x * w * k * R; P[i + 1] = (yy * w + 0.92) * H * 0.5 + 0; P[i + 2] = z * w * k * R;
    }
    this.geo.attributes.position.needsUpdate = true; this.geo.computeVertexNormals(); this.geo.computeBoundingSphere();
    // face
    const mood = s.mood ?? "greed", fy = H * 0.74, fz = R * 0.78;
    const look = s.lookAt ? g.worldToLocal(v3(s.lookAt)) : new THREE.Vector3(0, fy, 50);
    for (let i = 0; i < 2; i++) {
      const sx = i ? 1 : -1, eR = H * (mood === "scared" ? 0.085 : 0.07);
      const e = this.eyes[i]; e.visible = mood !== "none"; e.position.set(sx * R * 0.36, fy + H * 0.04, fz + R * 0.1); e.scale.set(eR, eR * (mood === "greed" ? 0.8 : 1.05), eR * 0.6);
      const d = look.clone().sub(e.position).normalize(), pR = eR * (mood === "scared" ? 0.3 : 0.5);
      const pp = e.position.clone().add(new THREE.Vector3(d.x * eR * 0.4, d.y * eR * 0.4, eR * 0.5));
      this.pupils[i].visible = e.visible; this.pupils[i].position.copy(pp); this.pupils[i].scale.set(pR, pR * 1.15, pR * 0.5);
      this.specs[i].visible = e.visible; this.specs[i].position.copy(pp).add(new THREE.Vector3(-pR * 0.35, pR * 0.4, pR * 0.4)); this.specs[i].scale.setScalar(pR * 0.3);
      const b = this.brows[i]; b.visible = e.visible; b.scale.setScalar(eR * 0.36);
      b.position.set(sx * R * 0.36, fy + H * 0.04 + eR * (mood === "scared" ? 1.6 : 1.05), fz + R * 0.16); b.rotation.set(0, 0, (mood === "scared" ? 0.45 : mood === "calm" ? 0.1 : -0.55) * sx);
    }
    const roar = mood === "roar" ? 1 + 0.15 * Math.sin(t * 9) : mood === "scared" ? 0.6 : mood === "calm" ? 0.05 : 0.25 + 0.08 * Math.sin(t * 2);
    this.mouth.visible = mood !== "none";
    this.mouth.position.set(0, fy - H * 0.13, fz + R * 0.05); this.mouth.scale.set(R * (mood === "scared" ? 0.22 : 0.38), H * 0.03 + H * 0.07 * roar, R * 0.12);
    this.teeth.forEach((tt, k) => {
      tt.visible = this.mouth.visible && mood !== "scared" && mood !== "calm";
      const top = k < 5, n = top ? 5 : 4, j = top ? k : k - 5, x = (-0.8 + (1.6 * (j + 0.5)) / n) * R * 0.33;
      const my = this.mouth.position.y, hgt = this.mouth.scale.y;
      tt.position.set(x, top ? my + hgt * 0.72 : my - hgt * 0.72, this.mouth.position.z + R * 0.06); tt.rotation.set(top ? Math.PI : 0, 0, 0);
      tt.scale.set(H * 0.018, H * 0.035, H * 0.018);
    });
    // tendrils from the lower sides
    this.tipWorld = [];
    this.tendrils.forEach((td, i) => {
      const a = (i / 6) * Math.PI * 2 + 0.5, rootL = new THREE.Vector3(Math.sin(a) * R * 0.8, H * (0.28 + 0.12 * (i % 2)), Math.cos(a) * R * 0.8);
      const want = s.tips && s.tips[i];
      let tip: THREE.Vector3;
      if (want) tip = g.worldToLocal(v3(want));
      else tip = new THREE.Vector3(Math.sin(a) * R * (1.7 + 0.2 * Math.sin(t * 1.3 + i)), H * (0.12 + 0.18 * Math.sin(t * 0.9 + i * 1.7)), Math.cos(a) * R * (1.7 + 0.2 * Math.cos(t * 1.1 + i)));
      const mid1 = rootL.clone().lerp(tip, 0.33).add(new THREE.Vector3(Math.sin(t * 1.7 + i) * H * 0.04, H * 0.12, Math.cos(t * 1.4 + i) * H * 0.04));
      const mid2 = rootL.clone().lerp(tip, 0.7).add(new THREE.Vector3(Math.cos(t * 2.1 + i) * H * 0.05, H * 0.06, Math.sin(t * 1.9 + i) * H * 0.05));
      td.tube.update([rootL, mid1, mid2, tip], H * 0.05, H * 0.012);
      td.mesh.visible = H > 3;
      this.tipWorld.push(g.localToWorld(tip.clone()));
    });
    return this;
  }
  /** world point on the body at local (x fraction of R, y fraction of H, z fraction of R) */
  local(x: number, y: number, z: number, H: number) { return this.group.localToWorld(new THREE.Vector3(x * H * 0.42, y * H, z * H * 0.42)); }
}

// ---------------- a little car (door + roof are separate so they can be ripped / crushed) ----------------
export class Car {
  readonly group = new THREE.Group();
  readonly door = new THREE.Group(); readonly roof = new THREE.Group();
  private hull = hullMats(1.0, 0.3);
  constructor(color: string, layer?: number) {
    const paint = toonMat(color), glass = toonMat("#7fa8c8"), tyre = toonMat("#1e1e24"), rim = toonMat("#c8ccd4"), lamp = toonMat("#fff4c8"), dark = toonMat("#2a2a30");
    const add = (geo: THREE.BufferGeometry, m: THREE.Material, p: V3, parent: THREE.Object3D = this.group, outline = true) => { const me = new THREE.Mesh(geo, m); me.position.set(...p); me.castShadow = true; me.receiveShadow = true; if (outline) addHull(me, this.hull, false); parent.add(me); return me; };
    // body along x (length 4.0), width z 1.8
    add(new THREE.BoxGeometry(4.0, 0.62, 1.8), paint, [0, 0.62, 0]);
    add(new THREE.BoxGeometry(4.08, 0.16, 1.84), dark, [0, 0.36, 0]);
    for (const x of [-1.25, 1.25]) for (const z of [-0.82, 0.82]) { add(new THREE.CylinderGeometry(0.36, 0.36, 0.26, 18).rotateX(Math.PI / 2), tyre, [x, 0.36, z]); add(new THREE.CylinderGeometry(0.18, 0.18, 0.28, 12).rotateX(Math.PI / 2), rim, [x, 0.36, z], this.group, false); }
    for (const z of [-0.6, 0.6]) { add(new THREE.SphereGeometry(0.13, 10, 8), lamp, [2.0, 0.72, z], this.group, false); add(new THREE.SphereGeometry(0.1, 10, 8), toonMat("#e83a3a"), [-2.0, 0.72, z], this.group, false); }
    // roof / cabin (scaled down in y when crushed)
    this.roof.position.set(-0.15, 0.93, 0); this.group.add(this.roof);
    add(new THREE.BoxGeometry(2.1, 0.62, 1.6), glass, [0, 0.31, 0], this.roof);
    add(new THREE.BoxGeometry(2.0, 0.12, 1.62), paint, [0, 0.66, 0], this.roof);
    for (const x of [-1.0, 0, 1.0]) add(new THREE.BoxGeometry(0.1, 0.62, 1.64), paint, [x, 0.31, 0], this.roof, false);
    // the driver-side door (on +z), hinge at its front edge (x +0.75)
    this.door.position.set(0.75, 0.3, 0.92); this.group.add(this.door);
    add(new THREE.BoxGeometry(1.4, 0.66, 0.07), paint, [-0.7, 0.33, 0], this.door);
    add(new THREE.BoxGeometry(1.1, 0.5, 0.06), glass, [-0.72, 0.9, 0], this.door);
    add(new THREE.BoxGeometry(0.2, 0.05, 0.05), toonMat("#d8dce4"), [-1.1, 0.55, 0.05], this.door, false);
    if (layer !== undefined) this.group.traverse((o) => o.layers.set(layer));
  }
  /** door: 0 shut .. 1 ripped off and flung (pos/rot given in world by the caller); crush 0..1 flattens the roof */
  apply(o: { pos: V3; yaw: number; crush?: number; doorOff?: { pos: V3; rot: V3 } | null; bounce?: number; visible?: boolean }) {
    this.group.visible = o.visible !== false;
    this.group.position.set(o.pos[0], o.pos[1] - (o.bounce ?? 0) * 0.12, o.pos[2]); this.group.rotation.set(0, o.yaw, 0);
    const cr = o.crush ?? 0; this.roof.scale.set(1 + 0.08 * cr, 1 - 0.78 * cr, 1 + 0.1 * cr); this.roof.position.y = 0.93 - 0.05 * cr;
    if (o.doorOff) {
      if (this.door.parent !== this.group.parent && this.group.parent) { /* keep parenting simple: door stays a child, we invert the car transform */ }
      this.group.updateMatrixWorld(true);
      const inv = new THREE.Matrix4().copy(this.group.matrixWorld).invert();
      const wp = new THREE.Vector3(...o.doorOff.pos).applyMatrix4(inv);
      this.door.position.copy(wp); this.door.rotation.set(o.doorOff.rot[0], o.doorOff.rot[1] - o.yaw, o.doorOff.rot[2]);
    } else { this.door.position.set(0.75, 0.3, 0.92); this.door.rotation.set(0, 0, 0); }
  }
}

// ---------------- props drawn on canvases ----------------
const cv = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};
/** a simple bean-head face drawing on a canvas (for posters and the family photo) */
export const drawBean = (g: CanvasRenderingContext2D, x: number, y: number, s: number, o: { skin: string; hair: string; shirt: string; glasses?: boolean; beard?: string; curly?: boolean; long?: boolean; spiky?: boolean }) => {
  g.save(); g.translate(x, y); g.scale(s, s); g.lineWidth = 5; g.strokeStyle = "#1a0f12";
  g.fillStyle = o.shirt; g.beginPath(); g.ellipse(0, 150, 70, 60, 0, Math.PI, 0); g.lineTo(70, 190); g.lineTo(-70, 190); g.closePath(); g.fill(); g.stroke();
  if (o.long) { g.fillStyle = o.hair; g.beginPath(); g.ellipse(0, 40, 82, 110, 0, 0, Math.PI * 2); g.fill(); g.stroke(); }
  g.fillStyle = o.skin; g.beginPath(); g.ellipse(0, 20, 72, 82, 0, 0, Math.PI * 2); g.fill(); g.stroke();
  g.fillStyle = o.hair; g.beginPath();
  if (o.spiky) { g.moveTo(-74, 10); for (let k = 0; k <= 8; k++) g.lineTo(-74 + k * 18.5, k % 2 ? -88 : -50); g.lineTo(74, 10); g.quadraticCurveTo(0, -40, -74, 10); }
  else if (o.curly) { for (let k = 0; k < 9; k++) { g.moveTo(-64 + k * 16 + 18, -40); g.arc(-64 + k * 16, -40 - 12 * Math.sin(k), 20, 0, Math.PI * 2); } }
  else g.ellipse(0, -30, 74, 48, 0, Math.PI, 0);
  g.fill(); g.stroke();
  if (o.beard) { g.fillStyle = o.beard; g.beginPath(); g.ellipse(0, 70, 52, 34, 0, 0, Math.PI); g.fill(); g.stroke(); }
  g.fillStyle = "#1a0f12"; for (const ex of [-26, 26]) { g.beginPath(); g.ellipse(ex, 18, 8, 11, 0, 0, Math.PI * 2); g.fill(); }
  if (o.glasses) { g.lineWidth = 5; for (const ex of [-26, 26]) { g.beginPath(); g.arc(ex, 18, 20, 0, Math.PI * 2); g.stroke(); } g.beginPath(); g.moveTo(-6, 18); g.lineTo(6, 18); g.stroke(); }
  g.lineWidth = 5; g.beginPath(); g.arc(0, 44, 16, 0.2, Math.PI - 0.2); g.stroke();
  g.restore();
};
export const DAD_LOOK = { skin: "#f0c4a0", hair: "#3a2a1e", shirt: "#b8402e", glasses: true, beard: "#3a2a1e" };
export const BOY_LOOK = { skin: "#f6d8bc", hair: "#141418", shirt: "#8a8e96", glasses: true };
let texCache: Record<string, THREE.Texture> | null = null;
export const propTex = () => {
  if (texCache) return texCache;
  const poster = (seed: number, look: Parameters<typeof drawBean>[4]) => cv(384, 512, (g) => {
    g.fillStyle = "#f2ecd8"; g.fillRect(0, 0, 384, 512);
    g.fillStyle = "rgba(120,100,70,0.12)"; for (let i = 0; i < 40; i++) g.fillRect(hsh(i, seed) * 384, hsh(i, seed + 1) * 512, 30, 3);
    g.fillStyle = "#1a1a1a"; g.font = "bold 76px DejaVu Sans, Arial, sans-serif"; g.textAlign = "center"; g.fillText("MISSING", 192, 92);
    g.fillStyle = "#ffffff"; g.fillRect(72, 118, 240, 250); g.strokeStyle = "#1a1a1a"; g.lineWidth = 4; g.strokeRect(72, 118, 240, 250);
    drawBean(g, 192, 210, 1.05, look);
    g.fillStyle = "#3a3a3a"; for (let k = 0; k < 4; k++) g.fillRect(60, 400 + k * 26, 264 - (k % 2) * 60, 10);
  });
  const photo = cv(640, 480, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 480); gr.addColorStop(0, "#8ec4ee"); gr.addColorStop(0.62, "#cfe6f6"); gr.addColorStop(0.63, "#7cbf5a"); gr.addColorStop(1, "#5aa046");
    g.fillStyle = gr; g.fillRect(0, 0, 640, 480);
    g.fillStyle = "#fff6c8"; g.beginPath(); g.arc(560, 70, 40, 0, Math.PI * 2); g.fill();
    drawBean(g, 400, 230, 1.35, DAD_LOOK); drawBean(g, 210, 290, 1.0, BOY_LOOK);
  });
  const phone = cv(128, 256, (g) => { g.fillStyle = "#14161c"; g.fillRect(0, 0, 128, 256); const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "#5ad0ff"); gr.addColorStop(1, "#2a6aff"); g.fillStyle = gr; g.fillRect(10, 18, 108, 210);
    g.fillStyle = "#3ee07a"; g.beginPath(); g.arc(64, 190, 18, 0, Math.PI * 2); g.fill(); g.fillStyle = "#fff"; g.fillRect(40, 60, 48, 48); });
  texCache = { poster0: poster(1, DAD_LOOK), poster1: poster(2, { skin: "#f3cfae", hair: "#c8a050", shirt: "#4a7ac0", long: true }), poster2: poster(3, { skin: "#e8b890", hair: "#5a3a22", shirt: "#3a8a5a" }), photo, phone };
  return texCache;
};
