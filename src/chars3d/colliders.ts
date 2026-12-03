// chars3d WORLD COLLISION: characters never stand in, walk through or reach into walls, doors, houses and props.
//   WorldColliders       static collider registry (oriented boxes + capsules, tagged), XZ grid broadphase
//     .fromObject(root)  auto-derive from world meshes: Batch pieces (userData.colliderPieces, exact boxes) and loose
//                        meshes (their geometry bounding box). Opt out per object/subtree: userData.noCollide = true.
//     .addBox / .addOBB / .addCapsule / .addDynamic   manual adds (dynamic ones are cleared by beginFrame())
//   Body model: ellipsoids (head incl. hair/hat bbox, torso, pelvis/skirt, feet) + capsule samples (legs, arms, hands)
//   built from the solved pose by Char3DRig (rig.ts). The rig pushes its ROOT out horizontally (stays on the ground),
//   slides walk paths along walls (marchPath, sampled in t, no state between frames) and pulls hands back with arm IK.
// Everything is pure: the registry is static, visibility is read at query time, nothing depends on the previous frame.
// Global switch: --props='{"chars3dCollide":false}' (or setWorldCollideGlobal(false) in node QA).
import * as THREE from "three";
import { getInputProps } from "remotion";

export type ColliderTag = string;
export type OBBCollider = { kind: "obb"; id: number; c: THREE.Vector3; q: THREE.Quaternion; qi: THREE.Quaternion; h: THREE.Vector3; aabb: THREE.Box3; tag: ColliderTag; src?: THREE.Object3D; dyn?: boolean };
export type CapsuleCollider = { kind: "capsule"; id: number; a: THREE.Vector3; b: THREE.Vector3; r: number; aabb: THREE.Box3; tag: ColliderTag; src?: THREE.Object3D; dyn?: boolean };
export type Collider = OBBCollider | CapsuleCollider;
/** one recorded Batch piece (build.ts): geometry-space box + the matrix the piece was added with (mesh space) */
export type ColliderPiece = { min: [number, number, number]; max: [number, number, number]; m: number[] | null; tag?: string; /** rotation of the box frame in geometry space (x, y, z, w): a slanted quad / rotated box gets a tight box */ r?: [number, number, number, number] };

/** tightest simple box of a piece's vertices (geometry space): the axis-aligned box, or a box aligned to its first
 *  triangle's plane when that is much tighter (slanted roofs / awnings / ramps become thin slabs, rotated crates exact) */
export function fitPiece(pos: THREE.BufferAttribute | THREE.InterleavedBufferAttribute): Pick<ColliderPiece, "min" | "max" | "r"> {
  const n = pos.count, a = new THREE.Box3(), p = new THREE.Vector3();
  for (let i = 0; i < n; i++) a.expandByPoint(p.fromBufferAttribute(pos, i));
  const vol = (b: THREE.Box3) => { const s = b.getSize(new THREE.Vector3()); return Math.max(s.x, 1e-3) * Math.max(s.y, 1e-3) * Math.max(s.z, 1e-3); };
  const out: Pick<ColliderPiece, "min" | "max" | "r"> = { min: [a.min.x, a.min.y, a.min.z], max: [a.max.x, a.max.y, a.max.z] };
  const p0 = new THREE.Vector3(), p1 = new THREE.Vector3(), p2 = new THREE.Vector3();
  for (let i = 0; i + 2 < n; i += 3) {
    p0.fromBufferAttribute(pos, i); p1.fromBufferAttribute(pos, i + 1); p2.fromBufferAttribute(pos, i + 2);
    const u = p1.clone().sub(p0), w = p2.clone().sub(p0), nn = new THREE.Vector3().crossVectors(u, w);
    if (nn.lengthSq() < 1e-12 || u.lengthSq() < 1e-12) continue;
    nn.normalize(); u.normalize();
    if (Math.max(Math.abs(nn.x), Math.abs(nn.y), Math.abs(nn.z)) > 0.999) break; // already axis-aligned
    const v = new THREE.Vector3().crossVectors(nn, u).normalize();
    const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(u, v, nn)), qi = q.clone().invert(), b = new THREE.Box3();
    for (let j = 0; j < n; j++) b.expandByPoint(p.fromBufferAttribute(pos, j).applyQuaternion(qi));
    if (vol(b) < vol(a) * 0.6) { out.min = [b.min.x, b.min.y, b.min.z]; out.max = [b.max.x, b.max.y, b.max.z]; out.r = [q.x, q.y, q.z, q.w]; }
    break;
  }
  return out;
}

