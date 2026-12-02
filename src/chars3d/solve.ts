// chars3d skeleton solver: Pose -> joint positions (body space), plus the guards that run after every pose / IK:
//   ik2()          analytic two-bone IK with a pole vector (elbows out/down/back, knees forward, never flipped)
//   applyLimits()  joint limits: elbows/knees bend one way only and not past maxBend, shoulder/hip cones
//   collide()      hands / forearms pushed out of the torso and head volumes, hands kept off the face
//   measure()      the numeric QA of a solved body (hand in body / head / on face, elbow in body)
// Everything is a pure function of its inputs (no state between frames): safe for Remotion.
// Body space: +z forward, +x the character's LEFT, y up. Arms hang from the spine, legs from the hips.
import * as THREE from "three";
import type { Dims, HandShape, Limb, Pose, V3 } from "./types";

export const LIMBS = ["armL", "armR", "legL", "legR"] as const;
export type LimbKey = (typeof LIMBS)[number];
export type SolvedLimb = { S: THREE.Vector3; E: THREE.Vector3; W: THREE.Vector3; q: THREE.Quaternion; hand?: HandShape; foot: number; /** the pose placed this limb with an IK target (deliberate: the face guard leaves it alone) */ ik?: boolean };
export type Solved = {
  rootPos: THREE.Vector3; rootQ: THREE.Quaternion; hipsY: number; hipsQ: THREE.Quaternion; spineQ: THREE.Quaternion; headQ: THREE.Quaternion;
  breath: number; sway: number; gaze: [number, number];
  limbs: Record<LimbKey, SolvedLimb>;
  thighFwd: [number, number];
  /** what the pose allows: hands on/in front of the face (cower, eating), hands touching the body */
  contact?: { face?: boolean; body?: boolean };
};
/** one guard event (QA): kind, limb, size in metres (or radians for limits) */
export type GuardHit = { kind: "bend" | "flip" | "shoulder" | "hip" | "handInBody" | "handInHead" | "handOnFace" | "armInBody" | "elbowInBody" | "neck" | "reach"; limb?: LimbKey; amount: number };

const DOWN = new THREE.Vector3(0, -1, 0);
const X = new THREE.Vector3(1, 0, 0);
export const v3 = (a: V3 | THREE.Vector3) => (a instanceof THREE.Vector3 ? a.clone() : new THREE.Vector3(a[0], a[1], a[2]));
export const eul = (r: V3, order: THREE.EulerOrder = "YXZ") => new THREE.Quaternion().setFromEuler(new THREE.Euler(r[0], r[1], r[2], order));
const clamp = THREE.MathUtils.clamp;
const sideOf = (k: LimbKey) => (k.endsWith("L") ? 1 : -1);
const isArm = (k: LimbKey) => k.startsWith("arm");
export const boneLen = (d: Dims, k: LimbKey): [number, number] => (isArm(k) ? [d.upper, d.fore] : [d.thigh, d.shin]);

/** spine origin, spine world (body) rotation, neck origin and head rotation of a solved body (body space) */
export function frames(S: Solved, d: Dims) {
  const spineW = S.hipsQ.clone().multiply(S.spineQ);
  const spinePos = new THREE.Vector3(0, S.hipsY, 0).add(new THREE.Vector3(0, -d.torsoH * 0.04, 0).applyQuaternion(S.hipsQ));
  const neckPos = spinePos.clone().add(new THREE.Vector3(0, d.torsoH * 0.9 * (1 + 0.025 * (S.breath - 0.5)), 0).applyQuaternion(spineW));
  const headW = spineW.clone().multiply(S.headQ);
  return { spineW, spinePos, neckPos, headW };
}
export const shoulderPos = (S: Solved, d: Dims, s: number) => {
  const f = frames(S, d), br = 1 + 0.025 * (S.breath - 0.5);
  return f.spinePos.clone().add(new THREE.Vector3(s * d.shoulderX, d.shoulderY * br, 0).applyQuaternion(f.spineW));
};

