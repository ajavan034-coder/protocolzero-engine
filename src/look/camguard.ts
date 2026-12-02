// Camera guard (Hark, 2026-12-02): keeps the shot camera out of faces and walls, with the main subject in frame.
// Apply it LAST, after the short has positioned the camera for the frame (story camAt + cineDrift):
//     const rep = camGuard(cam, { subjects: world.camSubjects(), main: target, occluders: [world.activeGroup()] });
// It is a pure function of (desired camera, subjects, scene) at that frame, so it is deterministic and Remotion-safe.
// The face/body rules use C1 soft floors (no popping); the wall test is a raycast (can step at geometry edges, see guide).
//   1. face size: no head fills more than maxFace (0.7) of the frame height (headH x 1.15 for hair); heads off-axis or
//      behind the lens only keep an absolute clearance. The camera is pushed BACK along its own view ray (framing kept).
//   2. walls: a ray from the main subject to the camera; if world geometry is hit, the camera moves in front of it.
//      If that brings a face back over the limit, the FOV is widened (<= maxFov) instead.
//   3. framing: the main point (usually the main character's head) is softly rotated back inside |ndc| <= frame.
//   4. near plane: 0.4 x the nearest clearance, clamped to [nearMin, nearMax] (0.05..0.1 m by default).
// Opt-out: per call { enabled: false }, globally with --props='{"camGuard":false}'.
import * as THREE from "three";
import { getInputProps } from "remotion";

export type CamSubject = {
  /** head centre (world) and head height (world metres, without hair) */
  head: THREE.Vector3; headH: number;
  /** optional body point (chest) + its clearance radius */
  body?: THREE.Vector3; bodyR?: number;
  name?: string;
  /** an extra (crowd / passer-by): never pushes the camera; hidden for the frame when it would fill / enter the lens */
  extra?: boolean; hide?: () => void;
};
export type CamGuardOpts = {
  enabled?: boolean;
  subjects: CamSubject[];
  /** point to keep in frame (main character's head / focus); null = skip framing + use the view axis for the wall ray */
  main?: THREE.Vector3 | null;
  /** max fraction of the frame height a head may fill (default 0.7) */
  maxFace?: number;
  /** extreme close-up: allow a face up to ecuFace (default 1.25) of the frame height */
  ecu?: boolean; ecuFace?: number;
  /** world geometry the camera must stay in front of (raycast, recursive). Characters / hulls / sky / transparent skipped. */
  occluders?: THREE.Object3D[];
  /** gap kept in front of walls / around heads (m, default 0.12) */
  margin?: number;
  /** soft framing box for the main head centre in NDC (default x 0.65, y 0.8); 0 = off */
  frameX?: number; frameY?: number;
  maxFov?: number; nearMin?: number; nearMax?: number;
  /** largest push-back (m); default min(0.6, 0.4 x distance to main + 0.15) */
  maxPush?: number;
  /** which subjects are extras (default: subject.extra, i.e. a chars3d pool key ending in a digit); the main never is */
  isExtra?: (s: CamSubject) => boolean;
  /** extra filter for occluder meshes */
  skip?: (m: THREE.Mesh) => boolean;
};
export type CamGuardReport = {
  push: number; wall: number; fovAdd: number; reframe: number; near: number; hidden: number;
  /** largest head size in frame (fraction of frame height) after the guard, and before */
  face: number; face0: number; insideWall: boolean; mainInFrame: boolean; worst?: string;
};

export const camGuardEnabled = () => {
  const v = (getInputProps() as { camGuard?: unknown }).camGuard;
  return v !== false && v !== "off";
};

const sstep = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** C1 soft floor: identity above lo + w, lo below lo - w, quadratic blend between */
export const softFloor = (x: number, lo: number, w: number) => {
  const u = x - lo; if (u >= w) return x; if (u <= -w) return lo; return lo + ((u + w) * (u + w)) / (4 * w);
};
/** C1 soft clamp of |x| to lim (keeps sign) */
const softClampAbs = (x: number, lim: number, w: number) => { const a = Math.abs(x); if (a <= lim - w) return x; const y = lim - softFloor(lim - a, 0, w); return Math.sign(x) * y; };

const V = () => new THREE.Vector3();
const _f = V(), _v = V(), _p = V(), _d = V();
const ray = new THREE.Raycaster();

const _r = new THREE.Vector3(), _u = new THREE.Vector3(), _w = new THREE.Vector3();
/** 0..1 how much of a head (centre h, height H) is inside the frame of a camera at `from` with cam's orientation and
 *  vertical fov `fov`: 1 = fully in frame, fades to 0 as its nearest edge leaves the frame (+30 %), 0 behind the lens */
