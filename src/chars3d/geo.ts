// chars3d geometry: the bean head profile (+ shells that hug it: face decal, hair, hats), lathes for torso/skirt,
// and LimbTube, a single-bend stick limb rebuilt in place each frame (fixed vertex count, analytic normals).
import * as THREE from "three";

export const sstep = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

// ---------------- head ----------------
/** w/h/d = metres; chin 0 round .. 1 narrow jaw; p = shape exponent (1 = ellipse, < 1 boxier "bean") */
export type HeadShape = { w: number; h: number; d: number; chin: number; p: number };
/** profile radius fraction (0..1) at height fraction y (0 chin .. 1 crown) */
export const headR = (y: number, s: HeadShape) => {
  const b = Math.max(0, 4 * y * (1 - y));
  let r = Math.pow(b, 0.5 * s.p);
  r *= 1 - s.chin * 0.24 * sstep(0.55, 0.0, y);   // narrower jaw
  r *= 1 + 0.035 * sstep(0.45, 0.8, y);            // fuller cranium (bean)
  return r;
};
/** point on the head surface: a = angle from the front (+z) toward +x (its left), y = height fraction, inflate >= 1 */
export const headPoint = (s: HeadShape, a: number, y: number, inflate = 1, out = new THREE.Vector3()) => {
  const r = headR(y, s) * inflate;
  return out.set(Math.sin(a) * r * s.w * 0.5, (0.5 + (y - 0.5) * inflate) * s.h, Math.cos(a) * r * s.d * 0.5); // inflate about the head centre
};
export const headNormal = (s: HeadShape, a: number, y: number, out = new THREE.Vector3()) => {
  const e = 1e-3, p = headPoint(s, a, y), pa = headPoint(s, a + e, y).sub(p), py = headPoint(s, a, y + e).sub(p);
  return out.crossVectors(pa, py).normalize();
};

export function headGeo(s: HeadShape, seg = 40, rings = 28) {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= rings; i++) { const th = (i / rings) * Math.PI, y = (1 - Math.cos(th)) * 0.5; pts.push(new THREE.Vector2(Math.max(1e-4, headR(y, s)), y * s.h)); }
  pts[0].x = 0; pts[rings].x = 0;
  const g = new THREE.LatheGeometry(pts, seg, Math.PI, Math.PI * 2); // seam at the back, u = 0.5 at the front
  g.scale(s.w * 0.5, 1, s.d * 0.5);
  return g;
}

/** a shell that hugs the head: grid over angle a (from the front) and height; yTop/yBot/inflate may vary with a.
 *  uv: u = across a (left->right on a front view), v = 1 at the top. Front faces outward. */
export function shellGeo(s: HeadShape, o: {
  aMin: number; aMax: number; yTop: (a: number) => number; yBot: (a: number) => number;
  inflate: (y: number, a: number) => number; segA?: number; segY?: number;
}) {
  const sa = o.segA ?? 40, sy = o.segY ?? 18, pos: number[] = [], uv: number[] = [], idx: number[] = [], p = new THREE.Vector3();
  for (let i = 0; i <= sa; i++) {
    const u = i / sa, a = o.aMin + (o.aMax - o.aMin) * u, yt = o.yTop(a), yb = o.yBot(a);
    for (let j = 0; j <= sy; j++) {
      const v = j / sy, y = yt + (yb - yt) * v;
      headPoint(s, a, y, o.inflate(y, a), p); pos.push(p.x, p.y, p.z); uv.push(u, 1 - v);
    }
  }
  const W = sy + 1;
  for (let i = 0; i < sa; i++) for (let j = 0; j < sy; j++) {
    const a = i * W + j, b = (i + 1) * W + j, c = i * W + j + 1, d = (i + 1) * W + j + 1;
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  // a full turn: weld the seam normals
  if (Math.abs(o.aMax - o.aMin - Math.PI * 2) < 1e-3) {
    const n = g.getAttribute("normal") as THREE.BufferAttribute, v = new THREE.Vector3(), w = new THREE.Vector3();
    for (let j = 0; j <= sy; j++) { v.fromBufferAttribute(n, j); w.fromBufferAttribute(n, sa * W + j); v.add(w).normalize(); n.setXYZ(j, v.x, v.y, v.z); n.setXYZ(sa * W + j, v.x, v.y, v.z); }
  }
  return g;
}

/** lathe from a list of [radius, y] (bottom -> top), front at u = 0.5, scaled to an ellipse sx/sz */
export function latheGeo(prof: [number, number][], sx: number, sz: number, seg = 28) {
  const g = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(Math.max(0, r), y)), seg, Math.PI, Math.PI * 2);
  g.scale(sx, 1, sz);
  return g;
}

