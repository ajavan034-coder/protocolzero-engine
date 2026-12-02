// Timeline of "Blink" (Persian narration [not in repo: blink/voice.mp3], 351.6 s, 30 fps, 1920x1080). 59 scenes, every
// cut 0.1 s before the first word of its narration line (faster-whisper word starts, [not in repo: blink/segs.json]).
// Places (metres): town street along z (x -4..4), square z -12..6, gate z -12, hill beyond; the house at x 800 (upper
// floor y 3); cutaway rooms x -300; class x 860; shop x 880; gran x 920; parents x 940.
export const FPS = 30;
export const VO_END = 351.6;
export const D0 = 0;
export const TOTAL = 10548; // 351.60 s (the end card is added in post by 3_finish.bat)
export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const F = (t: number) => Math.round(t * FPS);
export const W = {
  blink14: 84.0, blink14b: 85.5, hand14: 86.5, blink14c: 88.6, other14: 89.5,
  fly18: 108.9, twitch18: 110.44, close18: 113.26, open19: 115.02, face19: 116.6,
  blink36a: 221.14, blink36b: 223.22, beam37: 228.64, flee37: 230.54,
  turn40: 243.18, stop40: 244.12, take41: 251.4, hold41: 253.3,
  b43a: 260.9, b43b: 261.7, b43c: 262.5, b43d: 263.6, b43e: 264.5,
  fly56: 322.0, twitch56: 324.34, raise57: 327.58, swat57: 329.84, see57: 331.14,
};
// ---------------- places ----------------
export const HX = 800, CLX = 860, SHX = 880, GRX = 920, PRX = 940, CUX = -300;
export const UP = 3.0; // the house's upper floor
export const HILL = { x: 0, z: -62, r: 50, h: 16 };
export const PUDDLE: V3 = [2.4, 0.052, -8.6]; // just above the plaza top (0.035): no z-fight
const hh2 = (i: number) => { const v = Math.sin(i * 127.1 + 17.3) * 43758.5453; return v - Math.floor(v); };
/** centres (z) of the street houses on side s (-1 west, +1 east), same layout as world.ts */
export const houseZs = (s: number) => { const out: number[] = []; let z = 7, k = 0; while (z < 196) { const w = 8 + Math.floor(hh2(s * 50 + k) * 3); out.push(z + w / 2); z += w + 0.6; k++; } return out; };
const near = (s: number, z: number) => houseZs(s).reduce((a, b) => (Math.abs(b - z) < Math.abs(a - z) ? b : a));
export const BOYHOUSE_Z = near(-1, 30), NEIGHBOR_Z = near(-1, 48);
export const hillY = (x: number, z: number) => { const d = Math.hypot(x - HILL.x, z - HILL.z) / HILL.r; return d < 1 ? HILL.h * (0.5 + 0.5 * Math.cos(Math.PI * d)) : 0; };

// ---------------- shots ----------------
export type Sky = "day" | "dusk" | "dawn" | "night" | "none";
export type LightK = "day" | "golden" | "dusk" | "night" | "dark" | "dawn" | "morning" | "school" | "homeN" | "kitchen";
export type Loc = "town" | "house" | "cutaway" | "class" | "shop" | "gran" | "parents";
export type ShotDef = { id: number; scene: number; a: number; b: number; loc: Loc; light: LightK; sky: Sky; fogNear: number; fogFar: number; fog: string; lit?: boolean };
const c = (t: number) => Math.max(0, t - 0.1);
/** first-word start (s) of each scene's narration */
export const CUT_AT: number[] = [0, 6.50, 12.28, 19.96, 24.78, 31.88, 35.68, 42.54, 52.00, 57.56, 66.42, 71.40, 78.60, 83.34, 92.74, 98.40, 102.92,
  108.22, 115.02, 120.50, 130.84, 134.32, 141.18, 143.56, 152.30, 160.84, 166.78, 171.28, 175.76, 180.78, 189.58, 198.30, 203.02, 207.60, 213.30,
  216.58, 228.64, 231.92, 236.00, 243.18, 249.92, 254.22, 260.68, 270.96, 273.74, 278.22, 284.06, 287.56, 290.74, 293.84, 301.02, 305.10, 309.16,
  311.18, 316.10, 320.18, 325.60, 332.90, 341.76];