export function inFrameW(cam: THREE.PerspectiveCamera, from: THREE.Vector3, h: THREE.Vector3, H: number, fov = cam.fov) {
  _r.setFromMatrixColumn(cam.matrixWorld, 0).normalize(); _u.setFromMatrixColumn(cam.matrixWorld, 1).normalize(); cam.getWorldDirection(_w);
  _v.copy(h).sub(from); const z = _v.dot(_w); if (z <= 0.02) return 0;
  const tv = Math.tan((fov * Math.PI) / 360), th = tv * cam.aspect, rad = (H * 0.6) / z;
  const m = Math.max((Math.abs(_v.dot(_r)) / z - rad) / th, (Math.abs(_v.dot(_u)) / z - rad) / tv);
  return 1 - sstep(0.75, 1.5, m);
}
/** fraction of the frame height a head of height H at distance d fills (vertical fov in degrees) */
export const faceFrac = (H: number, d: number, fovDeg: number) => (H * 1.15) / Math.max(1e-4, 2 * d * Math.tan((fovDeg * Math.PI) / 360));

const isOccluder = (m: THREE.Mesh, skip?: (m: THREE.Mesh) => boolean) => {
  if (!m.isMesh || !m.visible) return false;
  const tag = m as unknown as { _c3hull?: string; isInstancedMesh?: boolean };
  if (tag._c3hull) return false;
  const mat = (Array.isArray(m.material) ? m.material[0] : m.material) as THREE.Material | undefined;
  if (!mat || mat.transparent || mat.depthWrite === false || mat.side === THREE.BackSide) return false;
  if (skip && skip(m)) return false;
  return true;
};
const visibleChain = (o: THREE.Object3D) => { for (let p: THREE.Object3D | null = o; p; p = p.parent) if (!p.visible) return false; return true; };

const firstHit = (occ: THREE.Object3D[], origin: THREE.Vector3, dir: THREE.Vector3, far: number, skip: ((m: THREE.Mesh) => boolean) | undefined, last: boolean) => {
  ray.set(origin, dir); ray.near = 0; ray.far = far; ray.layers.enableAll();
  let best = last ? -Infinity : Infinity;
  for (const root of occ) {
    if (!visibleChain(root)) continue;
    for (const h of ray.intersectObject(root, true)) {
      const m = h.object as THREE.Mesh;
      if (!isOccluder(m, skip) || !visibleChain(m)) continue;
      if (last) best = Math.max(best, h.distance); else { best = Math.min(best, h.distance); break; }
    }
  }
  return best;
};
/** distance along the ray (origin, dir) to the first occluder within `far`, or Infinity. Single-sided walls (planes /
 *  quads facing the other way) are caught by also casting from the far end back toward the origin. */
export function occluderHit(occ: THREE.Object3D[], origin: THREE.Vector3, dir: THREE.Vector3, far: number, skip?: (m: THREE.Mesh) => boolean) {
  const a = firstHit(occ, origin, dir, far, skip, false);
  const end = origin.clone().addScaledVector(dir, far), b = firstHit(occ, end, dir.clone().negate(), far, skip, true);
  return Math.min(a, b > -Infinity ? far - b : Infinity);
}

