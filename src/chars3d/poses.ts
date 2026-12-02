// chars3d pose library: pure functions (time in seconds, body dims, options) -> Pose. No state, no clocks:
// pose(t) is deterministic, so a Remotion frame always renders the same body (pass t = frame / fps).
// Conventions (body space: +z forward, +x its left, y up):
//   limb swing [fwd, twist, out]: fwd + = forward, out + = away from the body; bend + = elbow/knee the natural way.
//   spine [lean + = forward, yaw + = toward its left, roll]; head [pitch + = look down, yaw + = its left, roll].
//   foot pitch + = toes down.
import type { Dims, Limb, Pose, PoseName, V3, HandShape } from "./types";
import { solvePose, volumes } from "./solve";
import * as THREE from "three";

export type PoseOpts = {
  /** walk / run / crawl cycle position (cycles). Default = t * cadence. Use walkPath() to lock feet to root motion. */
  phase?: number;
  /** cadence multiplier (cycles per second scale) */
  speed?: number;
  /** 0..1+ amplitude */
  intensity?: number;
  /** point / reach / look target in BODY space (metres), e.g. char.toBody(worldPoint) */
  at?: V3;
  /** which arm points / waves / hammers / reaches */
  side?: "L" | "R";
  /** sit: seat height above the root (default = knee height) */
  seatH?: number;
  /** hammer / kneel: kneel (default) or stand */
  stand?: boolean;
  /** hug / carry: radius (half width, metres, body units) of the thing hugged or carried; default ~ a teddy / small friend */
  radius?: number;
  /** hug / carry: height of the hands as a fraction of the torso (hug 0.62, carry 0.32) */
  height?: number;
  seed?: number;
};

const TAU = Math.PI * 2;
const sst = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const fr = (x: number) => x - Math.floor(x);
const fk = (fwd: number, out: number, bend: number, twist = 0, hand?: HandShape, foot?: number): Limb => ({ swing: [fwd, twist, out], bend, hand, foot });
const ik = (target: V3, pole?: V3, hand?: HandShape, foot?: number): Limb => ({ target, pole, hand, foot });
/** vertical extent of a leg (hip -> ankle) for a thigh swing + knee bend */
export const legReach = (d: Dims, fwd: number, bend: number, out = 0) => (d.thigh * Math.cos(fwd) + d.shin * Math.cos(fwd - bend)) * Math.cos(out);
/** approximate shoulder position in body space for an upright spine at hipsY */
export const shoulderAt = (d: Dims, hipsY: number, side: 1 | -1): V3 => [side * d.shoulderX, hipsY - d.torsoH * 0.04 + d.shoulderY, 0];

const base = (d: Dims): Pose => ({
  root: { pos: [0, 0, 0], rot: [0, 0, 0] }, hipsY: null, hips: [0, 0, 0], spine: [0, 0, 0], head: [0, 0, 0],
  armL: fk(0.04, 0.13, 0.15), armR: fk(0.04, 0.13, 0.15), legL: fk(0, 0.03, 0.02), legR: fk(0, 0.03, 0.02), breath: 0.5,
});

function breathe(p: Pose, t: number, seed: number, k = 1) {
  const b = Math.sin((TAU * t) / 3.4 + seed), sw = Math.sin((TAU * t) / 5.3 + seed * 2.1);
  p.breath = 0.5 + 0.5 * b * k;
  p.spine[0] += 0.012 * b * k; p.spine[2] += -0.012 * sw * k; p.hips[2] += 0.015 * sw * k; p.hips[1] += 0.02 * sw * k;
  p.head[0] += -0.012 * b * k; p.head[1] += 0.035 * Math.sin(t * 0.41 + seed) * k; p.head[2] += 0.02 * sw * k;
  p.sway = sw;
  return p;
}
/** stance fraction of a gait cycle (walk has double support, run has flight) */
export const STANCE = { walk: 0.6, creepWalk: 0.66, run: 0.36 } as const;
/** foot-locked gait: each foot is planted for STANCE of the cycle and slides back in body space at exactly
 *  strideOf() per cycle, so with phase = distance / stride (walkPath) the planted foot does not move in the world.
 *  Swing feet arc forward with a lift; the knees are IK with a forward pole; the hips bob only as high as the planted
 *  foot can still reach. Returns the normalised fore/aft foot positions (+1 = front) for arm counter-swing. */