const NF = "#0e1428", TN = "#1c2a4a", DF = "#e8b898", DY = "#e8dfd2", IN = "#d8d0c4";
type SD = [Loc, LightK, Sky, number, number, string, boolean?];
const H: SD = ["house", "homeN", "none", 8, 40, NF];
const SDEF: SD[] = [
  H, H,                                             // 1-2 bedroom: monster at the foot of the bed / CU the boy
  ["cutaway", "dusk", "dusk", 40, 260, DF],         // 3  the open-front houses at dusk
  ["town", "dusk", "dusk", 40, 300, DF],            // 4  townspeople frozen in the street
  ["class", "school", "none", 10, 60, IN],          // 5
  ["shop", "school", "none", 10, 60, IN],           // 6
  ["gran", "kitchen", "none", 10, 60, IN],          // 7
  ["parents", "homeN", "none", 8, 40, NF],          // 8
  H, H, H, H, H, H, H, H, H, H, H, H, H, H, H, H, H, // 9-25 the long night in the house
  ["town", "night", "night", 30, 260, TN, true], ["town", "night", "night", 30, 260, TN, true], ["town", "night", "night", 30, 260, TN, true],
  ["town", "night", "night", 30, 260, TN, true], ["town", "night", "night", 30, 260, TN, true],   // 26-30 the town awake
  ["town", "dawn", "dawn", 60, 420, DF, true], ["town", "dawn", "dawn", 60, 420, DF], ["town", "dawn", "dawn", 60, 420, DF], ["town", "dawn", "dawn", 60, 420, DF],
  ["town", "dawn", "dawn", 60, 420, DF], ["town", "dawn", "dawn", 60, 420, DF], ["town", "dawn", "dawn", 60, 420, DF], // 31-37 the hill at sunrise
  ["town", "day", "day", 60, 420, DY],              // 38 lying in the grass
  H, H, H, H, H, H,                                  // 39-44 the next night: the mirror
  ["town", "dawn", "dawn", 60, 420, DF],            // 45 the street at dawn, mirrors
  ["class", "school", "none", 10, 60, IN], ["shop", "school", "none", 10, 60, IN], ["gran", "kitchen", "none", 10, 60, IN], // 46-48
  ["town", "dark", "night", 40, 320, TN],           // 49 the whole town asleep
  ["town", "night", "night", 30, 260, TN],          // 50 monsters learning
  H, H,                                              // 51-52 blind monsters in the house
  ["town", "night", "night", 30, 260, TN], ["town", "night", "night", 30, 260, TN], ["town", "night", "night", 30, 260, TN],
  ["town", "night", "night", 30, 260, TN], ["town", "night", "night", 30, 260, TN], // 53-57 the street full of monsters
  ["town", "dawn", "dawn", 60, 420, DF],            // 58 statues by sunrise
  ["town", "day", "day", 60, 420, DY],              // 59 the town in the morning
];
export const SHOTS: ShotDef[] = SDEF.map(([loc, light, sky, fn, ff, fog, lit], i) => ({
  id: i + 1, scene: i + 1, a: F(c(CUT_AT[i])), b: i + 1 < CUT_AT.length ? F(c(CUT_AT[i + 1])) : TOTAL, loc, light, sky, fogNear: fn, fogFar: ff, fog, lit }));