/** a body part in world space: an ellipsoid (centre, rotation, semi-axes) */
export type BodyPart = { c: THREE.Vector3; q: THREE.Quaternion; r: THREE.Vector3; part: string; limb?: boolean; sphere?: boolean };
/** per character, per frame: what the character can collide with (heights in world metres) */
export type CollideCtx = {
  /** neckY = the head CENTRE height: a collider whose bottom is above it is "overhead" (lintel, awning, beam) */
  feetY: number; hipsY: number; hips: THREE.Vector3; neckY: number; scale: number; /** hips well below standing height: sitting / kneeling */ seated?: boolean;
  ignore?: string[]; /** push the root away from overhead colliders too (default: they are skipped for the root push) */ overhead?: boolean;
};
export type Hit = { depth: number; n: THREE.Vector3; col: Collider; part: string };

let GLOBAL: boolean | null = null;
/** node QA / tests: force the world-collision layer on or off (null = read the input props) */
export function setWorldCollideGlobal(v: boolean | null) { GLOBAL = v; }
export function worldCollideGlobal(): boolean {
  if (GLOBAL !== null) return GLOBAL;
  try { const ip = (getInputProps() as { chars3dCollide?: unknown }).chars3dCollide; return !(ip === false || ip === "off" || ip === 0); } catch { return true; }
}

const V = () => new THREE.Vector3();
const visibleChain = (o?: THREE.Object3D) => { for (let p: THREE.Object3D | null | undefined = o; p; p = p.parent) if (!p.visible) return false; return true; };
const flagged = (o: THREE.Object3D, k: string) => { for (let p: THREE.Object3D | null = o; p; p = p.parent) if ((p.userData as Record<string, unknown>)[k]) return true; return false; };

export type FromObjectOpts = {
  /** include loose meshes (their geometry bbox) as well as Batch pieces (default true) */
  loose?: boolean;
  /** skip pieces whose largest world extent is above this (sky domes, ground planes), default 120 m */
  maxSize?: number;
  /** skip subtrees (e.g. the character pool root) */
  exclude?: THREE.Object3D[];
  /** tag a mesh / piece (default: piece tag, material name, or "wall" for tall pieces, "prop" otherwise) */
  tagOf?: (mesh: THREE.Mesh, piece?: ColliderPiece) => string | null;
};

export class WorldColliders {
  readonly list: Collider[] = [];
  private dyn: Collider[] = [];
  private grid = new Map<string, number[]>();
  private big: number[] = [];
  private nextId = 1;
  private stamp: Uint32Array = new Uint32Array(256); private stampN = 0;
  static CELL = 2;
  /** warnings already logged (placement helper) */
  private warned = new Set<string>();

  get size() { return this.list.length + this.dyn.length; }