function gait(p: Pose, d: Dims, kind: "walk" | "run" | "creepWalk", phase: number, k: number) {
  const run = kind === "run", L = d.thigh + d.shin, Lr = L * (run ? 0.955 : 0.975), D = strideOf(d, kind) * Math.min(1.25, Math.max(0.2, k)), beta = STANCE[kind];
  const half = (D * beta) / 2, lift = (run ? 0.42 : kind === "creepWalk" ? 0.1 : 0.17) * L * Math.min(1.3, k);
  const reach = (z: number) => Math.sqrt(Math.max(0, Lr * Lr - z * z));
  const base = d.ankleH + reach(half);
  const feet: { z: number; y: number; pitch: number; stance: boolean; v: number }[] = [];
  for (const side of [1, -1]) {
    const u = fr(phase - 0.25 + (side > 0 ? 0 : 0.5)); // left heel strike at phase 0.25 (left foot at its front-most)
    if (u < beta) { const v = u / beta; feet.push({ z: half * (1 - 2 * v), y: d.ankleH, pitch: 0, stance: true, v }); }
    else {
      const v = (u - beta) / (1 - beta), e = sst(0, 1, v), up = Math.sin(Math.PI * Math.pow(v, run ? 0.7 : 0.85));
      feet.push({ z: -half + 2 * half * e - (run ? 0.18 * L * Math.sin(Math.PI * v) * (1 - v) : 0), y: d.ankleH + lift * up, pitch: (run ? 0.9 : 0.45) * Math.sin(Math.PI * v) * (1 - v), stance: false, v });
    }
  }
  // hips: bob up while every planted foot can still reach (continuous: a foot at contact / toe-off allows 0 bob)
  const st = feet.filter((f) => f.stance);
  let bob = st.length ? Math.min(...st.map((f) => reach(f.z) - reach(half))) * (run ? 0.5 : 0.55) : 0;
  if (!st.length) { // flight (run): a smooth hop between toe-off and the next contact
    const v = fr(phase - 0.25 - beta) / (0.5 - beta); bob = 0.05 * L * Math.sin(Math.PI * Math.min(1, Math.max(0, v)));
  }
  p.hipsY = base + bob;
  const sides = [1, -1] as const;
  sides.forEach((side, i) => {
    const f = feet[i];
    p[side > 0 ? "legL" : "legR"] = ik([side * d.hipX * 1.05, f.y, f.z], [0, 0.1, 1], undefined, f.pitch);
  });
  const c = Math.cos(TAU * phase);
  return { nL: feet[0].z / Math.max(1e-6, half), nR: feet[1].z / Math.max(1e-6, half), c };
}
/** a point given in the head's frame (x its left, y up, z forward; metres from the head centre) -> body space, for the pose as set so far */
function headPt(p: Pose, d: Dims, x: number, y: number, z: number): V3 {
  const { head } = volumes(solvePose(p, d, false), d), v = new THREE.Vector3(x, y, z).applyQuaternion(head.q).add(head.c);
  return [v.x, v.y, v.z];
}
const armSide = (o: PoseOpts) => (o.side ?? "R") === "R" ? "armR" : "armL";

