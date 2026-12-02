// HAKEM cast + staging. stage(id, t, api) poses everything for shot `id` at time t through the world's api
// (true 3D chars3d rigs + simple props). Pure in id + t. All designs original; the ruler is only ever a poster.
import * as THREE from "three";
import type { CharSpec, CharState, Char3DRig, Expression, Pose, Limb } from "../../chars3d";
import { strideOf, resolveDims, poseAt } from "../../chars3d";
import type { Glow, Pt } from "./fx3d";
import { hh } from "./fx3d";
import { W, SHOTS, SW, P, SELLER_YAW, WALL, TV, RADIO1, SCH, BAKERY, smooth, clamp01, st, track10, walk11, type V3 } from "./story";

// ---------------- the cast ----------------
export const NARR: CharSpec = {
  name: "narrator", skin: "#eec6a2", build: "teen", height: 1.06,
  hair: { style: "spiky", color: "#2a1c14" },
  top: { kind: "jacket", color: "#3c6e8c", accent: "#2a4e66" }, bottom: { kind: "pants", color: "#3a3a44" }, shoes: "#e8e2d6",
  face: { blush: null, eyeColor: "#2a1a12" },
};
const NARR_PJ: CharSpec = { ...NARR, top: { kind: "pajama", color: "#d8d0b8", pattern: { kind: "stripes", color: "#7a8aa8" } }, bottom: { kind: "pants", color: "#d8d0b8", pattern: { kind: "stripes", color: "#7a8aa8" } }, shoes: "barefoot" };
export const OLDW: CharSpec = {
  name: "oldWoman", skin: "#e8c4a4", build: "adult", height: 0.92, body: { w: 1.05 },
  hair: { style: "bob", color: "#d8d6d4" },
  top: { kind: "dress", color: "#6a4a6a", pattern: { kind: "dots", color: "#b898b8", size: 0.8 } }, shoes: "#3a2a28",
  face: { lashes: false, blush: null, brow: "#a8a4a0" }, acc: { glasses: { color: "#5a4a3a", round: true }, scarf: "#8a3a3a" },
};
export const BAKER: CharSpec = {
  name: "baker", skin: "#e8b890", build: "stout",
  hair: { style: "short", color: "#3a2a1e" },
  top: { kind: "shirt", color: "#f4f0e6", accent: "#d8d0c0" }, bottom: { kind: "pants", color: "#5a5a64" }, shoes: "#3a2a20",
  face: { moustache: "#3a2a1e", blush: "rgba(230,120,110,0.3)" }, acc: { hat: { kind: "beanie", color: "#f8f6f0" } },
};
export const TEACHER: CharSpec = {
  name: "teacher", skin: "#f0caa8", build: "adult", body: { w: 0.94 },
  hair: { style: "ponytail", color: "#5a3420" },
  top: { kind: "sweater", color: "#8a6a3a", accent: "#6a4a2a" }, bottom: { kind: "pants", color: "#3a3a4a" }, shoes: "#4a3426",
  face: { lashes: true, blush: null }, acc: { glasses: { color: "#2a1a12" } },
};
export const SELLER: CharSpec = {
  name: "seller", skin: "#dcae88", build: "stout", height: 0.95,
  hair: { style: "bald", color: "#c8c4c0" },
  top: { kind: "jacket", color: "#6a5a40", accent: "#4a3e2c" }, bottom: { kind: "pants", color: "#4a4440" }, shoes: "#2a2420",
  face: { moustache: "#d8d4d0", brow: "#d0ccc8", blush: null }, acc: { hat: { kind: "cap", color: "#4a4a52" } },
};
const WORKER = (n: number): CharSpec => ({
  name: "worker" + n, skin: n ? "#c88a60" : "#e8b890", build: "adult",
  hair: { style: "short", color: "#2a1a12" },
  top: { kind: "jacket", color: "#e8742a", accent: "#c8c040" }, bottom: { kind: "pants", color: "#3a4a6a" }, shoes: "#3a2a20",
  face: { moustache: n ? undefined : "#2a1a12", beard: n ? "#1e1410" : undefined, blush: null }, acc: { hat: { kind: "hardhat", color: "#f2c43a" } },
});
export const MAN_A: CharSpec = {
  name: "manA", skin: "#e8b890", build: "adult", body: { w: 1.05 },
  hair: { style: "short", color: "#5a4030" },
  top: { kind: "shirt", color: "#4a7aa8", pattern: { kind: "plaid", line: "#2a4a6a", size: 0.9 }, accent: "#e8e0d0" }, bottom: { kind: "pants", color: "#5a4a3a" }, shoes: "#3a2a20",
  face: { moustache: "#5a4030", blush: null },
};
export const MAN_B: CharSpec = {
  name: "manB", skin: "#c89470", build: "tallThin", height: 0.94,
  hair: { style: "buzz", color: "#2a2420" },
  top: { kind: "suit", color: "#4a4a40", accent: "#8a3a2a" }, bottom: { kind: "pants", color: "#3a3a34" }, shoes: "#1e1a18",
  face: { beard: "#3a3430", blush: null }, acc: { glasses: { color: "#1a1a1a" } },
};
const EX: CharSpec[] = [
  { name: "ex0", skin: "#f0c8a4", build: "adult", hair: { style: "short", color: "#3a2a1e" }, top: { kind: "longsleeve", color: "#3a8a7a" }, bottom: { kind: "pants", color: "#40485a" }, shoes: "#3a2a20" },
  { name: "ex1", skin: "#c88a60", build: "adult", hair: { style: "long", color: "#1e1410" }, top: { kind: "dress", color: "#c85a4a" }, shoes: "#5a2a2a", face: { lashes: true } },
  { name: "ex2", skin: "#f6d8bc", build: "stout", hair: { style: "bald", color: "#6a5040" }, top: { kind: "shirt", color: "#d8b84a", pattern: { kind: "stripes", color: "#f0e0a0" } }, bottom: { kind: "pants", color: "#3a3430" }, shoes: "#2a2420", face: { moustache: "#6a5040" } },
  { name: "ex3", skin: "#8a5a3a", build: "teen", hair: { style: "curly", color: "#1a1410" }, top: { kind: "hoodie", color: "#7a5aa8" }, bottom: { kind: "pants", color: "#3a4a6a" }, shoes: "#f0f0f0" },
  { name: "ex4", skin: "#f3cfae", build: "adult", hair: { style: "bob", color: "#8a5a30" }, top: { kind: "sweater", color: "#5a9a5a" }, bottom: { kind: "pants", color: "#4a4040" }, shoes: "#8a3a4a", face: { lashes: true } },
  { name: "ex5", skin: "#e8b890", build: "adult", hair: { style: "short", color: "#8a8680" }, top: { kind: "jacket", color: "#7a6a5a" }, bottom: { kind: "pants", color: "#2e3240" }, shoes: "#4a3426", acc: { hat: { kind: "cap", color: "#3a4a5a" } }, face: { moustache: "#8a8680" } },
  { name: "ex6", skin: "#f6d8bc", build: "adult", height: 0.96, hair: { style: "ponytail", color: "#2a1a12", color2: "#c83a3a" }, top: { kind: "longsleeve", color: "#e8a050" }, bottom: { kind: "pants", color: "#3a3a50" }, shoes: "#3a6a8a", face: { lashes: true } },
  { name: "ex7", skin: "#d8a078", build: "adult", hair: { style: "spiky", color: "#3a2418" }, top: { kind: "shirt", color: "#f0ece4", accent: "#c8c0b0" }, bottom: { kind: "pants", color: "#3a5a8a" }, shoes: "#2a2a30", acc: { glasses: "#2a2a30" } },
  { name: "ex8", skin: "#e0b088", build: "stout", hair: { style: "short", color: "#1a1410" }, top: { kind: "sweater", color: "#9a3a3a" }, bottom: { kind: "pants", color: "#3a3430" }, shoes: "#2a2420", face: { beard: "#1a1410" } },
  { name: "ex9", skin: "#f3cfae", build: "adult", hair: { style: "long", color: "#c89a50" }, top: { kind: "jacket", color: "#3a5a8a" }, bottom: { kind: "pants", color: "#2a2a36" }, shoes: "#d84a4a", face: { lashes: true } },
];
const KID = (n: number): CharSpec => ({
  name: "kid" + n, skin: ["#f0c8a4", "#c88a60", "#f6d8bc", "#d8a078"][n % 4], build: "kid",
  hair: { style: (["short", "ponytail", "bob", "spiky"] as const)[n % 4], color: ["#3a2a1e", "#1e1410", "#8a5a30", "#2a1a12"][n % 4] },
  top: { kind: "sweater", color: "#2e4a7a", accent: "#e8e4dc" }, bottom: { kind: n % 2 ? "shorts" : "pants", color: "#6a6a72" }, shoes: "#2a2420", socks: "#f0f0f0",
  face: { lashes: n % 2 === 1 }, acc: { backpack: { color: ["#c83a3a", "#3a8a5a", "#e8a030", "#5a3a8a"][n % 4] } },
});
const MOTHER = (n: number): CharSpec => ({
  name: "mother" + n, skin: ["#f0c8a4", "#c88a60"][n % 2], build: "adult", body: { w: 0.92 },
  hair: { style: n ? "long" : "bob", color: n ? "#1e1410" : "#6a3a20" },
  top: { kind: n ? "dress" : "sweater", color: n ? "#3a7a6a" : "#c86a5a" }, bottom: { kind: n ? "none" : "pants", color: "#3a3a4a" }, shoes: "#5a3a2a",
  face: { lashes: true },
});
const STUDENT = (n: number): CharSpec => ({ ...KID(n), acc: {} });

