// PARASITE cast + staging. stage(id, t, api) poses everything for shot `id` at time t through the world's api
// (characters = true 3D chars3d rigs; parasites = Blob; the giant; cars; props; glows and particles). Pure in id + t.
import * as THREE from "three";
import type { CharSpec, CharState, Char3DRig, Expression, PoseName } from "../../chars3d";
import { strideOf, resolveDims } from "../../chars3d";
import type { BlobState, GiantState } from "./parasites";
import type { Glow, Pt } from "./fx3d";
import { hh } from "./fx3d";
import { W, SHOTS, SW, P, RIDGE, LAMP14, ASH20, GIANT, BWIN, smooth, clamp01, ashWalk, narrRun, st, type V3 } from "./story";

// ---------------- the cast (original designs) ----------------
export const NARR: CharSpec = {
  name: "narrator", skin: "#f3d2b4", build: "teen",
  hair: { style: "short", color: "#16141a" },
  top: { kind: "hoodie", color: "#8c9098", accent: "#6c7078" }, bottom: { kind: "pants", color: "#2f3a52" }, shoes: "#f2f0ea",
  face: { blush: "rgba(235,120,120,0.25)" }, acc: { glasses: { color: "#1a1a20", round: true } },
};
export const LEO: CharSpec = {
  name: "leo", skin: "#f0c8a4", build: "teen",
  hair: { style: "curly", color: "#7a4a28" },
  top: { kind: "hoodie", color: "#7a3ec8", accent: "#5a2a9a" }, bottom: { kind: "pants", color: "#30343e" }, shoes: "#e8e4dc",
  face: { freckles: true, blush: null },
};
export const ROSE: CharSpec = {
  name: "rose", skin: "#f6d8c0", build: "teen", height: 0.97,
  hair: { style: "long", color: "#c8381e" },
  top: { kind: "jacket", color: "#4a72aa", accent: "#2e4f80" }, bottom: { kind: "pants", color: "#2a2a36" }, shoes: "#d84a4a",
  face: { lashes: true, blush: "rgba(240,110,110,0.35)" },
};
export const ASH: CharSpec = {
  name: "ash", skin: "#efe6e0", build: "teen",
  hair: { style: "spiky", color: "#f4f6fa" },
  top: { kind: "jacket", color: "#1e1e24", accent: "#3a3a44" }, bottom: { kind: "pants", color: "#2a2a30" }, shoes: "#3a3a40",
  face: { blush: null, eyeColor: "#3a3a4a" },
};
export const DAD: CharSpec = {
  name: "dad", skin: "#efc29c", build: "adult",
  hair: { style: "short", color: "#3a2a1e" },
  top: { kind: "shirt", color: "#b8402e", pattern: { kind: "plaid", line: "#4a1a12", size: 0.9 }, accent: "#f0e0c8" },
  bottom: { kind: "pants", color: "#4a5a72" }, shoes: "#4a3426",
  face: { beard: "#3a2a1e", blush: null }, acc: { glasses: { color: "#2a1a12" } },
};
export const MOM: CharSpec = {
  name: "mom", skin: "#f3cfae", build: "adult", body: { w: 0.92 },
  hair: { style: "bob", color: "#5a3420" },
  top: { kind: "sweater", color: "#e8a050", accent: "#c8803a" }, bottom: { kind: "pants", color: "#4a4a5a" }, shoes: "#7a4a3a",
  face: { lashes: true, blush: "rgba(235,120,120,0.3)" },
};
export const SUIT: CharSpec = {
  name: "suitMan", skin: "#e8c0a0", build: "adult",
  hair: { style: "short", color: "#6a6058" },
  top: { kind: "suit", color: "#3a3e4a", accent: "#c83a3a" }, bottom: { kind: "pants", color: "#33363f" }, shoes: "#1e1a18",
  face: { moustache: "#6a6058", blush: null },
};
const EXTRAS: CharSpec[] = [
  { name: "ex0", skin: "#f0c8a4", build: "adult", hair: { style: "short", color: "#3a2a1e" }, top: { kind: "tshirt", color: "#3a9a7a" }, bottom: { kind: "pants", color: "#40485a" }, shoes: "#3a2a20" },
  { name: "ex1", skin: "#c88a60", build: "adult", hair: { style: "ponytail", color: "#1e1410" }, top: { kind: "longsleeve", color: "#e8c84a" }, bottom: { kind: "pants", color: "#5a4a6a" }, shoes: "#e8e4dc", face: { lashes: true } },
  { name: "ex2", skin: "#f6d8bc", build: "stout", hair: { style: "bald", color: "#6a5040" }, top: { kind: "shirt", color: "#4a7ac0", pattern: { kind: "stripes", color: "#a8c8f0" } }, bottom: { kind: "pants", color: "#3a3430" }, shoes: "#2a2420", face: { moustache: "#8a6a50" } },
  { name: "ex3", skin: "#8a5a3a", build: "teen", hair: { style: "buzz", color: "#1a1410" }, top: { kind: "hoodie", color: "#e0603a" }, bottom: { kind: "shorts", color: "#3a4a6a" }, shoes: "#f0f0f0" },
  { name: "ex4", skin: "#f3cfae", build: "adult", hair: { style: "long", color: "#e8c878" }, top: { kind: "dress", color: "#d86a8a", pattern: { kind: "dots", color: "#f8d8e4" } }, shoes: "#8a3a4a", face: { lashes: true } },
  { name: "ex5", skin: "#e8b890", build: "adult", hair: { style: "short", color: "#8a5a30" }, top: { kind: "jacket", color: "#6a8a3a" }, bottom: { kind: "pants", color: "#2e3240" }, shoes: "#4a3426", acc: { hat: { kind: "cap", color: "#c83a3a" } } },
  { name: "ex6", skin: "#f6d8bc", build: "teen", hair: { style: "bob", color: "#2a1a12" }, top: { kind: "sweater", color: "#5ab0c8" }, bottom: { kind: "pants", color: "#e8e0d0" }, shoes: "#3a6a8a", face: { lashes: true } },
  { name: "ex7", skin: "#d8a078", build: "adult", hair: { style: "spiky", color: "#3a2418" }, top: { kind: "longsleeve", color: "#f0ece4" }, bottom: { kind: "pants", color: "#3a5a8a" }, shoes: "#2a2a30", acc: { glasses: "#2a2a30" } },
];
const CHEST: CharSpec = { name: "chestBoy", skin: "#f0c8a4", build: "teen", hair: { style: "short", color: "#6a4024" }, top: { kind: "tshirt", color: "#f2efe8" }, bottom: { kind: "pants", color: "#3a4a6a" }, shoes: "#e04a3a" };
const GIRL3: CharSpec = { name: "girl3", skin: "#c88a60", build: "teen", height: 0.97, hair: { style: "ponytail", color: "#1e1410", color2: "#3ee07a" }, top: { kind: "tshirt", color: "#f2c43a" }, bottom: { kind: "pants", color: "#3a3a50" }, shoes: "#f0f0f0", face: { lashes: true } };