export function poseAt(name: PoseName, t: number, d: Dims, o: PoseOpts = {}): Pose {
  const seed = o.seed ?? 0, k = o.intensity ?? 1, sp = o.speed ?? 1;
  const p = base(d);
  switch (name) {
    case "stand": return p;
    case "idle": {
      breathe(p, t, seed);
      p.hipsY = legReach(d, 0, 0.02, 0.03) + d.ankleH;
      return p;
    }
    case "walk": case "creepWalk": case "run": {
      const g = gait(p, d, name, o.phase ?? t * (name === "run" ? 1.5 : name === "creepWalk" ? 0.42 : 0.95) * sp, k);
      const { nL, nR, c } = g;
      if (name === "run") {
        p.armL = fk(0.8 * nR * k + 0.1, 0.14, 1.45, 0, "fist"); p.armR = fk(0.8 * nL * k + 0.1, 0.14, 1.45, 0, "fist");
        p.hips = [0, 0.14 * nL, 0.04 * c]; p.spine = [0.28 * k, -0.12 * nL, 0]; p.head = [-0.22 * k, 0.04 * nL, 0];
        p.breath = 0.8; p.sway = nL;
        return p;
      }
      const creep = name === "creepWalk", aA = (creep ? 0.14 : 0.48) * k;
      // arms counter-swing: each arm swings opposite its own leg (left arm forward when the left foot is back)
      p.armL = fk(-aA * nL + (creep ? 0.3 : 0), 0.12, (creep ? 0.12 : 0.28) + 0.2 * Math.max(0, -nL));
      p.armR = fk(-aA * nR + (creep ? 0.3 : 0), 0.12, (creep ? 0.12 : 0.28) + 0.2 * Math.max(0, -nR));
      p.hips = [0, 0.1 * nL * k, 0.035 * c * k]; p.spine = [creep ? 0.16 : 0.07, -0.08 * nL * k, -0.02 * c];
      p.head = [creep ? -0.12 : -0.03, 0.03 * nL, creep ? 0.2 + 0.05 * nL : 0.02 * c];
      p.breath = 0.5; p.sway = nL;
      return p;
    }
    case "sit": {
      breathe(p, t, seed, 0.7);
      const seat = o.seatH ?? d.shin + d.ankleH, hy = seat + d.limbR * 1.2, tf = 1.45;
      const kneeY = hy - d.thigh * Math.cos(tf), phi = Math.acos(Math.min(1, Math.max(0, (kneeY - d.ankleH) / d.shin)));
      p.hipsY = hy; p.legL = fk(tf, 0.08, tf - phi); p.legR = fk(tf, 0.08, tf - phi);
      const hx = Math.max(d.hipX + 0.02 * d.scale, d.torsoW * 0.4);
      p.armL = ik([hx, hy + d.limbR * 3, Math.max(d.thigh * 0.7, d.torsoD * 0.5 + d.handR * 1.6)], undefined, "relaxed");
      p.armR = ik([-hx, hy + d.limbR * 3, Math.max(d.thigh * 0.7, d.torsoD * 0.5 + d.handR * 1.6)], undefined, "relaxed");
      p.spine[0] += 0.05;
      return p;
    }
    case "lie": {
      breathe(p, t, seed, 0.6);
      // back flat on the surface at the root's height; the (much deeper) head is propped up by tilting the body a little
      const headC = d.standHips + d.torsoH * 0.9 + d.hh * 0.45, tilt = Math.atan2(Math.max(0, d.hd * 0.5 - d.torsoD * 0.5), headC);
      p.root = { pos: [0, d.torsoD * 0.5, 0], rot: [-Math.PI / 2 + tilt, 0, 0] };
      p.hipsY = d.standHips; p.armL = fk(0.02, 0.1, 0.12); p.armR = fk(0.02, 0.1, 0.12);
      p.legL = fk(0, 0.04, 0.03, 0, undefined, -0.3); p.legR = fk(0, 0.04, 0.03, 0, undefined, -0.3);
      p.head[0] = -0.08;
      return p;
    }
    case "kneel": case "hammer": {
      breathe(p, t, seed, 0.6);
      const stand = name === "hammer" && o.stand;
      const K = d.thigh + d.limbR * 1.1;
      if (!stand) {
        p.hipsY = K;
        p.legR = ik([-d.hipX, d.limbR + 0.004, -d.shin * 0.96], [0, -1, 0.35], undefined, 2.8);
        p.legL = ik([d.hipX * 1.2, d.ankleH, d.thigh * 0.95], [0, 0, 1], undefined, 0);
      } else { p.hipsY = legReach(d, 0.25, 0.5, 0.12) + d.ankleH; p.legL = fk(0.25, 0.12, 0.5); p.legR = fk(0.25, 0.12, 0.5); p.spine[0] += 0.1; }
      if (name === "kneel") {
        p.spine[0] += 0.12;
        p.armL = ik([Math.max(d.hipX * 1.1, d.torsoW * 0.36), (stand ? p.hipsY! : K) + d.limbR * 2.5, Math.max(d.thigh * 0.9, d.torsoD * 0.5 + d.handR * 2)], undefined, "relaxed");
        return p;
      }
      // hammer: lift slowly, strike fast, hold (0.75 s cycle)
      const u = fr((o.phase ?? t / 0.75 * sp)), e = sst(0, 0.62, u), hit = sst(0.62, 0.72, u);
      const fwd = 0.5 + 1.55 * e - 1.65 * hit, bend = 0.6 + 0.6 * e - 0.8 * hit;
      const a = armSide(o), other = a === "armR" ? "armL" : "armR", sd = a === "armR" ? -1 : 1;
      p[a] = fk(fwd, 0.16 + 0.5 * e * (1 - hit), bend, 0, "fist");
      p[other] = ik([-sd * d.hipX * 0.4, (stand ? p.hipsY! : K) * 0.55, d.thigh * 1.25 + d.upper * 0.5], undefined, "fist");
      p.spine[0] += 0.32 + 0.06 * hit; p.head = [0.38, -sd * 0.05, 0];
      return p;
    }
    case "point": {
      breathe(p, t, seed, 0.6);
      p.hipsY = legReach(d, 0, 0.02, 0.03) + d.ankleH;
      const a = armSide(o), sd = a === "armR" ? -1 : 1;
      if (o.at) {
        const S = shoulderAt(d, p.hipsY, sd as 1 | -1), v: V3 = [o.at[0] - S[0], o.at[1] - S[1], o.at[2] - S[2]], n = Math.hypot(...v) || 1, L = (d.upper + d.fore) * 0.97;
        p[a] = ik([S[0] + (v[0] / n) * L, S[1] + (v[1] / n) * L, S[2] + (v[2] / n) * L], [0, -1, -0.4], "point");
        p.head[1] += Math.atan2(v[0], v[2]) * 0.6;
      } else p[a] = fk(1.3, 0.34, 0.06, 0, "point"); // forward, a little down and out: clear of the (big) chin and face
      p.spine[1] += sd * -0.08;
      return p;
    }
    case "wave": {
      breathe(p, t, seed, 0.6);
      p.hipsY = legReach(d, 0, 0.02, 0.03) + d.ankleH;
      const a = armSide(o), w = Math.sin(TAU * 2.2 * t * sp), sd = a === "armR" ? -1 : 1;
      p.head[2] += (a === "armR" ? 0.08 : -0.08); p.spine[2] += (a === "armR" ? 0.04 : -0.04);
      // hand up beside the head (clear of its side for every build), sweeping out and back; elbow out and down
      p[a] = ik(headPt(p, d, sd * (d.hw * 0.5 + d.handR * 1.7 + d.fore * 0.22 * (1 + w) * k), d.hh * 0.08 + d.fore * 0.06 * w, d.hd * 0.12), [sd * 1, -1, -0.15], "open");
      return p;
    }
    case "crawl": {
      const ph = TAU * (o.phase ?? t * 0.8 * sp), s = Math.sin(ph), c = Math.cos(ph);
      const K = d.thigh + d.limbR * 1.2, lean = 1.42;
      p.hipsY = K; p.spine = [lean, 0.06 * s, 0.04 * c]; p.head = [-1.12, -0.06 * s, 0]; p.hips = [0, 0.05 * s, 0];
      const st = 0.28 * d.thigh * k;
      for (const sd of [1, -1] as const) {
        const q = sd > 0 ? s : -s, lift = Math.max(0, sd > 0 ? c : -c) * d.limbR * 2.2;
        const leg = ik([sd * d.hipX, d.limbR + 0.004 + lift * 0.5, -d.shin * 0.94 + st * q], [0, -1, 0.3], undefined, 2.8);
        const sy = K - d.torsoH * 0.04 * Math.cos(lean) + d.shoulderY * Math.cos(lean), sz = d.shoulderY * Math.sin(lean);
        void sy;
        const arm = ik([sd * d.shoulderX * 1.15, d.handR * 0.9 + lift, sz + 0.02 * d.scale - st * q], [sd * 0.5, 0, -1], "open");
        if (sd > 0) { p.legL = leg; p.armL = arm; } else { p.legR = leg; p.armR = arm; }
      }
      p.breath = 0.6; p.sway = s;
      return p;
    }
    case "cower": {
      const tr = 0.02 * Math.sin(TAU * 9 * t + seed);
      p.legL = fk(0.95, 0.12, 1.7); p.legR = fk(0.95, 0.12, 1.7);
      p.hipsY = legReach(d, 0.95, 1.7, 0.12) + d.ankleH;
      p.spine = [0.4 + tr, 0, 0]; p.head = [0.25, tr * 2, tr];
      // hands up in front of the face (shielding it), just clear of the head; elbows down and out
      for (const sd of [1, -1] as const) p[sd > 0 ? "armL" : "armR"] = ik(headPt(p, d, sd * d.hw * 0.17, -d.hh * 0.08 + tr * d.hh, d.hd * 0.5 + d.handR * 1.25), [sd * 0.8, -1, 0.1], "open");
      p.breath = 0.9; p.contact = { face: true };
      return p;
    }
    case "reach": {
      breathe(p, t, seed, 0.6);
      p.hipsY = legReach(d, 0, 0.02, 0.03) + d.ankleH;
      const a = armSide(o), sd = a === "armR" ? -1 : 1;
      const S = shoulderAt(d, p.hipsY, sd as 1 | -1);
      p[a] = ik(o.at ?? [S[0] + sd * d.upper * 0.35, S[1] + d.upper * 0.25, S[2] + d.upper * 1.45], [sd * 0.4, -1, -0.5], "open");
      p.spine[0] += 0.08;
      return p;
    }
    case "hug": case "carry": {
      breathe(p, t, seed, 0.6);
      p.hipsY = legReach(d, 0, 0.02, 0.03) + d.ankleH;
      const hug = name === "hug", r = o.radius ?? d.torsoW * (hug ? 0.55 : 0.5), sy = p.hipsY - d.torsoH * 0.04;
      const y = sy + d.torsoH * (o.height ?? (hug ? 0.62 : 0.32)), cz = d.torsoD * 0.5 + r;
      // hug: hands wrap around the far side of a circle in front of the chest; carry: palms under the sides, held out
      const th = hug ? 2.0 : 1.5, hx = Math.sin(th) * r + d.handR * 0.6, hz = cz - Math.cos(th) * r * (hug ? 1 : 0.4);
      p.armL = ik([hx, y, hz], [1, -0.7, -0.3], hug ? "open" : "open");
      p.armR = ik([-hx, y, hz], [-1, -0.7, -0.3], hug ? "open" : "open");
      p.spine[0] += hug ? 0.06 : -0.05; p.head[0] += hug ? -0.05 : 0.12;
      p.contact = { body: true };
      return p;
    }
  }
  return p;
}