/** crossfades (frames) INTO these shots; the other cuts are hard */
export const XFADE: Record<number, number> = { 3: 16, 9: 14, 26: 16, 31: 18, 38: 16, 39: 18, 45: 18, 49: 18, 53: 14, 58: 20, 59: 18 };
/** per-shot CSS grade on the shot's layer */
const NIGHT_IN = "brightness(0.86) saturate(0.82) contrast(1.04)";
export const FILTER: Record<number, string> = { 49: "brightness(0.92)" };
const NIGHT_TOWN = "brightness(0.8) saturate(0.86) contrast(1.06)"; // the night street read too much like day
for (const s of [26, 27, 28, 29, 30, 50, 53, 54, 55, 56, 57]) FILTER[s] = NIGHT_TOWN;
for (const s of [1, 2, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 39, 40, 41, 42, 43, 44, 51, 52]) FILTER[s] = NIGHT_IN;
export const flashAt = (_f: number): { a: number; c: string } => ({ a: 0, c: "#fff" });
/** black overlay: scene 18's eye closing (a quick dip), else 0 */
export const blackAt = (f: number) => {
  const t = f / FPS;
  const k = (t0: number, t1: number, t2: number, t3: number) => (t < t0 || t > t3 ? 0 : t < t1 ? smooth((t - t0) / (t1 - t0)) : t < t2 ? 1 : 1 - smooth((t - t2) / (t3 - t2)));
  return Math.max(k(W.close18 + 0.6, W.close18 + 1.1, W.open19 - 0.15, W.open19 + 0.12), 0);
};
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};
export const st = (i: number) => SHOTS[i - 1].a / FPS;
export const en = (i: number) => SHOTS[i - 1].b / FPS;
export const uIn = (i: number, t: number) => clamp01((t - st(i)) / Math.max(0.1, en(i) - st(i)));

// ---------------- staging positions shared with cast.ts ----------------
export const P = {
  bed: [794.75, UP + 0.5, -3.95] as V3, boyHeadBed: [794.75, UP + 0.68, -4.72] as V3,
  monFoot: [794.75, UP, -1.75] as V3, ward: [797.1, UP, -0.72] as V3, monMid: [796.55, UP, -2.55] as V3, monNear: [795.95, UP, -4.55] as V3,
  door: [800.0, UP, -1.9] as V3, stairTop: [803.0, UP, -0.2] as V3, stairBot: [803.0, 0, 5.4] as V3, front: [799.8, 0, 8.25] as V3,
  cup: [801.95, 0, 0.85] as V3, fridge: [794.4, 0, 0.55] as V3, hallWard: [803.0, UP, -4.38] as V3,
  wallMirror: [800.08, UP + 1.3, -2.85] as V3,
  boy40: [800.5, UP, -1.95] as V3, mon40: [801.75, UP, -1.95] as V3, mon41: [802.05, UP, -1.95] as V3,
  // town
  boyDoor: [-9.3, 0, 0] as V3, street: [0, 0, 26] as V3,
  van: [2.0, 0, 62] as V3,
  // class / shop / gran / parents
  teacher: [858.4, 0, -2.9] as V3, monClass: [863.38, 0, -3.01] as V3, mirClass: [862.55, 1.25, -2.45] as V3,
  cashier: [880.0, 0, -1.15] as V3, monShop: [879.35, 0, -2.25] as V3,
  gran: [919.3, 0, -2.75] as V3, monGran: [920.8, 0, -3.05] as V3, mirGran: [920.0, 0.84, -2.75] as V3,
  mother: [937.2, 0.58, -1.05] as V3, father: [939.65, 0, 0.0] as V3, wardP: [942.6, 0, -3.45] as V3,
};
P.boyDoor = [-9.2, 0.18, BOYHOUSE_Z];
/** scene 21-25: the boy backs from the bed to the front door. Returns position + facing yaw (toward the monster). */
export const boyPath = (sc: number, t: number): { p: V3; yaw: number; stairs: boolean } => {
  const u = uIn(sc, t);
  const L = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  if (sc === 21) { const k = smooth((u - 0.28) / 0.72); return { p: L([795.5, UP, -3.25], [799.3, UP, -1.95], k), yaw: -1.9, stairs: false }; }
  if (sc === 22) { const k = smooth(u); return { p: L([799.6, UP, -1.95], [802.9, UP, -0.75], k), yaw: -2.2, stairs: false }; }
  if (sc === 23) { const k = smooth(u * 0.95); const z = -0.3 + 5.5 * k; return { p: [803.0, UP - UP * clamp01(z / 5), z], yaw: Math.PI, stairs: true }; }
  if (sc === 24) return { p: [803.0, 0, 5.55], yaw: Math.PI - 0.5, stairs: false };
  const k = smooth(u * 1.4); return { p: L([802.4, 0, 6.6], P.front, k), yaw: Math.PI - 0.35, stairs: false };
};
/** the hill run (32-34): the boy backs up the path; z along the path */
export const hillZ = (sc: number, t: number) => {
  if (sc === 32) return -9 - 9 * uIn(32, t);
  if (sc === 33) return -24 - 8 * uIn(33, t);
  return -33 - 1.5 * uIn(34, t);
};
export const onHill = (x: number, z: number): V3 => [x, hillY(x, z), z];

// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number; dof: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
const mixC = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3, look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k, dof: a.dof + (b.dof - a.dof) * k,
});
const full = (cc: Shot): Cam => ({ fov: 40, roll: 0, dof: 0, ...cc });
const run = (keys: Key[], f: number) => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? full(k.s(f)) : mixC(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 24)));
  }
  return cur;
};
const T = (f: number) => f / FPS;
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const lerp3 = (a: V3, b: V3, u: number): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
/** a camera at target + (dist, az around y from +z, el) */
export const orb = (tg: V3, azDeg: number, elDeg: number, d: number): V3 => {
  const a = (azDeg * Math.PI) / 180, e = (elDeg * Math.PI) / 180;
  return [tg[0] + d * Math.cos(e) * Math.sin(a), tg[1] + d * Math.sin(e), tg[2] + d * Math.cos(e) * Math.cos(a)];
};
const mk = (i: number, fn: (t: number, u: number) => Shot): Key => ({ f: SHOTS[i - 1].a, cut: true, s: (f) => fn(T(f), uIn(i, T(f))) });
/** orbit shot: look at tg from az/el, distance d0 -> d1 over the shot (push-in when d1 < d0) */
const O = (i: number, tg: V3, az: number, el: number, d0: number, d1: number, fov: number, ease = true): Key =>
  mk(i, (_t, u) => { const k = ease ? glide(u) : u; return { pos: orb(tg, az, el, d0 + (d1 - d0) * k), look: tg, fov }; });

