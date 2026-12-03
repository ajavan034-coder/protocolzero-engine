// BEAR cast + staging. stage(id, t, api) poses everything for shot `id` at time t through the world's api
// (true 3D chars3d rigs + simple props). Pure in id + t. All designs original; family-safe.
import * as THREE from "three";
import type { CharSpec, CharState, Char3DRig, Expression, Pose, Limb } from "../../chars3d";
import { strideOf, resolveDims, poseAt, toonMat } from "../../chars3d";
import { hullMats, addHull } from "../../chars3d/mat";
import type { Glow, Pt } from "./fx3d";
import { hh } from "./fx3d";
import { NOINK } from "./ink";
import {
  W, SHOTS, SW, P, smooth, clamp01, st, en, lerp3, suit1Z, billAt, drop3, umb3, burgerAt, burgerU, rel10, go10, bear10, run11, bear12,
  stairAt, bearS13, ethanS13, BENCH, bear19, bear20, FREE19, LAND20, PILLOW, type V3,
} from "./story";

// ---------------- the cast ----------------
export const ETHAN: CharSpec = {
  name: "ethan", skin: "#f0c8a4", build: "teen", height: 1.04,
  hair: { style: "spiky", color: "#7a4a26" },
  top: { kind: "jacket", color: "#1e1e24", accent: "#f2f0ea", sleeveColor: "#f2f0ea" }, bottom: { kind: "pants", color: "#3a4a6a" }, shoes: "#e8e4dc",
  face: { blush: null, eyeColor: "#3a2414", freckles: true },
};
export const SUIT: CharSpec = {
  name: "suit", skin: "#e8bc98", build: "adult", body: { w: 1.02 },
  hair: { style: "short", color: "#3a2a20" },
  top: { kind: "suit", color: "#7a7e86", accent: "#8a2a3a" }, bottom: { kind: "pants", color: "#6e727a" }, shoes: "#1e1a18",
  face: { blush: null },
};
export const OLDMAN: CharSpec = {
  name: "oldman", skin: "#d8a888", build: "adult", height: 0.96,
  hair: { style: "short", color: "#b8b4b0" },
  top: { kind: "jacket", color: "#7a5636", accent: "#5a3e26", pattern: { kind: "dots", color: "#5e4028", size: 1.6 } }, bottom: { kind: "pants", color: "#5a4632" }, shoes: "#3a2a20",
  face: { beard: "#c8c4c0", moustache: "#c8c4c0", brow: "#c0bcb8", blush: null }, acc: { scarf: "#6a5a3a", hat: { kind: "beanie", color: "#5a4a3a" } },
};
export const TEEN4: CharSpec = {
  name: "teen4", skin: "#e8b890", build: "teen",
  hair: { style: "spiky", color: "#16120e" },
  top: { kind: "hoodie", color: "#4a5a6e", accent: "#3a4858" }, bottom: { kind: "pants", color: "#2e3646" }, shoes: "#d84a3a",
  face: { blush: null },
};
export const HUNGRY: CharSpec = {
  name: "hungry", skin: "#d8a078", build: "kid", height: 0.92,
  hair: { style: "short", color: "#2a1a12" },
  top: { kind: "tshirt", color: "#b8a888", accent: "#8a7a60" }, bottom: { kind: "shorts", color: "#6a5a4a" }, shoes: "#5a4a3a",
  face: { blush: null },
};
export const MATE: CharSpec = {
  name: "mate", skin: "#c88a60", build: "teen", height: 0.98,
  hair: { style: "buzz", color: "#1a1410" },
  top: { kind: "sweater", color: "#3a8a5a", accent: "#2a6a44" }, bottom: { kind: "pants", color: "#40485a" }, shoes: "#2a2a30",
  face: { blush: null }, acc: { glasses: { color: "#2a2a30", round: true } },
};
export const WOMAN: CharSpec = {
  name: "woman", skin: "#f0c8a8", build: "adult", body: { w: 0.94 },
  hair: { style: "bob", color: "#6a4028" },
  top: { kind: "sweater", color: "#9a7a8e", accent: "#7a5a6e" }, bottom: { kind: "pants", color: "#4a4450" }, shoes: "#5a3a2a",
  face: { lashes: true, blush: null, eyeSize: 0.92 },
};
export const WOMAN_T: CharSpec = { ...WOMAN, name: "womanT", face: { ...WOMAN.face, tears: 0.75 } };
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
const STUDENT = (n: number): CharSpec => ({
  name: "st" + n, skin: ["#f0c8a4", "#c88a60", "#f6d8bc", "#d8a078"][n % 4], build: "teen", height: 0.98,
  hair: { style: (["short", "ponytail", "bob", "curly"] as const)[n % 4], color: ["#3a2a1e", "#1e1410", "#8a5a30", "#2a1a12"][n % 4] },
  top: { kind: "sweater", color: ["#2e4a7a", "#7a3a4a", "#5a7a3a", "#8a6a3a"][n % 4] }, bottom: { kind: "pants", color: "#4a4a52" }, shoes: "#2a2420", face: { lashes: n % 2 === 1 },
});

export const SCALE: Record<string, number> = { teen: 1.6, adult: 1.62, stout: 1.62, tallThin: 1.5, kid: 1.5 };
const scaleOf = (s: CharSpec) => SCALE[s.build ?? "kid"] ?? 1.6;