// ---------------- blending + root motion ----------------
const lerp = (a: number, b: number, w: number) => a + (b - a) * w;
const lv = (a: V3, b: V3, w: number): V3 => [lerp(a[0], b[0], w), lerp(a[1], b[1], w), lerp(a[2], b[2], w)];
/** numeric blend of two FK poses (IK limbs are blended after solving by the rig; use Char3DRig.apply({blend})) */
export function mixPoseNumbers(a: Pose, b: Pose, w: number, d: Dims): Pose {
  return {
    root: { pos: lv(a.root.pos, b.root.pos, w), rot: lv(a.root.rot, b.root.rot, w) },
    hipsY: lerp(a.hipsY ?? d.standHips, b.hipsY ?? d.standHips, w),
    hips: lv(a.hips, b.hips, w), spine: lv(a.spine, b.spine, w), head: lv(a.head, b.head, w),
    armL: w < 0.5 ? a.armL : b.armL, armR: w < 0.5 ? a.armR : b.armR, legL: w < 0.5 ? a.legL : b.legL, legR: w < 0.5 ? a.legR : b.legR,
    breath: lerp(a.breath, b.breath, w), gaze: a.gaze && b.gaze ? [lerp(a.gaze[0], b.gaze[0], w), lerp(a.gaze[1], b.gaze[1], w)] : (w < 0.5 ? a.gaze : b.gaze),
    sway: lerp(a.sway ?? 0, b.sway ?? 0, w),
  };
}