const BH: V3 = [794.78, UP + 0.82, -4.5];
const mh = (p: V3, y = 0.72): V3 => [p[0], p[1] + y, p[2]];
const CAMS: Record<number, Key[]> = {
  1: [mk(1, (_t, u) => ({ pos: lerp3([798.7, UP + 1.75, -1.05], [798.15, UP + 1.55, -1.45], glide(u)), look: [795.1, UP + 0.7, -3.25], fov: 48 }))],
  2: [O(2, BH, 100, 52, 1.5, 1.2, 36)],
  3: [mk(3, (_t, u) => { const x = CUX - 9 + 18 * glide(u); return { pos: [x, 2.6, 9.0], look: [x + 1.0, 1.6, -3.0], fov: 44 }; })],
  4: [mk(4, () => ({ pos: [-2.6, 2.4, 31], look: [0.8, 1.3, 16], fov: 44 }))],
  5: [mk(5, (_t, u) => ({ pos: lerp3([862.2, 2.7, 4.0], [862.4, 2.35, 2.0], glide(u)), look: [862.2, 0.95, -2.7], fov: 46 }))],
  6: [O(6, [879.95, 1.5, -1.6], 8, 12, 3.7, 3.3, 40)],
  7: [mk(7, () => ({ pos: [920.1, 1.25, 1.2], look: [920.05, 0.95, -2.6], fov: 42 }))],
  8: [mk(8, (_t, u) => ({ pos: lerp3([943.3, 2.0, 1.4], [942.6, 1.75, 0.7], glide(u)), look: [940.4, 0.95, -1.5], fov: 46 }))],
  9: [mk(9, () => ({ pos: [799.5, UP + 1.25, -4.3], look: [799.5, UP + 0.95, -1.9], fov: 46 }))],
  10: [O(10, [797.1, UP + 1.2, -0.8], 180 + 12, 4, 2.9, 1.9, 40)],
  11: [mk(11, () => ({ pos: [798.6, UP + 0.32, -2.7], look: [795.3, UP + 0.75, -3.0], fov: 50 }))],
  12: [mk(12, (_t, u) => { const k = glide(u); return { pos: lerp3(orb(BH, 100, 55, 1.15), orb(BH, 100, 55, 0.8), k), look: add(BH, [0, 0.03, 0]), fov: 34 }; }),
    { f: F(76.0), cut: true, s: () => ({ pos: [795.9, UP + 1.85, -4.3], look: [794.0, UP + 1.9, -4.95], fov: 34 }) },
    { f: F(76.9), cut: true, s: (f) => { const k = glide((T(f) - 76.9) / 1.6); return { pos: orb(BH, 100, 55, 0.85 - 0.12 * k), look: add(BH, [0, 0.03, 0]), fov: 34 }; } }],
  13: [O(13, BH, 95, 50, 1.25, 1.05, 34)],
  14: [mk(14, (_t, u) => { const k = glide(u); return { pos: [798.2 - 0.3 * k, UP + 1.55, -4.0 + 0.2 * k], look: lerp3([795.5, UP + 0.75, -3.2], [795.6, UP + 0.75, -3.5], k), fov: 50 }; })],
  15: [mk(15, (_t, u) => ({ pos: lerp3([795.6, UP + 1.0, -3.5], [795.72, UP + 0.97, -3.38], glide(u)), look: [796.19, UP + 0.86, -2.91], fov: 32 }))],
  16: [mk(16, () => ({ pos: [797.5, UP + 1.55, -4.75], look: [795.55, UP + 0.8, -3.8], fov: 46 }))],
  17: [mk(17, (_t, u) => { const k = glide(u); return { pos: [797.6 + 1.6 * k, UP + 1.6 + 0.6 * k, -4.2 + 0.4 * k], look: [795.7, UP + 0.6, -3.3], fov: 46 + 6 * k }; })],
  18: [O(18, add(BH, [0.04, 0.0, 0.05]), 100, 52, 0.85, 0.7, 30)],
  19: [mk(19, () => ({ pos: [794.98, UP + 1.12, -4.33], look: [795.49, UP + 0.8, -4.48], fov: 42 }))],
  20: [mk(20, (_t, u) => ({ pos: lerp3([795.08, UP + 0.98, -4.4], [795.15, UP + 0.95, -4.42], glide(u)), look: [795.52, UP + 0.7, -4.48], fov: 30 }))],
  21: [mk(21, (t) => { const b = boyPath(21, t).p; return { pos: [b[0] + 1.2, UP + 0.55, -4.7], look: [b[0] - 0.2, UP + 0.75, b[2]], fov: 52 }; })],
  22: [mk(22, (t) => { const b = boyPath(22, t).p; return { pos: [b[0] - 0.3, UP + 1.35, -4.2], look: [b[0] - 0.2, UP + 0.75, b[2]], fov: 54 }; })],
  23: [mk(23, (t) => { const b = boyPath(23, t).p; return { pos: [804.9, UP + 2.2, -1.6], look: [b[0], b[1] + 0.5, b[2] - 0.2], fov: 52 }; })],
  24: [mk(24, (_t, u) => ({ pos: lerp3([800.4, 0.42, 4.3], [800.7, 0.45, 3.4], glide(u)), look: [801.7, 0.95, 0.85], fov: 50 }))],
  25: [mk(25, () => ({ pos: [804.8, 1.6, 7.6], look: [800.8, 0.95, 4.9], fov: 56 }))],
  26: [mk(26, (_t, u) => { const k = glide(u); return { pos: [3.2 + 1.4 * k, 1.8 + 0.9 * k, P.boyDoor[2] + 5.5 + 2.5 * k], look: [-4.5, 1.4, P.boyDoor[2] - 0.5], fov: 48 + 6 * k }; })],
  27: [mk(27, (_t, u) => { const z = 14 + 30 * glide(u); return { pos: [1.2, 2.6, z + 5.5], look: [9.4, 2.9, z], fov: 40 }; })],
  28: [O(28, [-9.0, 1.3, NEIGHBOR_Z], 72, 8, 4.8, 4.5, 40)],
  29: [mk(29, (t) => { const z = 57.0 - 1.1 * (t - st(29)); return { pos: [-3.6, 1.55, z + 2.4], look: [1.8, 1.15, z + 1.9], fov: 46 }; })],
  30: [O(30, [0, 1.0, 24], 252, 12, 9, 6.6, 50)],
  31: [mk(31, () => ({ pos: [0.95, 1.05, 21.3], look: [0, 0.98, 22.4], fov: 36 })), { f: F(194.2), cut: true, s: (f) => { const k = glide((T(f) - 194.2) / 4); return { pos: [-2.6, 1.7, 17.5 - 2.5 * k], look: [2.0, 7 + 1.5 * k, -50], fov: 40 }; } }],
  32: [mk(32, (t) => { const z = hillZ(32, t); return { pos: [9.5, hillY(9.5, z) + 3.6, z + 6], look: [0, hillY(0, z) + 1.0, z - 1.5], fov: 52 }; })],
  33: [mk(33, (t) => { const z = hillZ(33, t) + 5.2; return { pos: [2.6, hillY(2.6, z) + 0.5, z], look: [0, hillY(0, z - 6) + 1.2, z - 6], fov: 50 }; })],
  34: [mk(34, (t) => { const z = hillZ(34, t); return { pos: [2.5, hillY(2.5, z + 0.7) + 0.55, z + 0.7], look: [0, hillY(0, z + 0.5) + 0.25, z + 0.5], fov: 46 }; })],
  35: [mk(35, (t) => { const k = 1 - Math.pow(1 - clamp01((t - st(35)) / 2.2), 3); return { pos: [2.6 + 2.4 * k, hillY(2.6, -31) + 1.2 + 2.4 * k, -31 + 4.5 * k], look: [0, hillY(0, -27) + 0.6, -27], fov: 46 + 8 * k }; })],
  36: [mk(36, (_t, u) => ({ pos: [PUDDLE[0] + 1.4, 0.62, PUDDLE[2] - 3.0 + 0.3 * u], look: [PUDDLE[0] + 0.05, 0.62, PUDDLE[2] + 0.5], fov: 56 }))],
  37: [O(37, [PUDDLE[0], 0.7, PUDDLE[2] + 0.3], 120, 30, 3.6, 3.1, 48)],
  38: [mk(38, (_t, u) => { const k = glide(u), c0 = onHill(0, -58); return { pos: [c0[0] + 0.05, c0[1] + 2.4 + 3.0 * k, c0[2] - 0.75], look: [c0[0], c0[1], c0[2] - 0.8], fov: 46 }; })],
  39: [mk(39, () => ({ pos: [803.3, UP + 1.9, -3.2], look: [798.6, UP + 0.95, -1.4], fov: 50 }))],
  40: [mk(40, () => ({ pos: [801.12, UP + 1.08, -3.75], look: [801.12, UP + 0.95, -1.95], fov: 38 }))],
  41: [mk(41, (_t, u) => ({ pos: lerp3([801.0, UP + 1.45, -0.25], [801.0, UP + 1.35, -0.6], glide(u)), look: [801.0, UP + 0.9, -2.3], fov: 46 }))],
  42: [mk(42, (_t, u) => ({ pos: lerp3([801.62, UP + 0.95, -2.32], [801.55, UP + 0.92, -2.25], glide(u)), look: [800.88, UP + 0.7, -1.95], fov: 34 }))],
  43: [mk(43, () => ({ pos: [801.15, UP + 1.02, -1.4], look: [800.5, UP + 0.98, -1.95], fov: 30 }))],
  44: [O(44, [800.5, UP + 1.0, -1.95], 60, 6, 0.95, 2.1, 34)],
  45: [mk(45, (_t, u) => ({ pos: [4.5, 2.4 + 0.5 * u, P.boyDoor[2] + 11], look: [-4.5, 1.3, P.boyDoor[2] - 2], fov: 50 }))],
  46: [mk(46, (_t, u) => ({ pos: lerp3([856.6, 2.5, -3.4], [856.9, 2.4, -3.1], glide(u)), look: [861.4, 0.9, 0.2], fov: 54 }))],
  47: [O(47, [879.95, 1.45, -1.6], 8, 12, 3.6, 3.3, 40)],
  48: [mk(48, () => ({ pos: [920.1, 1.25, 1.2], look: [920.05, 0.95, -2.6], fov: 42 }))],
  49: [mk(49, (_t, u) => ({ pos: [-26, 32 - 2 * u, 70 - 8 * u], look: [2, 0, 30], fov: 46 }))],
  50: [O(50, [0, 1.2, 40], 175, 10, 15, 11, 44)],
  51: [mk(51, (_t, u) => ({ pos: [802.1, UP + 1.25, 0.2 - 1.8 * glide(u)], look: [803.3, UP + 0.95, -4.2], fov: 52 }))],
  52: [mk(52, (_t, u) => { const a = -0.5 + 0.9 * glide(u); return { pos: [799.5 + 4 * Math.sin(a), 0.4, 6.8 + 1.0 * Math.cos(a)], look: [798.4 + 3 * Math.sin(a + 0.4), 0.9, 1.0], fov: 54 }; })],
  53: [mk(53, (_t, u) => ({ pos: [3.5, 14 + 1.5 * u, 54], look: [0, 0, 30], fov: 46 }))],
  54: [mk(54, (t) => { const z = 30 - 2.0 * (t - st(54)); return { pos: [1.1, 1.55, z + 3.2], look: [-0.5, 1.0, z - 5], fov: 50 }; })],
  55: [mk(55, (_t, u) => ({ pos: [1.7, 0.35, 19.4 - 0.5 * u], look: [-0.4, 1.8, 13], fov: 52 }))],
  56: [mk(56, (_t, u) => ({ pos: lerp3([0.05, 2.15, 17.75], [0.0, 2.12, 17.6], glide(u)), look: [-0.2, 2.03, 17.0], fov: 32 }))],
  57: [O(57, [-0.1, 1.5, 17.6], 70, 8, 6.0, 3.8, 44)],
  58: [mk(58, (_t, u) => { const k = glide(u); return { pos: [1.5 + 1.5 * k, 2.6 + 7 * k, 27 + 12 * k], look: [0, 1.2, 13], fov: 46 }; })],
  59: [mk(59, (_t, u) => { const k = glide(u); return { pos: lerp3([2.9, 1.45, 7.0], [6.5, 5.5, 17], k), look: lerp3([1.1, 1.0, 3.6], [0, 1.2, -1], k), fov: 44 }; })],
};
export const camAt = (id: number, f: number): Cam => {
  const cc = run(CAMS[id], f);
  let { look } = cc;
  const d: V3 = [look[0] - cc.pos[0], look[1] - cc.pos[1], look[2] - cc.pos[2]];
  const L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1, sd = Math.tan((cc.fov * Math.PI) / 360) * L;
  const t = T(f), dx = 0.003 * Math.sin(t * 0.9 + id), dy = 0.002 * Math.sin(t * 1.3 + 2 * id);
  look = [look[0] - (d[2] / h) * dx * sd, look[1] + dy * sd, look[2] + (d[0] / h) * dx * sd];
  return { ...cc, look };
};