/** torso: rounded bean, height h, r(v) fraction of the half width */
export function torsoProfile(h: number, k = 3, pear = 0.1, n = 18): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i <= n; i++) {
    const v = i / n, e = Math.abs(2 * v - 1);
    let r = Math.pow(Math.max(0, 1 - Math.pow(e, k)), 1 / k);
    r *= (1 + pear * (1 - v)) * (1 - 0.1 * v);
    if (i === 0 || i === n) r = 0;
    out.push([r, v * h]);
  }
  return out;
}

// ---------------- limbs ----------------
export type Band = { from: number; to: number; r: number; color: THREE.Color; pat: 0 | 1 };
const RAD = 8;
/** stick limb through A (joint) -> B (elbow/knee) -> C (wrist/ankle) with one rounded bend. Bands colour it
 *  (sleeve, skin, pants, sock, cast) with a hard edge + a little cuff step where the radius changes. */
export class LimbTube {
  readonly geo = new THREE.BufferGeometry();
  private ts: { t: number; band: Band }[] = [];
  private pos: Float32Array; private nor: Float32Array;
  private dense = Array.from({ length: 33 }, () => new THREE.Vector3());
  private cum = new Float32Array(33);
  constructor(bands: Band[], segs = 12, private patScale = 6) {
    const cuts = new Set<number>(); for (const b of bands) { cuts.add(b.from); cuts.add(b.to); }
    const bandAt = (t: number, after: boolean) => bands.find((b) => (after ? t >= b.from && t < b.to : t > b.from && t <= b.to)) ?? bands[bands.length - 1];
    const tl: number[] = []; for (let i = 0; i <= segs; i++) tl.push(i / segs);
    for (const c of cuts) if (c > 0 && c < 1) tl.push(c);
    const uniq = [...new Set(tl.map((t) => Math.round(t * 1e5) / 1e5))].sort((a, b) => a - b);
    for (const t of uniq) {
      if (cuts.has(t) && t > 0 && t < 1) { this.ts.push({ t, band: bandAt(t, false) }, { t, band: bandAt(t, true) }); }
      else this.ts.push({ t, band: bandAt(Math.min(t, 0.99999), true) });
    }
    const R = this.ts.length, V = R * (RAD + 1);
    this.pos = new Float32Array(V * 3); this.nor = new Float32Array(V * 3);
    const col = new Float32Array(V * 3), pat = new Float32Array(V), uv = new Float32Array(V * 2), idx: number[] = [];
    for (let i = 0; i < R; i++) for (let k = 0; k <= RAD; k++) {
      const v = i * (RAD + 1) + k, b = this.ts[i].band;
      col.set([b.color.r, b.color.g, b.color.b], v * 3); pat[v] = b.pat; uv.set([k / RAD, 0], v * 2);
    }
    for (let i = 0; i < R - 1; i++) for (let k = 0; k < RAD; k++) {
      const a = i * (RAD + 1) + k, b = a + 1, c = a + RAD + 1, d = c + 1;
      idx.push(a, b, c, b, d, c);
    }
    this.geo.setAttribute("position", new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    this.geo.setAttribute("normal", new THREE.BufferAttribute(this.nor, 3).setUsage(THREE.DynamicDrawUsage));
    this.geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
    this.geo.setAttribute("aPat", new THREE.BufferAttribute(pat, 1));
    this.geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2).setUsage(THREE.DynamicDrawUsage));
    this.geo.setIndex(idx);
  }
  private static tA = new THREE.Vector3(); private static tB = new THREE.Vector3(); private static tC = new THREE.Vector3();
  update(A: THREE.Vector3, B: THREE.Vector3, C: THREE.Vector3, fillet = 0.32) {
    const T = LimbTube, d = this.dense, n = d.length - 1;
    const lab = A.distanceTo(B), lbc = B.distanceTo(C), f = fillet * Math.min(lab, lbc);
    const B1 = T.tA.copy(A).sub(B).setLength(f).add(B), B2 = T.tB.copy(C).sub(B).setLength(f).add(B);
    // dense polyline A -> B1, bezier B1 -B- B2, B2 -> C (11 / 11 / 11 samples)
    for (let i = 0; i <= n; i++) {
      const s = i / n;
      if (s <= 1 / 3) d[i].lerpVectors(A, B1, s * 3);
      else if (s <= 2 / 3) { const u = (s - 1 / 3) * 3, a = (1 - u) * (1 - u), b = 2 * u * (1 - u), c = u * u; d[i].set(B1.x * a + B.x * b + B2.x * c, B1.y * a + B.y * b + B2.y * c, B1.z * a + B.z * b + B2.z * c); }
      else d[i].lerpVectors(B2, C, (s - 2 / 3) * 3);
      this.cum[i] = i ? this.cum[i - 1] + d[i].distanceTo(d[i - 1]) : 0;
    }
    const L = this.cum[n] || 1e-6;
    const plane = T.tC.crossVectors(B.clone().sub(A), C.clone().sub(B));
    if (plane.lengthSq() < 1e-10) { const t0 = C.clone().sub(A).normalize(); plane.set(1, 0, 0).cross(t0); if (plane.lengthSq() < 1e-6) plane.set(0, 0, 1).cross(t0); }
    plane.normalize();
    const p = new THREE.Vector3(), tg = new THREE.Vector3(), n2 = new THREE.Vector3(), q = new THREE.Vector3();
    const uvA = this.geo.getAttribute("uv") as THREE.BufferAttribute;
    let j = 0;
    for (let i = 0; i < this.ts.length; i++) {
      const { t, band } = this.ts[i], target = t * L;
      while (j < n - 1 && this.cum[j + 1] < target) j++;
      const seg = Math.max(1e-6, this.cum[j + 1] - this.cum[j]), u = clamp((target - this.cum[j]) / seg, 0, 1);
      p.lerpVectors(d[j], d[j + 1], u); tg.subVectors(d[j + 1], d[j]).normalize();
      n2.crossVectors(tg, plane).normalize();
      const n1 = q.crossVectors(n2, tg).normalize();
      const r = band.r * (1 - 0.08 * t);
      for (let k = 0; k <= RAD; k++) {
        const an = (k / RAD) * Math.PI * 2, c = Math.cos(an), s = Math.sin(an), v = (i * (RAD + 1) + k) * 3;
        const nx = n1.x * c + n2.x * s, ny = n1.y * c + n2.y * s, nz = n1.z * c + n2.z * s;
        this.nor[v] = nx; this.nor[v + 1] = ny; this.nor[v + 2] = nz;
        this.pos[v] = p.x + nx * r; this.pos[v + 1] = p.y + ny * r; this.pos[v + 2] = p.z + nz * r;
        uvA.setY(i * (RAD + 1) + k, target * this.patScale);
      }
    }
    this.geo.attributes.position.needsUpdate = true; this.geo.attributes.normal.needsUpdate = true; uvA.needsUpdate = true;
    this.geo.computeBoundingSphere();
  }
}
