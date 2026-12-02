// HEADPHONE cast + staging. stage(id, t, api) poses everything for shot `id` at time t through the world's api
// (true 3D chars3d rigs + simple props). Pure in id + t. All designs original. Family-safe: the accident is never
// shown (headlights, then black); the dog only lies still, eyes closed, peaceful.
import * as THREE from "three";
import type { CharSpec, CharState, Char3DRig, Expression, Pose, Limb } from "../../chars3d";
import { strideOf, resolveDims, poseAt } from "../../chars3d";
import type { Glow, Pt } from "./fx3d";
import { hh } from "./fx3d";
import { W, SHOTS, SW, P, st, uIn, smooth, clamp01, walkZ, LANE_B, LANE_G, X2, FREEZE9, CROSS_Z, run17, truck18, MIRROR_Z, type V3 } from "./story";

// ---------------- the cast ----------------
export const BOY: CharSpec = {
  name: "boy", skin: "#eec6a2", build: "teen", height: 1.04,
  hair: { style: "spiky", color: "#141218" },
  top: { kind: "hoodie", color: "#3c4a5e", accent: "#2a3446" }, bottom: { kind: "pants", color: "#2e3038" }, shoes: "#ece6da",
  face: { blush: null, eyeColor: "#20140e" }, acc: { backpack: { color: "#4a5a3a", accent: "#2e3a24" } },
};
const BOY_HOME: CharSpec = { ...BOY, name: "boyHome", acc: {} };
const BOY_NIGHT: CharSpec = { ...BOY, name: "boyNight", top: { kind: "tshirt", color: "#5a6a8a", sleeve: "short" }, bottom: { kind: "pants", color: "#3a4256" }, shoes: "barefoot", acc: {} };
const BOY_KID: CharSpec = {
  name: "boyKid", skin: "#eec6a2", build: "kid", hair: { style: "spiky", color: "#141218" },
  top: { kind: "tshirt", color: "#e0a83a", accent: "#c08a2a", sleeve: "short" }, bottom: { kind: "shorts", color: "#4a5a7a" }, shoes: "#d84a3a", socks: "#f0f0f0",
  face: { blush: null, eyeColor: "#20140e" },
};
export const GIRL: CharSpec = {
  name: "girl", skin: "#f2cdb0", build: "teen", height: 0.98,
  hair: { style: "long", color: "#1c1210" },
  top: { kind: "dress", color: "#4a6aa8", accent: "#f2ece0" }, bottom: { kind: "none", color: "#2a2a36" }, shoes: "#3a2420", socks: "#f4f0ea",
  face: { lashes: true, blush: "rgba(240,130,130,0.28)", eyeColor: "#2a1610" }, acc: { backpack: { color: "#e86a5a", accent: "#f4d0a0" } },
};
const GIRL_RED: CharSpec = { ...GIRL, name: "girlRed", face: { ...GIRL.face, blush: "rgba(235,60,60,0.75)" } };
const GIRL_HOME: CharSpec = { ...GIRL, name: "girlHome", top: { kind: "pajama", color: "#e8c8d8", pattern: { kind: "dots", color: "#b888a8" } }, bottom: { kind: "pants", color: "#e8c8d8", pattern: { kind: "dots", color: "#b888a8" } }, shoes: "barefoot", acc: {} };
const GIRL_BUS: CharSpec = { ...GIRL, name: "girlBus", acc: {} };
const STU = (n: number): CharSpec => {
  const skins = ["#f0c8a4", "#c88a60", "#f6d8bc", "#d8a078", "#e8b890", "#8a5a3a"];
  const hairs = [["short", "#3a2a1e"], ["ponytail", "#1e1410"], ["bob", "#8a5a30"], ["curly", "#1a1410"], ["buzz", "#2a1a12"], ["long", "#5a3420"], ["short", "#c89a50"], ["ponytail", "#3a2418"]] as const;
  const tops = [["hoodie", "#c84a4a"], ["sweater", "#3a8a6a"], ["jacket", "#d89a3a"], ["longsleeve", "#7a5aa8"], ["tshirt", "#4a8ac8"], ["hoodie", "#e8e0d0"], ["sweater", "#a8603a"], ["jacket", "#3a5a8a"]] as const;
  const [hs, hc] = hairs[n % hairs.length], [tk, tc] = tops[(n * 3) % tops.length];
  return {
    name: "stu" + n, skin: skins[n % skins.length], build: "teen", height: 0.96 + 0.08 * hh(n, 3),
    hair: { style: hs, color: hc }, top: { kind: tk, color: tc }, bottom: { kind: "pants", color: ["#3a3a4a", "#4a5a7a", "#5a4a3a", "#2e3240"][n % 4] }, shoes: ["#f0f0f0", "#2a2420", "#c83a3a", "#3a6a8a"][n % 4],
    face: { lashes: n % 2 === 1, blush: null }, acc: { backpack: { color: ["#c83a3a", "#3a8a5a", "#e8a030", "#5a3a8a", "#2a6aa8"][n % 5] } },
  };
};

