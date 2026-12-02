// BLINK cast + staging. stage(id, t, api) poses everything for shot `id` at time t through the world's api (true 3D
// chars3d rigs, mirrors, flies). Pure in id + t. All designs original. Family-safe: the monsters are pale, long-limbed
// and grin, but nothing is ever hurt.
import * as THREE from "three";
import type { CharSpec, CharState, Char3DRig, Expression, Pose, Limb } from "../../chars3d";
import { strideOf, resolveDims, poseAt } from "../../chars3d";
import type { Glow, Pt } from "./fx3d";
import { hh } from "./fx3d";
import { W, SHOTS, P, st, en, uIn, smooth, clamp01, UP, HX, CUX, CLX, boyPath, hillZ, hillY, onHill, PUDDLE, BOYHOUSE_Z, NEIGHBOR_Z, type V3 } from "./story";

// ---------------- the cast ----------------
const PJ = { kind: "pajama" as const, color: "#4a78b8", pattern: { kind: "stripes" as const, color: "#cfe0f4", dir: "v" as const } };
export const BOY: CharSpec = {
  name: "boy", skin: "#eec6a2", build: "kid", height: 1.0,
  hair: { style: "spiky", color: "#4a2e1c" }, top: PJ, bottom: { kind: "pants", color: "#4a78b8", pattern: { kind: "stripes", color: "#cfe0f4", dir: "v" } }, shoes: "barefoot",
  face: { blush: null, eyeColor: "#20140e", eyeSize: 1.08 },
};
const BOY_RED: CharSpec = { ...BOY, name: "boyRed", face: { ...BOY.face, redEyes: 1 } };
const BOY_CRY: CharSpec = { ...BOY, name: "boyCry", face: { ...BOY.face, redEyes: 1, tears: 1 } };
const BOY_TAPE: CharSpec = { ...BOY, name: "boyTape", face: { ...BOY.face, redEyes: 1, tears: 0.6, tape: true } };
const BOY_DAY: CharSpec = { ...BOY, name: "boyDay", top: { kind: "tshirt", color: "#e8a83a", sleeve: "short" }, bottom: { kind: "shorts", color: "#4a5a7a" }, shoes: "#d84a3a", socks: "#f0f0f0" };
const MOM: CharSpec = { name: "mom", skin: "#f0c8a8", build: "adult", hair: { style: "long", color: "#5a3420" }, top: { kind: "sweater", color: "#c86a7a" }, bottom: { kind: "pants", color: "#4a4a5a" }, shoes: "#6a4a3a", face: { lashes: true, blush: "rgba(240,130,130,0.25)", eyeColor: "#2a1610" } };
const MOM_N: CharSpec = { ...MOM, name: "momN", top: { kind: "nightgown", color: "#e8d0e0", accent: "#c8a8c0" }, bottom: { kind: "none", color: "#e8d0e0" }, shoes: "barefoot" };
const DAD: CharSpec = { name: "dad", skin: "#e8b890", build: "stout", hair: { style: "short", color: "#3a2a1e" }, top: { kind: "shirt", color: "#c8323a", pattern: { kind: "plaid", line: "#5a1420" } }, bottom: { kind: "pants", color: "#3a4256" }, shoes: "#2a2420", face: { moustache: "#3a2a1e", blush: null } };
const TEACHER: CharSpec = { name: "teacher", skin: "#e8bc98", build: "adult", hair: { style: "bob", color: "#8a8478" }, top: { kind: "sweater", color: "#3a8a6a" }, bottom: { kind: "pants", color: "#4a4038" }, shoes: "#3a2a20", face: { lashes: true, blush: null }, acc: { glasses: { color: "#2a2420", round: true } } };
const CASHIER: CharSpec = { name: "cashier", skin: "#c88a60", build: "adult", hair: { style: "ponytail", color: "#1e1410" }, top: { kind: "shirt", color: "#e8d040", accent: "#c84a3a" }, bottom: { kind: "pants", color: "#3a3a4a" }, shoes: "#2a2420", face: { lashes: true, blush: null } };
const GRAN: CharSpec = { name: "gran", skin: "#f0d0b8", build: "stout", height: 0.94, hair: { style: "bob", color: "#e8e6e0" }, top: { kind: "dress", color: "#8a5aa8", accent: "#f0e8d8" }, bottom: { kind: "none", color: "#8a5aa8" }, shoes: "#5a3a30", face: { lashes: true, blush: "rgba(240,130,130,0.3)" }, acc: { glasses: { color: "#c8a040", round: true } } };
const NEIGHBOR: CharSpec = { name: "neighbor", skin: "#d8a078", build: "adult", hair: { style: "buzz", color: "#2a1a12" }, top: { kind: "hoodie", color: "#3aa860", accent: "#2a7a40" }, bottom: { kind: "pants", color: "#2a5a3a" }, shoes: "#f0f0f0", face: { beard: "#2a1a12", blush: null } };
const MILKMAN: CharSpec = { name: "milkman", skin: "#f0c8a4", build: "adult", hair: { style: "short", color: "#c89a50" }, top: { kind: "jacket", color: "#f2f0ea", accent: "#4a8ac8" }, bottom: { kind: "pants", color: "#4a6a9a" }, shoes: "#2a2420", face: { blush: null }, acc: { hat: { kind: "cap", color: "#4a8ac8", accent: "#f2f0ea" } } };
const TOWN = (n: number): CharSpec => {
  const skins = ["#f0c8a4", "#c88a60", "#f6d8bc", "#d8a078", "#e8b890", "#8a5a3a"];
  const hairs = [["short", "#3a2a1e"], ["ponytail", "#1e1410"], ["bob", "#8a5a30"], ["curly", "#1a1410"], ["buzz", "#2a1a12"], ["long", "#5a3420"], ["short", "#c89a50"], ["bald", "#000"]] as const;
  const tops = [["hoodie", "#c84a4a"], ["sweater", "#3a8a6a"], ["jacket", "#d89a3a"], ["longsleeve", "#7a5aa8"], ["shirt", "#4a8ac8"], ["pajama", "#e8c8d8"], ["sweater", "#a8603a"], ["jacket", "#3a5a8a"]] as const;
  const [hs, hc] = hairs[n % hairs.length], [tk, tc] = tops[(n * 3) % tops.length];
  return { name: "town" + n, skin: skins[n % skins.length], build: n % 5 === 3 ? "stout" : "adult", height: 0.94 + 0.1 * hh(n, 3),
    hair: { style: hs, color: hc }, top: { kind: tk, color: tc }, bottom: { kind: "pants", color: ["#3a3a4a", "#4a5a7a", "#5a4a3a", "#2e3240"][n % 4] }, shoes: ["#2a2420", "#5a3a2a", "#3a3a4a"][n % 3],
    face: { lashes: n % 2 === 1, blush: null, moustache: n % 6 === 2 ? hc : undefined } };
};
const KID = (n: number): CharSpec => ({ ...TOWN(n + 11), name: "kid" + n, build: "kid", height: 0.95 + 0.08 * hh(n, 5), top: { kind: (["tshirt", "hoodie", "sweater", "longsleeve"] as const)[n % 4], color: ["#e84a4a", "#4a8ac8", "#e8c03a", "#4aa860", "#a85ac8"][n % 5] } });
const MONF = { eyeSize: 0.95, eyeColor: "#0c0c0e", emptyEyes: true, redGrin: true, grinW: 1.35, blush: null, brow: "#9a948a", browW: 0.7 };
export const MON: CharSpec = {
  name: "mon", skin: "#e8e5dc", build: "tallThin", head: { h: 1.12, w: 0.92, chin: 0.78, p: 0.95 },
  hair: { style: "bald", color: "#000" }, top: { kind: "tshirt", color: "#dedad0", sleeve: "none" }, bottom: { kind: "shorts", color: "#d2cec4" }, shoes: "barefoot",
  face: MONF, outline: { rim: true },
};
const MON_CRY: CharSpec = { ...MON, name: "monCry", face: { ...MONF, tears: 1, redEyes: 0.55 } };
const MON_SHADOW: CharSpec = { ...MON, name: "monShadow", skin: "#4a4858", top: { kind: "tshirt", color: "#3e3c4c", sleeve: "none" }, bottom: { kind: "shorts", color: "#3a3848" } };
const MON_STONE: CharSpec = { ...MON, name: "monStone", skin: "#a8a49a", top: { kind: "tshirt", color: "#9e9a90", sleeve: "none" }, bottom: { kind: "shorts", color: "#96928a" }, face: { ...MONF, redGrin: false, emptyEyes: false, eyeColor: "#4a4842", ink: "#3a3832", brow: "#6a665e" } };

const SCALE: Record<string, number> = { kid: 1.45, adult: 1.62, stout: 1.62, tallThin: 1.25, teen: 1.6 };
const scaleOf = (s: CharSpec) => (s.name?.startsWith("monBig") ? 1.5 : SCALE[s.build ?? "kid"] ?? 1.6);