  private insert(c: Collider) {
    const i = this.list.length; this.list.push(c);
    const C = WorldColliders.CELL, b = c.aabb;
    if (b.max.x - b.min.x > 40 || b.max.z - b.min.z > 40) { this.big.push(i); return; }
    for (let x = Math.floor(b.min.x / C); x <= Math.floor(b.max.x / C); x++) for (let z = Math.floor(b.min.z / C); z <= Math.floor(b.max.z / C); z++) {
      const k = x + "," + z, l = this.grid.get(k); if (l) l.push(i); else this.grid.set(k, [i]);
    }
  }
  private obb(c: THREE.Vector3, q: THREE.Quaternion, h: THREE.Vector3, tag: string, src?: THREE.Object3D): OBBCollider {
    const aabb = new THREE.Box3(), m = new THREE.Matrix3().setFromMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(q)), e = m.elements;
    const ex = Math.abs(e[0]) * h.x + Math.abs(e[3]) * h.y + Math.abs(e[6]) * h.z, ey = Math.abs(e[1]) * h.x + Math.abs(e[4]) * h.y + Math.abs(e[7]) * h.z, ez = Math.abs(e[2]) * h.x + Math.abs(e[5]) * h.y + Math.abs(e[8]) * h.z;
    aabb.min.set(c.x - ex, c.y - ey, c.z - ez); aabb.max.set(c.x + ex, c.y + ey, c.z + ez);
    return { kind: "obb", id: this.nextId++, c: c.clone(), q: q.clone(), qi: q.clone().invert(), h: h.clone(), aabb, tag, src };
  }
  /** axis-aligned box (world) */
  addBox(min: THREE.Vector3 | [number, number, number], max: THREE.Vector3 | [number, number, number], tag = "prop", src?: THREE.Object3D) {
    const a = Array.isArray(min) ? new THREE.Vector3(...min) : min, b = Array.isArray(max) ? new THREE.Vector3(...max) : max;
    const c = this.obb(a.clone().add(b).multiplyScalar(0.5), new THREE.Quaternion(), b.clone().sub(a).multiplyScalar(0.5), tag, src); this.insert(c); return c;
  }
  /** oriented box (world): centre, rotation, half extents */
  addOBB(center: THREE.Vector3, q: THREE.Quaternion, half: THREE.Vector3, tag = "prop", src?: THREE.Object3D) { const c = this.obb(center, q, half, tag, src); this.insert(c); return c; }
  /** capsule (world): segment a-b, radius r (posts, tree trunks, columns) */
  addCapsule(a: THREE.Vector3, b: THREE.Vector3, r: number, tag = "prop", src?: THREE.Object3D) {
    const aabb = new THREE.Box3().setFromPoints([a, b]).expandByScalar(r);
    const c: CapsuleCollider = { kind: "capsule", id: this.nextId++, a: a.clone(), b: b.clone(), r, aabb, tag, src }; this.insert(c); return c;
  }
  /** a collider that lives for one frame only (a door that moves, a prop placed by the stage): cleared by beginFrame() */
  addDynamic(c: { min: THREE.Vector3; max: THREE.Vector3 } | { center: THREE.Vector3; q: THREE.Quaternion; half: THREE.Vector3 }, tag = "dynamic") {
    const o = "min" in c ? this.obb(c.min.clone().add(c.max).multiplyScalar(0.5), new THREE.Quaternion(), c.max.clone().sub(c.min).multiplyScalar(0.5), tag) : this.obb(c.center, c.q, c.half, tag);
    o.dyn = true; this.dyn.push(o); return o;
  }
  beginFrame() { this.dyn.length = 0; }

  /** an OBB from a local box (min/max) under a world matrix (rotation + scale + translation) */
  private fromLocalBox(min: THREE.Vector3, max: THREE.Vector3, mw: THREE.Matrix4, tag: string, src?: THREE.Object3D) {
    const c = min.clone().add(max).multiplyScalar(0.5).applyMatrix4(mw), h = max.clone().sub(min).multiplyScalar(0.5);
    const e = mw.elements, sx = Math.hypot(e[0], e[1], e[2]), sy = Math.hypot(e[4], e[5], e[6]), sz = Math.hypot(e[8], e[9], e[10]);
    if (sx < 1e-9 || sy < 1e-9 || sz < 1e-9) return null;
    const rot = new THREE.Matrix4().set(e[0] / sx, e[4] / sy, e[8] / sz, 0, e[1] / sx, e[5] / sy, e[9] / sz, 0, e[2] / sx, e[6] / sy, e[10] / sz, 0, 0, 0, 0, 1);
    const q = new THREE.Quaternion().setFromRotationMatrix(rot);
    return this.obb(c, q, new THREE.Vector3(h.x * sx, h.y * sy, h.z * sz), tag, src);
  }

  /** auto-derive static colliders from a world subtree (call once, after the world is built: deterministic) */
  fromObject(root: THREE.Object3D, o: FromObjectOpts = {}) {
    const loose = o.loose ?? true, maxSize = o.maxSize ?? 120, ex = new Set(o.exclude ?? []);
    root.updateWorldMatrix(true, true);
    const skipMat = (mt: THREE.Material | THREE.Material[]) => { const m = Array.isArray(mt) ? mt[0] : mt; return !m || m.transparent || m.blending !== THREE.NormalBlending || m.depthWrite === false || m.colorWrite === false || m.visible === false; };
    let n0 = this.list.length;
    const walk = (obj: THREE.Object3D) => {
      if (ex.has(obj) || (obj.userData as { noCollide?: boolean }).noCollide) return;
      const mesh = obj as THREE.Mesh;
      if (mesh.isMesh && !(mesh as unknown as THREE.InstancedMesh).isInstancedMesh && !(obj as unknown as { _c3hull?: unknown })._c3hull) {
        const pieces = (mesh.userData as { colliderPieces?: ColliderPiece[] }).colliderPieces;
        const want = (mesh.userData as { collide?: boolean }).collide;
        if (pieces) {
          for (const p of pieces) {
            let mw = p.m ? new THREE.Matrix4().multiplyMatrices(mesh.matrixWorld, new THREE.Matrix4().fromArray(p.m)) : mesh.matrixWorld;
            if (p.r) mw = mw.clone().multiply(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion(...p.r)));
            const tag = o.tagOf?.(mesh, p) ?? p.tag ?? "";
            const c = this.fromLocalBox(new THREE.Vector3(...p.min), new THREE.Vector3(...p.max), mw, tag, mesh);
            if (!c) continue;
            const s = c.aabb.getSize(V()); if (Math.max(s.x, s.y, s.z) > maxSize) continue;
            if (!c.tag) c.tag = s.y >= 1.8 ? "wall" : "prop";
            this.insert(c);
          }
        } else if ((loose || want) && !skipMat(mesh.material) && mesh.geometry) {
          const g = mesh.geometry; if (!g.boundingBox) g.computeBoundingBox();
          const bb = g.boundingBox!;
          if (!bb.isEmpty()) {
            const tag = o.tagOf?.(mesh) ?? (mesh.userData as { collideTag?: string }).collideTag ?? "";
            const c = this.fromLocalBox(bb.min, bb.max, mesh.matrixWorld, tag, mesh);
            if (c) { const s = c.aabb.getSize(V()); if (Math.max(s.x, s.y, s.z) <= maxSize) { if (!c.tag) c.tag = s.y >= 1.8 ? "wall" : "prop"; this.insert(c); } }
          }
        }
      }
      for (const ch of obj.children) walk(ch);
    };
    walk(root);
    n0 = this.list.length - n0;
    return n0;
  }

  /** colliders whose AABB overlaps `box` and whose source is visible now (deterministic order) */
  query(box: THREE.Box3, out: Collider[] = []): Collider[] {
    out.length = 0;
    if (++this.stampN === 0xffffffff) { this.stamp.fill(0); this.stampN = 1; }
    if (this.stamp.length < this.list.length) { const s = new Uint32Array(this.list.length * 2); s.set(this.stamp); this.stamp = s; }
    const C = WorldColliders.CELL, ids: number[] = [];
    for (let x = Math.floor(box.min.x / C); x <= Math.floor(box.max.x / C); x++) for (let z = Math.floor(box.min.z / C); z <= Math.floor(box.max.z / C); z++) {
      const l = this.grid.get(x + "," + z); if (!l) continue;
      for (const i of l) if (this.stamp[i] !== this.stampN) { this.stamp[i] = this.stampN; ids.push(i); }
    }
    for (const i of this.big) ids.push(i);
    ids.sort((a, b) => a - b);
    const vis = new Map<THREE.Object3D, boolean>();
    const shown = (o?: THREE.Object3D) => { if (!o) return true; let v = vis.get(o); if (v === undefined) { v = visibleChain(o); vis.set(o, v); } return v; };
    for (const i of ids) { const c = this.list[i]; if (c.aabb.intersectsBox(box) && shown(c.src)) out.push(c); }
    for (const c of this.dyn) if (c.aabb.intersectsBox(box)) out.push(c);
    return out;
  }

  /** collider skipped for this character: support (floor, curb, steps under the feet), seat (furniture under the hips), overhead, ignored tag */
  skip(c: Collider, k: CollideCtx, root: boolean) {
    const b = c.aabb, s = k.scale;
    if (c.tag === "foliage" || (k.ignore && k.ignore.includes(c.tag))) return true; // tree canopies are soft
    if (b.max.y <= k.feetY + Math.max(0.22, 0.12 * s)) return true;                 // under the feet: walkable
    if (c.tag === "stairs" && b.max.y <= k.hipsY) return true;                        // the flight being climbed: steps below the hips are terrain
    if (b.max.y <= k.hipsY + 0.06 * s && (k.seated || (k.hips.x > b.min.x - 0.05 && k.hips.x < b.max.x + 0.05 && k.hips.z > b.min.z - 0.05 && k.hips.z < b.max.z + 0.05))) return true; // a seat / bed / pile under the hips (seated: also the chair legs / frame)
    if (root && k.overhead !== true && isOverhead(c, k)) return true;               // lintels, awnings, beams: the root is not shoved by its hair
    return false;
  }
}