// ---------------- the api the world gives the stage ----------------
export type PropKind = "bill" | "umbC" | "umbO" | "burger" | "pencil" | "pcase" | "bear";
export type PropCmd = { kind: PropKind; pos: V3; rot?: V3; scale?: V3 };
export type Api = {
  char: (key: string, spec: CharSpec, st: CharState) => Char3DRig;
  rig: (key: string, spec: CharSpec) => Char3DRig;
  prop: (p: PropCmd) => THREE.Object3D;
  focus: (v: THREE.Vector3) => void;
  glows: Glow[]; pts: Pt[];
  flags: { door?: number; rain?: boolean };
};

// ---------------- rig helpers ----------------
type RigPriv = { hands: Record<"L" | "R", { g: THREE.Group }> };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const handW = (r: Char3DRig, sd: "L" | "R") => (r as unknown as RigPriv).hands[sd].g.getWorldPosition(V());
const arr = (v: THREE.Vector3): V3 => [v.x, v.y, v.z];
const yawTo = (from: V3, to: V3) => Math.atan2(to[0] - from[0], to[2] - from[2]);
const addV = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const fk = (fwd: number, out: number, bend: number, twist = 0, hand?: "relaxed" | "fist" | "open" | "point"): Limb => ({ swing: [fwd, twist, out], bend, hand });
const custom = (spec: CharSpec, base: "idle" | "stand" | "sit" | "walk" | "run", t: number, mod: (p: Pose) => void, opts: Record<string, unknown> = {}): Pose => {
  const p = poseAt(base, t, resolveDims(spec), opts); mod(p); return p;
};
const walker = (spec: CharSpec, from: V3, to: V3, speed: number, t: number, t0: number, gait: "walk" | "run" = "walk") => {
  const d = resolveDims(spec), S = scaleOf(spec), L = Math.hypot(to[0] - from[0], to[2] - from[2]);
  const dist = Math.min(L, Math.max(0, (t - t0) * speed)), u = L > 0 ? dist / L : 0;
  // path: the same walk sampled in t, so chars3d marches it and slides it along walls (pure in t)
  const path = { t0, at: (tt: number) => { const dd = Math.min(L, Math.max(0, (tt - t0) * speed)); return lerp3(from, to, L > 0 ? dd / L : 0); } };
  return { pos: lerp3(from, to, u), yaw: yawTo(from, to), phase: dist / (strideOf(d, gait) * S), done: dist >= L, path };
};
const C = (api: Api, key: string, spec: CharSpec, s: CharState) => api.char(key, spec, { scale: scaleOf(spec), ...s });
const headOf = (r: Char3DRig) => r.headWorld();
/** two-handed hold: IK both hands onto the sides of a world point (yaw = the holder's facing) */
const holdPose = (spec: CharSpec, base: "idle" | "stand" | "walk" | "run" | "sit", t: number, r: Char3DRig, at: THREE.Vector3, yaw: number, half: number, opts: Record<string, unknown> = {}, extra?: (p: Pose) => void) => {
  const sx = Math.cos(yaw), sz = -Math.sin(yaw); // the holder's left (+x body) in world
  const tL = r.toBody(V(at.x + sx * half, at.y, at.z + sz * half)), tR = r.toBody(V(at.x - sx * half, at.y, at.z - sz * half));
  return custom(spec, base, t, (p) => { p.armL = { target: tL, pole: [1, -1, -0.5], hand: "open" }; p.armR = { target: tR, pole: [-1, -1, -0.5], hand: "open" }; extra?.(p); }, opts);
};
/** arms crossed over the chest (targets from the rig's neck in world space; apply the rig once first) */
const crossed = (spec: CharSpec, t: number, r: Char3DRig, yaw: number, extra?: (p: Pose) => void): Pose => {
  const n = r.neck.getWorldPosition(V()), S = scaleOf(spec), fx = Math.sin(yaw), fz = Math.cos(yaw), lx = Math.cos(yaw), lz = -Math.sin(yaw);
  const pt = (side: number, down: number, fwd: number) => V(n.x + lx * side * S + fx * fwd * S, n.y - down * S, n.z + lz * side * S + fz * fwd * S);
  const tL = r.toBody(pt(-0.06, 0.2, 0.16)), tR = r.toBody(pt(0.07, 0.15, 0.19));
  return custom(spec, "idle", t, (p) => {
    p.armL = { target: tL, pole: [1, -0.4, 0.6], hand: "fist" };
    p.armR = { target: tR, pole: [-1, -0.4, 0.6], hand: "fist" };
    extra?.(p);
  });
};