export const SCALE: Record<string, number> = { teen: 1.6, adult: 1.62, stout: 1.62, tallThin: 1.5, kid: 1.45 };
const scaleOf = (s: CharSpec) => (s.name?.startsWith("girl") ? 1.55 : SCALE[s.build ?? "kid"] ?? 1.6);

// ---------------- the api the world gives the stage ----------------
export type PropKind = "pillow" | "book";
export type PropCmd = { kind: PropKind; pos: V3; rot?: V3; scale?: V3 };
export type CharOpts = { phones?: boolean; phonesOff?: boolean };
export type Api = {
  char: (key: string, spec: CharSpec, st: CharState, o?: CharOpts) => Char3DRig;
  prop: (p: PropCmd) => void;
  /** a pair of headphones not on a head (held), sized for head width hw */
  phones: (hw: number, pos: V3, rot: V3) => void;
  /** the DOF focus point (the main character's head) */
  focus: (p: THREE.Vector3) => void;
  glows: Glow[]; pts: Pt[];
  flags: { truckZ?: number };
};

// ---------------- rig helpers ----------------
type RigPriv = { hands: Record<"L" | "R", { g: THREE.Group }> };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const handW = (r: Char3DRig, sd: "L" | "R") => (r as unknown as RigPriv).hands[sd].g.getWorldPosition(V());
const yawTo = (from: V3, to: V3) => Math.atan2(to[0] - from[0], to[2] - from[2]);
const addV = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const arr = (v: THREE.Vector3): V3 => [v.x, v.y, v.z];
const fk = (fwd: number, out: number, bend: number, twist = 0, hand?: "relaxed" | "fist" | "open" | "point"): Limb => ({ swing: [fwd, twist, out], bend, hand });
const custom = (spec: CharSpec, base: "idle" | "stand" | "lie" | "sit" | "walk" | "run" | "kneel", t: number, mod: (p: Pose) => void, opts: Record<string, unknown> = {}): Pose => {
  const p = poseAt(base, t, resolveDims(spec), opts); mod(p); return p;
};
const phaseOf = (spec: CharSpec, dist: number, kind: "walk" | "run" = "walk") => dist / (strideOf(resolveDims(spec), kind) * scaleOf(spec));
const C = (api: Api, key: string, spec: CharSpec, s: CharState, o?: CharOpts) => api.char(key, spec, { scale: scaleOf(spec), ...s }, o);
const talkArm = (t: number, k = 1, seed = 0): Limb => fk(0.55 + 0.25 * Math.sin(t * 4.2 + seed) * k, 0.25, 1.35 + 0.25 * Math.sin(t * 5.1 + seed) * k, 0, "open");
/** talking mouth: snaps between shapes (no lip sync by design) */
const talk = (t: number, rate = 5.5, base: Expression = "happy"): Expression => { const k = Math.floor(t * rate) % 4; return k === 0 ? "surprised" : k === 2 ? "grin" : base; };
/** the arm (L/R) whose hand is nearer a world point (rig must already be applied once) */
const nearSide = (r: Char3DRig, p: THREE.Vector3): "L" | "R" => (handW(r, "L").distanceTo(p) < handW(r, "R").distanceTo(p) ? "L" : "R");
/** both hands to the headphone cups (IK in body space), with a small fiddle */
const handsToCups = (api: Api, key: string, spec: CharSpec, s: CharState, k: number, fiddle: number, o: CharOpts, t: number) => {
  const r = C(api, key, spec, s, o);
  const d = r.dims, sc = scaleOf(spec);
  r.head.updateWorldMatrix(true, false);
  const cup = (sd: number) => V(sd * d.hw * 0.62, d.hh * 0.4 + 0.02 * Math.sin(t * 9 + sd) * fiddle, 0.03 * Math.sin(t * 7 + sd * 2) * fiddle).applyMatrix4(r.head.matrixWorld);
  const pose = typeof s.pose === "object" ? s.pose : custom(spec, (s.pose as "idle") ?? "idle", t, () => {}, s.poseOpts as Record<string, unknown>);
  const rest = { L: handW(r, "L"), R: handW(r, "R") };
  const mod = JSON.parse(JSON.stringify(pose)) as Pose;
  for (const [sd, side] of [[-1, "L"], [1, "R"]] as const) {
    const c1 = cup(sd), c2 = cup(-sd), tgt = c1.distanceTo(rest[side]) < c2.distanceTo(rest[side]) ? c1 : c2;
    const w = tgt.clone().lerp(rest[side], 1 - k);
    (mod as unknown as Record<string, Limb>)[side === "L" ? "armL" : "armR"] = { target: r.toBody(w), pole: [side === "L" ? 1 : -1, -1, -0.4], hand: "open" };
  }
  void sc;
  return C(api, key, spec, { ...s, pose: mod }, o);
};
/** a crowd of students walking along a direction through a box (deterministic loop) */
const crowd = (api: Api, key: string, t: number, n: number, seed: number, x0: number, x1: number, z0: number, z1: number, dir: V3, speed: number, y = 0) => {
  for (let i = 0; i < n; i++) {
    const sp = STU((i * 7 + seed) % 23), L = Math.hypot(dir[0] * (x1 - x0), dir[2] * (z1 - z0)) || 20;
    const u = ((hh(i, seed) * L + t * speed * (0.85 + 0.3 * hh(i, seed + 1))) % L) / L;
    const lx = x0 + (x1 - x0) * (dir[0] ? (dir[0] > 0 ? u : 1 - u) : hh(i, seed + 2)), lz = z0 + (z1 - z0) * (dir[2] ? (dir[2] > 0 ? u : 1 - u) : hh(i, seed + 3));
    const dist = u * L, p: V3 = [lx, y, lz];
    const pair = i % 3 === 1;
    C(api, `${key}${i}`, sp, { t: t + i * 0.37, pose: custom(sp, "walk", t, (q) => { if (pair) q.armR = talkArm(t, 0.6, i); }, { phase: phaseOf(sp, dist) }), position: p, yaw: Math.atan2(dir[0], dir[2]), expr: pair ? talk(t + i, 4, "happy") : i % 2 ? "happy" : "neutral" });
  }
};
const standGroup = (api: Api, key: string, t: number, c: V3, n: number, seed: number, loud = true) => {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + seed, rr = 0.7 + 0.12 * hh(i, seed);
    const p: V3 = [c[0] + Math.sin(a) * rr, c[1], c[2] + Math.cos(a) * rr];
    const sp = STU((i * 5 + Math.floor(seed * 7)) % 23);
    const speaker = Math.floor(t * 0.8 + seed * 3) % n === i;
    C(api, `${key}${i}`, sp, { t: t + i * 0.37, pose: speaker || (loud && i % 2 === 0) ? custom(sp, "idle", t + i, (q) => { q.armR = talkArm(t, loud ? 1.2 : 0.5, i + seed); }) : "idle",
      position: p, yaw: yawTo(p, c) + (hh(i, 9) - 0.5) * 0.5, expr: speaker ? talk(t + i, 5, "grin") : i % 2 ? "happy" : "grin", lookAt: addV(c, [0, 1.4, 0]) });
  }
};