/** a piece hanging above the head centre AND at door-lintel height (>= 1.9 m over the feet), or tagged "overhead":
 *  lintels, awnings, beams, lantern brackets. Window frames / shelves at head height are NOT overhead (they push). */
export function isOverhead(c: Collider, k: CollideCtx) {
  if (c.tag === "overhead") return true;
  return c.aabb.min.y >= k.neckY && c.aabb.min.y >= k.feetY + 1.9;
}

// ---------------- distance queries ----------------
const _l = V(), _q = V();
/** signed distance from p to a collider (negative inside) and the outward normal at the closest feature */
export function signedDist(c: Collider, p: THREE.Vector3, n: THREE.Vector3): number {
  if (c.kind === "capsule") {
    const ab = _q.copy(c.b).sub(c.a), t = THREE.MathUtils.clamp(_l.copy(p).sub(c.a).dot(ab) / Math.max(1e-12, ab.lengthSq()), 0, 1);
    const cp = ab.multiplyScalar(t).add(c.a); n.copy(p).sub(cp); const d = n.length();
    if (d < 1e-9) { n.set(1, 0, 0); return -c.r; }
    n.divideScalar(d); return d - c.r;
  }
  const l = _l.copy(p).sub(c.c).applyQuaternion(c.qi), h = c.h;
  const qx = THREE.MathUtils.clamp(l.x, -h.x, h.x), qy = THREE.MathUtils.clamp(l.y, -h.y, h.y), qz = THREE.MathUtils.clamp(l.z, -h.z, h.z);
  const dx = l.x - qx, dy = l.y - qy, dz = l.z - qz, d2 = dx * dx + dy * dy + dz * dz;
  if (d2 > 1e-14) { const d = Math.sqrt(d2); n.set(dx / d, dy / d, dz / d).applyQuaternion(c.q); return d; }
  // inside: exit through the nearest face
  const fx = h.x - Math.abs(l.x), fy = h.y - Math.abs(l.y), fz = h.z - Math.abs(l.z);
  if (fx <= fy && fx <= fz) { n.set(Math.sign(l.x) || 1, 0, 0); n.applyQuaternion(c.q); return -fx; }
  if (fz <= fy) { n.set(0, 0, Math.sign(l.z) || 1); n.applyQuaternion(c.q); return -fz; }
  n.set(0, Math.sign(l.y) || 1, 0); n.applyQuaternion(c.q); return -fy;
}
/** inside an OBB, the nearest HORIZONTAL exit (for the root push: never push up / down) */
function horizontalExit(c: Collider, p: THREE.Vector3, n: THREE.Vector3): number {
  if (c.kind === "capsule") { const d = signedDist(c, p, n); n.y = 0; if (n.lengthSq() < 1e-8) n.set(1, 0, 0); n.normalize(); return d; }
  const l = _l.copy(p).sub(c.c).applyQuaternion(c.qi), h = c.h;
  let best = Infinity;
  for (let a = 0; a < 3; a++) {
    const ax = new THREE.Vector3(a === 0 ? 1 : 0, a === 1 ? 1 : 0, a === 2 ? 1 : 0).applyQuaternion(c.q);
    const hor = Math.hypot(ax.x, ax.z); if (hor < 0.6) continue;
    const la = a === 0 ? l.x : a === 1 ? l.y : l.z, ha = a === 0 ? h.x : a === 1 ? h.y : h.z;
    const f = (ha - Math.abs(la)) / hor;
    if (f < best) { best = f; n.set(ax.x, 0, ax.z).normalize().multiplyScalar(Math.sign(la) || 1); }
  }
  if (best === Infinity) { n.set(1, 0, 0); return 0; }
  return -best;
}
/** ellipsoid support radius along unit n */
const _n2 = V();
export function supportR(p: BodyPart, n: THREE.Vector3) {
  if (p.sphere) return p.r.x;
  const l = _n2.copy(n).applyQuaternion(p.q.clone().invert());
  return Math.hypot(p.r.x * l.x, p.r.y * l.y, p.r.z * l.z);
}
/** penetration depth of a body part into a collider (> 0 = inside), with the push direction (unit, world) */
export function partPen(c: Collider, p: BodyPart, n: THREE.Vector3): number {
  const d = signedDist(c, p.c, n);
  return supportR(p, n) - d;
}