export const SCALE: Record<string, number> = { teen: 1.6, adult: 1.62, stout: 1.62, kid: 1.6 };
const scaleOf = (s: CharSpec) => SCALE[s.build ?? "kid"] ?? 1.6;
export const COLORS = { yellow: "#ffd23a", green: "#3ee07a", blue: "#3a9aff", red: "#ff3a3a", purple: "#a84aff", orange: "#ff9a3a", pink: "#ff5ad0", nox: "#1a1720" };

// ---------------- the api the world gives the stage ----------------
export type PropKind = "poster0" | "poster1" | "poster2" | "photo" | "phone" | "bar";
export type PropCmd = { kind: PropKind; pos: V3; rot?: V3; scale?: V3; color?: [number, number, number] };
export type CarCmd = { pos: V3; yaw: number; crush?: number; doorOff?: { pos: V3; rot: V3 } | null; bounce?: number };
export type Api = {
  char: (key: string, spec: CharSpec, st: CharState) => Char3DRig;
  blob: (key: string, color: string, st: BlobState) => void;
  giant: (st: GiantState) => void;
  car: (key: string, color: string, st: CarCmd) => void;
  prop: (p: PropCmd) => void;
  glows: Glow[]; pts: Pt[];
  /** world state flags */
  flags: { lampFlicker?: number; moonRed?: number };
};

// ---------------- rig helpers ----------------
type RigPriv = { hands: Record<"L" | "R", { g: THREE.Group }> };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const handW = (r: Char3DRig, sd: "L" | "R") => (r as unknown as RigPriv).hands[sd].g.getWorldPosition(V());
/** top of the shoulder (its R = -x local) */
export const shoulderW = (r: Char3DRig, sd: "L" | "R", up = 1) => { const d = r.dims; return r.spine.localToWorld(V((sd === "L" ? 1 : -1) * d.shoulderX * 0.85, d.shoulderY + d.limbR * 2 + 0.03 * up, -0.01)); };
export const chestW = (r: Char3DRig, fwd = 0.35) => { const d = r.dims; return r.spine.localToWorld(V(0, d.torsoH * 0.5, d.torsoD * fwd)); };
export const backW = (r: Char3DRig) => { const d = r.dims; return r.spine.localToWorld(V(0, d.torsoH * 0.95, -d.torsoD * 0.6)); };
export const eyeW = (r: Char3DRig, sx: number) => { const d = r.dims; return r.head.localToWorld(V(sx * 0.15 * d.hh, d.hh * 0.44, d.hd * 0.47)); };
export const faceW = (r: Char3DRig) => { const d = r.dims; return r.head.localToWorld(V(0, d.hh * 0.42, d.hd * 0.55)); };
const arr = (v: THREE.Vector3): V3 => [v.x, v.y, v.z];
const yawTo = (from: V3, to: V3) => Math.atan2(to[0] - from[0], to[2] - from[2]);
const lerp3 = (a: V3, b: V3, u: number): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
const addV = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const hex3 = (h: string, k = 1): [number, number, number] => { const c = new THREE.Color(h); return [c.r * k, c.g * k, c.b * k]; };
const glowAt = (api: Api, p: V3 | THREE.Vector3, w: number, col: string, k: number, a = 1) => { const q = p instanceof THREE.Vector3 ? p : V(...p); const c = hex3(col, k); api.glows.push({ x: q.x, y: q.y, z: q.z, w, r: c[0], g: c[1], b: c[2], a }); };

/** walking character along a straight line: world speed m/s; returns position + yaw + phase */
const walker = (spec: CharSpec, from: V3, to: V3, speed: number, t: number, t0: number, gait: "walk" | "run" = "walk") => {
  const d = resolveDims(spec), S = scaleOf(spec), L = Math.hypot(to[0] - from[0], to[2] - from[2]);
  const dist = Math.min(L, Math.max(0, (t - t0) * speed)), u = L > 0 ? dist / L : 0;
  return { pos: lerp3(from, to, u), yaw: yawTo(from, to), phase: dist / (strideOf(d, gait) * S), done: dist >= L };
};
const C = (api: Api, key: string, spec: CharSpec, s: CharState) => api.char(key, spec, { scale: scaleOf(spec), ...s });

/** the spot beside the big head on the shoulder line, where a small parasite rides */
const riderPos = (r: Char3DRig, sd: "L" | "R", rad: number) => { const d = r.dims, S = r.group.scale.x || 1; const p = r.spine.localToWorld(V((sd === "L" ? 1 : -1) * (d.hw * 0.5 + rad * 0.75 / S), d.shoulderY + d.limbR * 2, -0.02)); p.y -= rad * 0.1; return p; };
/** a small parasite riding on someone's shoulder (peeking over it) */
const rider = (api: Api, key: string, r: Char3DRig, sd: "L" | "R", col: string, t: number, rad: number, o: Partial<BlobState> = {}) => {
  // beside the big head, sitting on the shoulder line (the bean head covers the shoulder top itself)
  const d = r.dims, S = r.group.scale.x || 1;
  const p = r.spine.localToWorld(V((sd === "L" ? 1 : -1) * (d.hw * 0.5 + rad * 0.75 / S), d.shoulderY + d.limbR * 2, -0.02));
  p.y -= rad * 0.1;
  api.blob(key, col, { t, pos: arr(p), r: rad, yaw: r.group.rotation.y, mood: "happy", glow: 0.45, ...o });
  return p;
};