export const SCALE: Record<string, number> = { teen: 1.6, adult: 1.62, stout: 1.62, tallThin: 1.5, kid: 1.5 };
const scaleOf = (s: CharSpec) => SCALE[s.build ?? "kid"] ?? 1.6;

// ---------------- the api the world gives the stage ----------------
export type PropKind = "loaf" | "papers" | "chalk" | "poster" | "ladder" | "bread";
export type PropCmd = { kind: PropKind; pos: V3; rot?: V3; scale?: V3 };
export type Api = {
  char: (key: string, spec: CharSpec, st: CharState) => Char3DRig;
  prop: (p: PropCmd) => void;
  glows: Glow[]; pts: Pt[];
  flags: { wallPoster?: { dy: number; out: number; tilt?: number }; shutters?: (i: number) => number };
};

// ---------------- rig helpers ----------------
type RigPriv = { hands: Record<"L" | "R", { g: THREE.Group }> };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const handW = (r: Char3DRig, sd: "L" | "R") => (r as unknown as RigPriv).hands[sd].g.getWorldPosition(V());
const arr = (v: THREE.Vector3): V3 => [v.x, v.y, v.z];
const yawTo = (from: V3, to: V3) => Math.atan2(to[0] - from[0], to[2] - from[2]);
const lerp3 = (a: V3, b: V3, u: number): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
const addV = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const hex3 = (h: string, k = 1): [number, number, number] => { const c = new THREE.Color(h); return [c.r * k, c.g * k, c.b * k]; };
const glowAt = (api: Api, p: V3, w: number, col: string, k: number, a = 1) => { const c = hex3(col, k); api.glows.push({ x: p[0], y: p[1], z: p[2], w, r: c[0], g: c[1], b: c[2], a }); };
const fk = (fwd: number, out: number, bend: number, twist = 0, hand?: "relaxed" | "fist" | "open" | "point"): Limb => ({ swing: [fwd, twist, out], bend, hand });
/** a pose built from a named base with overrides */
const custom = (spec: CharSpec, base: "idle" | "stand" | "lie" | "sit" | "walk", t: number, mod: (p: Pose) => void, opts: Record<string, unknown> = {}): Pose => {
  const p = poseAt(base, t, resolveDims(spec), opts); mod(p); return p;
};
const walker = (spec: CharSpec, from: V3, to: V3, speed: number, t: number, t0: number) => {
  const d = resolveDims(spec), S = scaleOf(spec), L = Math.hypot(to[0] - from[0], to[2] - from[2]);
  const dist = Math.min(L, Math.max(0, (t - t0) * speed)), u = L > 0 ? dist / L : 0;
  return { pos: lerp3(from, to, u), yaw: yawTo(from, to), phase: dist / (strideOf(d, "walk") * S), done: dist >= L };
};
const C = (api: Api, key: string, spec: CharSpec, s: CharState) => api.char(key, spec, { scale: scaleOf(spec), ...s });
/** a talking gesture: forearm comes up and pumps (one arm) */
const talkArm = (t: number, k = 1, seed = 0): Limb => fk(0.55 + 0.25 * Math.sin(t * 4.2 + seed) * k, 0.25, 1.35 + 0.25 * Math.sin(t * 5.1 + seed) * k, 0, "open");
/** a small group of people talking around a centre */
const group = (api: Api, key: string, t: number, c: V3, n: number, seed: number, mood: "low" | "animated", camPos: V3) => {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + seed, rr = 0.85 + 0.15 * hh(i, seed);
    const p: V3 = [c[0] + Math.sin(a) * rr, 0, c[2] + Math.cos(a) * rr];
    const sp = EX[(i * 3 + Math.floor(seed * 7)) % EX.length];
    const speaker = Math.floor((t * (mood === "animated" ? 0.9 : 0.45) + seed * 3)) % n === i;
    const ex: Expression = mood === "low" ? (i % 3 === 0 ? "worried" : i % 3 === 1 ? "sad" : "neutral") : (speaker ? "shout" : i % 2 ? "happy" : "surprised");
    const pose = speaker || (mood === "animated" && i % 2 === 0)
      ? custom(sp, "idle", t + i, (q) => { q.armR = talkArm(t, mood === "animated" ? 1.4 : 0.5, i + seed); if (mood === "animated" && i % 3 === 0) q.armL = talkArm(t + 0.7, 1.2, i * 2); })
      : "idle";
    C(api, `${key}${i}`, sp, { t: t + i * 0.37, pose, position: p, yaw: yawTo(p, c) + (hh(i, 9) - 0.5) * 0.5, expr: ex, lookAt: speaker ? addV(c, [0, 1.5, 0]) : null, headTurn: mood === "low" ? [0.12, 0, 0] : [0, 0, 0] });
    void camPos;
  }
};