// ---------------- the api the world gives the stage ----------------
export type MirrorCmd = { key: string; pos: V3; rot: V3; w: number; h: number; round?: boolean; stand?: number };
export type Api = {
  char: (key: string, spec: CharSpec, st: CharState) => Char3DRig;
  mirror: (m: MirrorCmd) => void;
  fly: (pos: V3, yaw: number, flap: boolean) => void;
  focus: (p: THREE.Vector3) => void;
  lamp: (p: V3, k: number) => void;
  glows: Glow[]; pts: Pt[];
  /** optional face-relative camera (set by close-ups): head-local frame of `rig`; d = distance, up/side in units of d */
  faceCam?: { rig: Char3DRig; d: number; up?: number; side?: number; fov?: number; worldUp?: number; aim?: THREE.Vector3 };
  flags: { ward?: number; ward2?: number; cup?: number; front?: number; bedDoor?: number; vanZ?: number; sun?: number; beam?: number };
};

// ---------------- rig helpers ----------------
type RigPriv = { hands: Record<"L" | "R", { g: THREE.Group }> };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const handW = (r: Char3DRig, sd: "L" | "R") => (r as unknown as RigPriv).hands[sd].g.getWorldPosition(V());
const yawTo = (from: V3, to: V3) => Math.atan2(to[0] - from[0], to[2] - from[2]);
const addV = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const arr = (v: THREE.Vector3): V3 => [v.x, v.y, v.z];
const lerpV = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const fk = (fwd: number, out: number, bend: number, twist = 0, hand?: "relaxed" | "fist" | "open" | "point"): Limb => ({ swing: [fwd, twist, out], bend, hand });
type Base = "idle" | "stand" | "lie" | "sit" | "walk" | "run" | "kneel" | "crawl" | "creepWalk" | "cower";
const custom = (spec: CharSpec, base: Base, t: number, mod: (p: Pose) => void, opts: Record<string, unknown> = {}): Pose => {
  const p = poseAt(base, t, resolveDims(spec), opts); mod(p); return p;
};
const phaseOf = (spec: CharSpec, dist: number, kind: "walk" | "run" = "walk") => dist / (strideOf(resolveDims(spec), kind) * scaleOf(spec));
const C = (api: Api, key: string, spec: CharSpec, s: CharState) => api.char(key, spec, { scale: scaleOf(spec), ...s });
const clone = (p: Pose) => JSON.parse(JSON.stringify(p)) as Pose;
const setArm = (p: Pose, sd: "L" | "R", l: Limb) => { (p as unknown as Record<string, Limb>)[sd === "L" ? "armL" : "armR"] = l; };
/** IK arms of rig r (already applied once with `s`) to world targets; re-applies */
const armsTo = (api: Api, key: string, spec: CharSpec, s: CharState, tg: { L?: THREE.Vector3; R?: THREE.Vector3 }, k = 1, hand: "open" | "fist" | "point" = "open") => {
  const r0 = C(api, key, spec, s);
  const pose = clone(typeof s.pose === "object" ? s.pose : custom(spec, (s.pose as Base) ?? "idle", s.t, () => {}, (s.poseOpts ?? {}) as Record<string, unknown>));
  for (const sd of ["L", "R"] as const) { const w = tg[sd]; if (!w) continue; const rest = handW(r0, sd); setArm(pose, sd, { target: r0.toBody(rest.lerp(w, k)), pole: [sd === "L" ? 1 : -1, -1, -0.4], hand }); }
  return C(api, key, spec, { ...s, pose, poseOpts: undefined });
};
/** a point on the front of the face of rig r (body-relative offsets in head units) */
const facePt = (r: Char3DRig, sx: number, sy: number, sz = 1.0) => { r.head.updateWorldMatrix(true, false); const d = r.dims; return V(sx * d.hw, d.hh * sy, d.hd * 0.5 * sz + 0.02).applyMatrix4(r.head.matrixWorld); };
const talk = (t: number, rate = 5.5, base: Expression = "happy"): Expression => { const k = Math.floor(t * rate) % 4; return k === 0 ? "surprised" : k === 2 ? "grin" : base; };
/** monster crouched on all fours (frozen crawl), head up */
const crouch = (spec: CharSpec, t: number, lift = 0) => custom(spec, "crawl", t, (q) => { q.head[0] -= 0.15 + lift; q.spine[0] -= 0.25 * lift; }, { phase: 0.15 });
/** monster standing tall and creepy (arms hanging long, a forward lean) */
const tall = (spec: CharSpec, t: number, lean = 0.25) => custom(spec, "stand", t, (q) => { q.spine[0] += lean; q.head[0] -= lean * 0.6; q.armL = fk(0.25 + lean, 0.12, 0.25, 0, "relaxed"); q.armR = fk(0.25 + lean, 0.12, 0.25, 0, "relaxed"); });
/** a monster with one hand over its face, the other feeling ahead; walking blind */
const blindMon = (api: Api, key: string, spec: CharSpec, t: number, pos: V3, yaw: number, walk: number, ph = 0) => {
  const base = custom(spec, walk > 0 ? "creepWalk" : "stand", t, (q) => { q.spine[0] += 0.2; q.armL = fk(1.2, 0.25, 0.25, 0, "open"); }, walk > 0 ? { phase: walk + ph } : {});
  const s: CharState = { t, pose: base, position: pos, yaw, expr: "creep", blink: 1, headTurn: [Math.sin(t * 1.7 + ph) * 0.12 - 0.25, Math.sin(t * 1.1 + ph) * 0.3, 0] };
  const r0 = C(api, key, spec, s);
  return armsTo(api, key, spec, { ...s, pose: base }, { R: facePt(r0, 0.05, 0.5, 1.3) }, 1, "open");
};
/** both hands at the side edges of a held mirror (centre c, facing yaw myaw, tilt), places the mirror */
const holdMirror = (api: Api, key: string, spec: CharSpec, s: CharState, mkey: string, c: V3, myaw: number, tilt: number, w: number, h: number) => {
  const side = V(Math.cos(myaw), 0, -Math.sin(myaw)).multiplyScalar(w / 2 + 0.03);
  const cc = V(...c);
  const r = armsTo(api, key, spec, s, { L: cc.clone().add(side), R: cc.clone().sub(side) }, 1, "fist");
  // swap sides if the hands crossed
  const hl = handW(r, "L"), hr = handW(r, "R");
  let rr = r;
  if (hl.distanceTo(cc.clone().add(side)) > hl.distanceTo(cc.clone().sub(side)) + 0.05 || hr.distanceTo(cc.clone().sub(side)) > 0.2) rr = armsTo(api, key, spec, s, { R: cc.clone().add(side), L: cc.clone().sub(side) }, 1, "fist");
  api.mirror({ key: mkey, pos: c, rot: [tilt, myaw, 0], w, h });
  return rr;
};
/** blink schedule for the backing-out sequence: a blink every ~1.1 s */
const BLINKS = (() => { const out: number[] = []; for (let t = 131.6; t < 160.8; t += 1.1 + 0.25 * Math.sin(t)) out.push(t); return out; })();
const blinkAtT = (t: number) => BLINKS.some((b) => t >= b && t < b + 0.16);
const lastBlink = (t: number) => { let l = -1; for (const b of BLINKS) if (b <= t) l = b; return l; };
/** where the boy is in 21-25 (any time in that range) */
const boyAt = (t: number) => { const sc = t < st(22) ? 21 : t < st(23) ? 22 : t < st(24) ? 23 : t < st(25) ? 24 : 25; return boyPath(sc, Math.min(t, en(25) - 0.01)); };
/** monster 1 in 21-25: it stands where the boy was ~1 s before the last blink (moves only while he blinks) */
const mon1At = (t: number): { p: V3; yaw: number; stairs: boolean } => {
  const lb = lastBlink(t); if (lb < 0) return { p: P.monNear, yaw: -Math.PI / 2, stairs: false };
  const tb = Math.max(st(21), lb - 1.25), b = boyAt(tb), nb = boyAt(lb);
  const yaw = yawTo(b.p, nb.p);
  return { p: b.p, yaw, stairs: b.stairs };
};
const blinkK = (t: number, times: number[], len = 0.18) => (times.some((b) => t >= b && t < b + len) ? 1 : 0);