export function partsBox(parts: BodyPart[], pad = 0) {
  const b = new THREE.Box3();
  for (const p of parts) { const r = Math.max(p.r.x, p.r.y, p.r.z) + pad; b.expandByPoint(_q.copy(p.c).addScalar(r)); b.expandByPoint(_q.copy(p.c).addScalar(-r)); }
  return b;
}

/** horizontal push (world XZ) that moves a rigid set of body parts out of every collider it touches.
 *  Gauss-Seidel over colliders (adjacent pieces never double-push), 3 sweeps. Returns the push and what is left. */
export function resolveParts(W: WorldColliders, parts: BodyPart[], k: CollideCtx, tol = 0.002, sweeps = 3) {
  const push = V(), n = V(), cols = W.query(partsBox(parts, 0.6), []);
  const live = cols.filter((c) => !W.skip(c, k, true));
  for (let s = 0; s < sweeps; s++) {
    let moved = false;
    for (const c of live) {
      let best = tol, bn: THREE.Vector3 | null = null;
      for (const p of parts) {
        if (p.limb) continue;
        const pc = _q.copy(p.c).add(push), d = signedDist(c, pc, n);
        let pen: number, dir: THREE.Vector3;
        if (d < 0) { const hd = horizontalExit(c, pc, n); pen = supportR(p, n) - hd; dir = n.clone(); }
        else {
          const hor = Math.hypot(n.x, n.z);
          if (hor < 0.5) continue; // the contact is above / below (a ceiling, a seat edge): never push the root up or down
          const sr = supportR(p, n); pen = (sr - d) / hor; dir = new THREE.Vector3(n.x, 0, n.z).divideScalar(hor);
        }
        if (pen > best) { best = pen; bn = dir; }
      }
      if (bn) { push.addScaledVector(bn, best); moved = true; }
    }
    if (!moved) break;
  }
  return push;
}