/** limb rotation from its three joints (local -y along the forearm/shin, x = bend axis) */
export function limbQ(S: THREE.Vector3, E: THREE.Vector3, W: THREE.Vector3, parentQ: THREE.Quaternion, prev?: THREE.Quaternion) {
  const fd = W.clone().sub(E).normalize(), ud = E.clone().sub(S).normalize();
  const x = new THREE.Vector3().crossVectors(fd, ud);
  if (x.lengthSq() < 1e-6) { // straight limb: keep the previous twist (or the parent's x) projected off the bone
    x.copy(X).applyQuaternion(prev ?? parentQ); x.sub(fd.clone().multiplyScalar(x.dot(fd)));
    if (x.lengthSq() < 1e-8) x.set(0, 0, 1).cross(fd);
  }
  x.normalize();
  const y = fd.clone().negate(), z = new THREE.Vector3().crossVectors(x, y).normalize();
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
}

/** shortest shoulder->wrist distance a bend limit allows */
const chordMin = (L1: number, L2: number, maxBend: number) => Math.sqrt(Math.max(1e-8, L1 * L1 + L2 * L2 + 2 * L1 * L2 * Math.cos(maxBend)));

/** analytic two-bone IK: root S, wrist/ankle target T, bone lengths, pole (direction the elbow/knee points, body space).
 *  The reach is clamped to [chordMin(maxBend), 0.9995 * (L1 + L2)]; a pole parallel to the reach falls back to `pole2`. */
export function ik2(S: THREE.Vector3, T: THREE.Vector3, L1: number, L2: number, pole: THREE.Vector3, parentQ: THREE.Quaternion, maxBend = 2.7, pole2?: THREE.Vector3) {
  const dv = T.clone().sub(S), raw = dv.length();
  const dist = clamp(raw, Math.max(Math.abs(L1 - L2) + 1e-4, chordMin(L1, L2, maxBend)), (L1 + L2) * 0.9995);
  const dir = raw > 1e-6 ? dv.normalize() : new THREE.Vector3(0, -1, 0);
  let perp = pole.clone().sub(dir.clone().multiplyScalar(pole.dot(dir)));
  if (perp.lengthSq() < 1e-4 * pole.lengthSq()) {
    const p2 = pole2 ?? new THREE.Vector3(0, -1, -1);
    perp = p2.clone().sub(dir.clone().multiplyScalar(p2.dot(dir)));
    if (perp.lengthSq() < 1e-8) perp.set(0, 0, 1).sub(dir.clone().multiplyScalar(dir.z));
  }
  perp.normalize();
  const ca = clamp((L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist), -1, 1), sa = Math.sqrt(1 - ca * ca);
  const E = S.clone().add(dir.clone().multiplyScalar(ca * L1).add(perp.multiplyScalar(sa * L1)));
  const W = S.clone().add(dir.clone().multiplyScalar(dist));
  return { E, W, q: limbQ(S, E, W, parentQ), short: raw - dist };
}

/** default arm pole: elbow out, a little down and back (body space) */
export const armPole = (s: number) => new THREE.Vector3(s * 0.5, -0.2, -1);
const armPole2 = (s: number, spineW: THREE.Quaternion) => new THREE.Vector3(s, -0.7, -0.3).applyQuaternion(spineW);

/** Pose -> joints. `limits` clamps FK bends to the natural side (no hyperextension) and IK reach to maxBend. */
export function solvePose(p: Pose, d: Dims, limits = true): Solved {
  const hipsY = p.hipsY ?? d.standHips;
  const hipsQ = eul(p.hips), spineQ = eul(p.spine), headQ = eul(limits ? clampNeck(p.head) : p.head);
  const hipsPos = new THREE.Vector3(0, hipsY, 0);
  const spineW = hipsQ.clone().multiply(spineQ);
  const spinePos = hipsPos.clone().add(new THREE.Vector3(0, -d.torsoH * 0.04, 0).applyQuaternion(hipsQ));
  const br = 1 + 0.025 * (p.breath - 0.5);
  const limbs = {} as Solved["limbs"];
  const thighFwd: [number, number] = [0, 0];
  for (const k of LIMBS) {
    const arm = isArm(k), s = sideOf(k), L: Limb = p[k];
    const parentQ = arm ? spineW : hipsQ;
    const S = arm ? spinePos.clone().add(new THREE.Vector3(s * d.shoulderX, d.shoulderY * br, 0).applyQuaternion(spineW)) : hipsPos.clone().add(new THREE.Vector3(s * d.hipX, 0, 0).applyQuaternion(hipsQ));
    const [L1, L2] = boneLen(d, k);
    let E: THREE.Vector3, W: THREE.Vector3, q: THREE.Quaternion;
    if ("swing" in L) {
      const bend = limits ? clamp(L.bend, 0, arm ? LIM.armBend : LIM.legBend) : L.bend;
      const qU = parentQ.clone().multiply(eul([-L.swing[0], L.swing[1] * s, L.swing[2] * s], "XZY"));
      E = S.clone().add(DOWN.clone().multiplyScalar(L1).applyQuaternion(qU));
      q = qU.clone().multiply(new THREE.Quaternion().setFromAxisAngle(X, arm ? -bend : bend));
      W = E.clone().add(DOWN.clone().multiplyScalar(L2).applyQuaternion(q));
    } else {
      const pole = L.pole ? v3(L.pole) : arm ? armPole(s) : new THREE.Vector3(0, 0, 1);
      const r = ik2(S, v3(L.target), L1, L2, pole, parentQ, limits ? (arm ? LIM.armBend : LIM.legBend) : Math.PI - 1e-3, arm ? armPole2(s, spineW) : new THREE.Vector3(0, 0, 1).applyQuaternion(hipsQ));
      E = r.E; W = r.W; q = r.q;
    }
    if (!arm) { const u = E.clone().sub(S); thighFwd[s > 0 ? 0 : 1] = Math.atan2(u.z, -u.y); }
    limbs[k] = { S, E, W, q, hand: L.hand, foot: L.foot ?? 0, ik: "target" in L };
  }
  return { rootPos: v3(p.root.pos), rootQ: eul(p.root.rot), hipsY, hipsQ, spineQ, headQ, breath: p.breath, sway: p.sway ?? 0, gaze: p.gaze ?? [0, 0], limbs, thighFwd, contact: p.contact };
}