// ---------------- staging per shot ----------------
export function stage(id: number, t: number, api: Api, camPos: THREE.Vector3) {
  const sc = SHOTS[id - 1].scene, s0 = st(id), u0 = t - s0, u = uIn(id, t);
  const focusHead = (r: Char3DRig) => api.focus(r.headWorld());
  void camPos;
  const night = SHOTS[id - 1].light === "homeN";
  if (SHOTS[id - 1].loc === "house" && night) api.lamp([HX - 4.2, UP + 1.0, -4.5], 2.2);
  let watch: V3 | null = [794.95, UP + 0.85, -1.9];
  const boyBed = (spec: CharSpec, expr: Expression, blink: number | "auto" = 0, lift = 0.35, extra?: (q: Pose) => void) =>
    C(api, spec.name!, spec, { t, pose: custom(spec, "lie", t, (q) => { q.armL = fk(0.2, 0.2, 0.3, 0, "relaxed"); q.armR = fk(0.2, 0.2, 0.3, 0, "relaxed"); extra?.(q); }), position: P.bed, yaw: 0, expr, blink, headTurn: [lift, 0, 0], lookAt: watch });
  const monAt = (key: string, spec: CharSpec, p: V3, yaw: number, lift = 0.1, expr: Expression = "creep") => C(api, key, spec, { t, pose: crouch(spec, t, lift), position: p, yaw, expr, blink: 0 });
  switch (sc) {
    case 1: { // the monster at the foot of the bed, the boy staring from his pillow
      const rb = boyBed(BOY_RED, "surprised", 0);
      C(api, "mon", MON, { t, pose: crouch(MON, t, 0.15), position: [795.25, UP, -1.85], yaw: 2.35, expr: "creep", blink: 0 }); // faces the bisector of boy + camera: the red grin reads
      focusHead(rb); break;
    }
    case 2: { const rb = boyBed(BOY_RED, u > 0.5 ? "worried" : "surprised", 0, 0.62); focusHead(rb);
      api.faceCam = { rig: rb, d: 1.05 - 0.2 * smooth(u), up: 0.1, side: 0.18, fov: 36, worldUp: 0.35 }; break; }
    case 3: { // three open-front houses at dusk: wardrobe / under the stairs / behind the fridge
      C(api, "s3a", MON_SHADOW, { t, pose: tall(MON_SHADOW, t, 0.1), position: [CUX - 7.8, 0, -5.1], yaw: 0.1, expr: "creep", blink: 0, scale: 1.08 });
      C(api, "s3b", MON_SHADOW, { t, pose: crouch(MON_SHADOW, t, 0.2), position: [CUX + 0.1, 0, -3.3], yaw: 0.2, expr: "creep", blink: 0 });
      C(api, "s3c", MON_SHADOW, { t, pose: custom(MON_SHADOW, "stand", t, (q) => { q.spine[2] -= 0.35; q.head[2] -= 0.2; q.armR = fk(0.4, 0.5, 0.6, 0, "open"); }), position: [CUX + 10.55, 0, -5.0], yaw: -0.15, expr: "creep", blink: 0 });
      api.focus(V(CUX, 1.5, -3)); break;
    }
    case 4: { // townspeople frozen in the street at dusk, eyes wide
      const spots: V3[] = [[-2.5, 0, 16], [1.2, 0, 18.5], [3.0, 0, 14.5], [-1.0, 0, 21.5], [2.2, 0, 23], [-3.0, 0, 25], [0.2, 0, 12.5], [5.2, 0.14, 20]];
      spots.forEach((p, i) => C(api, "t4_" + i, TOWN(i), { t: t + i, pose: custom(TOWN(i), "stand", t, (q) => { q.armL = fk(0.05, 0.12, 0.1, 0, "relaxed"); q.armR = fk(0.05, 0.12, 0.1, 0, "relaxed"); }), position: p, yaw: -2.4 + hh(i, 2) * 1.2, expr: "surprised", blink: 0 }));
      api.focus(V(0, 1.6, 18)); break;
    }
    case 5: case 46: { // the classroom: the teacher stares at the class monster; students watch
      const mir = sc === 46 ? smooth((t - s0 - 0.2) / 1.6) : 0, cheer = sc === 46 && t > W.see57 * 0 + st(46) + 3.0;
      for (let rr = 0; rr < 3; rr++) for (let c = 0; c < 4; c++) {
        const i = rr * 4 + c; if (i === 11) continue;
        const p: V3 = [CLX - 3.3 + c * 2.2, 0, -0.6 + rr * 1.7 + 0.5], sp = KID(i);
        const up = cheer && i % 2 === 0;
        const pose = custom(sp, "sit", t, (q) => { if (up) { q.armL = fk(2.8, 0.3, 0.2, 0, "open"); q.armR = fk(2.8, 0.3, 0.2, 0, "open"); } else { q.armL = fk(1.2, 0.1, 1.2, 0, "relaxed"); q.armR = fk(1.2, 0.1, 1.2, 0, "relaxed"); } }, { seatH: 0.45 / scaleOf(sp) });
        C(api, "k" + i, sp, { t: t + i, pose, position: p, yaw: Math.PI, expr: cheer ? (i % 3 ? "grin" : "happy") : i % 3 === 0 ? "scared" : "worried", blink: cheer ? "auto" : 0, lookAt: addV(P.monClass, [0, 1.3, 0]) });
      }
      const mc = C(api, "monC", MON, { t, pose: custom(MON, "sit", t, (q) => { q.spine[0] += 0.15; q.armL = fk(1.3, 0.1, 0.9, 0, "open"); q.armR = fk(1.3, 0.1, 0.9, 0, "open"); }, { seatH: 0.45 / scaleOf(MON) }), position: P.monClass, yaw: -0.4, expr: "creep", blink: 0, lookAt: sc === 46 && mir > 0.8 ? addV(P.mirClass, [0, 0.1, 0]) : null });
      let tp: V3 = P.teacher;
      if (sc === 46) {
        const a: V3 = [860.6, 0, -1.6], b: V3 = [861.95, 0, -2.05], mp = lerpV([861.1, 1.25, -2.0], P.mirClass, mir);
        tp = lerpV(a, b, mir);
        const tr = C(api, "teacher", TEACHER, { t, pose: "idle", position: tp, yaw: yawTo(tp, [mp[0], 0, mp[2]]), expr: t > st(46) + 2.6 ? "happy" : "neutral", blink: t > st(46) + 2.3 && t < st(46) + 2.5 ? 1 : 0 });
        armsTo(api, "teacher", TEACHER, { t, pose: "idle", position: tp, yaw: yawTo(tp, [mp[0], 0, mp[2]]), expr: t > st(46) + 2.6 ? "happy" : "neutral", blink: t > st(46) + 2.3 && t < st(46) + 2.5 ? 1 : 0 }, { R: V(mp[0] - 0.4, 1.0, mp[2] + 0.2) }, mir < 1 ? 1 : 1 - smooth((t - st(46) - 1.8) / 0.4));
        api.mirror({ key: "mirC", pos: mp, rot: [0, 1.95, 0], w: 0.85, h: 1.15, stand: mp[1] });
        void tr;
      } else C(api, "teacher", TEACHER, { t, pose: custom(TEACHER, "stand", t, (q) => { q.armL = fk(0.9, 0.1, 1.4, 0, "relaxed"); }), position: tp, yaw: yawTo(tp, P.monClass), expr: "surprised", blink: 0, lookAt: addV(P.monClass, [0, 1.3, 0]) });
      api.focus(mc.headWorld()); break;
    }
    case 6: case 47: { // the shop: the cashier scans with eyes wide; the monster looms behind her
      const look = sc === 47, k = look ? smooth((t - s0 - 0.6) / 0.8) : 0;
      const scan = Math.sin(t * 5) * 0.12;
      const s: CharState = { t, pose: custom(CASHIER, "stand", t, () => {}), position: P.cashier, yaw: 0, expr: look ? (k > 0.5 ? "happy" : "neutral") : "surprised", blink: look && k > 0.7 ? "auto" : 0, headTurn: [0.55 * k, 0, 0], lookAt: look ? null : [880.3, 1.6, 1.5] };
      const rc = armsTo(api, "cashier", CASHIER, s, { L: V(879.6 + scan, 1.08, -0.2), R: V(880.75, 1.15, -0.25) }, 1, "fist");
      if (!look) C(api, "monS", MON, { t, pose: tall(MON, t, 0.35), position: P.monShop, yaw: -0.15, expr: "creep", blink: 0, lookAt: rc.headWorld() });
      else { C(api, "monS", MON, { t, pose: tall(MON, t, 0.15), position: P.monShop, yaw: -0.75, expr: "creep", blink: 0, lookAt: [878.7, 1.75, -1.55] }); api.mirror({ key: "mirS", pos: [878.7, 1.6, -1.55], rot: [0, 1.45, 0], w: 0.65, h: 0.85, stand: 1.6 }); }
      focusHead(rc); break;
    }
    case 7: case 48: { // grandmother on the sofa (sneezes); later the mirror goes on the sofa and she sits back down
      const gs: CharState = { t, pose: custom(GRAN, "sit", t, (q) => { q.armL = fk(1.1, 0.1, 1.0, 0, "relaxed"); q.armR = fk(1.1, 0.1, 1.0, 0, "relaxed"); }, { seatH: 0.45 / scaleOf(GRAN) }), position: P.gran, yaw: 0, expr: "neutral" };
      const sneeze = sc === 7 && u0 > 1.4 && u0 < 2.6;
      if (sc === 7) {
        const k = smooth((u0 - 1.4) / 0.25) * (1 - smooth((u0 - 2.0) / 0.4));
        const rg = C(api, "gran", GRAN, { ...gs, expr: sneeze ? (k > 0.5 ? "shout" : "sleeping") : u0 > 2.6 ? "scared" : "neutral", blink: sneeze ? 1 : u0 > 2.6 ? 0 : "auto", headTurn: [0.35 * k - 0.1 * (1 - k) * (u0 < 1.4 ? 1 : 0), 0, 0], lookAt: u0 > 2.6 ? addV(P.monGran, [0, 1.6, 0]) : null });
        if (sneeze && k > 0.4) for (let i = 0; i < 10; i++) { const h0 = rg.headWorld(), ph = ((u0 - 1.7) * 2 + hh(i, 4)) % 1; api.pts.push({ x: h0.x + (hh(i, 1) - 0.5) * 0.3, y: h0.y - 0.05 + (hh(i, 2) - 0.5) * 0.2, z: h0.z + 0.2 + ph * 0.5, s: 0.02, r: 1, g: 1, b: 1, a: 0.6 * (1 - ph) }); }
        const pop = smooth((u0 - 2.0) / 0.15);
        if (pop > 0.01) C(api, "monG", MON, { t, pose: custom(MON, "sit", t, (q) => { q.spine[0] += 0.1; q.armL = fk(1.0, 0.1, 0.8, 0, "open"); q.armR = fk(1.0, 0.1, 0.8, 0, "open"); }, { seatH: 0.45 / scaleOf(MON) }), position: P.monGran, yaw: -0.25, expr: "creep", blink: 0, lookAt: rg.headWorld(), scale: 1.25 * pop });
        focusHead(rg);
      } else {
        // 48: she stands holding the mirror, places it on the sofa facing the monster, sits back down
        const place = smooth((u0 - 0.2) / 1.1), sit = smooth((u0 - 1.6) / 0.9);
        const stand: V3 = [919.4, 0, -1.9];
        const p = lerpV(stand, P.gran, sit);
        const mp = lerpV([919.75, 1.05, -1.9], P.mirGran, place);
        const pose = custom(GRAN, sit > 0.5 ? "sit" : "stand", t, () => {}, { seatH: 0.45 / scaleOf(GRAN) });
        const s: CharState = { t, pose, position: p, yaw: sit > 0.5 ? 0 : Math.PI / 2 - 0.3, expr: sit > 0.6 ? "happy" : "neutral", blink: "auto" };
        const rg = place < 0.98 ? armsTo(api, "gran", GRAN, s, { L: V(mp[0] - 0.05, mp[1], mp[2] + 0.28), R: V(mp[0] - 0.05, mp[1], mp[2] - 0.28) }, 1 - sit, "fist") : C(api, "gran", GRAN, s);
        api.mirror({ key: "mirG", pos: mp, rot: [-0.1 * place, Math.PI / 2 - 0.62 * place, 0], w: 0.5, h: 0.72 });
        C(api, "monG", MON, { t, pose: custom(MON, "sit", t, (q) => { q.spine[0] += 0.1; q.armL = fk(1.0, 0.1, 0.8, 0, "open"); q.armR = fk(1.0, 0.1, 0.8, 0, "open"); }, { seatH: 0.45 / scaleOf(MON) }), position: P.monGran, yaw: -1.25, expr: "creep", blink: 0, lookAt: addV(P.mirGran, [0, 0.1, 0]) });
        focusHead(rg);
      }
      break;
    }
    case 8: { // the parents' room at night: mother asleep, father keeps watch on the wardrobe
      C(api, "momN", MOM_N, { t, pose: custom(MOM_N, "lie", t, (q) => { q.armL = fk(0.2, 0.2, 0.3, 0, "relaxed"); q.armR = fk(0.2, 0.2, 0.3, 0, "relaxed"); }), position: P.mother, yaw: 0, expr: "sleeping", blink: 1 });
      const rf = C(api, "dad", DAD, { t, pose: custom(DAD, "sit", t, (q) => { q.armL = fk(1.0, 0.15, 1.3, 0, "relaxed"); q.armR = fk(1.0, 0.15, 1.3, 0, "relaxed"); q.spine[0] += 0.12; }, { seatH: 0.5 / scaleOf(DAD) }), position: P.father, yaw: 2.6, expr: "surprised", blink: 0, lookAt: addV(P.wardP, [0, 1.2, 0.6]) });
      api.lamp([PRXlamp[0], PRXlamp[1], PRXlamp[2]], 1.6);
      focusHead(rf); break;
    }
    case 9: { // mother says goodnight at the bedroom door; the boy (in bed... at the door) nods
      const rm = C(api, "mom", MOM, { t, pose: custom(MOM, "idle", t, (q) => { if (u0 < 1.8) q.armR = fk(0.4, 0.2, 1.6, 0, "open"); }), position: [800.05, UP, -1.75], yaw: -Math.PI / 2 - 0.25, expr: u0 < 2.8 ? talk(t, 4.5, "happy") : "happy", lookAt: [799.2, UP + 1.0, -1.9] });
      const nod = Math.max(0, Math.sin((u0 - 1.6) * 6)) * (u0 > 1.6 && u0 < 3.2 ? 1 : 0);
      const rb = C(api, "boy", BOY, { t, pose: "idle", position: [798.95, UP, -2.15], yaw: Math.PI / 2 - 0.25, expr: "worried", headTurn: [0.25 * nod, 0, 0], lookAt: rm.headWorld() });
      api.flags.bedDoor = 0.95; focusHead(rb); break;
    }
    case 10: { // the wardrobe door creaks open; pale skin and the red grin
      const k = smooth((u0 - 0.4) / 3.0); api.flags.ward = 0.15 + 0.55 * k;
      const r = C(api, "mon", MON, { t, pose: tall(MON, t, 0.2), position: [797.25, UP, -0.25], yaw: Math.PI + 0.1, expr: "creep", blink: 0, scale: 1.05 });
      api.focus(r.headWorld()); break;
    }
    case 11: { // it crawls out on all fours and freezes; the boy stares back from his bed
      api.flags.ward = 0.75;
      const k = smooth(u0 / 2.6), from: V3 = [797.1, UP, -1.2], to: V3 = [795.25, UP, -1.85];
      const p = lerpV(from, to, k);
      const moving = k < 0.999;
      C(api, "mon", MON, { t, pose: moving ? custom(MON, "crawl", t, (q) => { q.head[0] -= 0.1; }, { phase: k * 2.2 }) : crouch(MON, t, 0.15), position: p, yaw: -1.91 - 1.81 * smooth((k - 0.75) / 0.25), expr: "creep", blink: 0 }); // ends 3/4 to camera (grin reads), still facing the bed
      const rb = boyBed(BOY, "scared", 0); focusHead(rb); break;
    }
    case 12: case 13: { // the clock ticks; the boy's eyes dry, sting, water / he holds them open with his fingers, tape
      const spec = sc === 12 ? (t > 75.1 ? BOY_CRY : t > 73.3 ? BOY_RED : BOY) : BOY_TAPE;
      const s: CharState = { t, pose: custom(spec, "lie", t, (q) => { q.armL = fk(0.2, 0.2, 0.3, 0, "relaxed"); q.armR = fk(0.2, 0.2, 0.3, 0, "relaxed"); q.spine[0] -= 0.25; }), position: P.bed, yaw: 0, expr: sc === 12 ? (t > 75.1 ? "worried" : "surprised") : "worried", blink: 0, headTurn: [0.55, 0, 0] };
      let rb = C(api, spec.name!, spec, s);
      if (sc === 13) { const k = smooth((u0 - 0.2) / 0.6) * (1 - smooth((u0 - 2.8) / 0.5)); if (k > 0.01) rb = armsTo(api, spec.name!, spec, s, { L: facePt(rb, 0.3, 0.6, 1.1), R: facePt(rb, -0.3, 0.6, 1.1) }, k, "point"); }
      C(api, "mon", MON, { t, pose: crouch(MON, t, 0.15), position: [795.25, UP, -1.85], yaw: yawTo([795.25, 0, -1.85], P.boyHeadBed), expr: "creep", blink: 0 });
      if (sc === 13) api.faceCam = { rig: rb, d: 1.0 - 0.15 * u, up: 0.08, side: 0.15, fov: 34, worldUp: 0.35 };
      else if (t < 76.0 || t >= 76.9) api.faceCam = { rig: rb, d: t < 76.0 ? 0.8 - 0.2 * smooth((t - st(12)) / 4.5) : 0.62 - 0.1 * smooth((t - 76.9) / 1.6), up: 0.05, side: 0.1, fov: 34, worldUp: 0.35, aim: facePt(rb, 0, 0.5, 1.0) };
      focusHead(rb); break;
    }
    case 14: { // one blink: the monster's long hand reaches across the room
      const bl = blinkK(t, [W.blink14, W.blink14b + 0.4, W.blink14c]);
      const steps = [W.blink14, W.blink14b + 0.4, W.blink14c].filter((b) => t > b + 0.17).length;
      const p = lerpV([795.25, UP, -1.85], P.monMid, steps / 3);
      const reach = steps >= 1 ? 1 : 0;
      const ms: CharState = { t, pose: crouch(MON, t, 0.2), position: p, yaw: yawTo(p, P.boyHeadBed), expr: "creep", blink: 0, lookAt: lerpV(P.boyHeadBed, arr(camPos), 0.4) };
      const r0 = C(api, "mon", MON, ms);
      if (reach) armsTo(api, "mon", MON, ms, { R: V(795.6, UP + 0.8, -3.5 + (steps - 1) * -0.2), L: steps >= 3 ? V(795.7, UP + 0.65, -3.7) : undefined }, 1, "open");
      const rb = boyBed(BOY_CRY, steps >= 2 ? "scared" : "worried", bl);
      void r0; focusHead(rb); break;
    }
    case 15: case 16: case 17: case 18: watch = [796.45, UP + 0.85, -2.65];
    // falls through to the scene's own staging below
    // eslint-disable-next-line no-fallthrough
    case 1000: if (sc >= 15 && sc <= 18) { /* watch set */ }
    // eslint-disable-next-line no-fallthrough
    default: break;
  }
  switch (sc) {
    case 15: { // ECU: its eyes are wide open and watering too
      const r = C(api, "monCry", MON_CRY, { t, pose: crouch(MON_CRY, t, 0.25), position: P.monMid, yaw: yawTo(P.monMid, P.boyHeadBed), expr: "creep", blink: 0 });
      boyBed(BOY_CRY, "worried", 0); focusHead(r); break;
    }
    case 16: case 17: { // the staring contest: both crying, neither blinking
      const rm = C(api, "monCry", MON_CRY, { t, pose: crouch(MON_CRY, t, 0.25), position: P.monMid, yaw: yawTo(P.monMid, P.boyHeadBed), expr: "creep", blink: 0, lookAt: lerpV(P.boyHeadBed, arr(camPos), 0.45) });
      const rb = boyBed(BOY_CRY, "worried", 0);
      api.focus(sc === 16 ? rb.headWorld().lerp(rm.headWorld(), 0.5) : rb.headWorld()); break;
    }
    case 18: { // a fly lands on his nose; the eye twitches; the lid closes
      const rb0 = boyBed(BOY_CRY, "worried", 0);
      const nose = facePt(rb0, 0, 0.32, 1.25);
      const land = smooth((t - W.fly18) / 0.7);
      const fp: V3 = lerpV([nose.x + 0.25, nose.y + 0.3, nose.z + 0.35], [nose.x, nose.y + 0.012, nose.z], land);
      api.fly(addV(fp, [0.02 * Math.sin(t * 9) * (1 - land), 0.015 * Math.sin(t * 13) * (1 - land), 0]), 0.6, land < 0.99 || Math.floor(t * 3) % 4 === 0);
      const tw = t > W.twitch18 && t < W.close18 ? (Math.floor(t * 9) % 3 === 0 ? 0.5 : 0) : 0, cl = t > W.close18 ? clamp01(0.5 + (t - W.close18) * 0.8) : 0;
      const rb = boyBed(BOY_CRY, "worried", Math.max(tw, cl >= 0.9 ? 1 : cl > 0.5 ? 0.5 : 0));
      C(api, "monCry", MON_CRY, { t, pose: crouch(MON_CRY, t, 0.25), position: P.monMid, yaw: yawTo(P.monMid, P.boyHeadBed), expr: "creep", blink: 0 });
      api.faceCam = { rig: rb, d: 0.62 - 0.08 * u, up: 0.22, side: -0.18, fov: 32, worldUp: 0.35, aim: facePt(rb, 0.05, 0.42, 1.0) };
      api.focus(nose); void rb; break;
    }
    case 19: case 20: { // eyes open: the grin right in front of his face / teeth close enough to count
      watch = [795.6, UP + 0.85, -4.55];
      const rb = boyBed(BOY_CRY, "scared", 0, 0.2);
      const mp: V3 = P.monNear;
      const rm = C(api, "mon", MON, { t, pose: crouch(MON, t, 0.0), position: mp, yaw: -Math.PI / 2, expr: "creep", blink: 0, lookAt: rb.headWorld() });
      api.faceCam = sc === 19 ? { rig: rm, d: 0.7, up: -0.05, side: -0.2, fov: 44, worldUp: 0.8, aim: facePt(rm, 0, 0.35, 1.0) }
        : { rig: rm, d: 0.6 - 0.05 * u, up: -0.05, side: -0.2, fov: 30, worldUp: 0.8, aim: facePt(rm, 0, 0.22, 1.0) };
      api.focus(sc === 19 ? rm.headWorld() : facePt(rm, 0, 0.25, 1.1)); void rb; break;
    }
    case 21: case 22: case 23: case 24: case 25: { // backing out: bed -> door -> hallway -> stairs -> front door
      const b = boyPath(sc, t), m1 = mon1At(t), bl = blinkAtT(t) ? 1 : 0;
      const slide = sc === 21 ? smooth((u - 0.05) / 0.25) : 1;
      const walking = sc === 21 ? u > 0.28 : sc !== 24;
      const ph = -phaseOf(BOY, (t - st(21)) * 0.9);
      const pose: Pose = sc === 21 && slide < 1 ? custom(BOY, "sit", t, () => {}, { seatH: 0.5 / scaleOf(BOY) }) : walking ? custom(BOY, "walk", t, (q) => { q.spine[0] -= 0.12; }, { phase: ph, intensity: 0.6 }) : custom(BOY, "idle", t, () => {});
      const bp: V3 = sc === 21 && slide < 1 ? [795.5, UP, -3.25] : b.p;
      const rb = C(api, "boyCry", BOY_CRY, { t, pose, blend: sc === 21 && slide < 1 && slide > 0 ? { pose: "stand", w: slide } : undefined, position: bp, yaw: sc === 21 && slide < 1 ? Math.PI / 2 : b.yaw, expr: "scared", blink: bl, lookAt: addV(m1.p, [0, 1.0, 0]) });
      if (sc >= 22 || u > 0.15) C(api, "mon", MON, { t, pose: m1.stairs ? tall(MON, t, 0.35) : crouch(MON, t, 0.15), position: m1.p, yaw: yawTo(m1.p, b.p), expr: "creep", blink: 0 });
      else C(api, "mon", MON, { t, pose: crouch(MON, t, 0.0), position: P.monNear, yaw: -Math.PI / 2, expr: "creep", blink: 0 });
      if (sc >= 24) {
        const k = sc === 24 ? smooth((u0 - 3.2) / 4.5) : 1; api.flags.cup = sc === 24 ? smooth((u0 - 2.0) / 1.5) : 1;
        const p2 = lerpV([801.6, 0, 0.85], [800.7, 0, 2.3], k);
        C(api, "mon2", MON, { t, pose: k < 1 && sc === 24 ? custom(MON, "crawl", t, () => {}, { phase: k * 2 }) : crouch(MON, t, 0.2), position: p2, yaw: yawTo(p2, b.p), expr: "creep", blink: 0 });
      }
      if (sc === 25) api.flags.front = smooth((u0 - 3.2) / 1.0);
      api.focus(sc === 24 ? V(801.2, 0.7, 1.2) : rb.headWorld()); break;
    }
    case 26: { // out of the front door into the street; the whole town awake, lights on
      const k = smooth(u0 / 4.5), from = P.boyDoor, to: V3 = [-1.0, 0, BOYHOUSE_Z + 1.5];
      const p = lerpV(from, to, k); p[1] = p[0] < -6.2 ? 0.14 : p[0] < -4 ? 0.14 : 0;
      const rb = C(api, "boyCry", BOY_CRY, { t, pose: custom(BOY, "walk", t, () => {}, { phase: -phaseOf(BOY, k * 8.5), intensity: 0.6 }), position: p, yaw: -Math.PI / 2, expr: "scared", blink: Math.floor(t * 0.9) % 2 === 0 && (t * 0.9) % 1 < 0.15 ? 1 : 0, lookAt: [-10, 1.0, BOYHOUSE_Z] });
      for (let i = 0; i < 4; i++) { const pp: V3 = [-4.5 + (i % 2) * 9.2, 0.14, BOYHOUSE_Z - 9 + i * 7]; C(api, "t26_" + i, TOWN(i + 3), { t: t + i, pose: "stand", position: pp, yaw: i % 2 ? -Math.PI / 2 : Math.PI / 2, expr: "surprised", blink: 0 }); }
      focusHead(rb); break;
    }
    case 27: { // faces in every window, staring back into their houses
      for (let k = 0; k < 4; k++) for (let w = 0; w < 3; w++) for (let fl = 0; fl < 2; fl++) {
        const i = k * 6 + w * 2 + fl; if (hh(i, 7) < 0.3) continue;
        const z = 12 + k * 9.4 + [1.6, 4.5, 7.4][w], p: V3 = [9.75, fl ? 3.05 : 0, z];
        C(api, "w27_" + i, TOWN(i), { t: t + i, pose: "stand", position: p, yaw: -Math.PI / 2 + (hh(i, 3) > 0.5 ? 0.6 : -0.6), expr: "surprised", blink: 0, headTurn: [-0.05, 0, 0] }); // faces read: wide eyes at the glass
      }
      api.lamp([7.6, 2.6, 14 + 30 * u - 1.5], 3.2); // a street-side fill so the faces at the glass read
      api.focus(V(9.4, 2.9, 14 + 30 * u)); break;
    }
    case 28: { // the neighbour doing jumping jacks on his porch
      const ph = (t * 1.6) % 1, j = Math.abs(Math.sin(ph * Math.PI)), up = ph < 0.5 ? smooth(ph * 2) : 1 - smooth((ph - 0.5) * 2);
      const pose = custom(NEIGHBOR, "stand", t, (q) => { q.armL = fk(0.15, 0.3 + 2.6 * up, 0.15, 0, "open"); q.armR = fk(0.15, 0.3 + 2.6 * up, 0.15, 0, "open"); q.legL = fk(0, 0.05 + 0.35 * up, 0.05); q.legR = fk(0, 0.05 + 0.35 * up, 0.05); q.root.pos[1] += 0.08 * j; });
      const r = C(api, "neighbor", NEIGHBOR, { t, pose, position: [-9.2, 0.18, NEIGHBOR_Z], yaw: Math.PI / 2, expr: "surprised", blink: 0, lookAt: [-12, 2.0, NEIGHBOR_Z] });
      focusHead(r); break;
    }
    case 29: { // the milkman walks backwards, staring at the monster in his van
      const z = 57.0 - 1.1 * (t - st(29));
      api.flags.vanZ = P.van[2];
      const r = C(api, "milkman", MILKMAN, { t, pose: custom(MILKMAN, "walk", t, () => {}, { phase: -phaseOf(MILKMAN, (t - st(29)) * 1.1), intensity: 0.7 }), position: [1.6, 0, z], yaw: 0, expr: "surprised", blink: 0, lookAt: [2.0, 1.4, 60.3] });
      C(api, "monV", MON, { t, pose: crouch(MON, t, 0.2), position: [2.0, 0.62, 60.6], yaw: Math.PI, expr: "creep", blink: 0 });
      focusHead(r); break;
    }
    case 30: { // the boy alone in the middle of the street; his two monsters closer, blink by blink
      const rb = C(api, "boyCry", BOY_CRY, { t, pose: "idle", position: [0, 0, 24], yaw: -Math.PI / 2 - 0.35, expr: "scared", blink: (t % 1.3) < 0.15 ? 1 : 0, lookAt: [-5, 1.0, 25] });
      const k = Math.floor((t - st(30)) / 1.3) / 7;
      for (const [i, z0] of [[0, 30.0], [1, 21.5]] as const) { const p: V3 = lerpV([-6.2, 0, z0], [-2.4, 0, 24 + (i ? -1.2 : 1.2)], clamp01(k)); C(api, i ? "mon2" : "mon", MON, { t, pose: crouch(MON, t, 0.15), position: p, yaw: yawTo(p, [0, 0, 24]), expr: "creep", blink: 0 }); }
      for (let i = 0; i < 5; i++) { const pp: V3 = [(i % 2 ? 5.0 : -5.2), 0.14, 28 + i * 7]; C(api, "t30_" + i, TOWN(i + 8), { t: t + i, pose: "stand", position: pp, yaw: i % 2 ? Math.PI / 2 : -Math.PI / 2, expr: "surprised", blink: 0 }); }
      focusHead(rb); break;
    }
    case 31: { // the idea: CU his face lights up; then the sun over the hill
      api.flags.sun = 8 + 4 * u;
      const rb = C(api, "boyCry", BOY_CRY, { t, pose: "idle", position: [0, 0, 22.4], yaw: Math.PI - 0.3, expr: t > 190.6 ? "surprised" : "worried", blink: "auto", lookAt: [0, 8, -60] });
      C(api, "mon", MON, { t, pose: crouch(MON, t, 0.15), position: [-2.4, 0, 25.2], yaw: yawTo([-2.4, 0, 25.2], [0, 0, 22.4]), expr: "creep", blink: 0 });
      C(api, "mon2", MON, { t, pose: crouch(MON, t, 0.15), position: [-2.6, 0, 22.6], yaw: yawTo([-2.6, 0, 22.6], [0, 0, 22.4]), expr: "creep", blink: 0 });
      focusHead(rb); break;
    }
    case 32: case 33: case 34: { // running backwards up the hill; the monsters close in blink by blink
      api.flags.sun = sc === 32 ? 10 : sc === 33 ? 11.5 : 12 + 6 * smooth((t - 210.9) / 1.5);
      const z = hillZ(sc, t), p = onHill(0, z);
      const runK = sc === 34 ? 0.3 : 1;
      const rb = C(api, "boyCry", BOY_CRY, { t, pose: custom(BOY, sc === 34 ? "idle" : "run", t, (q) => { q.spine[0] -= 0.2; }, { phase: -phaseOf(BOY, (t - st(32)) * 2.0, "run"), intensity: 0.7 * runK }), position: p, yaw: 0, expr: sc === 33 ? "worried" : "scared", blink: (t % 1.25) < 0.16 ? 1 : 0, lookAt: onHill(0, z + 5) });
      const gap = sc === 32 ? 5.5 - 2.0 * u : sc === 33 ? 3.0 - 1.4 * u : 1.15;
      for (const [i, dx] of [[0, -0.6], [1, 0.7]] as const) {
        const zz = sc === 32 ? Math.max(-11.5, z + gap) : z + gap + i * 0.3, pp = onHill(dx, zz);
        const ms: CharState = { t, pose: custom(MON, "crawl", t, (q) => { q.head[0] -= 0.2; }, { phase: 0.15 + (sc === 32 ? 0 : Math.floor((t % 1.25) / 0.6) * 0.3) }), position: pp, yaw: Math.PI, expr: "creep", blink: 0 };
        const r0 = C(api, i ? "mon2" : "mon", MON, ms);
        if (sc === 34) armsTo(api, i ? "mon2" : "mon", MON, ms, { R: V(p[0] + dx * 0.15, p[1] + 0.08, p[2] + 0.12) }, smooth((t - 209.0) / 0.8), "open");
        void r0;
      }
      api.focus(sc === 34 ? V(p[0], p[1] + 0.2, p[2] + 0.5) : rb.headWorld()); break;
    }
    case 35: { // sunlight hits them: they shriek and scuttle back toward the dark town
      api.flags.sun = 18;
      const rb = C(api, "boyCry", BOY_CRY, { t, pose: "idle", position: onHill(0, -34.5), yaw: 0, expr: "surprised", blink: "auto" });
      for (let i = 0; i < 2; i++) { const z = -32.5 + 7 * smooth(u0 / 2.6) * (1 + 0.2 * i), pp = onHill(-0.6 + 1.3 * i, z); C(api, i ? "mon2" : "mon", MON, { t, pose: custom(MON, "crawl", t, (q) => { q.head[0] -= 0.4; }, { phase: t * 2.6 + i }), position: pp, yaw: 0, expr: "shout", blink: 0 }); }
      focusHead(rb); break;
    }
    case 36: case 37: { // one stopped at a puddle, staring at its reflection; the boy blinks at it / a sunbeam reaches it
      api.flags.sun = 20;
      const flee = sc === 37 ? smooth((t - W.flee37) / 1.0) : 0;
      const mp: V3 = [PUDDLE[0] + 0.15 + 4 * flee, 0.0, PUDDLE[2] + 0.75 + 6 * flee];
      const rm = C(api, "mon", MON, { t, pose: flee > 0.01 ? custom(MON, "crawl", t, () => {}, { phase: t * 2.5 }) : custom(MON, "stand", t, (q) => { q.spine[0] += 0.55; q.head[0] += 0.5; q.armL = fk(0.6, 0.15, 0.3, 0, "relaxed"); q.armR = fk(0.6, 0.15, 0.3, 0, "relaxed"); }), position: mp, yaw: Math.PI + 0.15 + (flee > 0 ? Math.PI : 0), expr: flee > 0.01 ? "shout" : "creep", blink: 0 });
      api.mirror({ key: "puddle", pos: PUDDLE, rot: [-Math.PI / 2, 0, 0], w: 1.9, h: 1.3, round: true });
      const bz = -20, rb = C(api, "boyCry", BOY_CRY, { t, pose: "idle", position: onHill(-1.2, bz), yaw: yawTo([-1.2, 0, bz], mp), expr: "worried", blink: blinkK(t, [W.blink36a, W.blink36b]), lookAt: addV(mp, [0, 1.2, 0]) });
      if (sc === 37) { api.flags.beam = smooth((t - W.beam37 + 0.1) / 1.4); }
      api.focus(sc === 36 ? rm.headWorld() : V(...PUDDLE)); void rb; break;
    }
    case 38: { // lying in the grass, shaking, the morning sky above
      const c0 = onHill(0, -58), sh = 0.02 * Math.sin(t * 40);
      const r = C(api, "boyCry", BOY_CRY, { t, pose: custom(BOY, "lie", t, (q) => { q.armL = fk(0.3, 1.2, 0.3, 0, "open"); q.armR = fk(0.3, 1.2, 0.3, 0, "open"); q.root.rot[2] += sh; }), position: [c0[0], c0[1] + 0.05, c0[2] + 0.3], yaw: 0, expr: "worried", blink: "auto" });
      focusHead(r); break;
    }
    case 39: { // the next night: he opens his bedroom door, the wardrobe open and empty; the monster already behind him
      api.flags.ward = 0.8; api.flags.ward2 = 0.8; api.flags.bedDoor = 0.2 + 0.75 * smooth((u0 - 0.6) / 1.4);
      const glance = smooth((u0 - 4.6) / 0.6);
      const rb = C(api, "boyDay", BOY, { t, pose: custom(BOY, "idle", t, (q) => { if (u0 < 2.2) q.armR = fk(1.2, 0.0, 0.4, 0, "open"); }), position: [800.55, UP, -1.95], yaw: -Math.PI / 2, expr: u0 > 4.6 ? "scared" : "neutral", headTurn: [0, -1.1 * glance, 0] });
      C(api, "mon", MON, { t, pose: tall(MON, t, 0.45), position: [802.3, UP, -2.2], yaw: yawTo([802.3, 0, -2.2], [800.55, 0, -1.95]), expr: "creep", blink: 0 });
      focusHead(rb); break;
    }
    case 40: { // he spins: the grin a hand away from his face
      const spin = smooth((t - W.turn40 + 0.1) / 0.35);
      api.flags.bedDoor = 0.02; // door shut behind him: it no longer blocks the hallway cameras
      // both turned 3/4 to the camera so the boy's face and the grin read (a pure profile hides the toon faces)
      const rb = C(api, "boy", BOY, { t, pose: "idle", position: P.boy40, yaw: -Math.PI / 2 + (Math.PI * 1.25) * spin, expr: spin > 0.6 ? "scared" : "neutral", blink: 0 });
      const rm = C(api, "mon", MON, { t, pose: crouch(MON, t, -0.05), position: P.mon40, yaw: -Math.PI * 0.75, expr: "creep", blink: 0 });
      api.focus(spin > 0.5 ? rb.headWorld().lerp(rm.headWorld(), 0.5) : rb.headWorld()); break;
    }
    case 41: case 42: case 43: case 44: { // the hallway mirror: he holds it up; the monster sees itself and freezes; he blinks
      api.flags.bedDoor = 0.02;
      const take = sc === 41 ? smooth((t - W.take41 + 0.3) / 0.8) : 1, hold = sc === 41 ? smooth((t - W.hold41 + 0.6) / 0.7) : 1;
      const rm = C(api, "mon", MON, { t, pose: crouch(MON, t, -0.05), position: lerpV(P.mon40, P.mon41, sc === 41 ? smooth((t - W.take41) / 1.2) : 1), yaw: -Math.PI / 2, expr: "creep", blink: 0, headTurn: [0.15 * hold, 0, 0] });
      const bl = sc === 43 ? blinkK(t, [W.b43a, W.b43b, W.b43c, W.b43d, W.b43e, 265.0, 265.4, 265.8, 266.3, 266.8, 267.4, 268.0, 268.7, 269.4], 0.15) : sc === 44 ? blinkK(t, [271.6, 272.6], 0.15) : 0;
      const s: CharState = { t, pose: "idle", position: P.boy40, yaw: Math.PI / 2, expr: sc === 44 ? "happy" : sc === 43 && t > 266 ? "neutral" : "worried", blink: bl, lookAt: rm.headWorld() };
      const wall: V3 = P.wallMirror, held: V3 = [800.88, UP + 0.7, -1.95];
      const mpos = sc === 41 ? (hold > 0 ? lerpV(lerpV(wall, [800.6, UP + 1.05, -2.45], take), held, hold) : lerpV(wall, [800.6, UP + 1.05, -2.45], take)) : held;
      const myaw = sc === 41 ? (Math.PI / 2) * 1 : Math.PI / 2, tilt = -0.15 * hold;
      let rb: Char3DRig;
      if (take > 0.02) rb = holdMirror(api, "boy", BOY, s, "mirH", mpos, myaw, tilt, 0.42, 0.56);
      else { rb = C(api, "boy", BOY, { ...s, yaw: Math.PI / 2 - 0.6 * smooth((t - st(41)) / 0.5), lookAt: V(...wall) }); api.mirror({ key: "mirH", pos: wall, rot: [0, Math.PI / 2, 0], w: 0.42, h: 0.56 }); }
      if (sc === 41 && take <= 0.02) { /* reaching */ }
      if (sc === 44) api.faceCam = { rig: rb, d: 0.55 + 0.55 * smooth(u), up: 0.15, side: -1.0, fov: 34, worldUp: 0.9, aim: facePt(rb, 0, 0.5, 1.0) }; // 45 deg to his side: past the mirror edge, clear of the monster
      api.focus(sc === 42 ? V(...mpos) : rb.headWorld()); void rm; break;
    }
    case 45: { // dawn: mum and dad with mirrors, the town learns the news
      const rmo = holdMirror(api, "mom", MOM, { t, pose: "idle", position: [-4.6, 0.14, BOYHOUSE_Z - 1.0], yaw: Math.PI / 2 - 0.4, expr: talk(t, 4, "happy"), blink: "auto" }, "mir45a", [-4.15, 1.25, BOYHOUSE_Z - 0.75], Math.PI / 2 - 0.4, 0, 0.5, 0.7);
      holdMirror(api, "dad", DAD, { t, pose: "idle", position: [-4.4, 0.14, BOYHOUSE_Z + 1.2], yaw: Math.PI / 2 + 0.4, expr: "happy", blink: "auto" }, "mir45b", [-3.95, 1.2, BOYHOUSE_Z + 0.95], Math.PI / 2 + 0.4, 0, 0.5, 0.7);
      C(api, "boy", BOY, { t, pose: "idle", position: [-3.2, 0, BOYHOUSE_Z + 0.1], yaw: 0.9, expr: "happy", blink: "auto" });
      for (let i = 0; i < 6; i++) { const p: V3 = [-2.2 + (i % 3) * 2.4, 0, BOYHOUSE_Z - 3.5 - i * 1.9]; const sp = TOWN(i + 2); holdMirror(api, "t45_" + i, sp, { t: t + i, pose: "walk", poseOpts: { phase: t * 0.8 + i }, position: p, yaw: yawTo(p, [-5, 0, BOYHOUSE_Z]), expr: i % 2 ? "happy" : "surprised", blink: "auto" }, "mir45_" + i, addV(p, [Math.sin(yawTo(p, [-5, 0, BOYHOUSE_Z])) * 0.45, 1.2, Math.cos(yawTo(p, [-5, 0, BOYHOUSE_Z])) * 0.45]), yawTo(p, [-5, 0, BOYHOUSE_Z]), 0, 0.45, 0.6); }
      focusHead(rmo); break;
    }
    case 49: { api.focus(V(0, 0, 30)); break; } // the whole town asleep
    case 50: case 53: case 55: { // the street at night: monsters learned to cover their faces; by midnight it is full of them
      const n = sc === 50 ? 6 : sc === 53 ? 14 : 8;
      for (let i = 0; i < n; i++) {
        const lane = (hh(i, 3) - 0.5) * 7.0, z0 = (sc === 55 ? 14 : 30) - i * (sc === 53 ? 2.6 : 2.0) + hh(i, 5) * 1.5 + (sc === 50 ? 12 : 0);
        const z = z0 + (sc === 50 ? -0.4 : 0.55) * (t - s0) * (sc === 55 ? 1.6 : 1), p: V3 = [lane, 0, sc === 50 ? z0 - 0.25 * (t - s0) : z];
        blindMon(api, "bm" + i, i === 0 && sc === 55 ? MON_BIG : MON, t + i, p, sc === 50 ? Math.PI + (hh(i, 8) - 0.5) : 0 + (hh(i, 8) - 0.5) * 0.4, phaseOf(MON, (t - s0) * 0.5), i);
      }
      if (sc === 55) { const rb = C(api, "boy", BOY, { t, pose: "idle", position: [0.2, 0, 20.3], yaw: Math.PI, expr: "scared", blink: "auto" }); holdMirror(api, "boy", BOY, { t, pose: "idle", position: [0.2, 0, 20.3], yaw: Math.PI, expr: "scared", blink: "auto" }, "mirB", [0.2, 0.85, 19.85], Math.PI, -0.1, 0.46, 0.6); void rb; }
      api.focus(V(0, 1.6, sc === 55 ? 16 : 28)); break;
    }
    case 51: case 52: { // in the house: blind monsters crawl out of wardrobes / from under the stairs and behind the fridge
      if (sc === 51) {
        api.flags.ward2 = smooth(u0 / 1.0);
        const k = smooth((u0 - 0.6) / 3.2), p: V3 = lerpV([803.0, UP, -4.6], [803.4, UP, -2.4], k);
        blindMon(api, "bm0", MON, t, p, 0.1, phaseOf(MON, k * 2.2), 0);
        const p2: V3 = [800.6, UP, -2.6 + 0.6 * k];
        const r2 = blindMon(api, "bm1", MON, t + 1, p2, 0.6, phaseOf(MON, k * 0.6), 1);
        api.focus(r2.headWorld());
      } else {
        api.flags.cup = 1;
        const k = smooth((u0 - 0.3) / 3.5);
        const r1 = blindMon(api, "bm0", MON, t, lerpV([801.4, 0, 0.9], [800.0, 0, 2.6], k), -1.0, phaseOf(MON, k * 2.0), 0);
        blindMon(api, "bm1", MON, t + 2, lerpV([795.0, 0, 0.0], [796.2, 0, 2.1], k), 0.6, phaseOf(MON, k * 2.2), 2);
        api.focus(r1.headWorld());
      }
      break;
    }
    case 54: { // he grabs his mirror and runs out into the street full of monsters
      const z = 30 - 2.0 * (t - st(54));
      const s: CharState = { t, pose: custom(BOY, "run", t, () => {}, { phase: phaseOf(BOY, (t - st(54)) * 2.0, "run"), intensity: 0.6 }), position: [-0.3, 0, z], yaw: Math.PI, expr: "angry", blink: "auto" };
      const r0 = C(api, "boy", BOY, s); r0.spine.updateWorldMatrix(true, false);
      const mc = V(0, r0.dims.torsoH * 0.6, r0.dims.torsoD * 0.5 + 0.14).applyMatrix4(r0.spine.matrixWorld);
      const rb = holdMirror(api, "boy", BOY, s, "mirB", arr(mc), Math.PI, 0, 0.46, 0.6);
      for (let i = 0; i < 8; i++) blindMon(api, "bm" + i, MON, t + i, [(hh(i, 3) - 0.5) * 7, 0, 14 - i * 2.2 + hh(i, 5) * 1.5], (hh(i, 8) - 0.5) * 0.6, phaseOf(MON, (t - st(54)) * 0.5), i);
      focusHead(rb); break;
    }
    case 56: case 57: { // a fly lands on the biggest monster's nose; the boy raises his mirror; it swats and sees itself
      const big: V3 = [-0.2, 0, 16.6];
      const swat = sc === 57 ? smooth((t - W.swat57 + 0.2) / 0.4) : 0, see = sc === 57 && t > W.see57 - 0.2;
      const ms: CharState = { t, pose: custom(MON_BIG, "stand", t, (q) => { q.spine[0] += 0.12; q.armL = fk(1.2, 0.25, 0.25, 0, "open"); }), position: big, yaw: 0, expr: "creep", blink: see ? 0 : 1, headTurn: [see ? 0.35 : -0.1, 0, 0] };
      const r0 = C(api, "monBig", MON_BIG, ms);
      const nose = facePt(r0, 0, 0.36, 1.25);
      const fingers = sc === 56 && t > W.twitch56 ? 0.04 * Math.sin(t * 30) : 0;
      const handTg = swat > 0 ? facePt(r0, 0.0, 0.5, 1.3).lerp(facePt(r0, 1.6, 0.9, 1.0), swat) : facePt(r0, 0.08 + fingers, 0.62, 1.35);
      const rm = armsTo(api, "monBig", MON_BIG, ms, { R: handTg }, 1, "open");
      // the fly: lands on the nose (56), buzzes off at the swat (57)
      const land = sc === 56 ? smooth((t - W.fly56) / 1.2) : 1;
      const flyP: V3 = swat > 0.1 ? addV(arr(nose), [0.6 * swat, 0.5 * swat, 0.3 * swat]) : lerpV([nose.x + 0.5, nose.y + 0.4, nose.z + 0.5], [nose.x, nose.y + 0.01, nose.z + 0.005], land);
      api.fly(flyP, 0.4, land < 0.99 || swat > 0.1);
      if (sc === 57) {
        const raise = smooth((t - W.raise57) / 0.6), bp: V3 = [0.0, 0, 18.25];
        const s: CharState = { t, pose: "idle", position: bp, yaw: Math.PI, expr: t > W.raise57 - 0.2 && t < W.raise57 + 1.8 ? "shout" : "angry", blink: "auto", lookAt: arr(rm.headWorld()) };
        holdMirror(api, "boy", BOY, s, "mirB", lerpV([0.0, 0.85, 17.8], [-0.1, 1.6, 17.6], raise), Math.PI, -0.1 - 0.45 * raise, 0.46, 0.6);
        for (let i = 1; i < 6; i++) blindMon(api, "bm" + i, MON, t + i, [(hh(i, 3) - 0.5) * 7, 0, 14 - i * 1.6], (hh(i, 8) - 0.5) * 0.6, 0, i);
        api.focus(rm.headWorld());
      } else api.focus(nose);
      break;
    }
    case 58: case 59: { // flies find them one by one; statues by sunrise / the town in the morning, the boy blinks freely
      api.flags.sun = sc === 58 ? 4 + 10 * u : 24;
      const n = 9;
      for (let i = 0; i < n; i++) {
        const p: V3 = [(i % 2 ? 1 : -1) * (1.2 + 2.6 * hh(i, 3)), 0, 6 + i * 2.2 - (sc === 59 ? 8 : 0)], yaw = (i % 2 ? 1 : -1) * (Math.PI / 2 + 0.55 + 0.3 * hh(i, 8));
        const frozenAt = s0 + 0.5 + i * 0.75, frozen = sc === 59 || t > frozenAt;
        const stone = sc === 59 || (sc === 58 && t > frozenAt + 1.2); // each turns to stone soon after it freezes
        const sp = stone ? MON_STONE : MON;
        C(api, "st" + i, sp, { t, pose: custom(sp, "stand", t, (q) => { q.spine[0] += 0.3; q.head[0] += 0.35; q.armL = fk(0.9, 0.3, 0.6, 0, "open"); q.armR = fk(0.3, 0.15, 0.2, 0, "relaxed"); }), position: p, yaw, expr: "creep", blink: 0 });
        const mp: V3 = addV(p, [Math.sin(yaw) * 0.9, 1.35, Math.cos(yaw) * 0.9]);
        api.mirror({ key: "m58_" + i, pos: mp, rot: [-0.25, yaw + Math.PI, 0], w: 0.6, h: 0.8, stand: 1.35 });
        if (sc === 58 && !frozen) api.fly(addV(p, [0.3 * Math.sin(t * 7 + i), 2.3 + 0.2 * Math.sin(t * 9), 0.3 * Math.cos(t * 6)]), t * 3, true);
      }
      if (sc === 59) {
        const rb = C(api, "boyDay", BOY_DAY, { t, pose: "idle", position: [1.2, 0, 4], yaw: 0.5, expr: "happy", blink: blinkK(t, [342.6, 344.1, 345.9, 347.0, 348.0, 349.3, 350.5], 0.16) });
        for (let i = 0; i < 3; i++) C(api, "t59_" + i, TOWN(i + 4), { t: t + i, pose: "walk", poseOpts: { phase: t * 0.9 + i }, position: [-4 + i * 3.6, 0.04, -7 + i * 1.5 + (t - s0) * 0.5], yaw: 0.2, expr: "happy", blink: "auto" });
        api.focus(rb.headWorld());
      } else api.focus(V(0, 1.4, 14));
      break;
    }
  }
}
const MON_BIG: CharSpec = { ...MON, name: "monBig" };
const PRXlamp: V3 = [939.6, 1.6, -3.0];
void clamp01; void hillY; void HX;