/** deepest penetration of each part (QA / limb clamp). `root` = apply the root's skip rules (overhead skipped) */
export function partHits(W: WorldColliders, parts: BodyPart[], k: CollideCtx, root = false): Hit[] {
  const out: Hit[] = [], n = V(), cols = W.query(partsBox(parts, 0.1), []);
  for (const p of parts) {
    let best: Hit | null = null;
    for (const c of cols) {
      if (W.skip(c, k, root)) continue;
      const pen = partPen(c, p, n);
      if (pen > 0 && (!best || pen > best.depth)) best = { depth: pen, n: n.clone(), col: c, part: p.part };
    }
    if (best) out.push(best);
  }
  return out;
}

/** placement helper: nearest spot (rings up to `maxR` m) where the parts (moved rigidly) touch nothing; null = none */
export function freeSpot(W: WorldColliders, parts: BodyPart[], k: CollideCtx, maxR = 1.6, step = 0.08) {
  const test = (off: THREE.Vector3) => {
    const moved = parts.map((p) => ({ ...p, c: p.c.clone().add(off) }));
    const hk = { ...k, hips: k.hips.clone().add(off) };
    return partHits(W, moved, hk, true).every((h) => h.depth <= 0.004 || parts.find((p) => p.part === h.part)?.limb);
  };
  for (let r = step; r <= maxR + 1e-6; r += step) {
    const nd = Math.max(8, Math.round((2 * Math.PI * r) / step));
    for (let i = 0; i < nd; i++) { const a = (i / nd) * Math.PI * 2, off = new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r); if (test(off)) return off; }
  }
  return null;
}

/** log once per key (placement warnings) */
export function warnOnce(W: WorldColliders, key: string, msg: string) {
  if ((W as unknown as { warned: Set<string> }).warned.has(key)) return;
  (W as unknown as { warned: Set<string> }).warned.add(key);
  console.warn(msg);
}