/** re-seat a limb on its bones after its joints were moved (blend lerps, pushes): IK to W with the current elbow as pole */
export function reseat(l: SolvedLimb, L1: number, L2: number, parentQ: THREE.Quaternion, maxBend: number) {
  const pole = l.E.clone().sub(l.S.clone().add(l.W).multiplyScalar(0.5));
  const r = ik2(l.S, l.W, L1, L2, pole.lengthSq() > 1e-10 ? pole : new THREE.Vector3(0, -1, -1), parentQ, maxBend);
  return { ...l, E: r.E, W: r.W, q: limbQ(l.S, r.E, r.W, parentQ, l.q) };
}

/** blend two solved bodies; w may overshoot slightly (settle). Limbs are re-seated so the bones keep their length. */
export function mixSolved(a: Solved, b: Solved, w: number, d: Dims): Solved {
  const L = {} as Solved["limbs"];
  const lerp = (p: number, q: number) => p + (q - p) * w;
  const hipsQ = a.hipsQ.clone().slerp(b.hipsQ, w), spineQ = a.spineQ.clone().slerp(b.spineQ, w);
  const spineW = hipsQ.clone().multiply(spineQ);
  for (const k of LIMBS) {
    const x = a.limbs[k], y = b.limbs[k];
    const m: SolvedLimb = { S: x.S.clone().lerp(y.S, w), E: x.E.clone().lerp(y.E, w), W: x.W.clone().lerp(y.W, w), q: x.q.clone().slerp(y.q, w), hand: w < 0.5 ? x.hand : y.hand, foot: x.foot + (y.foot - x.foot) * w, ik: w < 0.5 ? x.ik : y.ik };
    const [L1, L2] = boneLen(d, k);
    L[k] = reseat(m, L1, L2, isArm(k) ? spineW : hipsQ, isArm(k) ? LIM.armBend : LIM.legBend);
  }
  return {
    rootPos: a.rootPos.clone().lerp(b.rootPos, w), rootQ: a.rootQ.clone().slerp(b.rootQ, w), hipsY: lerp(a.hipsY, b.hipsY),
    hipsQ, spineQ, headQ: a.headQ.clone().slerp(b.headQ, w),
    breath: lerp(a.breath, b.breath), sway: lerp(a.sway, b.sway), gaze: [lerp(a.gaze[0], b.gaze[0]), lerp(a.gaze[1], b.gaze[1])], limbs: L,
    thighFwd: [lerp(a.thighFwd[0], b.thighFwd[0]), lerp(a.thighFwd[1], b.thighFwd[1])], contact: w < 0.5 ? a.contact : b.contact,
  };
}

