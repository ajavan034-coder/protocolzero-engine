// chars3d "alive idle" layer (2026-12-02): a subtle, default-on motion layer so a character is never completely frozen.
//   breathing (chest / shoulders rise, torso scale), weight shift side to side (hips shift + roll, knees compensate, feet
//   stay planted), slow head sway + small look-around saccades (damped under lookAt), occasional micro-gestures (shrug,
//   hand fidget, small nod), talking nods (state.talk), gentle sway of free (FK) arms.
// Applied to the SOLVED body (after pose + lookAt + blend, before hand targets / holds / guards), so explicit hand
// targets, holds and the joint-limit / self-collision guards still run after it and stay exact. Pose IK targets
// (Limb.target) and planted feet are re-solved to the SAME placement-space point, i.e. they do not move in the world.
// Pure function of (t, seed, inputs): no state between frames, safe for Remotion chunks.
import * as THREE from "three";
import { getInputProps } from "remotion";
import type { Dims, PoseName } from "./types";
import { frames, shoulderPos, ik2, limbQ, boneLen, clampNeck, eul, LIM, LIMBS, type Solved } from "./solve";

/** per named pose: amp = overall amplitude, stand = weight-shift allowance (needs both feet planted, standing),
 *  breath = how much breathing the idle layer adds on top of the pose's own (poses that call breathe() get less) */
export const IDLE_POSE: Record<PoseName, { amp: number; stand: number; breath: number }> = {
  stand: { amp: 1, stand: 1, breath: 1 }, idle: { amp: 1, stand: 1, breath: 0.35 }, sit: { amp: 1, stand: 0, breath: 0.4 },
  lie: { amp: 0.55, stand: 0, breath: 0.4 }, kneel: { amp: 0.85, stand: 0, breath: 0.4 }, point: { amp: 0.85, stand: 0.8, breath: 0.4 },
  wave: { amp: 0.55, stand: 0.5, breath: 0.4 }, hammer: { amp: 0.4, stand: 0, breath: 0.4 }, crawl: { amp: 0.2, stand: 0, breath: 0.6 },
  cower: { amp: 0.4, stand: 0, breath: 0.6 }, reach: { amp: 0.8, stand: 0.6, breath: 0.4 }, hug: { amp: 0.85, stand: 0.8, breath: 0.4 },
  carry: { amp: 0.8, stand: 0.6, breath: 0.4 }, walk: { amp: 0.35, stand: 0, breath: 0.5 }, creepWalk: { amp: 0.35, stand: 0, breath: 0.5 },
  run: { amp: 0.15, stand: 0, breath: 0.3 },
};
/** base amplitudes (radians / fractions of the character's height d.total). Edit with care: every short uses them. */
export const IDLE = {
  headYaw: 0.024, headPitch: 0.014, headRoll: 0.02, saccadeYaw: 0.04, saccadePitch: 0.014, nod: 0.05, talkNod: 0.03,
  spineLean: 0.009, spineRoll: 0.008, shiftX: 0.011, hipRoll: 0.03, hipYaw: 0.012, dip: 0.0035,
  breath: 0.35, armSwing: 0.035, armOut: 0.02, shrug: 0.016, fidget: 0.3,
  /** hard caps on the head offset (radians): ~5 deg yaw / pitch, ~3 deg roll */
  capYaw: 0.087, capPitch: 0.087, capRoll: 0.055,
};

export type IdleIn = {
  t: number; seed: number;
  /** overall amplitude (pose factor x state.idle x static boost x global) */
  amp: number;
  /** 0..1 weight-shift allowance (standing poses) */
  stand: number;
  /** 0..1 breathing added on top of the pose's own */
  breath: number;
  /** an explicit lookAt is active: the head sway / saccades are damped so they don't fight it */
  look: boolean;
  /** 0..1 talking: speech-rhythm nods */
  talk: number;
  /** eyes closed (sleeping / blink forced shut): no saccades, gestures or eye darts */
  asleep: boolean;
  /** the eyes may dart with the head saccades (no explicit gaze / lookAt) */
  eyes: boolean;
};