// ---------------- extras built onto rigs (goggles, crossbody bag, hair bun) ----------------
const HULL = hullMats(1, 0.3);
const extraMesh = (parent: THREE.Object3D, geo: THREE.BufferGeometry, col: string, pos: V3, rot: V3 = [0, 0, 0], hull = true) => {
  const m = new THREE.Mesh(geo, toonMat(col)); m.position.set(...pos); m.rotation.set(...rot); m.castShadow = true;
  if (hull) addHull(m, HULL, false);
  m.traverse((o) => o.layers.set(NOINK)); parent.add(m); return m;
};
const dressEthan = (r: Char3DRig) => {
  const u = r.group.userData as { dressed?: boolean }; if (u.dressed) return; u.dressed = true;
  const d = r.dims;
  // goggles pushed up on the head: a strap ring round the crown + two round lenses on the front of the hair
  const yb = d.hh * 0.84, rw = d.hw * 0.5 * 0.86, rd = d.hd * 0.5 * 0.86;
  const strap = extraMesh(r.head, new THREE.TorusGeometry(1, 0.075, 8, 40), "#2a2a30", [0, yb, -d.hd * 0.02], [Math.PI / 2 + 0.38, 0, 0]);
  strap.scale.set(rw, rd, rw * 0.7);
  for (const s of [-1, 1]) {
    const lens = extraMesh(r.head, new THREE.CylinderGeometry(d.hw * 0.115, d.hw * 0.115, d.hw * 0.07, 20), "#d8a030", [s * d.hw * 0.16, d.hh * 0.86, d.hd * 0.38], [Math.PI / 2 - 0.75, 0, 0]);
    extraMesh(lens, new THREE.CylinderGeometry(d.hw * 0.08, d.hw * 0.08, 0.002, 20), "#7ac0e8", [0, d.hw * 0.037, 0], [0, 0, 0], false);
  }
  // the crossbody bag: a strap from the left shoulder to the right hip, the bag on the right hip
  const zf = d.torsoD * 0.53;
  extraMesh(r.spine, new THREE.BoxGeometry(d.limbR * 1.1, d.torsoH * 1.05, d.limbR * 0.5), "#8a6a3a", [0, d.torsoH * 0.5, zf], [0, 0, 0.78]);
  extraMesh(r.spine, new THREE.BoxGeometry(d.torsoW * 0.42, d.torsoH * 0.3, d.torsoD * 0.22), "#a87a40", [-d.torsoW * 0.42, d.torsoH * 0.12, zf * 0.75], [0, -0.5, 0]);
};
const dressWoman = (r: Char3DRig) => {
  const u = r.group.userData as { dressed?: boolean }; if (u.dressed) return; u.dressed = true;
  const d = r.dims;
  extraMesh(r.head, new THREE.SphereGeometry(d.hw * 0.19, 16, 12), "#6a4028", [0, d.hh * 0.88, -d.hd * 0.36]);
};
const ethan = (api: Api, s: CharState) => { const r = api.rig("ethan", ETHAN); dressEthan(r); return C(api, "ethan", ETHAN, s); };
const woman = (api: Api, s: CharState) => { const r = api.rig("woman", WOMAN); dressWoman(r); return C(api, "woman", WOMAN, s); };

/** street pedestrians (background) walking along a sidewalk */
const walkers = (api: Api, key: string, t: number, x: number, z0: number, z1: number, n: number, seed: number) => {
  for (let i = 0; i < n; i++) {
    const sp = EX[(i * 3 + seed) % EX.length], dir = (i + seed) % 2 ? 1 : -1, xx = x + (hh(i, seed) - 0.5) * 0.8;
    const a: V3 = [xx, SW, dir > 0 ? z0 : z1], b: V3 = [xx, SW, dir > 0 ? z1 : z0];
    const wk = walker(sp, a, b, 1.0 + 0.3 * hh(i, seed + 1), t, -3 - i * (z1 - z0) / (n * 1.1));
    C(api, `${key}${i}`, sp, { t, pose: "walk", poseOpts: { phase: wk.phase }, position: wk.pos, path: wk.path, yaw: wk.yaw, expr: "neutral" });
  }
};
const bearProp = (api: Api, pos: V3, rot: V3 = [0, 0, 0], s = 0.34) => api.prop({ kind: "bear", pos, rot, scale: [s, s, s] });