/** guard the camera in place (position / rotation / fov / near). Returns what it did (for QA). */
export function camGuard(cam: THREE.PerspectiveCamera, o: CamGuardOpts): CamGuardReport {
  const rep: CamGuardReport = { push: 0, wall: 0, fovAdd: 0, reframe: 0, near: cam.near, hidden: 0, face: 0, face0: 0, insideWall: false, mainInFrame: true };
  const isExtra = (s: CamSubject) => (o.isExtra ? o.isExtra(s) : !!s.extra) && !(o.main && s.head.distanceTo(o.main) < s.headH * 0.6);
  const all = o.subjects ?? [], extras = all.filter(isExtra), subs = all.filter((s) => !isExtra(s));
  const hidden = new Set<CamSubject>();
  const faceOf = () => { let m = 0; cam.getWorldDirection(_f);
    for (const s of subs) { if (hidden.has(s)) continue; const w = inFrameW(cam, cam.position, s.head, s.headH); if (w > 0) m = Math.max(m, faceFrac(s.headH, cam.position.distanceTo(s.head), cam.fov) * w); }
    return m; };
  rep.face0 = faceOf();
  if (o.enabled === false || !camGuardEnabled()) { rep.face = rep.face0; return rep; }
  cam.updateMatrixWorld();
  const margin = o.margin ?? 0.12, maxFace = o.ecu ? (o.ecuFace ?? 1.25) : (o.maxFace ?? 0.7), maxFov = o.maxFov ?? 62;
  const tanV = Math.tan((cam.fov * Math.PI) / 360);
  cam.getWorldDirection(_f);
  const p0 = cam.position.clone();
  // ---- 1. push back along the view ray (soft floor on the distance to every head / body) ----
  let push = 0;
  // shift BACK along the view ray that puts `pt` at (soft) distance >= D
  const need = (from: THREE.Vector3, pt: THREE.Vector3, D: number) => {
    _v.copy(from).sub(pt); const d = _v.length(); const d2 = softFloor(d, D, 0.5 * D);
    if (d2 <= d + 1e-6) return 0;
    const b = _f.dot(_v), c = d * d - d2 * d2, q = Math.sqrt(Math.max(0, b * b - c));   // t^2 - 2 b t + c = 0 (c <= 0)
    return Math.max(0, b + q);       // back along the view ray only
  };
  // the face rule's in-frame weight is taken at the DESIRED camera only (no feedback: backing off would pull an edge head
  // further into frame and the push would jump between fixed points); then a few distance passes from the moved position
  const Ds = subs.map((s) => {
    const Dabs = s.headH * 0.75 + margin, Dface = (s.headH * 1.15) / (maxFace * 2 * tanV);
    return Dabs + (Math.max(Dabs, Dface) - Dabs) * inFrameW(cam, p0, s.head, s.headH);   // in frame: face rule; else clearance
  });
  // a head out of frame / behind the lens that the camera sits in (over-the-shoulder, a character walking past the lens)
  // is culled for the frame instead of moving the camera: nothing of it would be seen but its inside (the black hull)
  const cull = subs.map((s) => inFrameW(cam, p0, s.head, s.headH) < 0.05 && p0.distanceTo(s.head) < s.headH * 0.75 + margin);
  const pc = p0.clone();
  for (let it = 0; it < 4; it++) {
    let step = 0;
    subs.forEach((s, i) => { if (cull[i]) return; step = Math.max(step, need(pc, s.head, Ds[i])); if (s.body) step = Math.max(step, need(pc, s.body, (s.bodyR ?? s.headH * 0.4) + margin)); });
    if (step < 1e-4) break;
    pc.addScaledVector(_f, -step); push += step;
  }
  // the push is soft-capped (maxPush, default 0.6 m or 40 % of the distance to the main point): a big dodge would rewrite
  // the shot; the rest of the face rule is met by a wider FOV (2b)
  const cap = o.maxPush ?? Math.min(0.6, o.main ? 0.4 * p0.distanceTo(o.main) + 0.15 : 0.6);
  push = push <= 0 ? 0 : cap - softFloor(cap - push, 0, 0.25 * cap) + 0; push = Math.min(push, cap);
  cam.position.addScaledVector(_f, -push); rep.push = push;
  // ---- 2. stay in front of walls: ray from the main subject (or the view axis) back to the camera ----
  let clearance = Infinity;
  if (o.occluders?.length) {
    const T = o.main ? o.main.clone() : p0.clone().addScaledVector(_f, 1.5);
    _d.copy(cam.position).sub(T); const L = _d.length();
    if (L > 1e-3) {
      _d.divideScalar(L);
      const h = occluderHit(o.occluders, T, _d, L + margin, o.skip);
      if (h < L + margin) {
        const L2 = Math.max(Math.min(L, 0.25), h - margin);
        rep.wall = L - L2; rep.insideWall = h < L; cam.position.copy(T).addScaledVector(_d, L2);
      }
      clearance = Math.min(clearance, Math.max(0, h - (cam.position.distanceTo(T))));
      // the camera's own back / sides: short probes so the near plane never cuts a wall right behind the lens
      for (const dir of [_p.copy(_f).negate(), V().setFromMatrixColumn(cam.matrixWorld, 0), V().setFromMatrixColumn(cam.matrixWorld, 0).negate(), V().setFromMatrixColumn(cam.matrixWorld, 1)])
        clearance = Math.min(clearance, occluderHit(o.occluders, cam.position, dir.normalize(), 1, o.skip));
    }
  }
  // ---- 2b. a wall stopped the push-back: widen the FOV so faces still fit ----
  let fov = cam.fov;
  for (const s of subs) {
    const d = cam.position.distanceTo(s.head), w = inFrameW(cam, cam.position, s.head, s.headH, fov);
    if (w <= 0) continue;
    const fr = faceFrac(s.headH, d, fov) * w;
    if (fr > maxFace) fov = Math.max(fov, Math.min(maxFov, (2 * Math.atan((s.headH * 1.15 * w) / (2 * d * maxFace)) * 180) / Math.PI));
  }
  rep.fovAdd = fov - cam.fov; cam.fov = fov;
  // ---- 3. soft framing: keep the main point inside the frame box ----
  const fx = o.frameX ?? 0.65, fy = o.frameY ?? 0.8;
  // framing only when the main point is a character's head (a flying prop / a deliberate tilt away is left alone)
  const mainHead = !!o.main && subs.some((s) => s.head.distanceTo(o.main!) < s.headH * 0.6);
  if (o.main && mainHead && (fx > 0 || fy > 0)) {
    cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const loc = cam.worldToLocal(o.main.clone());
    if (loc.z < -1e-3) {
      const tv = Math.tan((cam.fov * Math.PI) / 360), th = tv * cam.aspect;
      const x = loc.x / (-loc.z * th), y = loc.y / (-loc.z * tv);
      // fades out when the shot deliberately looks well away from the main head (|ndc| 1.6 -> 2.6): pans are not fought
      const wgt = 1 - sstep(1.6, 2.6, Math.max(Math.abs(x), Math.abs(y)));
      const x2 = fx > 0 ? x + (softClampAbs(x, fx, 0.12) - x) * wgt : x, y2 = fy > 0 ? y + (softClampAbs(y, fy, 0.12) - y) * wgt : y;
      const yaw = Math.atan(x * th) - Math.atan(x2 * th), pitch = Math.atan(y * tv) - Math.atan(y2 * tv);
      if (Math.abs(yaw) + Math.abs(pitch) > 1e-6) { cam.rotateY(-yaw); cam.rotateX(pitch); }
      rep.reframe = Math.abs(yaw) + Math.abs(pitch);
      rep.mainInFrame = (Math.abs(x2) <= 1 && Math.abs(y2) <= 1) || wgt < 0.5; // looking away on purpose is not a flag
    }
  }
  // ---- 3a. a character the lens still sits inside (POV / over-the-shoulder from inside a head): culled for the frame ----
  for (const s of subs) if (cam.position.distanceTo(s.head) < s.headH * 0.75 + margin * 0.5) { s.hide?.(); hidden.add(s); rep.hidden++; }
  // ---- 3b. extras that would fill the lens (a passer-by walking through the camera): hidden for this frame ----
  cam.getWorldDirection(_f);
  for (const s of extras) {
    const d = cam.position.distanceTo(s.head), inF = inFrameW(cam, cam.position, s.head, s.headH);
    const bodyIn = s.body ? cam.position.distanceTo(s.body) < (s.bodyR ?? s.headH * 0.4) + margin : false;
    if (d < s.headH * 0.75 + margin || bodyIn || faceFrac(s.headH, d, cam.fov) * inF > maxFace * 1.5) { s.hide?.(); rep.hidden++; }
  }
  // ---- 4. near plane from the clearance ----
  for (const s of subs) clearance = Math.min(clearance, Math.max(0, cam.position.distanceTo(s.head) - s.headH * 0.6));
  cam.near = THREE.MathUtils.clamp(0.4 * clearance, o.nearMin ?? 0.05, o.nearMax ?? 0.1);
  rep.near = cam.near;
  cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  rep.face = faceOf();
  if (rep.face > maxFace + 0.02) rep.worst = `face ${(rep.face * 100).toFixed(0)}% of frame (limit ${(maxFace * 100).toFixed(0)}%)`;
  else if (rep.insideWall) rep.worst = `camera was inside geometry (moved ${rep.wall.toFixed(2)} m)`;
  else if (!rep.mainInFrame) rep.worst = "main subject out of frame";
  return rep;
}