// ---------------- staging per shot ----------------
export function stage(id: number, t: number, api: Api, camPos: THREE.Vector3) {
  const sc = SHOTS[id - 1].scene, s0 = st(id), u0 = t - s0;
  const cam = arr(camPos);
  switch (sc) {
    case 1: { // wakes in bed (lying, feet at P.narrBed), opens his eyes, turns, reaches for the radio on the nightstand
      const wake = s0 + 0.9, reach = smooth((t - 2.3) / 1.4);
      C(api, "narrPJ", NARR_PJ, {
        t, pose: custom(NARR_PJ, "lie", t, (p) => { p.armL = fk(0.25 + 0.25 * reach, 0.1 + 1.25 * reach, 0.5 - 0.35 * reach, 0, reach > 0.5 ? "open" : "relaxed"); }),
        position: P.narrBed, yaw: 0, expr: t < wake ? "sleeping" : t < 2.6 ? "neutral" : "worried", blink: t < wake ? 1 : "auto",
        lookAt: t > 1.8 ? addV(RADIO1, [0, 0.72, 0]) : null,
      });
      break;
    }
    case 2: break; // the city at dawn: posters (world)
    case 3: { // the TV's blue glow in the dark
      glowAt(api, [TV[0] - 0.06, TV[1], TV[2] + 0.2], 2.2, "#5a7ad8", 0.9, 0.45);
      glowAt(api, [TV[0] - 0.06, TV[1], TV[2] + 0.15], 0.9, "#a8c0ff", 0.8, 0.5);
      break;
    }
    case 4: case 14: { // the square: groups (low and confused / animated at dusk)
      const mood = sc === 4 ? "low" : "animated";
      const centres: V3[] = [[-2.6, 0, 10.5], [2.4, 0, 8.6], [-3.4, 0, 5.2], [3.6, 0, 3.6], [-0.4, 0, 6.6], [-4.6, 0, -0.5], [4.8, 0, -1.2], [-2.2, 0, -8.5], [2.8, 0, -7.5], [0.2, 0, -12.5], [-5.5, 0, -5], [5.8, 0, -5.5]];
      centres.forEach((c, k) => group(api, `g${k}_`, t, c, 3 + (k % 2), k * 1.3, mood, cam));
      break;
    }
    case 5: { // the baker rolls up the shutter, steps out with a loaf, looks at the empty street
      const up = smooth(u0 / 1.4);
      api.flags.shutters = (i) => (i === 0 ? up : 0);
      const step = smooth((u0 - 0.9) / 1.4), pos = lerp3(addV(P.baker, [-1.3, -SW, 0]), P.baker, step);
      const r = C(api, "baker", BAKER, {
        t, pose: custom(BAKER, "idle", t, (p) => { p.armR = fk(0.45, 0.3, 1.25, 0, "fist"); if (u0 < 1.2) p.armL = fk(1.2 + 1.2 * (1 - up), 0.15, 0.4, 0, "open"); }),
        position: pos, yaw: Math.PI / 2 - 0.15 + 0.5 * smooth((u0 - 2.2) / 1.0), expr: u0 < 2 ? "neutral" : "worried",
        lookAt: u0 > 2.0 ? [4, 1.4, 60] : null, headTurn: [0, 0, u0 > 2.4 ? 0.1 : 0],
      });
      const h = handW(r, "R");
      api.prop({ kind: "loaf", pos: [h.x + 0.05, h.y + 0.02, h.z + 0.02], rot: [0.2, 0.3, 0.15], scale: [0.42, 0.42, 0.42] });
      break;
    }
    case 6: { // the teacher at the empty board, chalk raised, frozen; students waiting
      const r = C(api, "teacher", TEACHER, {
        t, pose: custom(TEACHER, "stand", t, (p) => { p.armR = fk(1.55, 0.18, 0.75, 0, "fist"); p.armL = fk(0.05, 0.08, 0.2); p.head[0] -= 0.05; }),
        position: P.teacher, yaw: Math.PI - 0.55, expr: "worried", lookAt: [860.0, 1.8, -3.95], blink: "auto",
      });
      const h = handW(r, "R");
      api.prop({ kind: "chalk", pos: [h.x, h.y + 0.05, h.z - 0.03], rot: [0.6, 0, 0], scale: [0.025, 0.11, 0.025] });
      for (let rr = 0; rr < 3; rr++) for (let c = 0; c < 3; c++) {
        if (rr === 2 && c === 1) continue;
        const sp = STUDENT(rr * 3 + c), dx = SCH[0] - 2.4 + c * 2.4, dz = -0.9 + rr * 1.6;
        const d = resolveDims(sp);
        C(api, `st${rr}${c}`, sp, { t: t + rr + c * 0.3, pose: "sit", poseOpts: { seatH: 0.44 / scaleOf(sp) }, position: [dx, 0, dz + 0.42], yaw: Math.PI, expr: (rr + c) % 2 ? "neutral" : "worried", lookAt: [860.3, 1.7, -3.9] });
        void d;
      }
      break;
    }
    case 7: { // the old newspaper seller holds a stack of papers (the old ruler on the front); people walk past
      const r = C(api, "seller", SELLER, {
        t, pose: custom(SELLER, "idle", t, (p) => { p.armL = fk(0.7, 0.28, 0.95, 0, "open"); p.armR = fk(0.7, 0.28, 0.95, 0, "open"); p.head[0] += 0.05; }),
        position: P.seller, yaw: SELLER_YAW, expr: u0 > 2.6 ? "sad" : "neutral", lookAt: u0 > 2.8 ? cam : null,
      });
      const a = handW(r, "L"), b = handW(r, "R"), m = a.clone().add(b).multiplyScalar(0.5);
      const yw = SELLER_YAW;
      api.prop({ kind: "papers", pos: [m.x + Math.sin(yw) * 0.04, m.y + 0.12, m.z + Math.cos(yw) * 0.04], rot: [-0.3, yw, 0], scale: [0.36, 0.48, 0.08] });
      for (let i = 0; i < 4; i++) {
        const sp = EX[(i * 3 + 1) % EX.length], z0 = 18 + i * 1.3, dir = i % 2 ? 1 : -1;
        const wk = walker(sp, [dir > 0 ? 8 + i : 20 - i, 0, 18.4 + 0.5 * (i % 2)], [dir > 0 ? 21 : 7, 0, 18.4 + 0.5 * (i % 2)], 1.1, t, s0 - i * 1.1);
        C(api, "pass" + i, sp, { t, pose: "walk", poseOpts: { phase: wk.phase }, position: wk.pos, yaw: wk.yaw, expr: "neutral" });
        void z0;
      }
      break;
    }
    case 8: case 9: { // the young man in the square, arms raised, shouting; the old woman beside him, shaking her head
      const cheer = sc === 8;
      const lift = cheer ? smooth(u0 / 0.5) : 0.25;
      C(api, "narr", NARR, {
        t, pose: custom(NARR, "idle", t, (p) => {
          const pump = 0.12 * Math.sin(t * 6.5);
          p.armL = fk(0.3, 0.6 + 1.9 * lift + pump, 0.35, 0, lift > 0.5 ? "fist" : "relaxed"); p.armR = fk(0.3, 0.6 + 1.9 * lift - pump, 0.35, 0, lift > 0.5 ? "fist" : "relaxed");
          if (cheer) { p.head[0] -= 0.22; p.spine[0] -= 0.08; p.hipsY! += 0.02 * Math.abs(Math.sin(t * 6.5)); }
        }),
        position: P.narr8, yaw: cheer ? 0.35 : 0.75, expr: cheer ? "shout" : "grin", lookAt: cheer ? addV(cam, [0, 2.5, 0]) : null,
      });
      const shake = cheer ? 0 : Math.sin((t - s0) * 3.4) * 0.32 * smooth((t - s0 - 0.3) / 0.5) * (1 - smooth((t - W.seen9 + 0.1) / 0.5)) + (t > W.promise9 ? Math.sin((t - W.promise9) * 3.0) * 0.22 : 0);
      C(api, "oldW", OLDW, {
        t, pose: custom(OLDW, "idle", t, (p) => { p.spine[0] += 0.12; p.head[0] += 0.1; p.armL = fk(0.45, 0.12, 1.1); p.armR = fk(0.45, 0.12, 1.1); }),
        position: P.oldW, yaw: cheer ? -0.5 : yawTo(P.oldW, cam) - 0.35, expr: cheer ? "worried" : t > W.seen9 ? "sad" : "worried",
        lookAt: cheer ? addV(P.narr8, [0, 1.7, 0]) : t < W.seen9 ? addV(P.narr8, [0, 1.6, 0]) : addV(cam, [-0.4, 0, 0]), headTurn: [0, shake, 0],
      });
      // the crowd around them
      const ring: V3[] = [[-1.6, 0, 4.4], [0.2, 0, 3.6], [3.6, 0, 4.2], [4.8, 0, 6.2], [-2.6, 0, 6.6], [-0.4, 0, 2.2], [2.2, 0, 2.6], [-3.4, 0, 3.0]];
      ring.forEach((p, i) => C(api, "cr" + i, EX[i % EX.length], { t: t + i, pose: "idle", position: p, yaw: yawTo(p, P.narr8), expr: i % 2 ? "surprised" : "neutral", lookAt: addV(P.narr8, [0, 1.8, 0]) }));
      break;
    }
    case 10: { // noon: shutters roll up one by one ahead of the camera, shopkeepers step out, people carry bread home
      const z = track10(t);
      api.flags.shutters = (i) => { if (i === 0) return 1; const sz = 24 + (i - 1) * 8.6; return smooth((z + 16 - sz) / 4); };
      for (let i = 1; i < 10; i++) {
        const sz = 24 + (i - 1) * 8.6, sd = (i - 1) % 2 ? 1 : -1, open = smooth((z + 16 - sz) / 4);
        if (sd < 0 && Math.abs(sz - BAKERY[2]) < 6) continue;
        const x = sd * (5.6 - 0.8 * smooth((z + 15 - sz) / 3)), p: V3 = [x, SW, sz + 0.6];
        C(api, "keep" + i, EX[(i * 7) % EX.length], { t: t + i, pose: open > 0.6 ? custom(EX[(i * 7) % EX.length], "idle", t, (q) => { q.armR = fk(0.3, 0.5, 0.6); }) : "idle", position: p, yaw: sd > 0 ? -Math.PI / 2 : Math.PI / 2, expr: "neutral", visible: open > 0.3 });
      }
      for (let i = 0; i < 5; i++) {
        const sp = EX[(i * 3 + 2) % EX.length], x = i % 2 ? 4.9 : -4.9, toward = i % 3 === 0;
        const from: V3 = [x, SW, toward ? 70 + i * 3 : 36 + i * 4], to: V3 = [x, SW, toward ? 20 : 90];
        const wk = walker(sp, from, to, 1.15, t, s0 - 1.5 * i);
        const r = C(api, "brd" + i, sp, { t, pose: custom(sp, "walk", t, (q) => { q.armL = fk(0.9, 0.2, 1.6, 0, "fist"); }, { phase: wk.phase }), position: wk.pos, yaw: wk.yaw, expr: "neutral" });
        const h = handW(r, "L");
        api.prop({ kind: "bread", pos: [h.x, h.y + 0.12, h.z], rot: [0, wk.yaw, 0.2], scale: [0.36, 0.36, 0.36] });
      }
      break;
    }
    case 11: { // children in school uniforms holding their mothers' hands, walking north on the east sidewalk
      const z = walk11(t);
      const pairs: [number, number, number][] = [[0, 0, 0], [1, 1, -2.6]];
      for (const [m, k, dz] of pairs) {
        const mom = MOTHER(m), kid = KID(k + 1), d0 = resolveDims(mom), S = scaleOf(mom);
        const ph = (64 - (z + dz)) / (strideOf(d0, "walk") * S);
        const mp: V3 = [5.05, SW, z + dz], kp: V3 = [4.3, SW, z + dz + 0.05];
        const rm = C(api, "mom" + m, mom, { t, pose: custom(mom, "walk", t, (q) => { q.armR = fk(0.15, 0.45, 0.25, 0, "open"); }, { phase: ph }), position: mp, yaw: Math.PI, expr: "neutral", lookAt: m ? null : addV(kp, [0, 1.0, 0]) });
        const hand = handW(rm, "R");
        const kd = resolveDims(kid), ks = scaleOf(kid);
        const kph = (64 - (z + dz)) / (strideOf(kd, "walk") * ks);
        const rk = C(api, "kid" + k, kid, { t, pose: custom(kid, "walk", t, () => {}, { phase: kph }), position: kp, yaw: Math.PI, expr: k ? "happy" : "neutral", lookAt: m ? addV(mp, [0, 1.7, 0]) : null });
        const tgt = rk.toBody(hand);
        C(api, "kid" + k, kid, { t, pose: custom(kid, "walk", t, (q) => { q.armL = { target: tgt, pole: [1, -1, -0.3], hand: "open" }; }, { phase: kph }), position: kp, yaw: Math.PI, expr: k ? "happy" : "neutral", lookAt: m ? addV(mp, [0, 1.7, 0]) : null });
      }
      // a man carrying bread home in the background
      const sp = EX[2], wk = walker(sp, [-4.9, SW, z - 8], [-4.9, SW, z + 30], 1.2, t, s0);
      const r = C(api, "brdX", sp, { t, pose: custom(sp, "walk", t, (q) => { q.armR = fk(0.9, 0.2, 1.6, 0, "fist"); }, { phase: wk.phase }), position: wk.pos, yaw: wk.yaw, expr: "neutral" });
      const h = handW(r, "R"); api.prop({ kind: "bread", pos: [h.x, h.y + 0.12, h.z], rot: [0, wk.yaw, 0.2], scale: [0.36, 0.36, 0.36] });
      break;
    }
    case 12: { // workers on a ladder hang the NEW portrait into the same frame on the same wall
      const [wx, wy, wz] = WALL;
      const lift = smooth((u0 - 0.4) / 2.8), press = smooth((u0 - 3.2) / 0.8);
      api.flags.wallPoster = { dy: -1.15 * (1 - lift), out: 0.55 * (1 - press) + 0.02, tilt: 0.06 * (1 - lift) };
      // ladder leaning on the wall beside the frame (z +1.5)
      const lz = wz + 1.6, lb: V3 = [wx + 1.15, 0, lz], la = Math.atan2(1.15, 3.6);
      api.prop({ kind: "ladder", pos: lb, rot: [-la, Math.PI / 2, 0], scale: [1, 3.75, 1] });
      // worker on the ladder (feet on a rung ~1.1 m up), reaching to the poster's top edge
      const wp: V3 = [wx + 0.95, 1.08, lz - 0.35];
      const r1 = C(api, "wk0", WORKER(0), { t, pose: custom(WORKER(0), "stand", t, () => {}), position: wp, yaw: -Math.PI / 2 + 0.55, expr: "neutral" });
      const posterTop = V(wx + 0.16 + 0.55 * (1 - press), wy + 0.9 - 1.15 * (1 - lift), wz + 1.05), posterL = V(wx + 0.16 + 0.55 * (1 - press), wy - 0.15 - 1.15 * (1 - lift), wz + 1.1);
      const tR = r1.toBody(posterTop), tL = r1.toBody(posterL);
      C(api, "wk0", WORKER(0), { t, pose: custom(WORKER(0), "stand", t, (q) => { q.armR = { target: tR, pole: [-1, -1, 0], hand: "open" }; q.armL = { target: tL, pole: [1, -1, 0], hand: "open" }; q.head[0] -= 0.3; }), position: wp, yaw: -Math.PI / 2 + 0.55, expr: "neutral", lookAt: arr(posterTop) });
      // worker on the ground holding the ladder, looking up
      const gp: V3 = [wx + 2.05, 0, lz + 0.55];
      const r2 = C(api, "wk1", WORKER(1), { t, pose: "idle", position: gp, yaw: -Math.PI / 2 - 0.35, expr: "neutral" });
      const rail = r2.toBody(V(wx + 1.0, 1.25, lz + 0.25)), rail2 = r2.toBody(V(wx + 1.15, 1.0, lz - 0.25));
      C(api, "wk1", WORKER(1), { t, pose: custom(WORKER(1), "idle", t, (q) => { q.armL = { target: rail, pole: [1, -1, 0], hand: "fist" }; q.armR = { target: rail2, pole: [-1, -1, 0], hand: "fist" }; }), position: gp, yaw: -Math.PI / 2 - 0.35, expr: "neutral", lookAt: [wx, wy + 0.5, wz] });
      break;
    }
    case 13: case 17: { // the young man under the wall, looking up at the new portrait (13: realising; 17: thoughtful)
      const look: V3 = [WALL[0], WALL[1] + 0.2, WALL[2]];
      const ex: Expression = sc === 13 ? (t < W.notchanged13 - 0.3 ? "neutral" : t < W.faces13 ? "surprised" : "worried") : (t < W.idk17 ? "neutral" : "sad");
      C(api, "narr", NARR, { t, pose: sc === 17 ? custom(NARR, "idle", t, (p) => { p.armR = fk(0.7, 0.3, 2.1, 0, "fist"); }) : "idle", position: P.narrWall, yaw: yawTo(P.narrWall, look) + 0.55, expr: ex, lookAt: look, headTurn: sc === 17 ? [0, 0, 0.08] : [0, 0, 0] });
      if (sc === 13) for (let i = 0; i < 3; i++) { const sp = EX[(i * 4 + 3) % EX.length], wk = walker(sp, [-12 + i * 0.8, 0, -8 + i], [-12 + i * 0.8, 0, 20], 1.0, t, s0 - i * 2); C(api, "pw" + i, sp, { t, pose: "walk", poseOpts: { phase: wk.phase }, position: wk.pos, yaw: wk.yaw, expr: "neutral" }); }
      break;
    }
    case 15: case 16: { // a hopeful middle-aged man speaks to a cautious neighbour ("wait and see")
      const hopeful = sc === 15;
      const ra = C(api, "manA", MAN_A, { t, pose: custom(MAN_A, "idle", t, (p) => { if (hopeful) { p.armR = talkArm(t, 1.0, 1); p.armL = talkArm(t + 0.6, 0.6, 3); } }), position: P.manA, yaw: yawTo(P.manA, P.manB) - (hopeful ? 0.9 : 0.2), expr: hopeful ? "happy" : "neutral", lookAt: hopeful ? addV(P.manB, [1.4, 1.65, 2.2]) : addV(P.manB, [0, 1.6, 0]) });
      void ra;
      const raise = hopeful ? 0 : smooth((u0 - 0.15) / 0.5);
      C(api, "manB", MAN_B, { t, pose: custom(MAN_B, "idle", t, (p) => { if (raise > 0) p.armR = fk(0.4 + 1.0 * raise, 0.35, 0.4 + 1.5 * raise, 0, "open"); }), position: P.manB, yaw: yawTo(P.manB, P.manA) - (hopeful ? 0.2 : 0.35), expr: hopeful ? "neutral" : "smirk", lookAt: addV(P.manA, [0, 1.65, 0]), headTurn: [hopeful ? 0 : -0.05, 0, hopeful ? 0 : 0.12] });
      // background groups
      group(api, "bg15_", t, [10.5, 0, -1.5], 3, 2.2, "animated", cam);
      group(api, "bg16_", t, [2.5, 0, -4], 3, 4.4, "animated", cam);
      break;
    }
    case 18: break;
    case 19: { // the young man turns to the camera and asks
      const turn = smooth((u0 - 0.2) / 0.9);
      C(api, "narr", NARR, { t, pose: custom(NARR, "idle", t, (p) => { if (t > W.q19 + 1.3) p.armR = fk(0.75, 0.35, 1.2, 0, "open"); }), position: P.narr19, yaw: Math.PI * 0.85 * (1 - turn) + 0.04, expr: turn < 0.6 ? "neutral" : t > 87.5 ? "worried" : "neutral", lookAt: turn > 0.6 ? cam : [0, 18, -30] });
      for (let i = 0; i < 4; i++) { const p: V3 = [[-6, 0, -1], [5, 0, -3], [-9, 0, 4], [8, 0, 2]][i] as V3; C(api, "night" + i, EX[(i * 2 + 1) % EX.length], { t: t + i, pose: "idle", position: p, yaw: yawTo(p, [0, 0, -2]), expr: "neutral" }); }
      break;
    }
  }
}
void clamp01;