// ---------------- staging per shot ----------------
export function stage(id: number, t: number, api: Api, camPos: THREE.Vector3) {
  const sc = SHOTS[id - 1], s0 = st(id), u0 = t - s0;
  const cam = arr(camPos);
  switch (id) {
    case 1: { // the man in the grey suit walks; the bill slips from his hand and flies on its own
      const z = suit1Z(t), d = resolveDims(SUIT), ph = (z - P.suit1[2]) / (strideOf(d, "walk") * scaleOf(SUIT));
      const slip = u0 > 1.9;
      const r = C(api, "suit", SUIT, { t, pose: custom(SUIT, "walk", t, (p) => { if (!slip) p.armR = fk(0.55, 0.12, 0.9, 0, "relaxed"); }, { phase: ph }), position: [P.suit1[0], SW, z], yaw: 0, expr: "neutral", lookAt: [P.suit1[0] + 0.5, 1.6, z + 8] });
      const b = slip ? billAt(t) : { pos: arr(handW(r, "R").add(V(-0.02, 0.06, 0.08))), rot: [0.2, 0.3, 0.2] as V3 };
      api.prop({ kind: "bill", pos: b.pos, rot: b.rot, scale: [0.24, 0.24, 0.24] });
      api.focus(headOf(r));
      walkers(api, "pw1_", t, 5.1, 20, 60, 5, 2);
      walkers(api, "pw1b_", t, -5.3, 36, 64, 2, 5);
      break;
    }
    case 2: { // the bill floats down into the old man's open hands; he looks up, surprised
      const got = smooth((u0 - 1.5) / 0.4), b = billAt(t);
      const r = C(api, "old", OLDMAN, {
        t, pose: custom(OLDMAN, "sit", t, (p) => { p.armL = fk(0.95 + 0.25 * got, 0.12, 0.75, 0, "open"); p.armR = fk(0.95 + 0.25 * got, 0.12, 0.75, 0, "open"); p.spine[0] += 0.1; }, { seatH: (0.5 - SW) / scaleOf(OLDMAN) }),
        position: P.old2, yaw: Math.PI / 2, expr: u0 < 0.5 ? "sad" : u0 < 1.9 ? "surprised" : "happy", lookAt: u0 < 1.4 ? b.pos : cam,
      });
      api.prop({ kind: "bill", pos: b.pos, rot: b.rot, scale: [0.24, 0.24, 0.24] });
      api.focus(headOf(r));
      walkers(api, "pw2_", t, 5.1, 40, 70, 3, 1);
      break;
    }
    case 3: { // the sunny palm stretch: he drops the folded umbrella; it hangs, then shoots away like an arrow
      const z = P.suit3[2] - 1.0 * (t - s0), d = resolveDims(SUIT), ph = (P.suit3[2] - z) / (strideOf(d, "walk") * scaleOf(SUIT));
      const dropped = t > drop3();
      const r = C(api, "suit", SUIT, { t, pose: custom(SUIT, "walk", t, (p) => { if (!dropped) p.armR = fk(0.3, 0.1, 0.5, 0, "fist"); }, { phase: ph }), position: [P.suit3[0], SW, z], yaw: Math.PI, expr: t > W.arrow3 ? "surprised" : "neutral", lookAt: t > W.arrow3 ? umb3(t) : null });
      const up = umb3(t);
      if (!dropped) { const h = handW(r, "R"); api.prop({ kind: "umbC", pos: [h.x, h.y - 0.1, h.z], rot: [0, 0, 0.1], scale: [1, 1, 1] }); }
      else { const go = t > W.arrow3 - 0.08; api.prop({ kind: "umbC", pos: up, rot: go ? [Math.PI / 2, Math.PI, 0] : [0.1 * Math.sin(t * 7), 0, 0.15 * Math.sin(t * 5)], scale: [1, 1, 1] }); }
      api.focus(t < W.arrow3 ? headOf(r) : V(...up));
      walkers(api, "pw3_", t, -5.2, 140, 175, 3, 4);
      break;
    }
    case 4: { // rain in the park: the soaked teen on the bench; the umbrella arrives, he opens it and smiles
      api.flags.rain = true;
      const arrive = smooth((u0 - 0.15) / 0.5), open = smooth((u0 - 0.95) / 0.3);
      const yaw = -Math.PI / 2, seat = (0.47) / scaleOf(TEEN4);
      // the umbrella flies in from -z into his right hand (his right = -z here)
      const r0 = api.rig("teen4", TEEN4);
      const handTo = V(BENCH[0] - 0.42, 1.0 + 0.55 * open, BENCH[2] - 0.22);
      const pose = arrive < 1 ? custom(TEEN4, "sit", t, (p) => { p.spine[0] += 0.22; p.head[0] += 0.25; p.armR = fk(0.5 + 0.6 * arrive, 0.2, 0.9, 0, "open"); }, { seatH: seat })
        : custom(TEEN4, "sit", t, (p) => { p.spine[0] += 0.05 * (1 - open); p.armR = { target: r0.toBody(handTo), pole: [-1, -1, 0], hand: "fist" }; }, { seatH: seat });
      const r = C(api, "teen4", TEEN4, { t, pose, position: P.teen4, yaw, expr: open > 0.5 ? "grin" : arrive > 0.6 ? "surprised" : "sad", lookAt: open > 0.5 ? addV(BENCH, [-3, 1.5, 1.5]) : arrive < 1 ? addV(BENCH, [-0.4, 1.1, -3]) : arr(handTo) });
      const h = handW(r, "R");
      if (open < 0.5) {
        const from: V3 = [BENCH[0] - 0.5, 1.3, BENCH[2] - 9], to: V3 = [h.x, h.y - 0.05, h.z];
        api.prop({ kind: "umbC", pos: lerp3(from, to, arrive), rot: arrive < 1 ? [Math.PI / 2, 0, 0] : [0, 0, 0], scale: [1, 1, 1] });
      } else api.prop({ kind: "umbO", pos: [h.x, h.y - 0.02, h.z], rot: [0, 0, 0.08], scale: [1.1 * Math.min(1, open * 1.4), 1, 1.1 * Math.min(1, open * 1.4)] });
      api.focus(headOf(r));
      break;
    }
    case 5: { // Ethan on the seaside promenade, arms crossed, grinning
      const y5 = -Math.PI / 2 + 0.25, r0 = api.rig("ethan", ETHAN); dressEthan(r0);
      C(api, "ethan", ETHAN, { t, pose: "idle", position: P.ethan5, yaw: y5 });
      const r = C(api, "ethan", ETHAN, { t, pose: crossed(ETHAN, t, r0, y5, (p) => { p.head[2] += 0.06; }), position: P.ethan5, yaw: y5, expr: "grin", lookAt: cam });
      api.focus(headOf(r));
      for (let i = 0; i < 3; i++) { const sp = EX[(i * 4 + 1) % EX.length], wk = walker(sp, [-397.5 - i * 0.6, 0, -18 + i * 3], [-397.5 - i * 0.6, 0, 30], 1.0, t, s0 - 4 - i * 3); C(api, "sea" + i, sp, { t, pose: "walk", poseOpts: { phase: wk.phase }, position: wk.pos, path: wk.path, yaw: wk.yaw, expr: "happy" }); }
      break;
    }
    case 6: { // the crowded market: Ethan drops a burger, it flies through the crowd to the hungry boy
      const u = burgerU(t), b = burgerAt(t), dropped = t > st(6) + 0.75;
      const r = ethan(api, { t, pose: custom(ETHAN, "idle", t, (p) => { p.armR = fk(dropped ? 0.6 : 0.9, 0.15, dropped ? 0.3 : 1.1, 0, dropped ? "open" : "fist"); }), position: P.ethan6, yaw: Math.PI - 0.35, expr: u > 0.1 ? "grin" : "smirk", lookAt: u > 0.05 ? b : cam });
      const hb = handW(r, "R");
      api.prop({ kind: "burger", pos: t < st(6) + 0.9 ? [hb.x, hb.y + (dropped ? -0.15 * smooth((t - st(6) - 0.75) / 0.15) : 0.05), hb.z] : b, rot: [0.2 * Math.sin(t * 6) * (1 - u), t * 3 * (1 - u), 0], scale: [0.13, 0.13, 0.13] });
      const got = u > 0.98;
      const rb = C(api, "hungry", HUNGRY, { t, pose: custom(HUNGRY, "sit", t, (p) => { p.armL = fk(0.9 + 0.3 * smooth((u - 0.7) / 0.3), 0.1, 0.9, 0, "open"); p.armR = fk(0.9 + 0.3 * smooth((u - 0.7) / 0.3), 0.1, 0.9, 0, "open"); if (u < 0.5) p.head[0] += 0.3; }, { seatH: 0.45 / scaleOf(HUNGRY) }), position: P.boy6, yaw: -Math.PI / 2, expr: got ? "happy" : u > 0.5 ? "surprised" : "sad", lookAt: u > 0.4 ? b : null });
      void rb;
      api.focus(u < 0.5 ? headOf(r) : V(...b));
      // the crowd: shoppers between Ethan and the boy, at the stalls
      const spots: V3[] = [[799.2, 0, 2.4], [801.4, 0, 1.0], [798.4, 0, -1.6], [800.6, 0, -3.2], [802.3, 0, 3.6], [797.6, 0, 4.8], [801.8, 0, -9.5], [798.8, 0, -8.0], [797.4, 0, -12], [802.6, 0, -14]];
      spots.forEach((p, i) => {
        const sp = EX[(i * 7 + 3) % EX.length], walking = i % 3 === 0;
        if (walking) { const wk = walker(sp, addV(p, [0, 0, -2]), addV(p, [0, 0, 6]), 0.9, t, s0 - 1); C(api, "mk" + i, sp, { t, pose: "walk", poseOpts: { phase: wk.phase }, position: wk.pos, path: wk.path, yaw: wk.yaw, expr: "neutral" }); }
        else C(api, "mk" + i, sp, { t: t + i, pose: "idle", position: p, yaw: p[0] > 800 ? Math.PI / 2 + 0.3 * (hh(i, 3) - 0.5) : -Math.PI / 2 + 0.3 * (hh(i, 4) - 0.5), expr: u > 0.3 && u < 0.9 ? "surprised" : "neutral", lookAt: u > 0.2 && u < 0.95 ? b : null });
      });
      break;
    }
    case 7: { // the classroom: Ethan's red pencil drops, rolls, then flies to the classmate searching his empty case
      const seat = 0.44 / scaleOf(ETHAN);
      const fallU = smooth((u0 - 0.45) / 0.35), roll = smooth((u0 - 0.85) / 0.6), fly = smooth((u0 - 1.6) / 0.55);
      const desk: V3 = [1198.6, 0.68, 0.72], floor: V3 = [1198.75, 0.035, 0.78], rolled: V3 = [1199.1, 0.035, 0.72];
      const mr0 = api.rig("mate", MATE);
      const catchAt = V(1199.2, 0.98, 0.78);
      let pp: V3, pr: V3;
      if (fly > 0) { const h = lerp3(rolled, arr(catchAt), fly); pp = [h[0], h[1] + 0.35 * Math.sin(fly * Math.PI), h[2]]; pr = [0, 0.2 + fly * 3, Math.PI / 2 - fly * 1.2]; }
      else if (roll > 0) { pp = lerp3(floor, rolled, roll); pr = [roll * 9, 0.1, Math.PI / 2]; }
      else { pp = lerp3(desk, floor, fallU * fallU); pr = [fallU * 1.5, 0.1, Math.PI / 2]; }
      api.prop({ kind: "pencil", pos: pp, rot: pr, scale: [0.16, 0.16, 0.16] });
      const r = ethan(api, { t, pose: custom(ETHAN, "sit", t, (p) => { p.armL = fk(0.95, 0.05, 0.9, 0, "relaxed"); p.armR = fk(0.85 + 0.15 * (1 - fallU), 0.25, 0.8, 0, "point"); }, { seatH: seat }), position: P.ethan7, yaw: Math.PI, expr: fly > 0.6 ? "smirk" : "neutral", lookAt: pp });
      const mateGot = fly > 0.95;
      const mpose = mateGot ? custom(MATE, "sit", t, (p) => { p.armR = { target: mr0.toBody(catchAt), pole: [-1, -1, 0], hand: "fist" }; }, { seatH: seat })
        : custom(MATE, "sit", t, (p) => { p.armL = fk(1.05, 0.0, 0.7 + 0.25 * Math.sin(t * 7), 0, "open"); p.armR = fk(1.05, 0.0, 0.7 + 0.25 * Math.sin(t * 6 + 1), 0, "open"); p.head[0] += 0.35; }, { seatH: seat });
      const rm = C(api, "mate", MATE, { t, pose: mpose, position: P.mate7, yaw: Math.PI, expr: mateGot ? "happy" : fly > 0.3 ? "surprised" : "worried", lookAt: fly > 0.2 ? pp : [1200, 0.67, 0.6] });
      api.prop({ kind: "pcase", pos: [1199.5, 0.67, 0.62], rot: [0, 0.1, 0], scale: [0.3, 0.3, 0.3] });
      api.focus(fly > 0.4 ? headOf(rm) : headOf(r));
      for (const [k, x, z] of [[2, 1202.4, -0.48], [3, 1202.4, 1.12], [4, 1197.6, 2.72], [5, 1200, 2.72]] as const) {
        C(api, "stu" + k, STUDENT(k), { t: t + k, pose: "sit", poseOpts: { seatH: seat }, position: [x, 0, z], yaw: Math.PI, expr: "neutral", lookAt: [1200, 1.7, -3.9] });
      }
      break;
    }
    case 8: { // golden light: the teddy bear on its back on the empty sidewalk before the closed shutters
      bearProp(api, P.bear8, [-Math.PI / 2 + 0.08, 0.5, 0.1], 0.36);
      api.focus(V(P.bear8[0], P.bear8[1] + 0.15, P.bear8[2]));
      break;
    }
    case 9: { // Ethan holds the bear, looks left and right: no kids anywhere
      const r0 = api.rig("ethan", ETHAN); dressEthan(r0);
      const yaw = yawTo(P.ethan9, cam) + 0.15;
      const at = V(P.ethan9[0] + Math.sin(yaw) * 0.42, 1.02, P.ethan9[2] + Math.cos(yaw) * 0.42);
      C(api, "ethan", ETHAN, { t, position: P.ethan9, yaw, pose: "idle" });
      const look = Math.sin((t - s0) * 2.4) * smooth(u0 / 0.4);
      const r = C(api, "ethan", ETHAN, { t, pose: holdPose(ETHAN, "idle", t, r0, at, yaw, 0.13), position: P.ethan9, yaw, expr: t > 24.6 ? "worried" : "neutral", headTurn: [0, 0.75 * look, 0], lookAt: null });
      bearProp(api, [at.x, at.y - 0.16, at.z], [0, yaw, 0], 0.34);
      api.focus(headOf(r));
      break;
    }
    case 10: { // he lets go: the bear hangs in the air, then shoots down the street
      const r0 = api.rig("ethan", ETHAN); dressEthan(r0);
      const yaw = -0.9, pos: V3 = [4.95, SW, 40.25], b = bear10(t), let_ = t > rel10();
      const at = V(4.55, 1.22, 40.55);
      C(api, "ethan", ETHAN, { t, position: pos, yaw, pose: "idle" });
      const open = smooth((t - rel10()) / 0.25);
      const pose = holdPose(ETHAN, "idle", t, r0, at, yaw, 0.14 + 0.1 * open, {}, (p) => { if (t > go10() + 0.4) { p.armL = fk(0.4, 0.2, 0.3, 0, "open"); p.armR = fk(0.4, 0.2, 0.3, 0, "open"); } });
      const r = C(api, "ethan", ETHAN, { t, pose, position: pos, yaw, expr: t > go10() ? "surprised" : let_ ? "neutral" : "neutral", lookAt: b });
      bearProp(api, [b[0], b[1] - 0.17, b[2]], t > go10() ? [Math.PI / 2 - 0.3, 0, 0] : [0, 0.3, 0.05 * Math.sin(t * 5)], 0.34);
      api.focus(t < go10() + 0.2 ? headOf(r) : V(...b));
      break;
    }
    case 11: { // the chase through the park (side tracking): Ethan runs, the bear flies 4 m ahead
      const z = run11(t), d = resolveDims(ETHAN), ph = (58 - z) / (strideOf(d, "run") * scaleOf(ETHAN));
      const r = ethan(api, { t, pose: "run", poseOpts: { phase: ph }, position: [400.3, 0, z], yaw: Math.PI, expr: "shout", lookAt: [400.3, 1.4, z - 2.3] });
      bearProp(api, [400.2, 1.25 + 0.12 * Math.sin(t * 9), z - 2.3], [Math.PI / 2 - 0.25, Math.PI, 0], 0.34);
      api.focus(headOf(r));
      for (let i = 0; i < 3; i++) { const p: V3 = [[397.0, 0, -14], [403.2, 0, -0.4], [396.8, 0, 26]][i] as V3; C(api, "pk" + i, EX[(i * 3 + 2) % EX.length], { t: t + i, pose: i === 1 ? "sit" : "idle", poseOpts: i === 1 ? { seatH: 0.47 / 1.62 } : undefined, position: p, yaw: i === 1 ? -Math.PI / 2 : Math.PI / 2, expr: "surprised", lookAt: [400, 1.3, z] }); }
      break;
    }
    case 12: { // the bear zooms into the apartment building's entrance
      const b = bear12(t);
      bearProp(api, b, [Math.PI / 2 - 0.2, Math.PI + 0.15, 0], 0.34);
      api.focus(V(b[0], b[1] + 2, b[2]));
      break;
    }
    case 13: case 14: { // the stairwell: the bear floats up three flights, Ethan running behind; it stops at the grey door
      const bs = bearS13(t), es = ethanS13(t), bp = stairAt(bs), ep = stairAt(es);
      const flyY = 1.25 + 0.1 * Math.sin(t * 8);
      bearProp(api, [bp.pos[0], bp.pos[1] + flyY, bp.pos[2]], bs < 21 ? [Math.PI / 2 - 0.35, bp.yaw, 0] : [0, Math.PI, 0], 0.34);
      const d = resolveDims(ETHAN), ph = es / (strideOf(d, "run") * scaleOf(ETHAN)) * 0.8;
      const moving = es < 20.7;
      const r = ethan(api, { t, pose: moving ? "run" : "idle", poseOpts: moving ? { phase: ph, intensity: 0.85 } : undefined, position: ep.pos, yaw: moving ? ep.yaw : Math.PI, expr: moving ? "worried" : "surprised", lookAt: [bp.pos[0], bp.pos[1] + flyY, bp.pos[2]] });
      api.focus(headOf(r));
      break;
    }
    case 15: { // Ethan knocks; the door opens; the woman in the warm doorway; he holds up the bear and asks
      const r0 = api.rig("ethan", ETHAN); dressEthan(r0);
      const knock = t < W.woman14 - 0.1, doorU = smooth((t - (W.woman14 - 0.05)) / 0.6);
      api.flags.door = doorU;
      const yaw = Math.PI;
      C(api, "ethan", ETHAN, { t, position: P.ethan14, yaw, pose: "idle" });
      const lift = smooth((t - (W.ask14 - 0.3)) / 0.5);
      const at = V(P.ethan14[0] + 0.05, 1.0 + 0.3 * lift + 9, P.ethan14[2] - 0.4 - 0.15 * lift);
      const pose = knock
        ? custom(ETHAN, "idle", t, (p) => { const k = Math.max(0, Math.sin((t - W.knock14) * 18)); p.armR = { target: r0.toBody(V(P.ethan14[0] - 0.12, 10.15, -6.3 + 0.05 * (1 - k))), pole: [-1, -1, 0], hand: "fist" }; p.armL = fk(0.5, 0.15, 0.9, 0, "relaxed"); })
        : holdPose(ETHAN, "idle", t, r0, at, yaw, 0.13);
      C(api, "ethan", ETHAN, { t, pose, position: P.ethan14, yaw, expr: t > W.ask14 ? "worried" : "neutral", lookAt: doorU > 0.5 ? addV(P.woman14, [0, 1.75, 0]) : [1601.4, 10.3, -6.4] });
      if (knock) { const h = handW(r0, "L"); bearProp(api, [h.x, h.y - 0.2, h.z + 0.05], [0, Math.PI * 0.8, 0], 0.32); }
      else bearProp(api, [at.x, at.y - 0.16, at.z], [0, 0, 0], 0.34);
      const rw = woman(api, { t, pose: custom(WOMAN, "idle", t, (p) => { p.armL = fk(0.5, 0.25, 1.1, 0, "open"); }), position: P.woman14, yaw: 0, expr: t > W.ask14 + 0.6 ? "surprised" : "sad", lookAt: t > W.ask14 ? [at.x, at.y, at.z] : addV(P.ethan14, [0, 1.5, 0]), visible: doorU > 0.05 });
      api.focus(doorU > 0.3 ? headOf(rw) : headOf(r0));
      break;
    }
    case 16: case 17: case 18: { // her close-up / the posters / the bear tugs toward the door (into the apartment)
      const r0 = api.rig("ethan", ETHAN); dressEthan(r0);
      api.flags.door = 1;
      const yaw = Math.PI;
      C(api, "ethan", ETHAN, { t, position: P.ethan14, yaw, pose: "idle" });
      const tug = id === 18 ? Math.max(0, Math.sin((t - st(18)) * 5.2)) * smooth((t - st(18) - 0.15) / 0.3) : 0;
      const at = V(P.ethan14[0] + 0.05, 10.3, P.ethan14[2] - 0.55 - 0.1 * tug);
      const pose = holdPose(ETHAN, "idle", t, r0, at, yaw, 0.13, {}, (p) => { p.spine[0] += 0.08 * tug; });
      const re = C(api, "ethan", ETHAN, { t, pose, position: id === 18 ? addV(P.ethan14, [0, 0, -0.04 * tug]) : P.ethan14, yaw, expr: id === 18 ? "scared" : id === 17 ? "worried" : "sad", lookAt: id === 17 ? [1601.0, 10.3, -11.5] : id === 18 ? [at.x, at.y, at.z] : addV(P.woman14, [0, 1.75, 0]) });
      bearProp(api, [at.x, at.y - 0.16, at.z], id === 18 ? [-0.35 * tug, 0.15 * Math.sin(t * 13), 0.1 * Math.sin(t * 11)] : [0, 0, 0], 0.34);
      const wpos: V3 = id === 17 ? lerp3(P.woman14, [1601.95, 9, -7.2], smooth((t - st(17)) / 1.2)) : P.woman14;
      const tearsOn = id !== 16 || t > W.daughter15 + 0.2;
      const key = tearsOn ? "womanT" : "woman", spec = tearsOn ? WOMAN_T : WOMAN;
      const rw0 = api.rig(key, spec); dressWoman(rw0);
      const rw = C(api, key, spec, {
        t, pose: custom(spec, "idle", t, (p) => { p.armL = fk(id === 16 && t > W.daughter15 ? 1.3 : 0.5, 0.25, id === 16 && t > W.daughter15 ? 2.0 : 1.1, 0, "open"); }),
        position: wpos, yaw: id === 17 ? -0.6 : 0, expr: id === 16 ? (t < W.daughter15 ? "surprised" : "sad") : "sad", lookAt: id === 16 ? [at.x, at.y - 0.1, at.z] : addV(P.ethan14, [0, 1.5, 0]),
      });
      api.focus(id === 16 ? headOf(rw) : id === 17 ? V(1601.2, 10.3, -9.5) : headOf(re));
      break;
    }
    case 19: { // (silent) it tugs free of Ethan's hands, floats past the woman and away down the poster hallway
      const r0 = api.rig("ethan", ETHAN); dressEthan(r0);
      api.flags.door = 1;
      const yaw = Math.PI, b = bear19(t), freed = u0 > FREE19;
      const tug = freed ? 0 : Math.abs(Math.sin(u0 * 10));
      C(api, "ethan", ETHAN, { t, position: addV(P.ethan14, [0, 0, -0.04 * tug]), yaw, pose: "idle" });
      const at = V(P.ethan14[0] + 0.05, 10.3, P.ethan14[2] - 0.55 - 0.1 * tug);
      const open = smooth((u0 - FREE19) / 0.3);
      const pose = freed
        ? custom(ETHAN, "idle", t, (p) => { p.armL = fk(0.9 - 0.4 * open, 0.2, 0.6 - 0.3 * open, 0, "open"); p.armR = fk(0.9 - 0.4 * open, 0.2, 0.6 - 0.3 * open, 0, "open"); })
        : holdPose(ETHAN, "idle", t, r0, at, yaw, 0.13, {}, (p) => { p.spine[0] += 0.08 * tug; });
      const step = smooth((u0 - 1.1) / 0.8); // he takes a step in after it
      C(api, "ethan", ETHAN, { t, pose, position: addV(P.ethan14, [0, 0, -0.04 * tug - 0.35 * step]), yaw, expr: freed ? "surprised" : "scared", lookAt: b.pos });
      bearProp(api, b.pos, freed ? [(Math.PI / 2 - 0.35) * b.fly, Math.PI, 0.08 * Math.sin(t * 6)] : [-0.3 * tug, 0.15 * Math.sin(t * 13), 0.1 * Math.sin(t * 11)], 0.34);
      // the woman: the bear sails over her shoulder; she turns after it and steps aside to the right
      const turn = smooth((u0 - 0.55) / 0.65);
      const rw0 = api.rig("womanT", WOMAN_T); dressWoman(rw0);
      C(api, "womanT", WOMAN_T, { t, pose: custom(WOMAN_T, "idle", t, (p) => { p.armL = fk(1.3 * turn + 0.5 * (1 - turn), 0.25, 2.0 * turn + 1.1 * (1 - turn), 0, "open"); }),
        position: lerp3(P.woman14, [1602.3, 9, -7.55], turn), yaw: turn * (Math.PI - 0.5), expr: "surprised", lookAt: b.pos });
      api.focus(freed ? V(...b.pos) : V(at.x, at.y, at.z));
      break;
    }
    case 20: { // (silent) the little girl's bedroom: the bear floats in and settles on the empty bed's pillow; Ethan and the woman in the doorway
      const b = bear20(t), yawB = 1.88;
      bearProp(api, b.pos, [(Math.PI / 2 - 0.35) * (1 - b.settle) + 0.06 * b.settle, 2.0 * (1 - b.settle) + yawB * b.settle, 0.05 * (1 - b.settle) * Math.sin(t * 6)], 0.34);
      // they follow it to the doorway (walk in from the hallway, then stand still and look)
      const we = walker(ETHAN, [1601.2, 9, -10.9], [1601.2, 9, -11.95], 0.95, t, s0 + 0.3);
      const r0 = api.rig("ethan", ETHAN); dressEthan(r0);
      C(api, "ethan", ETHAN, { t, pose: we.done ? "idle" : "walk", poseOpts: we.done ? undefined : { phase: we.phase }, position: we.pos, path: we.path, yaw: Math.PI, expr: "sad", lookAt: [PILLOW[0], PILLOW[1] + 0.2, PILLOW[2]] });
      const ww = walker(WOMAN_T, [1601.72, 9, -10.55], [1601.72, 9, -11.7], 0.95, t, s0 + 0.55);
      const rw0 = api.rig("womanT", WOMAN_T); dressWoman(rw0);
      const hand = smooth((t - (s0 + 1.9)) / 0.6); // her hand to her chest
      C(api, "womanT", WOMAN_T, { t, pose: ww.done ? custom(WOMAN_T, "idle", t, (p) => { p.armL = fk(0.5 + 0.8 * hand, 0.25, 1.1 + 0.9 * hand, 0, "open"); }) : "walk",
        poseOpts: ww.done ? undefined : { phase: ww.phase }, position: ww.pos, path: ww.path, yaw: Math.PI, expr: "sad", lookAt: [PILLOW[0], PILLOW[1] + 0.2, PILLOW[2]] });
      api.focus(V(b.pos[0], b.pos[1] + 0.2, b.pos[2]));
      void LAND20;
      break;
    }
  }
  void sc; void en;
}