/** structural rig type (chars3d Char3DRig) so look/ does not import chars3d */
type RigLike = { headWorld(out?: THREE.Vector3): THREE.Vector3; head: THREE.Object3D; spine: THREE.Object3D; dims: { hh: number; torsoW: number; torsoD: number }; group: THREE.Object3D };
/** CamSubjects from chars3d rigs (e.g. Char3DPool.usedRigs()) */
export function rigSubjects(rigs: RigLike[], names?: string[]): CamSubject[] {
  const s = V(), out: CamSubject[] = [];
  rigs.forEach((r, i) => {
    if (!visibleChain(r.group)) return;
    r.head.getWorldScale(s); const k = s.y, name = names?.[i];
    out.push({ head: r.headWorld(V()), headH: r.dims.hh * k, body: r.spine.getWorldPosition(V()), bodyR: Math.max(r.dims.torsoW, r.dims.torsoD) * k * 0.6,
      name, extra: !!name && /\d$/.test(name), hide: () => { r.group.visible = false; } });
  });
  return out;
}

/** QA log line (enabled with --props='{"sceneQA":true}'): one console.warn per flagged frame */
export const sceneQAOn = () => !!(getInputProps() as { sceneQA?: unknown }).sceneQA;
export function logCamGuard(tag: string, frame: number, r: CamGuardReport) {
  if (!sceneQAOn()) return;
  console.warn(`[sceneQA] ${tag} f=${frame} push=${r.push.toFixed(2)} wall=${r.wall.toFixed(2)} fov+${r.fovAdd.toFixed(1)} reframe=${r.reframe.toFixed(3)} face0=${(r.face0 * 100).toFixed(0)}% face=${(r.face * 100).toFixed(0)}% near=${r.near.toFixed(3)}${r.worst ? " FLAG " + r.worst : ""}`);
}