/** the boy after scene 15: headphones off, held in both hands at his chest */
const holdPhones = (api: Api, t: number, pos: V3, yaw: number, expr: Expression, lookAt: V3) => {
  const r0 = C(api, "boy", BOY, { t, pose: "idle", position: pos, yaw, expr, lookAt }, { phones: true, phonesOff: true });
  r0.spine.updateWorldMatrix(true, false);
  const d = r0.dims, S = 1.6 * 0.8, rx = d.hw * 0.53 * S * 0.8;
  const pp = V(0, d.torsoH * 0.5, d.torsoD * 0.5 + 0.12).applyMatrix4(r0.spine.matrixWorld);
  const side = V(Math.cos(yaw), 0, -Math.sin(yaw)).multiplyScalar(rx);
  const pose = custom(BOY, "idle", t, () => {});
  for (const sd of ["L", "R"] as const) {
    const h = handW(r0, sd), c1 = pp.clone().add(side), c2 = pp.clone().sub(side), tg = c1.distanceTo(h) < c2.distanceTo(h) ? c1 : c2;
    (pose as unknown as Record<string, Limb>)[sd === "L" ? "armL" : "armR"] = { target: r0.toBody(tg), pole: [sd === "L" ? 1 : -1, -1, -0.4], hand: "fist" };
  }
  C(api, "boy", BOY, { t, pose, position: pos, yaw, expr, lookAt }, { phones: true, phonesOff: true });
  api.phones(d.hw * S, [pp.x, pp.y, pp.z], [0.9, yaw, 0]);
};