// ---------------- joint limits ----------------
/** limit table (radians / unit-vector components). Edit with care: every short uses it. */
export const LIM = {
  armBend: 2.65, legBend: 2.75,
  /** elbow must stay > acos(flipCos) away from "inward + up + forward" (the inverted elbow) */
  elbowFlipCos: 0.45, kneeFlipCos: 0.35,
  /** upper arm direction in spine space: how far behind the back (z) it may point */
  shoulderBackZ: -0.7,
  /** thigh direction in hips space: behind (z) and across the other leg (medial x) */
  hipBackZ: -0.8, hipMedialX: 0.45,
  neck: { pitch: [-1.25, 0.9] as [number, number], yaw: 1.2, roll: 0.55 },
};
export function clampNeck(h: V3): V3 { return [clamp(h[0], LIM.neck.pitch[0], LIM.neck.pitch[1]), clamp(h[1], -LIM.neck.yaw, LIM.neck.yaw), clamp(h[2], -LIM.neck.roll, LIM.neck.roll)]; }

/** rotate the elbow/knee about the root->wrist axis so it points away from `bad` by at least acos(cosLim). Keeps S and W. */
function swivelAway(l: SolvedLimb, bad: THREE.Vector3, cosLim: number): number {
  const ax = l.W.clone().sub(l.S); const L = ax.length(); if (L < 1e-6) return 0; ax.divideScalar(L);
  const mid = l.S.clone().add(ax.clone().multiplyScalar(l.E.clone().sub(l.S).dot(ax)));
  const eo = l.E.clone().sub(mid), h = eo.length(); if (h < 1e-5) return 0; eo.divideScalar(h);
  const fp = bad.clone().sub(ax.clone().multiplyScalar(bad.dot(ax))), m = fp.length();
  if (m <= cosLim || m < 1e-6) return 0;
  fp.divideScalar(m);
  const c = eo.dot(fp); if (c * m <= cosLim) return 0;
  const v = new THREE.Vector3().crossVectors(ax, fp), sn = eo.dot(v) >= 0 ? 1 : -1;
  const phi = Math.acos(clamp(cosLim / m, -1, 1)), cur = Math.acos(clamp(c, -1, 1));
  const ne = fp.clone().multiplyScalar(Math.cos(phi)).add(v.multiplyScalar(sn * Math.sin(phi)));
  l.E.copy(mid).addScaledVector(ne, h);
  return phi - cur;
}
/** rotate the whole limb about its root (keeps the bend) */
function rotateLimb(l: SolvedLimb, q: THREE.Quaternion) {
  l.E.sub(l.S).applyQuaternion(q).add(l.S); l.W.sub(l.S).applyQuaternion(q).add(l.S); l.q.premultiply(q);
}

/** joint limits, in place. Returns the hits (QA). */
export function applyLimits(S: Solved, d: Dims, hits: GuardHit[] = []) {
  const { spineW } = frames(S, d), inv = spineW.clone().invert(), hinv = S.hipsQ.clone().invert();
  for (const k of LIMBS) {
    const l = S.limbs[k], s = sideOf(k), arm = isArm(k), [L1, L2] = boneLen(d, k), parentQ = arm ? spineW : S.hipsQ;
    let changed = false;
    // 1. root cone (shoulder / hip): rotate the whole limb back inside
    const u = l.E.clone().sub(l.S).normalize().applyQuaternion(arm ? inv : hinv);
    const u2 = u.clone();
    if (arm) { if (u2.z < LIM.shoulderBackZ) u2.z = LIM.shoulderBackZ; }
    else { if (u2.z < LIM.hipBackZ) u2.z = LIM.hipBackZ; if (-s * u2.x > LIM.hipMedialX) u2.x = -s * LIM.hipMedialX; }
    if (!u2.equals(u)) {
      u2.normalize();
      const qd = new THREE.Quaternion().setFromUnitVectors(u.clone().applyQuaternion(parentQ), u2.clone().applyQuaternion(parentQ));
      const ang = 2 * Math.acos(clamp(Math.abs(qd.w), 0, 1));
      if (ang > 1e-4) { rotateLimb(l, qd); hits.push({ kind: arm ? "shoulder" : "hip", limb: k, amount: ang }); changed = true; }
    }
    // 2. bend: never past maxBend (forearm folds back into the upper arm)
    const a = l.E.clone().sub(l.S).normalize(), b = l.W.clone().sub(l.E).normalize(), bend = Math.acos(clamp(a.dot(b), -1, 1)), mb = arm ? LIM.armBend : LIM.legBend;
    if (bend > mb + 1e-3) {
      const ax = new THREE.Vector3().crossVectors(a, b).normalize();
      const nb = a.clone().applyAxisAngle(ax, mb);
      l.W.copy(l.E).addScaledVector(nb, L2); hits.push({ kind: "bend", limb: k, amount: bend - mb }); changed = true;
    }
    // 3. one-way hinge: elbow never points inward/up/forward (inverted), knee never points backward
    const bad = arm ? new THREE.Vector3(-s, 0.9, 0.35).normalize().applyQuaternion(spineW) : new THREE.Vector3(0, 0.15, -1).normalize().applyQuaternion(S.hipsQ);
    const sw = swivelAway(l, bad, arm ? LIM.elbowFlipCos : LIM.kneeFlipCos);
    if (sw > 1e-3) { hits.push({ kind: "flip", limb: k, amount: sw }); changed = true; }
    if (changed) { l.q = limbQ(l.S, l.E, l.W, parentQ, l.q); void L1; }
  }
  return hits;
}