/** stride (metres per walk cycle = two steps) so the feet don't skate */
export const strideOf = (d: Dims, gait: "walk" | "run" | "creepWalk" = "walk") =>
  gait === "run" ? (d.thigh + d.shin) * 2.6 : gait === "creepWalk" ? (d.thigh + d.shin) * 1.15 : (d.thigh + d.shin) * 1.55;

/** move along a polyline at `speed` m/s from time t0: position, facing yaw and the gait phase that matches the distance */
export function walkPath(path: V3[], speed: number, t: number, d: Dims, gait: "walk" | "run" | "creepWalk" = "walk", t0 = 0) {
  const dist = Math.max(0, (t - t0) * speed);
  let left = dist, i = 0, yaw = 0;
  let pos: V3 = path[0];
  for (; i < path.length - 1; i++) {
    const a = path[i], b = path[i + 1], L = Math.hypot(b[0] - a[0], b[2] - a[2]);
    yaw = Math.atan2(b[0] - a[0], b[2] - a[2]);
    if (left <= L || i === path.length - 2) { const u = L > 0 ? Math.min(1, left / L) : 1; pos = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; left -= Math.min(left, L); break; }
    left -= L;
  }
  const total = path.slice(1).reduce((s, b, j) => s + Math.hypot(b[0] - path[j][0], b[2] - path[j][2]), 0);
  return { pos, yaw, phase: Math.min(dist, total) / strideOf(d, gait), done: dist >= total, dist };
}