const TAU = Math.PI * 2;
const sst = (a: number, b: number, x: number) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
const hh = (n: number, s: number) => { const x = Math.sin(n * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };
const clamp = THREE.MathUtils.clamp;

/** global multiplier from the input props: --props='{"idle":false}' = off, {"idle":0.5} = half. Default 1. */
let GLOBAL: number | null = null;
export function idleGlobal(): number {
  if (GLOBAL !== null) return GLOBAL;
  let k = 1;
  try { const v = (typeof window === "undefined" ? {} : getInputProps() as { idle?: unknown }).idle; if (v === false || v === "off") k = 0; else if (typeof v === "number" && isFinite(v)) k = Math.max(0, v); } catch { k = 1; }
  return (GLOBAL = k);
}
/** override the global multiplier (tests / tools). null = read the input props again. */
export function setIdleGlobal(k: number | null) { GLOBAL = k; }

/** the idle offsets at time t (pure): exposed for QA / tools */
export function idleOffsets(o: IdleIn) {
  const { t, seed: sd } = o, A = o.amp;
  const rs = 0.85 + 0.3 * hh(1, sd), ph = TAU * hh(2, sd);
  const lk = o.look ? 0.3 : 1, aw = o.asleep ? 0.35 : 1;
  // breathing
  const b = Math.sin((TAU * t) / (3.9 * rs) + ph);
  // weight shift: a soft square wave (rests on one leg, shifts over ~1.5 s), period ~8-10 s
  const wsRaw = Math.tanh(1.8 * Math.sin((TAU * t) / (8.8 * rs) + ph * 1.3)) / Math.tanh(1.8) + 0.15 * Math.sin((TAU * t) / (3.1 * rs) + ph);
  const ws = clamp(wsRaw, -1.1, 1.1) * o.stand;
  // slow head sway
  const s1 = Math.sin((TAU * t) / (7.3 * rs) + ph * 0.7), s2 = Math.sin((TAU * t) / (5.1 * rs) + ph * 1.9), s3 = Math.sin((TAU * t) / (6.4 * rs) + ph * 2.6);
  let hy = IDLE.headYaw * s1 * lk, hp = IDLE.headPitch * s2 * lk, hr = IDLE.headRoll * s3 - 0.012 * ws;
  // look-around saccades: hold a small head offset for a slot (~2.2-3.2 s), turn to the next one over 0.45 s
  let gx = 0, gy = 0;
  if (!o.asleep) {
    const P = 2.7 * rs, tt = t + 11.3 * hh(3, sd), k = Math.floor(tt / P), u = tt - k * P;
    const tgt = (n: number) => { const a = hh(n * 3.1 + 5, sd), c = hh(n * 1.7 + 9, sd); return a < 0.34 ? [0, 0] : [(c * 2 - 1) * IDLE.saccadeYaw, (hh(n * 2.3 + 1, sd) * 2 - 1) * IDLE.saccadePitch]; };
    const p0 = tgt(k - 1), p1 = tgt(k), m = sst(0, 0.45, u);
    hy += (p0[0] + (p1[0] - p0[0]) * m) * lk; hp += (p0[1] + (p1[1] - p0[1]) * m) * lk;
    if (o.eyes && Math.abs(p1[0]) > IDLE.saccadeYaw * 0.55 && u > 0.03 && u < P - 0.4) gx = Math.sign(p1[0]) * 0.5; // the eyes lead and come back before the next turn
    void gy;
  }
  // micro-gestures: one slot of ~5.5 s may hold a shrug, a hand fidget or a small nod
  let shrug = 0, fid = 0, fidSide: 1 | -1 = 1, nod = 0;
  if (!o.asleep) {
    const P2 = 5.5 * rs, tt = t + 7.7 * hh(4, sd), k = Math.floor(tt / P2), u = tt - k * P2, g = hh(k * 1.3 + 21, sd);
    const dur = 0.9 + 0.4 * hh(k + 31, sd), st = hh(k + 41, sd) * (P2 - dur - 0.2), v = (u - st) / dur;
    const env = v > 0 && v < 1 ? Math.pow(Math.sin(Math.PI * v), 2) : 0;
    if (g < 0.22) shrug = env; else if (g < 0.5) { fid = env; fidSide = hh(k + 51, sd) < 0.5 ? 1 : -1; } else if (g < 0.64) nod = env;
  }
  hp += IDLE.nod * nod * lk;
  // talking: speech-rhythm nods (~2 Hz, phrase envelope)
  if (o.talk > 0) {
    const env = 0.55 + 0.45 * Math.sin((TAU * t) / 2.3 + ph);
    hp += o.talk * IDLE.talkNod * 0.5 * (1 - Math.cos(TAU * 2.1 * t + ph)) * env;
    hy += o.talk * 0.012 * Math.sin(TAU * 0.8 * t + ph * 2);
  }
  hy *= A * aw; hp *= A * aw; hr *= A * aw;
  return {
    breath: IDLE.breath * b * A * o.breath, breathLean: 0.006 * b * A,
    head: [clamp(hp, -IDLE.capPitch, IDLE.capPitch), clamp(hy, -IDLE.capYaw, IDLE.capYaw), clamp(hr, -IDLE.capRoll, IDLE.capRoll)] as [number, number, number],
    spine: [IDLE.spineLean * Math.sin((TAU * t) / (6.1 * rs) + ph * 1.1) * A, 0.008 * s1 * A, IDLE.spineRoll * s3 * A - IDLE.hipRoll * 0.72 * ws * A] as [number, number, number],
    ws: ws * A, gaze: [gx, gy] as [number, number],
    shrug: shrug * A, fidget: fid * A, fidSide,
    arm: [Math.sin((TAU * t) / (4.3 * rs) + ph), Math.sin((TAU * t) / (4.3 * rs) + ph + 1.9), Math.sin((TAU * t) / (5.7 * rs) + ph * 0.5)] as [number, number, number],
  };
}

/** apply the idle layer to a solved body, in place. Returns the gaze offset to add (eye darts). */
export function applyIdle(S: Solved, d: Dims, o: IdleIn): [number, number] {
  if (!(o.amp > 1e-4)) return [0, 0];
  const I = idleOffsets(o), A = o.amp;
  // ---- before: frames, shoulders, placement-space points of planted feet / IK hands
  const f0 = frames(S, d), sh0 = { armL: shoulderPos(S, d, 1), armR: shoulderPos(S, d, -1) };
  const rootPos0 = S.rootPos.clone(), rq = S.rootQ, rqi = rq.clone().invert();
  const hips0 = new THREE.Vector3(0, S.hipsY, 0), hipsQ0 = S.hipsQ.clone();
  const place = (p: THREE.Vector3) => p.clone().applyQuaternion(rq).add(rootPos0);
  const old = {} as Record<(typeof LIMBS)[number], { S: THREE.Vector3; E: THREE.Vector3; W: THREE.Vector3; P: THREE.Vector3 }>;
  for (const k of LIMBS) { const l = S.limbs[k]; old[k] = { S: l.S.clone(), E: l.E.clone(), W: l.W.clone(), P: place(l.W) }; }
  // ---- body: weight shift (root shifts sideways, hips roll / yaw / dip), spine sway, breath, head
  const ws = I.ws, shift = IDLE.shiftX * d.total * ws, hipsMoved = o.stand * A > 1e-6;
  if (hipsMoved) {
    S.rootPos.add(new THREE.Vector3(shift, 0, 0).applyQuaternion(rq));
    S.hipsQ = hipsQ0.clone().multiply(eul([0, IDLE.hipYaw * ws, IDLE.hipRoll * ws]));
    S.hipsY -= IDLE.dip * d.total * Math.min(1.4, o.stand * A) * (0.6 + 0.4 * Math.min(1, Math.abs(ws)));
  }
  S.spineQ = eul([I.spine[0] + I.breathLean, I.spine[1], I.spine[2]]).premultiply(S.spineQ.clone());
  S.breath = clamp(S.breath + I.breath, -0.4, 1.4);
  // head: add the offset in the head's own frame, then keep it inside the neck limits
  const he = new THREE.Euler().setFromQuaternion(S.headQ.clone().multiply(eul(I.head)), "YXZ");
  S.headQ = eul(clampNeck([he.x, he.y, he.z]));
  // ---- arms ride the upper body (rigid), plus breath / shrug lift; IK arms re-solve to the same world point
  const f1 = frames(S, d), Rq = f1.spineW.clone().multiply(f0.spineW.clone().invert());
  const xf = (p: THREE.Vector3) => p.clone().sub(f0.spinePos).applyQuaternion(Rq).add(f1.spinePos);
  const upAx = new THREE.Vector3(0, 1, 0).applyQuaternion(f1.spineW);
  for (const k of ["armL", "armR"] as const) {
    const l = S.limbs[k], s = k === "armL" ? 1 : -1, [L1, L2] = boneLen(d, k), sh1 = shoulderPos(S, d, s);
    const lift = upAx.clone().multiplyScalar(IDLE.shrug * d.total * I.shrug);
    const S1 = sh1.clone().add(lift);
    if (l.ik) { // a pose IK target: the hand (ball centre) stays on the same placement-space point
      const o0 = old[k], hc = d.handR * 0.55, H = o0.W.clone().add(o0.W.clone().sub(o0.E).normalize().multiplyScalar(hc));
      const T = place(H).sub(S.rootPos).applyQuaternion(rqi);
      const pole0 = xf(o0.E).sub(xf(o0.S).add(xf(o0.W)).multiplyScalar(0.5)), pole = pole0.lengthSq() > 1e-10 ? pole0 : new THREE.Vector3(s * 0.5, -0.2, -1).applyQuaternion(f1.spineW);
      let fd = o0.W.clone().sub(o0.E).normalize().applyQuaternion(Rq), r = ik2(S1, T.clone().addScaledVector(fd, -hc), L1, L2, pole, f1.spineW, LIM.armBend);
      for (let i = 0; i < 2; i++) { fd = r.W.clone().sub(r.E).normalize(); r = ik2(S1, T.clone().addScaledVector(fd, -hc), L1, L2, pole, f1.spineW, LIM.armBend); }
      l.S = S1; l.E = r.E; l.W = r.W; l.q = limbQ(S1, r.E, r.W, f1.spineW, l.q);
      continue;
    }
    const off = S1.clone().sub(xf(sh0[k]));
    l.S = xf(l.S).add(off); l.E = xf(l.E).add(off); l.W = xf(l.W).add(off); l.q = Rq.clone().multiply(l.q);
    // free arm: gentle pendulum sway about the shoulder (spine frame), a little more while the weight shifts
    const sw = eul([IDLE.armSwing * A * (s > 0 ? I.arm[0] : I.arm[1]), 0, s * IDLE.armOut * A * (0.5 + 0.5 * I.arm[2]) + 0.012 * ws * s]);
    const Rw = f1.spineW.clone().multiply(sw).multiply(f1.spineW.clone().invert());
    l.E.sub(l.S).applyQuaternion(Rw).add(l.S); l.W.sub(l.S).applyQuaternion(Rw).add(l.S); l.q.premultiply(Rw);
    // hand fidget: a small extra elbow bend on one arm
    if (I.fidget > 0 && s === I.fidSide) {
      const ud = l.E.clone().sub(l.S).normalize(), fd = l.W.clone().sub(l.E), ax = new THREE.Vector3().crossVectors(ud, fd);
      if (ax.lengthSq() < 1e-8) ax.set(1, 0, 0).applyQuaternion(f1.spineW);
      ax.normalize();
      const bendNow = Math.acos(clamp(ud.dot(fd.clone().normalize()), -1, 1)), dB = Math.min(IDLE.fidget * I.fidget, LIM.armBend - 0.05 - bendNow);
      if (dB > 0) { const R = new THREE.Quaternion().setFromAxisAngle(ax, dB); l.W.copy(l.E).add(fd.applyQuaternion(R)); }
    }
    l.q = limbQ(l.S, l.E, l.W, f1.spineW, l.q);
  }
  // ---- legs: hips moved -> planted feet re-solved onto the same placement point (knees compensate); others follow
  if (hipsMoved) {
    const hips1 = new THREE.Vector3(0, S.hipsY, 0), Rh = S.hipsQ.clone().multiply(hipsQ0.clone().invert());
    const xh = (p: THREE.Vector3) => p.clone().sub(hips0).applyQuaternion(Rh).add(hips1);
    for (const k of ["legL", "legR"] as const) {
      const l = S.limbs[k], s = k === "legL" ? 1 : -1, [L1, L2] = boneLen(d, k), ob = old[k];
      const S1 = hips1.clone().add(new THREE.Vector3(s * d.hipX, 0, 0).applyQuaternion(S.hipsQ));
      const ground = sst(d.ankleH + 0.06 * (L1 + L2), d.ankleH + 0.015 * (L1 + L2), ob.P.y); // 1 = planted
      const follow = xh(ob.W), locked = ob.P.clone().sub(S.rootPos).applyQuaternion(rqi);
      const T = follow.lerp(locked, ground);
      const pole = xh(ob.E).sub(xh(ob.S).add(xh(ob.W)).multiplyScalar(0.5));
      const r = ik2(S1, T, L1, L2, pole.lengthSq() > 1e-10 ? pole : new THREE.Vector3(0, 0, 1).applyQuaternion(S.hipsQ), S.hipsQ, LIM.legBend);
      l.S = S1; l.E = r.E; l.W = r.W; l.q = limbQ(S1, r.E, r.W, S.hipsQ, l.q);
    }
  }
  return I.gaze;
}

/** how much the pose moves on its own around t (body units / height): used to raise the idle a little in static segments */
export function motionOf(a: Solved, b: Solved, d: Dims) {
  let m = 0;
  for (const k of LIMBS) m = Math.max(m, a.limbs[k].W.distanceTo(b.limbs[k].W));
  m = Math.max(m, Math.abs(a.hipsY - b.hipsY), a.rootPos.distanceTo(b.rootPos));
  return m / Math.max(1e-6, d.total);
}
/** static boost: 1.3 for a pose that does not move over the window, 1 for one that clearly moves */
export const staticBoost = (m: number) => 1 + 0.3 * (1 - sst(0.004, 0.03, m));