// ---------------- self-collision: torso + head volumes ----------------
type Vol = { c: THREE.Vector3; q: THREE.Quaternion; qi: THREE.Quaternion; r: THREE.Vector3 };
export function volumes(S: Solved, d: Dims) {
  const f = frames(S, d);
  const torso: Vol = { c: f.spinePos.clone().add(new THREE.Vector3(0, d.torsoH * 0.5, 0).applyQuaternion(f.spineW)), q: f.spineW, qi: f.spineW.clone().invert(), r: new THREE.Vector3(d.torsoW * 0.5, d.torsoH * 0.53, d.torsoD * 0.5) };
  const head: Vol = { c: f.neckPos.clone().add(new THREE.Vector3(0, d.hh * 0.45, 0).applyQuaternion(f.headW)), q: f.headW, qi: f.headW.clone().invert(), r: new THREE.Vector3(d.hw * 0.48, d.hh * 0.5, d.hd * 0.5) };
  return { torso, head, f };
}
/** push p out of an ellipsoid inflated by `pad`; returns the push vector (zero if outside) and the depth (0..1) */
function pushOut(v: Vol, p: THREE.Vector3, pad: number) {
  const l = p.clone().sub(v.c).applyQuaternion(v.qi), R = v.r.clone().addScalar(pad);
  const k = Math.hypot(l.x / R.x, l.y / R.y, l.z / R.z);
  if (k >= 1) return { push: new THREE.Vector3(), depth: 0 };
  const n = k > 1e-4 ? l.clone().divideScalar(k) : new THREE.Vector3(0, 0, R.z);
  return { push: n.sub(l).applyQuaternion(v.q), depth: 1 - k };
}
/** face zone: an elliptic cylinder along the head's forward axis in front of the face; push sideways / down */
function faceOut(v: Vol, p: THREE.Vector3, d: Dims, pad: number) {
  const l = p.clone().sub(v.c).applyQuaternion(v.qi), cy = -d.hh * 0.06;
  if (l.z < v.r.z * 0.2 || l.z > v.r.z + d.handR * 3.2) return { push: new THREE.Vector3(), depth: 0 };
  const ax = d.hw * 0.36 + pad, ay = d.hh * 0.3 + pad, x = l.x / ax, y = (l.y - cy) / ay, k = Math.hypot(x, y);
  if (k >= 1) return { push: new THREE.Vector3(), depth: 0 };
  const dir = k > 0.05 ? new THREE.Vector2(x, y).divideScalar(k) : new THREE.Vector2(0, -1);
  if (dir.y > 0.2 && Math.abs(dir.x) < 0.7) dir.set(Math.sign(dir.x || 1) * 0.8, 0.6).normalize(); // never push a hand up over the eyes: go sideways
  const np = new THREE.Vector3(dir.x * ax, dir.y * ay + cy, l.z);
  return { push: np.sub(l).applyQuaternion(v.q), depth: 1 - k };
}

const handC = (l: SolvedLimb, d: Dims) => l.W.clone().add(l.W.clone().sub(l.E).normalize().multiplyScalar(d.handR * 0.55));

/** self-collision guard, in place: hands / forearms out of the torso and head, hands off the face (unless allowed).
 *  `free` = arms the caller placed on purpose: "all" skips the guard (hand targets with touch, two-handed holds),
 *  "face" only allows the face (an explicit hand target may sit in front of the face, e.g. reaching where it looks). */