// ---------------- staging per shot ----------------
export function stage(id: number, t: number, api: Api, camPos: THREE.Vector3) {
  const sc = SHOTS[id - 1].scene, s0 = st(id);
  const cam = arr(camPos);
  switch (sc) {
    case 1: { // sunny main street, everyone with a blob peeking over a shoulder
      const ppl: [number, V3, V3, number, string, "L" | "R"][] = [
        [0, [-4.5, SW, 7.5], [-4.5, SW, 12], 0.9, COLORS.green, "R"], [1, [-5.2, SW, 11.2], [-5.2, SW, 6], 1.0, COLORS.yellow, "L"],
        [2, [-4.4, SW, 2.0], [-4.4, SW, 6.5], 0.9, COLORS.blue, "L"], [3, [-5.3, SW, 4.5], [-5.3, SW, -1], 1.1, COLORS.orange, "R"],
        [4, [-4.7, SW, -3.5], [-4.7, SW, 1.0], 1.0, COLORS.pink, "R"], [5, [-2.8, 0, 1.0], [-0.5, 0, -1.5], 0.8, COLORS.red, "L"],
        [6, [-5.1, SW, -1.5], [-5.1, SW, -6], 0.9, COLORS.purple, "R"], [7, [4.8, SW, 4], [4.8, SW, -2], 0.8, COLORS.green, "L"],
      ];
      for (const [i, a, b, v, col, sd] of ppl) {
        const wk = walker(EXTRAS[i], a, b, v, t, 0);
        const r = C(api, "ex" + i, EXTRAS[i], { t, pose: "walk", poseOpts: { phase: wk.phase }, position: wk.pos, yaw: wk.yaw, expr: i % 3 ? "happy" : "neutral" });
        rider(api, "rb" + i, r, sd, col, t + i, 0.17, { lookAt: cam, mood: i % 2 ? "happy" : "neutral" });
      }
      break;
    }
    case 2: { // the chest of a teen glowing from inside, a blob shape moving under the shirt
      const r = C(api, "chest", CHEST, { t, pose: "idle", position: P.chest2, yaw: 0.1, expr: "neutral", lookAt: addV(cam, [0.8, 0.6, 0]) });
      const u = t - s0, c = chestW(r, 0.5), sx = 0.07 * Math.sin(u * 2.2), sy = 0.05 * Math.sin(u * 1.6 + 1);
      const p = c.clone().add(V(sx, sy, 0));
      api.blob("inner", "#f6e6cc", { t, pos: [p.x, p.y - 0.1, p.z], r: 0.1, face: 0, glow: 0.9, stretch: [1.25, 0.85, 0.7], wobble: 2.5 });
      glowAt(api, chestW(r, 0.9).add(V(sx, sy, 0.03)), 0.5 + 0.06 * Math.sin(u * 5), "#ff9a30", 2.6, 1.0);
      glowAt(api, chestW(r, 0.9).add(V(sx, sy, 0.03)), 1.1, "#ff7a20", 1.0, 0.6);
      break;
    }
    case 3: { // a girl freezes with glowing eyes as a green blob wraps her shoulders
      const u = t - s0, take = smooth(u / 0.7), lock = smooth((u - 0.6) / 0.4);
      const r = C(api, "girl3", GIRL3, { t: lock > 0.5 ? s0 + 0.6 : t, pose: lock > 0.5 ? "stand" : "idle", position: P.girl3, yaw: 0.15, expr: lock > 0.5 ? "neutral" : "surprised", blink: lock > 0.5 ? 0 : "auto", lookAt: lock > 0.5 ? addV(cam, [0, 0.2, 0]) : null, headTurn: [lock * -0.1, 0, 0] });
      const b = shoulderW(r, "L").add(V(0.04, 0.02, -0.08)), d = r.dims, S = scaleOf(GIRL3);
      const pos = b.clone().add(V(0.1 * (1 - take), -0.5 * (1 - take), -0.3 * (1 - take)));
      const fl = shoulderW(r, "L").add(V(0, -0.05, 0.12)), fr = shoulderW(r, "R").add(V(0, -0.05, 0.12));
      const chest = chestW(r, 0.9);
      const hL = fl.clone().lerp(chest, 0.55 * take), hR = fr.clone().lerp(chest, 0.55 * take);
      api.blob("green3", COLORS.green, { t, pos: [pos.x, pos.y - 0.12, pos.z], r: 0.2, stretch: [1.5, 0.9, 1.1], mood: lock > 0.3 ? "snarl" : "angry", glow: 0.6 + 0.5 * lock, arms: take > 0.2 ? [arr(hL), arr(hR)] : null, lookAt: cam });
      void d;
      if (lock > 0) for (const sx of [-1, 1]) glowAt(api, eyeW(r, sx), 0.16, COLORS.green, 3 * lock, lock);
      break;
    }
    case 4: { // the power chart: a row of blobs, a glowing bar above each
      const row: [string, number][] = [[COLORS.yellow, 0.32], [COLORS.green, 0.38], [COLORS.blue, 0.44], [COLORS.red, 0.5], [COLORS.purple, 0.56]];
      row.forEach(([col, rad], i) => {
        const x = -3.0 + i * 1.45, z = -2.4, grow = smooth((t - s0 - 0.3 - i * 0.35) / 0.6);
        api.blob("row" + i, col, { t: t + i, pos: [x, 0, z], r: rad, mood: i > 2 ? "angry" : "happy", glow: 0.5, lookAt: cam });
        const hgt = 0.25 + 0.34 * (i + 1) * grow;
        api.prop({ kind: "bar", pos: [x, rad * 1.7 + 0.35 + hgt / 2, z], scale: [0.34, Math.max(0.01, hgt), 0.12], color: hex3(col, 2.2) });
        api.prop({ kind: "bar", pos: [x, rad * 1.7 + 0.35 + (0.25 + 0.34 * (i + 1)) / 2, z - 0.07], scale: [0.4, 0.25 + 0.34 * (i + 1) + 0.06, 0.04], color: [0.05, 0.05, 0.08] });
      });
      break;
    }
    case 5: { // Leo + his big purple blob rip a car door off
      const rip = W.rip5, u = clamp01((t - (rip - 0.6)) / 0.6), off = clamp01((t - rip) / 0.35);
      const r = C(api, "leo", LEO, { t, pose: t > rip + 0.2 ? "point" : "idle", poseOpts: { side: "R", at: [0.6, 1.0, 0.5] }, position: P.leo5, yaw: -0.5, expr: t > rip ? "grin" : "smirk", lookAt: t > rip ? addV(P.pblob5, [0, 1.6, 0]) : cam });
      void r;
      const door0: V3 = [1.98, 0.3, -2.25], held: V3 = [0.6, 2.0, -3.3];
      const dp = off > 0 ? lerp3(addV(door0, [-0.25 * u, 0, 0]), held, smooth(off)) : addV(door0, [-0.25 * u, 0, 0]);
      const dr: V3 = off > 0 ? [0.4 * smooth(off), Math.PI / 2 + 0.9 * u + 0.6 * smooth(off), -0.5 * smooth(off)] : [0, Math.PI / 2 + 0.9 * u, 0];
      api.car("car5", "#e8e4dc", { pos: P.car5, yaw: -Math.PI / 2, doorOff: u > 0 ? { pos: dp, rot: dr } : null, bounce: t > rip && t < rip + 0.3 ? 1 - (t - rip) / 0.3 : 0 });
      const hand: V3 = addV(dp, [0, 0.45, -0.3]), hand2: V3 = addV(dp, [0, 0.45, -1.1]);
      api.blob("purple5", COLORS.purple, { t, pos: P.pblob5, r: 0.72, mood: t > rip - 0.6 ? "snarl" : "angry", glow: 0.55, arms: [hand, hand2], lookAt: t > rip + 0.4 ? cam : hand, stretch: [1, 1 + 0.12 * Math.sin(u * 9) * (1 - off), 1] });
      break;
    }
    case 6: { // Rose smiles as her red blob flattens a car roof; the narrator watches shyly
      const hit = W.crush6, up = smooth((t - (hit - 1.0)) / 0.6), dn = clamp01((t - hit + 0.12) / 0.12);
      C(api, "rose", ROSE, { t, pose: "idle", position: P.rose6, yaw: yawTo(P.rose6, cam) - 0.35, expr: t > hit ? "happy" : "smirk", lookAt: t > hit + 0.4 ? addV(P.narr6, [0, 1.4, 0]) : addV(P.car6, [0, 1.2, 0]) });
      C(api, "narr", NARR, { t, pose: "idle", position: P.narr6, yaw: yawTo(P.narr6, P.rose6), expr: t > hit + 0.4 ? "happy" : "neutral", lookAt: addV(P.rose6, [0, 1.4, 0]) });
      const roof: V3 = [2.9, 1.95 - 0.7 * dn, -14.15], raised: V3 = [1.7, 3.3, -14.5];
      const fist = dn > 0 ? lerp3(raised, roof, dn) : lerp3(addV(P.rblob6, [0.4, 1.2, 0.2]), raised, up);
      api.car("car6", "#4ab0c8", { pos: P.car6, yaw: -Math.PI / 2, crush: dn, bounce: t > hit && t < hit + 0.35 ? 1 - (t - hit) / 0.35 : 0 });
      api.blob("red6", COLORS.red, { t, pos: P.rblob6, r: 0.7, mood: t > hit ? "happy" : "angry", glow: 0.55, arms: [fist, null], lookAt: t > hit + 0.3 ? cam : fist });
      if (t > hit && t < hit + 0.8) { const k = 1 - (t - hit) / 0.8; for (let i = 0; i < 14; i++) api.pts.push({ x: 2.9 + (hh(i) - 0.5) * 2.4 * (1 - k + 0.3), y: 1.4 + hh(i, 2) * 0.6 * (1 - k), z: -14.15 + (hh(i, 3) - 0.5) * 2.5, s: 0.05, r: 3, g: 2.6, b: 2, a: k }); }
      break;
    }
    case 7: { // the rainbow blob towers over a crowd
      api.giant({ t, pos: GIANT7, size: 11, opacity: 0.88, glow: 0.8, mood: "calm", lookAt: [0, 1.6, -18] });
      for (let i = 0; i < 8; i++) {
        const p: V3 = [-3.6 + (i % 4) * 2.3 + (hh(i) - 0.5) * 0.6, 0, -19 - Math.floor(i / 4) * 1.8 + (hh(i, 2) - 0.5)];
        C(api, "ex" + i, EXTRAS[i], { t, pose: "idle", position: p, yaw: Math.PI + (hh(i, 4) - 0.5) * 0.6, expr: "surprised", lookAt: [0, 9, -34] });
      }
      break;
    }
    case 8: { // tiny black Nox, sad and alone on the sidewalk
      api.blob("nox", COLORS.nox, { t, pos: P.nox8, r: 0.13, mood: "sad", glow: 0.08, lookAt: cam, eyes: 1.35, wobble: 0.6, pitch: -0.75 });
      break;
    }
    case 9: { // the narrator sighs as Nox climbs onto his shoulder
      const r = C(api, "narr", NARR, { t, pose: "idle", poseOpts: { intensity: 1.6 }, position: P.narr9, yaw: 0.55, expr: t < W.nox9 ? "sad" : "neutral", lookAt: t > s0 + 0.6 ? shoulderW0 : cam, headTurn: [0.12, 0, 0] });
      const sh = riderPos(r, "L", 0.13), hand = handW(r, "L"), ground: V3 = addV(P.narr9, [0.45, 0, 0.3]);
      const u = clamp01((t - s0 - 0.2) / 1.8);
      const p = u < 0.4 ? lerp3(ground, arr(hand), smooth(u / 0.4)) : lerp3(arr(hand), arr(sh), smooth((u - 0.4) / 0.6));
      shoulderW0 = arr(sh);
      api.blob("nox", COLORS.nox, { t, pos: p, r: 0.13, mood: u < 1 ? "strain" : "happy", glow: 0.1, lookAt: u < 1 ? arr(sh) : cam, eyes: 1.25, yaw: 0.55 });
      break;
    }
    case 10: { // other blobs snarl hungrily at people; Nox happily munches a chocolate bar
      const n: V3 = [-4.4, SW, 3.0];
      const r = C(api, "narr", NARR, { t, pose: "idle", position: n, yaw: 2.63, expr: "neutral", lookAt: [-0.5, 1.2, -4] });
      const sh = riderPos(r, "R", 0.13);
      api.blob("nox", COLORS.nox, { t, pos: arr(sh.add(V(0, -0.03, 0))), r: 0.13, mood: "munch", glow: 0.12, lookAt: cam, eyes: 1.2 });
      // two people's blobs snarl at two frightened people across the road
      const vic: V3[] = [[-0.6, 0, -7.4], [1.3, 0, -7.0]], att: V3[] = [[-1.6, 0, -4.4], [0.9, 0, -4.6]];
      vic.forEach((p, k) => C(api, "ex" + [3, 1][k], EXTRAS[[3, 1][k]], { t, pose: "cower", position: p, yaw: yawTo(p, att[k]), expr: "scared" }));
      att.forEach((p, k) => {
        C(api, "ex" + [0, 5][k], EXTRAS[[0, 5][k]], { t, pose: "idle", position: p, yaw: yawTo(p, vic[k]), expr: "smirk", lookAt: addV(vic[k], [0, 1.2, 0]) });
        const bp = lerp3(p, vic[k], 0.42), lunge = 0.5 + 0.5 * Math.sin(t * 5 + k * 2);
        api.blob("snarl" + k, k ? COLORS.red : COLORS.green, { t, pos: addV(bp, [k ? 0.5 : -0.5, 0, 0]), r: 0.45, mood: "snarl", glow: 0.55, yaw: yawTo(bp, vic[k]), lookAt: addV(vic[k], [0, 1.2, 0]), stretch: [1, 1.05 + 0.1 * lunge, 1 + 0.15 * lunge],
          arms: [addV(lerp3(bp, vic[k], 0.55 + 0.1 * lunge), [-0.3, 0.9, 0]), addV(lerp3(bp, vic[k], 0.55 + 0.1 * lunge), [0.3, 0.9, 0])] });
      });
      break;
    }
    case 11: { // Nox pushes a wooden chair with all his strength; nothing happens; the boy facepalms
      const face = W.chair11 + 0.2, fp = smooth((t - face) / 0.4);
      const nr = C(api, "narr", NARR, { t, pose: fp > 0 ? "reach" : "idle", poseOpts: { side: "R", at: [-0.03, 0.76, 0.2] }, position: [802.9, 0, 3.5], yaw: Math.PI, expr: fp > 0.5 ? "sad" : "neutral", lookAt: fp > 0.5 ? null : [802.1, 0.2, 2.4], headTurn: [fp * 0.3, 0, 0] });
      void nr;
      const push = Math.sin((t - s0) * 7);
      api.blob("nox", COLORS.nox, { t, pos: [802.22 + 0.015 * push, 0, 2.35], r: 0.13, mood: "strain", glow: 0.1, yaw: Math.PI / 2 - 0.5, stretch: [1.15 + 0.08 * push, 0.88 - 0.05 * push, 1], arms: [[802.4, 0.18, 2.28], [802.4, 0.18, 2.45]], eyes: 1.2, lookAt: [802.6, 0.3, 2.4] });
      break;
    }
    case 12: { api.flags.lampFlicker = 1; break; }
    case 13: break;
    case 14: { // missing posters on the lamp post
      const [x, , z] = LAMP14;
      const fl = (k: number) => 0.08 * Math.sin(t * 5.3 + k * 2) + 0.05 * Math.sin(t * 11 + k);
      api.prop({ kind: "poster0", pos: [x + 0.11, 1.95, z], rot: [fl(0), Math.PI / 2, 0.03], scale: [0.42, 0.56, 1] });
      api.prop({ kind: "poster1", pos: [x + 0.12, 1.32, z + 0.05], rot: [fl(1), Math.PI / 2, -0.05], scale: [0.42, 0.56, 1] });
      api.prop({ kind: "poster2", pos: [x, 1.66, z + 0.11], rot: [fl(2), 0, 0.04], scale: [0.42, 0.56, 1] });
      break;
    }
    case 15: break; // the photo on the shelf + the empty chair (world)
    case 16: { // morning: mom + neighbours chat; the boy holds up dad's photo; they look confused
      const conf = t > W.forgot16 - 0.3;
      const mom: V3 = [-5.3, SW, -0.7], n1: V3 = [-4.3, SW, -1.3], n2: V3 = [-5.6, SW, -1.8], boy: V3 = [-4.2, SW, 0.9];
      const lk = (p: V3) => addV(p, [0, 1.5, 0]);
      C(api, "mom", MOM, { t, pose: "idle", position: mom, yaw: conf ? yawTo(mom, boy) : yawTo(mom, n1), expr: conf ? "worried" : "happy", lookAt: conf ? lk(boy) : lk(n1), headTurn: [0, 0, conf ? 0.18 : 0] });
      C(api, "ex1", EXTRAS[1], { t, pose: "idle", position: n1, yaw: conf ? yawTo(n1, boy) : yawTo(n1, mom), expr: conf ? "surprised" : "happy", lookAt: conf ? lk(boy) : lk(mom), headTurn: [0, 0, conf ? -0.15 : 0] });
      C(api, "ex2", EXTRAS[2], { t, pose: "idle", position: n2, yaw: conf ? yawTo(n2, boy) : yawTo(n2, mom), expr: conf ? "worried" : "grin", lookAt: conf ? lk(boy) : lk(mom) });
      const r = C(api, "narr", NARR, { t, pose: "reach", poseOpts: { side: "R", at: [-0.05, 0.66, 0.32] }, position: boy, yaw: yawTo(boy, mom), expr: "worried", lookAt: lk(mom) });
      const h = handW(r, "R");
      api.prop({ kind: "photo", pos: [h.x, h.y + 0.14, h.z], rot: [0, yawTo(boy, mom), 0], scale: [0.36, 0.27, 1] });
      break;
    }
    case 17: { // alone in his room at night, looking at the photo, determined
      const det = t > W.decide17 + 0.4;
      const r = C(api, "narr", NARR, { t, pose: "sit", poseOpts: { seatH: 0.52 / 1.6 }, position: P.bed17, yaw: Math.PI / 2, expr: det ? "angry" : "sad", lookAt: det ? [BWIN[0], BWIN[1], BWIN[2]] : null, headTurn: det ? [0, 0, 0] : [0.45, 0, 0] });
      const h = r.spine.localToWorld(V(0, r.dims.torsoH * 0.35, r.dims.torsoD * 1.6));
      api.prop({ kind: "photo", pos: [h.x, h.y, h.z], rot: [-0.7, Math.PI / 2, 0], scale: [0.3, 0.22, 1] });
      break;
    }
    case 18: { // on the roof at night, Nox on his shoulder, the red moon ahead
      const r = C(api, "narr", NARR, { t, pose: "sit", poseOpts: { seatH: 0.3 }, position: [RIDGE[0] + 0.2, RIDGE[1] - 0.48, 1.0], yaw: Math.PI / 2, expr: "worried", lookAt: [0, 0, 1] });
      const sh = riderPos(r, "L", 0.13);
      api.blob("nox", COLORS.nox, { t, pos: arr(sh), r: 0.13, mood: "neutral", glow: 0.12, yaw: Math.PI / 2, eyes: 1.2, lookAt: [0, 0, 1] });
      break;
    }
    case 19: { // Ash walks alone down the empty street (seen from the roof)
      const p = ashWalk(t), d = resolveDims(ASH);
      C(api, "ash", ASH, { t, pose: "walk", poseOpts: { phase: (6 - p[2]) / (strideOf(d) * 1.6) }, position: p, yaw: Math.PI, expr: "neutral" });
      break;
    }
    case 20: { // Ash's body ripples and glows red, green, yellow, purple
      const u = t - s0;
      const seq: [number, string][] = [[W.red20, COLORS.red], [W.green20, COLORS.green], [W.yellow20, COLORS.yellow], [W.purple20, COLORS.purple]];
      let col = "#ffffff", k = 0;
      for (const [t0, cc] of seq) if (t >= t0 - 0.05) { col = cc; k = 1; }
      C(api, "ash", ASH, { t, pose: "idle", poseOpts: { intensity: 2.5 + 2 * u }, position: ASH20, yaw: 0.3, expr: u > 1.2 ? "grin" : "surprised", headTurn: [-0.25 * smooth(u / 2), 0, 0.08 * Math.sin(t * 7)] });
      const sz = 2.0 + 0.25 * Math.sin(t * 4) + 0.5 * smooth((t - W.purple20) / 1.0);
      api.giant({ t, pos: ASH20, size: sz, opacity: 0.06 + 0.12 * smooth(u / 2.5), glow: 0.4, mood: "none" });
      glowAt(api, addV(ASH20, [0, 1.0, -0.6]), 2.4 + 0.3 * Math.sin(t * 9), col, 0.7 * k + 0.2, 0.55);
      for (let i = 0; i < 40; i++) { const a = hh(i) * 6.28 + t * (1.5 + hh(i, 2)), rr = 0.6 + 0.5 * hh(i, 3), y = 0.2 + 1.8 * ((hh(i, 4) + t * 0.3) % 1); const cc = hex3([COLORS.red, COLORS.green, COLORS.yellow, COLORS.purple][i % 4], 4); api.pts.push({ x: ASH20[0] + Math.cos(a) * rr, y, z: ASH20[2] + Math.sin(a) * rr, s: 0.05, r: cc[0], g: cc[1], b: cc[2], a: 0.8 }); }
      break;
    }
    case 21: { // Ash grows into the gigantic rainbow blob monster with long tendrils
      const u = smooth((t - s0 - 0.2) / 2.6), size = 2.5 + 10.5 * u;
      if (size < 3.5) C(api, "ash", ASH, { t, pose: "idle", poseOpts: { intensity: 4 }, position: ASH20, yaw: 0.3, expr: "grin" });
      api.giant({ t, pos: GIANT, size, opacity: 0.55 + 0.35 * u, glow: 0.9, mood: size > 7 ? "greed" : "none", lookAt: [0, 1, 8] });
      break;
    }
    case 22: { // the giant grabs a man in a suit and pulls him into its glowing body
      const g = W.grab22, pull = smooth((t - W.pull22 - 0.1) / 1.4);
      const wk = walker(SUIT, [3.4, 0, -3.0], [3.4, 0, 6], 1.1, Math.min(t, g), s0);
      const tipT = t < g ? lerp3([4.0, 2.5, -6], addV(wk.pos, [0, 1.1, 0]), smooth((t - (g - 0.9)) / 0.9)) : lerp3(addV(wk.pos, [0, 1.1, 0]), [2.0, 4.6, -5.6], pull);
      const man: V3 = t < g ? wk.pos : addV(tipT, [0, -1.1 + 0.2 * smooth((t - g) / 0.4), 0]);
      C(api, "suit", SUIT, { t, pose: t < g ? "walk" : "cower", poseOpts: { phase: wk.phase }, position: man, yaw: t < g ? wk.yaw : wk.yaw + 2.4 * pull, expr: t < g - 0.4 ? "neutral" : "scared" });
      api.giant({ t, pos: GIANT, size: 13, opacity: 0.84, glow: 0.8, mood: "greed", lookAt: addV(man, [0, 1, 0]), tips: [tipT, null, null, null, null, null] });
      break;
    }
    case 23: { // close-up: the monster roars at the sky, twisted with greed
      api.giant({ t, pos: GIANT, size: 13, opacity: 0.86, glow: 0.8, mood: t > W.roar23 + 0.3 ? "roar" : "greed", lookAt: [1, 30, -2], shake: 1 });
      break;
    }
    case 24: { // the phone call on the roof; then Leo and Rose run down the street
      {
        const r = C(api, "narr", NARR, { t, pose: "reach", poseOpts: { side: "R", at: [-0.17, 0.8, 0.1] }, position: [RIDGE[0] + 0.3, RIDGE[1] - 0.08, 1.0], yaw: Math.PI / 2 + 0.5, expr: "scared", lookAt: [1, 8, -8] });
        const h = handW(r, "R");
        api.prop({ kind: "phone", pos: [h.x, h.y + 0.05, h.z], rot: [0, Math.PI / 2 + 0.5 + 1.3, 0.2], scale: [0.07, 0.14, 1] });
        api.giant({ t, pos: GIANT, size: 13, opacity: 0.86, glow: 0.8, mood: "greed" });
      }
      break;
    }
    case 25: { // Leo turns into his purple blob and attacks; Rose turns into her red blob beside him
      const giantTips: (V3 | null)[] = [null, null, null, null, null, null];
      const tr = (name: string, spec: CharSpec, tt: number, start: V3, col: string, side: number) => {
        const u = smooth((t - tt) / 0.5), lp = clamp01((t - tt - 0.5) / 1.4);
        const runZ = -4.2 * Math.min(1, (t - s0) / 1.3), d = resolveDims(spec);
        if (u < 0.6) C(api, name, spec, { t, pose: "run", poseOpts: { phase: -runZ / (strideOf(d, "run") * 1.6) + side * 0.25 }, position: addV(start, [0, 0, runZ]), yaw: Math.PI, expr: "angry", scale: 1.6 * (1 - 0.4 * u) });
        const pos0 = addV(start, [0, 0, -4.2]);
        const arc: V3 = [pos0[0] + (GIANT[0] + side * 2.2 - pos0[0]) * lp, Math.sin(lp * Math.PI) * 3.2 + lp * 2.0, pos0[2] + (GIANT[2] + 5.2 - pos0[2]) * lp];
        if (u > 0) api.blob(name + "B", col, { t, pos: arc, r: 0.3 + 1.0 * u, mood: "angry", glow: 0.6, lookAt: [1, 8, -8], yaw: Math.PI * 0 + side * 0.2, arms: lp > 0.3 ? [addV(arc, [-0.9, 2.2, -1]), addV(arc, [0.9, 2.2, -1])] : null });
        glowAt(api, addV(start, [0, 1, -2]), 3 * u * (1 - lp), col, 2, u * (1 - lp));
      };
      tr("leo", LEO, W.attack25 + 0.9, [0.2, 0, 8.2], COLORS.purple, -1);
      tr("rose", ROSE, W.rose25, [2.0, 0, 8.6], COLORS.red, 1);
      api.giant({ t, pos: GIANT, size: 13, opacity: 0.86, glow: 0.8, mood: "greed", tips: giantTips, lookAt: [1, 2, 4] });
      break;
    }
    case 26: { // the giant catches both with its tendrils and swallows them; the boy watches, mouth open
      const u = smooth((t - s0 - 0.2) / 1.2), sw = smooth((t - W.gulp26 + 0.3) / 0.9);
      const pL: V3 = lerp3(lerp3([-1.6, 4.4, -1.8], [-1.2, 3.6, -1.0], u), [0.2, 4.2, -6.5], sw), pR: V3 = lerp3(lerp3([3.6, 4.4, -1.8], [3.0, 3.8, -1.2], u), [2.0, 5.2, -6.8], sw);
      api.blob("leoB", COLORS.purple, { t, pos: pL, r: 1.3 * (1 - 0.6 * sw), mood: "scared", glow: 0.6, lookAt: [1, 6, -8] });
      api.blob("roseB", COLORS.red, { t, pos: pR, r: 1.3 * (1 - 0.6 * sw), mood: "scared", glow: 0.6, lookAt: [1, 6, -8] });
      api.giant({ t, pos: GIANT, size: 13, opacity: 0.84, glow: 0.8, mood: "greed", lookAt: [-2.6, 1.5, 8], tips: [addV(pL, [0, 1.1, 0.4]), addV(pR, [0, 1.1, 0.4]), null, null, null, null] });
      C(api, "narr", NARR, { t, pose: "idle", position: [-3.0, 0, 8.2], yaw: 2.5, expr: "shout", lookAt: [1, 7, -8] });
      inside(api, t, ["suit"]);
      break;
    }
    case 27: { // inside the giant's translucent body: dad's face
      api.giant({ t, pos: GIANT, size: 13, opacity: 0.22, glow: 0.3, mood: "greed", lookAt: [0, 3, 8] });
      inside(api, t, ["dad", "suit", "leo", "rose"]);
      break;
    }
    case 28: { // the boy runs straight at Ash; Nox shoots out of his sleeve and lands on Ash's arm
      const n = narrRun(t), np: V3 = [n[0], 0, Math.max(-0.2, n[2])], d = resolveDims(NARR);
      const stopped = n[2] <= -0.2;
      const r = C(api, "narr", NARR, { t, pose: stopped ? "cower" : "run", poseOpts: { phase: (7 - np[2]) / (strideOf(d, "run") * 1.6) }, position: np, yaw: Math.PI, expr: stopped ? "scared" : "angry" });
      const tip: V3 = t < W.nox28 ? lerp3([3.5, 3.0, -4], [0.0, 1.25, -2.6], smooth((t - s0) / 1.6)) : [0.0 + 0.05 * Math.sin(t * 6), 1.25, -2.6];
      api.giant({ t, pos: GIANT, size: 13, opacity: 0.84, glow: 0.8, mood: "greed", lookAt: addV(np, [0, 1, 0]), tips: [tip, null, null, null, null, null] });
      const sleeve = arr(handW(r, "R")), fly = clamp01((t - W.jump28) / Math.max(0.3, W.land28 - W.jump28));
      if (t > W.jump28 - 0.05) {
        const pz = lerp3(sleeve, addV(tip, [0, 0.08, 0]), smooth(fly)); pz[1] += Math.sin(fly * Math.PI) * 0.8;
        api.blob("nox", COLORS.nox, { t, pos: pz, r: 0.13, mood: fly < 1 ? "angry" : "proud", glow: 0.2 + 0.6 * fly, eyes: 1.2, lookAt: addV(tip, [0, 0, 3]), stretch: fly < 1 ? [0.8, 1.3, 0.8] : [1, 1, 1] });
        if (fly >= 1) glowAt(api, addV(tip, [0, 0.1, 0]), 0.8, "#a070ff", 1.5, 0.8);
      }
      break;
    }
    case 29: { // Ash is terrified; black spreads over the rainbow; he shakes; everybody falls out onto the street
      const tip0: V3 = [0.0, 1.25, -2.6], sh = t > W.shake29 ? 1 : 0;
      const tip: V3 = sh ? [tip0[0] + 1.6 * Math.sin(t * 13), tip0[1] + 1.2 + 0.9 * Math.sin(t * 17), tip0[2] - 0.6 + 0.8 * Math.cos(t * 11)] : tip0;
      const blk = clamp01((t - W.blacken29 + 0.5) / 5.5), out = W.out29;
      api.giant({ t, pos: GIANT, size: 13 - (t > out ? 1.5 * smooth((t - out) / 2) : 0), opacity: 0.86, glow: 0.8, mood: "scared", shake: sh * 0.6 + (t > out ? 0.8 : 0), tips: [tip, null, null, null, null, null], black: { o: tip0, r: 1.5 + 17 * blk * blk, k: 1 }, lookAt: tip });
      api.blob("nox", COLORS.nox, { t, pos: addV(tip, [0, 0.08, 0]), r: 0.13, mood: "proud", glow: 0.9, eyes: 1.2, lookAt: cam });
      if (t < out) inside(api, t, ["dad", "leo", "rose", "suit"]);
      else {
        const ff = (k: number) => clamp01((t - out - 0.15 * k) / 0.9);
        const fall = (key: string, spec: CharSpec, from: V3, to: V3, k: number, yaw: number) => { const u = ff(k); const p = lerp3(from, to, u); p[1] += Math.sin(u * Math.PI) * 1.2 * (1 - u); C(api, key, spec, { t, pose: u < 1 ? "cower" : "lie", position: p, yaw, expr: u < 1 ? "scared" : "sleeping", blink: u < 1 ? "auto" : 1 }); };
        fall("rose", ROSE, [2.0, 5.0, -5.8], [1.3, 0.05, -1.6], 0, 0.6); fall("leo", LEO, [0.2, 4.4, -5.6], [-0.3, 0.05, -1.9], 1, -0.4); fall("dad", DAD, [1.0, 3.6, -5.4], [0.5, 0.05, -2.8], 2, 0.2);
        if (t > out + 1.2) C(api, "suit", SUIT, { t, pose: "sit", poseOpts: { seatH: 0.05 }, position: [3.4, 0, -3.4], yaw: -0.4, expr: "worried" });
      }
      break;
    }
    case 30: { // Ash is a normal boy again; the boy hugs his dad; Nox glows proudly, colours flowing into him
      const u = t - s0, shrink = smooth(u / 1.6);
      if (shrink < 1) api.giant({ t, pos: GIANT, size: Math.max(0.5, 11.5 * (1 - shrink)), opacity: 0.86 * (1 - shrink * 0.5), glow: 0.5, mood: "none", grey: 1 });
      if (shrink > 0.6) C(api, "ash", ASH, { t, pose: "sit", poseOpts: { seatH: 0.06 }, position: [1.9, 0, -4.0], yaw: -0.5, expr: "sad", lookAt: [0, 1, -1.5] });
      const dadP: V3 = [-0.1, 0, -2.0], boyP: V3 = [-0.15, 0, -1.25];
      C(api, "dad", DAD, { t, pose: "kneel", position: dadP, yaw: 0, expr: "happy", lookAt: addV(boyP, [0, 1.3, 0]) });
      const r = C(api, "narr", NARR, { t, pose: "reach", poseOpts: { side: "R", at: [-0.2, 0.5, 0.3] }, position: boyP, yaw: Math.PI, expr: "happy", blink: 1 });
      C(api, "leo", LEO, { t, pose: "idle", position: [1.25, 0, -1.4], yaw: -0.9, expr: "happy", lookAt: addV(boyP, [0, 1.2, 0]) });
      C(api, "rose", ROSE, { t, pose: "idle", position: [1.0, 0, -0.5], yaw: -1.4, expr: "happy", lookAt: addV(boyP, [0, 1.2, 0]) });
      const sh = riderPos(r, "L", 0.13), np = arr(sh), flow = smooth((t - W.understood30) / 2);
      api.blob("nox", COLORS.nox, { t, pos: np, r: 0.13, mood: "proud", glow: 0.6 + 1.4 * flow, eyes: 1.2, lookAt: cam });
      glowAt(api, addV(np, [0, 0.12, 0]), 0.6 + 0.6 * flow, "#c8a0ff", 1.4, 0.6 + 0.4 * flow);
      const cols = [COLORS.red, COLORS.green, COLORS.yellow, COLORS.purple, COLORS.blue, COLORS.orange];
      for (let i = 0; i < 90; i++) {
        const life = 1.6, ph = ((t * 0.9 + hh(i) * life) % life) / life, a = hh(i, 2) * 6.28 + ph * 2.5, rr = (1 - ph) * (1.2 + 1.2 * hh(i, 3));
        const cc = hex3(cols[i % 6], 5);
        api.pts.push({ x: np[0] + Math.cos(a) * rr, y: np[1] + 0.12 + (1 - ph) * (hh(i, 4) - 0.3) * 1.6, z: np[2] + Math.sin(a) * rr, s: 0.05 * (0.6 + hh(i, 5)), r: cc[0], g: cc[1], b: cc[2], a: (0.25 + 0.75 * Math.max(flow, 0.25)) * Math.sin(ph * Math.PI) });
      }
      break;
    }
  }
}
let shoulderW0: V3 = [0, 1.4, 0];
const GIANT7: V3 = [0, 0, -34];
/** people trapped inside the giant's body (scenes 26, 27, 29) */
function inside(api: Api, t: number, who: string[]) {
  const map: Record<string, [CharSpec, V3, number, Expression, PoseName]> = {
    dad: [DAD, [1.0, 3.35, -4.2], 0.05, "scared", "cower"], suit: [SUIT, [2.8, 4.2, -6.0], -0.5, "scared", "cower"],
    leo: [LEO, [-0.9, 5.4, -6.0], 0.4, "scared", "cower"], rose: [ROSE, [2.4, 6.2, -6.4], -0.3, "scared", "cower"],
  };
  for (const k of who) { const [spec, p, yaw, e, pose] = map[k]; const b = 0.12 * Math.sin(t * 1.3 + p[0]); C(api, k, spec, { t, pose, position: [p[0], p[1] + b, p[2]], yaw, expr: e, headTurn: [-0.25, 0, 0] }); }
}
export { BWIN };