// ---------------- staging per shot ----------------
export function stage(id: number, t: number, api: Api, camPos: THREE.Vector3) {
  const sc = SHOTS[id - 1].scene, s0 = st(id), u0 = t - s0;
  const cam = arr(camPos);
  const PH = { phones: true };
  const focusHead = (r: Char3DRig) => api.focus(r.headWorld());
  switch (sc) {
    case 1: case 20: { // walking alone to school (from behind)
      const z = walkZ(id, t), p: V3 = [LANE_B, SW, z];
      const r = C(api, "boy", BOY, { t, pose: "walk", poseOpts: { phase: phaseOf(BOY, (72 - z)) }, position: p, yaw: Math.PI, expr: "neutral", headTurn: [0.12, 0, 0] }, PH);
      focusHead(r);
      if (sc === 1) crowd(api, "far", t, 3, 5, 3.0, 3.6, 10, 40, [0, 0, -1], 1.0, SW);
      break;
    }
    case 2: { // CU the broken headphones as he walks to the gate; students pass behind him
      const z = walkZ(2, t), p: V3 = [X2, 0, z];
      const r = C(api, "boy", BOY, { t, pose: "walk", poseOpts: { phase: phaseOf(BOY, 4 - z) }, position: p, yaw: Math.PI, expr: "neutral", headTurn: [0.1, 0, 0] }, PH);
      focusHead(r);
      crowd(api, "s2_", t, 7, 11, -3.2, 3.4, -4, 22, [0, 0, -1], 1.15);
      break;
    }
    case 3: { // flashback: the younger boy kneels by his dog lying still (asleep-looking), holding the broken headphones
      const kp = P.kid3, d = resolveDims(BOY_KID), sc0 = scaleOf(BOY_KID);
      const base = custom(BOY_KID, "kneel", t, (q) => { q.spine[0] += 0.1; q.head[0] += 0.16; }, {});
      const r0 = C(api, "kid", BOY_KID, { t, pose: base, position: kp, yaw: 0.25, expr: "sad", blink: "auto", lookAt: [P.dog[0], 0.15, P.dog[2]] });
      // hands together in front of his chest, the headphones between them
      r0.spine.updateWorldMatrix(true, false);
      const mid = V(0, d.torsoH * 0.3, d.torsoD * 0.5 + 0.1).applyMatrix4(r0.spine.matrixWorld);
      const hl = mid.clone().add(V(-0.16, 0, 0)), hr = mid.clone().add(V(0.16, 0, 0));
      const pose = JSON.parse(JSON.stringify(base)) as Pose;
      pose.armL = { target: r0.toBody(hl), pole: [1, -1, -0.3], hand: "fist" }; pose.armR = { target: r0.toBody(hr), pole: [-1, -1, -0.3], hand: "fist" };
      const r = C(api, "kid", BOY_KID, { t, pose, position: kp, yaw: 0.25, expr: "sad", lookAt: [P.dog[0], 0.15, P.dog[2]] });
      api.phones(d.hw * sc0 * 0.62, [mid.x, mid.y, mid.z], [0.5, 0.25, 0]);
      focusHead(r);
      break;
    }
    case 4: { // he puts the headphones on and stares ahead; the yard crowd streams around him
      const lift = smooth(u0 / 0.7) * (1 - smooth((u0 - 1.4) / 0.6));
      const s: CharState = { t, pose: "idle", position: P.boy4, yaw: 0.05, expr: "neutral", lookAt: [P.boy4[0], 1.25, 10], blink: "auto" };
      const r = lift > 0.01 ? handsToCups(api, "boy", BOY, s, lift, 0, PH, t) : C(api, "boy", BOY, s, PH);
      focusHead(r);
      crowd(api, "y4a_", t, 6, 2, -4.5, 6.5, -36, -14, [0, 0, -1], 1.2);
      crowd(api, "y4b_", t, 5, 13, -7, 9, -27, -18, [1, 0, 0], 1.1);
      standGroup(api, "y4g_", t, [-3.6, 0, -25.5], 4, 1.4);
      standGroup(api, "y4h_", t, [5.4, 0, -27.5], 3, 3.1);
      break;
    }
    case 5: { // she walks beside him (hedge side, a step ahead), smiling at him
      const z = walkZ(5, t);
      const rb = C(api, "boy", BOY, { t, pose: "walk", poseOpts: { phase: phaseOf(BOY, 64 - z) }, position: [-4.65, SW, z], yaw: Math.PI, expr: "neutral" }, PH);
      const rg = C(api, "girl", GIRL, { t, pose: "walk", poseOpts: { phase: phaseOf(GIRL, 64 - z) + 0.3 }, position: [-5.4, SW, z - 0.35], yaw: Math.PI + 0.12, expr: u0 > 0.4 ? "happy" : "neutral", lookAt: rb.headWorld() });
      focusHead(rg);
      break;
    }
    case 6: { // she stands silent, looking down, in the noisy classroom
      const r = C(api, "girl", GIRL, { t, pose: custom(GIRL, "stand", t, (q) => { q.armL = fk(0.25, 0.08, 0.5, 0, "relaxed"); q.armR = fk(0.25, 0.08, 0.5, 0, "relaxed"); }), position: P.girl6, yaw: 0.1, expr: "sad", headTurn: [0.42, 0, 0], lookAt: null });
      focusHead(r);
      standGroup(api, "c6a_", t, [857.6, 0, -1.6], 4, 0.7); standGroup(api, "c6b_", t, [862.6, 0, -1.2], 4, 2.3);
      standGroup(api, "c6c_", t, [857.2, 0, 2.6], 3, 4.1); standGroup(api, "c6d_", t, [862.8, 0, 2.4], 3, 5.5);
      for (let i = 0; i < 2; i++) { const p: V3 = [859.0 + i * 2.2, 0, -0.6 + i * 0.3]; C(api, "c6s" + i, STU(14 + i), { t, pose: custom(STU(14 + i), "idle", t, (q) => { q.armR = talkArm(t, 1.3, i); q.armL = talkArm(t + 0.5, 1.0, i + 2); }), position: p, yaw: yawTo(p, [p[0] + (i ? -1 : 1), 0, p[2] - 0.6]), expr: talk(t + i, 5, "grin") }); }
      break;
    }
    case 7: { // side by side toward the lens; she talks about her cat with her hands, he stares ahead
      const z = walkZ(7, t);
      const rb = C(api, "boy", BOY, { t, pose: "walk", poseOpts: { phase: phaseOf(BOY, 60 - z) }, position: [LANE_B, SW, z], yaw: Math.PI, expr: "neutral" }, PH);
      const rg = C(api, "girl", GIRL, { t, pose: custom(GIRL, "walk", t, (q) => { q.armL = talkArm(t, 1.4, 1); q.armR = talkArm(t + 0.4, 1.1, 3); }, { phase: phaseOf(GIRL, 60 - z) + 0.4 }), position: [LANE_G, SW, z], yaw: Math.PI - 0.2, expr: talk(t, 5.5, "happy"), lookAt: rb.headWorld() });
      focusHead(rg); void rb;
      break;
    }
    case 8: { // ECU her lips: the same words every morning
      const z = walkZ(7, st(8)) - 1.2;
      const r = C(api, "girl", GIRL, { t, pose: "idle", position: [LANE_G, SW, z], yaw: Math.PI, expr: talk(t, 4.5, "happy"), blink: "auto", headTurn: [0.03, 0, 0.04 * Math.sin(t * 1.3)] });
      focusHead(r);
      break;
    }
    case 9: { // Monday: she leans to his ear and whispers; he freezes mid-step
      const z = Math.max(walkZ(9, t), walkZ(9, FREEZE9)), moving = t < FREEZE9;
      const ph = phaseOf(BOY, 52.5 - z);
      const rb = C(api, "boy", BOY, { t, pose: moving ? "walk" : custom(BOY, "walk", FREEZE9, () => {}, { phase: phaseOf(BOY, 52.5 - walkZ(9, FREEZE9)) }), poseOpts: moving ? { phase: ph } : undefined, position: [LANE_B, SW, z], yaw: Math.PI, expr: t > FREEZE9 ? "surprised" : "neutral", blink: t > FREEZE9 ? 0 : "auto" }, PH);
      const lean = smooth((t - W.mon9 - 0.6) / 0.8);
      const ear = rb.headWorld().add(V(0.25, 0.02, 0));
      const rg = C(api, "girl", GIRL, { t, pose: custom(GIRL, moving ? "walk" : "idle", t, (q) => { q.spine[0] += 0.12 * lean; q.spine[2] -= 0.25 * lean; q.head[2] -= 0.25 * lean; }, moving ? { phase: phaseOf(GIRL, 52.5 - z) + 0.5 } : {}), position: [LANE_G - 0.12 * lean, SW, z + 0.05], yaw: Math.PI - 0.9 * lean, expr: t > W.love9 - 0.1 && t < W.love9 + 0.7 ? talk(t, 6, "smirk") : "happy", lookAt: lean > 0.3 ? ear : null });
      focusHead(rb); void rg;
      break;
    }
    case 10: { // Tuesday: his hands rub and sweat, then fidget with the headphones; tilt up to his face
      const z = walkZ(10, st(10)), p: V3 = [LANE_B, SW, z];
      const k = smooth((t - W.fidget10 + 0.3) / 0.6);
      const rub = Math.sin(t * 9) * 0.06;
      const base = custom(BOY, "idle", t, (q) => { q.armL = fk(0.65, -0.15 + rub, 1.55, 0, "open"); q.armR = fk(0.65, -0.15 - rub, 1.55, 0, "open"); });
      const s: CharState = { t, pose: base, position: p, yaw: Math.PI + 0.05, expr: t > W.sweat10 ? "worried" : "neutral", lookAt: t > W.fidget10 ? [LANE_B + 1.2, 1.3, z - 3] : null };
      const r = k > 0.01 ? handsToCups(api, "boy", BOY, s, k, 1, PH, t) : C(api, "boy", BOY, s, PH);
      // little sweat glints near the hands / brow
      if (t > W.sweat10) for (let i = 0; i < 3; i++) { const a = handW(r, i % 2 ? "L" : "R"), ph = ((t * 0.9 + i * 0.33) % 1); api.pts.push({ x: a.x + 0.03 * (i - 1), y: a.y + 0.04 - ph * 0.12, z: a.z - 0.02, s: 0.018, r: 0.75, g: 0.85, b: 1.0, a: 0.75 * (1 - ph) }); }
      api.focus(k > 0.5 ? r.headWorld() : handW(r, "R").lerp(r.headWorld(), 0.25));
      void cam;
      break;
    }
    case 11: { // Wednesday night: she reads at her desk among whale books under the lamp
      const p = P.girlDesk;
      const r = C(api, "girlHome", GIRL_HOME, { t, pose: custom(GIRL_HOME, "sit", t, (q) => { q.spine[0] += 0.08; q.head[0] += 0.12; q.armL = fk(1.25, 0.15, 1.2, 0, "open"); q.armR = fk(1.2, 0.18, 1.15, 0, "open"); }, { seatH: 0.46 / scaleOf(GIRL_HOME) }), position: p, yaw: Math.PI, expr: t > W.asked11 ? "happy" : "neutral", blink: "auto", lookAt: null });
      focusHead(r);
      break;
    }
    case 12: { // the fire drill: students pour out of the school; he takes her hand in the crowd
      const z = walkZ(12, t), d = 1.35 * u0;
      const rg = C(api, "girl", GIRL, { t, pose: custom(GIRL, "walk", t, () => {}, { phase: phaseOf(GIRL, d) * 1.0, speed: 1.3 }), position: [-0.55, 0, z - 0.1], yaw: -0.1, expr: t > W.grab12 + 0.2 ? "surprised" : "worried" });
      const g0 = { t, pose: custom(BOY, "walk", t, () => {}, { phase: phaseOf(BOY, d) + 0.5 }), position: [-1.35, 0, z] as V3, yaw: 0.05, expr: "neutral" as Expression, lookAt: [-1.2, 1.3, z + 12] as V3 };
      const rb0 = C(api, "boy", BOY, g0, PH);
      const hold = smooth((t - W.grab12 + 0.25) / 0.4);
      if (hold > 0.01) {
        const gs = nearSide(rg, rb0.headWorld()), gh = handW(rg, gs);
        const bs = nearSide(rb0, gh), mid = gh.clone().lerp(handW(rb0, bs), 0.5);
        const gp = JSON.parse(JSON.stringify(g0.pose)) as Pose;
        (gp as unknown as Record<string, Limb>)[bs === "L" ? "armL" : "armR"] = { target: rb0.toBody(handW(rb0, bs).lerp(mid, hold)), pole: [bs === "L" ? 1 : -1, -1, -0.2], hand: "fist" };
        const rb = C(api, "boy", BOY, { ...g0, pose: gp }, PH);
        const gq = custom(GIRL, "walk", t, (q) => { (q as unknown as Record<string, Limb>)[gs === "L" ? "armL" : "armR"] = { target: rg.toBody(gh.lerp(mid, hold)), pole: [gs === "L" ? 1 : -1, -1, -0.2], hand: "fist" }; }, { phase: phaseOf(GIRL, d), speed: 1.3 });
        C(api, "girl", GIRL, { t, pose: gq, position: [-0.55, 0, z - 0.1], yaw: -0.1, expr: "surprised", lookAt: rb.headWorld() });
        focusHead(rb);
      } else focusHead(rb0);
      crowd(api, "d12a_", t, 9, 4, -5.5, 4.5, -40, -16, [0, 0, 1], 1.6);
      crowd(api, "d12b_", t, 4, 19, -8, 8, -30, -22, [0, 0, 1], 1.4);
      break;
    }
    case 13: { // Thursday: she sleeps against the bus window, mumbling; he watches quietly
      const mumble = t > W.dream13 && Math.floor(t * 3.2) % 3 !== 0;
      const rg = C(api, "girlBus", GIRL_BUS, { t, pose: custom(GIRL_BUS, "sit", t, (q) => { q.head[2] -= 0.32; q.head[0] += 0.12; q.spine[2] -= 0.08; q.armL = fk(0.9, 0.05, 1.0, 0, "relaxed"); q.armR = fk(0.9, 0.05, 1.0, 0, "relaxed"); }, { seatH: 0.5 / scaleOf(GIRL_BUS) }), position: P.busG, yaw: Math.PI, expr: mumble ? "surprised" : "sleeping", blink: 1 });
      const rb = C(api, "boyB", BOY, { t, pose: custom(BOY, "sit", t, (q) => { q.armL = fk(0.9, 0.05, 1.0, 0, "relaxed"); q.armR = fk(0.9, 0.05, 1.0, 0, "relaxed"); }, { seatH: 0.5 / scaleOf(BOY) }), position: P.busB, yaw: Math.PI, expr: t > W.dream13 + 0.5 ? "happy" : "neutral", lookAt: rg.headWorld() }, PH);
      api.focus(t > W.dream13 ? rb.headWorld().lerp(rg.headWorld(), 0.3) : rg.headWorld());
      for (let i = 0; i < 3; i++) C(api, "bus" + i, STU(3 + i * 5), { t: t + i, pose: "sit", poseOpts: { seatH: 0.5 / 1.6 }, position: [i === 1 ? 899.0 : 899.22, 0, 2.8 + i * 0.95], yaw: Math.PI, expr: "neutral" });
      break;
    }
    case 14: { // Friday: in front of the mirror, determined, straightening his jacket (+ his reflection)
      const p = P.mirrorBoy, tug = Math.sin(t * 3.5) * 0.08;
      const pose = custom(BOY_HOME, "stand", t, (q) => { q.armL = fk(1.05 + tug, 0.35, 1.9, 0, "fist"); q.armR = fk(1.05 - tug, 0.35, 1.9, 0, "fist"); q.head[0] -= 0.05; });
      const ex: Expression = t > W.today14 ? "angry" : "neutral";
      C(api, "boyHome", BOY_HOME, { t, pose, position: p, yaw: Math.PI, expr: ex, blink: "auto" }, PH);
      const mirror: V3 = [p[0], p[1], 2 * MIRROR_Z - p[2]];
      const rm = C(api, "boyMirror", BOY_HOME, { t, pose, position: mirror, yaw: 0, expr: ex, blink: "auto" }, PH);
      focusHead(rm);
      break;
    }
    case 15: { // he pulls the headphones off (they travel from his head down to his hands at his chest) and speaks to her
      const up = smooth((t - W.off15) / 0.4), off = smooth((t - W.off15 - 0.4) / 0.7);
      const yaw = yawTo(P.boy15, P.girl15);
      const s: CharState = { t, pose: "idle", position: P.boy15, yaw, expr: t > W.love15 - 0.05 && t < W.love15 + 1.1 ? talk(t, 5, "neutral") : t > W.off15 + 1.2 ? "neutral" : "worried", lookAt: addV(P.girl15, [0, 1.25, 0]) };
      const r0 = C(api, "boy", BOY, s, { phones: true, phonesOff: up > 0.98 });
      if (up > 0.01) {
        r0.head.updateWorldMatrix(true, false); r0.spine.updateWorldMatrix(true, false);
        const d = r0.dims, S = 1.6, rx = d.hw * 0.53 * S;
        const onHead = V(0, d.hh * 0.4, -d.hw * 0.02).applyMatrix4(r0.head.matrixWorld);
        const chest = V(0, d.torsoH * 0.5, d.torsoD * 0.5 + 0.12).applyMatrix4(r0.spine.matrixWorld);
        const pp = onHead.clone().lerp(chest, off);
        const side = V(Math.cos(yaw), 0, -Math.sin(yaw)).multiplyScalar(rx * (1 - 0.36 * off));
        const rest = { L: handW(r0, "L"), R: handW(r0, "R") };
        const pose = custom(BOY, "idle", t, () => {});
        for (const sd of ["L", "R"] as const) {
          const c1 = pp.clone().add(side), c2 = pp.clone().sub(side), tg = c1.distanceTo(rest[sd]) < c2.distanceTo(rest[sd]) ? c1 : c2;
          (pose as unknown as Record<string, Limb>)[sd === "L" ? "armL" : "armR"] = { target: r0.toBody(rest[sd].clone().lerp(tg, up)), pole: [sd === "L" ? 1 : -1, -1, -0.4], hand: "fist" };
        }
        const r = C(api, "boy", BOY, { ...s, pose }, { phones: true, phonesOff: true });
        api.phones(d.hw * S * (1 - 0.2 * off), [pp.x, pp.y, pp.z], [0.9 * off, yaw, 0]);
        focusHead(r);
      } else focusHead(r0);
      C(api, "girl", GIRL, { t, pose: "idle", position: P.girl15, yaw: yawTo(P.girl15, P.boy15), expr: t > W.love15 + 0.6 ? "surprised" : "neutral", lookAt: addV(P.boy15, [0, 1.3, 0]) });
      break;
    }
    case 16: { // she stops, blushes red, covers her face with both hands
      const red = t > W.red16, cover = smooth((t - W.hands16 + 0.1) / 0.5);
      const spec = red ? GIRL_RED : GIRL, key = red ? "girlRed" : "girl";
      const s: CharState = { t, pose: "idle", position: P.girl15, yaw: yawTo(P.girl15, P.boy15), expr: red ? (cover > 0.5 ? "grin" : "surprised") : "surprised", lookAt: addV(P.boy15, [0, 1.3, 0]) };
      let r = C(api, key, spec, s);
      if (cover > 0.01) {
        r.head.updateWorldMatrix(true, false);
        const d = r.dims, face = (sd: number) => V(sd * d.hw * 0.24, d.hh * 0.4, d.hd * 0.95).applyMatrix4(r.head.matrixWorld);
        const pose = custom(spec, "idle", t, () => {});
        const rest = { L: handW(r, "L"), R: handW(r, "R") };
        for (const side of ["L", "R"] as const) {
          const f1 = face(-1), f2 = face(1), tg = f1.distanceTo(rest[side]) < f2.distanceTo(rest[side]) ? f1 : f2;
          (pose as unknown as Record<string, Limb>)[side === "L" ? "armL" : "armR"] = { target: r.toBody(rest[side].clone().lerp(tg, cover)), pole: [side === "L" ? 1 : -1, -1, -0.5], hand: "open" };
        }
        r = C(api, key, spec, { ...s, pose, headTurn: [0.15 * cover, 0, 0.1 * cover] });
      }
      focusHead(r);
      holdPhones(api, t, P.boy15, yawTo(P.boy15, P.girl15), "happy", addV(P.girl15, [0, 1.2, 0]));
      break;
    }
    case 17: { // she runs skipping into the road, arms wide, shouting for joy
      const x = run17(t), p: V3 = [x, x < -4 ? SW : 0, CROSS_Z + 0.2];
      const skip = Math.abs(Math.sin((t - s0) * 5.2)) * 0.12 * clamp01((t - s0 - 0.2) / 0.3) * (1 - smooth((t - st(17) - 2.5) / 0.4));
      const pose = custom(GIRL, "run", t, (q) => { q.armL = fk(0.25, 1.45, 0.25, 0, "open"); q.armR = fk(0.25, 1.45, 0.25, 0, "open"); q.head[0] -= 0.15; q.root.pos[1] += skip; }, { phase: phaseOf(GIRL, x + 4.6, "run") * 0.8, intensity: 0.7 });
      const r = C(api, "girlRed", GIRL_RED, { t, pose, position: p, yaw: Math.PI / 2 + 0.55, expr: t > W.shout17 - 0.1 ? "shout" : "grin", lookAt: t > W.shout17 - 0.3 ? [LANE_B, 1.6, CROSS_Z + 2.5] : null });
      focusHead(r);
      holdPhones(api, t, [LANE_B, SW, CROSS_Z + 2.6], Math.PI / 2 + 0.3, "happy", arr(r.headWorld()));
      break;
    }
    case 18: { // headlights and brakes (nobody on screen); the overlay cuts to black at BLACK_AT
      api.flags.truckZ = truck18(t);
      api.focus(V(0.6, 1.2, truck18(t)));
      break;
    }
    case 19: api.focus(V(P.stone[0], P.stone[1], P.stone[2])); break;
    case 21: case 22: { // the headphone in ECU (her voice seems to echo around him) / he stands still, eyes closed
      const r = C(api, "boy", BOY, { t, pose: custom(BOY, "stand", t, (q) => { q.head[0] += sc === 22 ? 0.06 : 0; }), position: P.boy21, yaw: Math.PI, expr: sc === 22 ? "neutral" : "sad", blink: sc === 22 ? 1 : t > W.love21 - 0.2 ? 1 : "auto" }, PH);
      if (sc === 21) {
        r.head.updateWorldMatrix(true, false);
        const cup = V(-r.dims.hw * 0.62, r.dims.hh * 0.4, 0).applyMatrix4(r.head.matrixWorld), cup2 = V(r.dims.hw * 0.62, r.dims.hh * 0.4, 0).applyMatrix4(r.head.matrixWorld);
        const c0 = cup.distanceTo(camPos) < cup2.distanceTo(camPos) ? cup : cup2;
        api.focus(c0.clone().lerp(r.headWorld(), 0.3));
        // faint rings drifting out from the cup (the echo), strongest on her words
        const k = smooth((t - W.love21 + 0.6) / 0.5) * (1 - 0.6 * smooth((t - W.love21 - 1.2) / 0.8));
        for (let i = 0; i < 3; i++) { const ph = ((t * 0.55 + i / 3) % 1); api.glows.push({ x: c0.x, y: c0.y, z: c0.z, w: 0.25 + ph * 1.1, r: 1.0, g: 0.92, b: 0.8, a: (0.1 + 0.25 * k) * (1 - ph), tex: "ring", order: 7 }); }
      } else focusHead(r);
      break;
    }
    case 23: { // awake in bed at night, staring at the ceiling
      const r = C(api, "boyNight", BOY_NIGHT, { t, pose: custom(BOY_NIGHT, "lie", t, (q) => { q.armL = fk(0.25, 0.15, 0.4, 0, "relaxed"); q.armR = fk(0.25, 0.15, 0.4, 0, "relaxed"); }), position: P.bed, yaw: 0, expr: t > W.if24 - 1.2 ? "worried" : "neutral", blink: "auto", gaze: [0, 1] });
      focusHead(r);
      break;
    }
    case 24: { // the empty morning street; he walks away into the distance
      const z = walkZ(24, t);
      const r = C(api, "boy", BOY, { t, pose: "walk", poseOpts: { phase: phaseOf(BOY, (61 - z)) / 1.0, speed: 1.25 }, position: [LANE_B + 0.2, SW, z], yaw: Math.PI, expr: "neutral" }, PH);
      focusHead(r);
      break;
    }
  }
  void uIn; void LANE_G;
}