export function collide(S: Solved, d: Dims, hits: GuardHit[] = [], free: Partial<Record<LimbKey, "all" | "face">> = {}) {
  const { torso, head, f } = volumes(S, d);
  const allowFace = !!S.contact?.face, allowBody = !!S.contact?.body;
  for (const k of ["armL", "armR"] as const) {
    if (free[k] === "all") continue;
    const faceOk = allowFace || free[k] === "face" || !!S.limbs[k].ik;
    const l = S.limbs[k], [L1, L2] = boneLen(d, k), s = sideOf(k);
    for (let pass = 0; pass < 2; pass++) {
      const H = handC(l, d), mid = l.E.clone().add(l.W).multiplyScalar(0.5);
      const push = new THREE.Vector3();
      const take = (r: { push: THREE.Vector3; depth: number }, kind: GuardHit["kind"]) => { if (r.depth > 0 && r.push.length() > d.limbR * 0.25) { if (pass === 0) hits.push({ kind, limb: k, amount: r.push.length() }); if (r.push.lengthSq() > push.lengthSq()) push.copy(r.push); } };
      if (!allowBody) {
        take(pushOut(torso, H, d.handR * 0.45), "handInBody");
        const wm = pushOut(torso, l.W, d.limbR * 0.6), mm = pushOut(torso, mid, d.limbR * 0.6);
        take(wm.depth > mm.depth ? wm : mm, "armInBody");
      }
      take(pushOut(head, H, d.handR * 0.7), "handInHead");
      take(pushOut(head, mid, d.limbR * 0.8), "armInBody");
      if (!faceOk) take(faceOut(head, H, d, d.handR * 0.8), "handOnFace");
      if (push.lengthSq() < 1e-10) break;
      const W2 = l.W.clone().add(push.multiplyScalar(1.02));
      const pole = l.E.clone().sub(l.S.clone().add(W2).multiplyScalar(0.5));
      const r = ik2(l.S, W2, L1, L2, pole.lengthSq() > 1e-10 ? pole : armPole(s).applyQuaternion(f.spineW), f.spineW, LIM.armBend, armPole2(s, f.spineW));
      l.E.copy(r.E); l.W.copy(r.W); l.q = limbQ(l.S, l.E, l.W, f.spineW, l.q);
    }
    // elbow inside the torso (arm across the chest): swing the elbow outward about the shoulder->wrist axis
    if (!allowBody) {
      const e = pushOut({ ...torso, r: torso.r.clone().multiplyScalar(0.92) }, l.E, d.limbR);
      if (e.depth > 0 && e.push.length() > d.limbR * 0.3) {
        hits.push({ kind: "elbowInBody", limb: k, amount: e.push.length() });
        const out = new THREE.Vector3(s, -0.3, -0.2).normalize().applyQuaternion(f.spineW);
        // pull the elbow toward "out" by swiveling away from the inward direction
        swivelAway(l, out.clone().negate(), 0.0);
        l.q = limbQ(l.S, l.E, l.W, f.spineW, l.q);
      }
    }
  }
  return hits;
}

/** numeric QA of a solved body (no correction): penetration depths in metres */
export function measure(S: Solved, d: Dims, free: Partial<Record<LimbKey, "all" | "face">> = {}) {
  const { torso, head } = volumes(S, d), out: GuardHit[] = [];
  for (const k of ["armL", "armR"] as const) {
    if (free[k] === "all") continue;
    const l = S.limbs[k], H = handC(l, d), mid = l.E.clone().add(l.W).multiplyScalar(0.5);
    const add = (r: { push: THREE.Vector3; depth: number }, kind: GuardHit["kind"]) => { if (r.depth > 0) out.push({ kind, limb: k, amount: r.push.length() }); };
    if (!S.contact?.body) { add(pushOut(torso, H, d.handR * 0.25), "handInBody"); add(pushOut(torso, mid, d.limbR * 0.3), "armInBody"); }
    add(pushOut(head, H, d.handR * 0.4), "handInHead");
    if (!S.contact?.face && !free[k] && !l.ik) add(faceOut(head, H, d, d.handR * 0.4), "handOnFace");
    const a = l.E.clone().sub(l.S).normalize(), b = l.W.clone().sub(l.E).normalize(), bend = Math.acos(clamp(a.dot(b), -1, 1));
    if (bend > LIM.armBend + 0.02) out.push({ kind: "bend", limb: k, amount: bend - LIM.armBend });
  }
  return out;
}
