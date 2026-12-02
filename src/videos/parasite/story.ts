// Timeline of "Parasite" («ضعیف‌ترین انگل»; Persian narration [not in repo: parasite/vo_user.wav], 139.24 s, 30 fps).
// Every cut sits on a word of text.txt (times.ts = per-word start times aligned to the voice by align.py).
// Places (metres):
//   street — the town (road along z, x -4..4; sidewalks x +-4..5.8; house fronts at x +-13). The hero's stone house at
//            x -13 (facade faces +x, z 0, roof ridge x -17 / y 9.56); shop awnings on the main street.
//   house  — the dining room at x 800 (table, chairs, the shelf with the family photo, window on z -4) and the hero's
//            bedroom at x 830 (bed, window on z -3 looking at the red moon).
export const FPS = 30;
export const TOTAL = 4178; // 139.27 s (the end card is added in post by 3_finish.bat)
export type V3 = [number, number, number];
export const D0 = 0;
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 3;
export const F = (t: number) => Math.round(t * FPS);
import { WT } from "./times";
/** start time of word w of text line l (0-based, as in text.txt) */
export const w = (l: number, i = 0) => { const L = WT[l]; return L[Math.max(0, Math.min(L.length - 1, i < 0 ? L.length + i : i))]; };
/** named beats (s) */
export const W = {
  body2: w(1, 0), control3: w(1, 8), colors4: w(2, 0), leo5: w(3, 0), rip5: w(3, -2), rose6: w(4, 0), crush6: w(4, -2),
  rainbow7: w(5, 0), black8: w(6, 0), mine9: w(7, 0), nox9: w(7, 5), meat10: w(8, 0), choc10: w(8, -2), weak11: w(9, 0), chair11: w(9, 6),
  night12: w(10, 0), moon13: w(11, 0), red13: w(11, -2), vanish14: w(12, 0), dad15: w(13, 0), morning16: w(14, 0), forgot16: w(14, -3),
  me17: w(15, 0), decide17: w(16, 0), roof18: w(17, 0), ash19: w(18, 0), change20: w(19, 0), red20: w(20, 0), green20: w(20, 1), yellow20: w(20, 2), purple20: w(20, 3),
  giant21: w(21, 0), grew21: w(21, -3), man22: w(22, 0), grab22: w(22, -4), pull22: w(22, -3), roar23: w(23, 0), call24: w(24, 0), run24: w(24, 3),
  attack25: w(25, 0), rose25: w(25, -5), swallow26: w(26, 0), gulp26: w(26, -1), flee27: w(27, 0), dad27: w(28, 0), knew28: w(29, 0), ran28: w(29, -3),
  nox28: w(30, 0), jump28: w(30, 10), land28: w(30, 13), scared29: w(31, 0), blacken29: w(32, 0), shake29: w(33, 0), wow29: w(34, 0), out29: w(35, 0), dad29: w(35, -1),
  normal30: w(36, 0), understood30: w(37, 0), weakest30: w(38, 0), secret30: w(39, 0), absorb30: w(40, 0),
  end: TOTAL / FPS,
};

// ---------------- places ----------------
export type Loc = "street" | "house";
export const HERO_X = -13;            // facade plane of the hero's stone house (faces +x), centred z 0
export const RIDGE: V3 = [-17, 9.56, 0];
export const LAMP14: V3 = [-5.3, 0, 5.2];   // the lamp post with the missing posters
export const DIN = 800;               // dining room centre x (z -4..4)
export const TABLE: V3 = [800, 0, -0.6];
export const SHELF: V3 = [796.0, 1.5, -1.2]; // shelf on the x 796 wall, the family photo faces +x
export const BED_X = 830;             // bedroom centre x (z -3..3), window on z -3
export const BWIN: V3 = [830.6, 1.4, -3.0];
export const SW = 0.14;               // sidewalk top
export const GIANT: V3 = [1.0, 0, -8];      // where Ash becomes the giant (scenes 20-30)
export const ASHP: V3 = [1.0, 0, -8];

// ---------------- shots ----------------
export type Sky = "day" | "golden" | "dusk" | "night" | "space" | "none";
export type LightK = "day" | "golden" | "dusk" | "night" | "dark" | "homeN" | "kitchen" | "morning";
export type ShotDef = { id: number; scene: number; a: number; b: number; loc: Loc; light: LightK; sky: Sky; fogNear: number; fogFar: number; fog: string };
const HZ = "#c6d8ee", NZ = "#1a0c14", MZ = "#e4dccc";
const c = (t: number) => Math.max(0, t - 0.1); // cut just before the word
const CUT_AT: number[] = [0, W.body2, W.control3, W.colors4, W.leo5, W.rose6, W.rainbow7, W.black8, W.mine9, W.meat10, W.weak11, W.night12, W.moon13,
  W.vanish14, W.dad15, W.morning16, W.me17, W.roof18, W.ash19, W.change20, W.giant21, W.man22, W.roar23, W.call24, W.attack25, W.swallow26, W.flee27,
  W.knew28, W.scared29, W.normal30];
const SD: [Loc, LightK, Sky, number, number, string][] = [
  ["street", "day", "day", 60, 420, HZ],       // 1  sunny main street, blobs peeking over shoulders
  ["street", "day", "day", 30, 300, HZ],       // 2  chest glowing from inside
  ["street", "day", "day", 30, 300, HZ],       // 3  girl frozen, green blob takes control
  ["street", "day", "day", 40, 300, HZ],       // 4  the power chart row of blobs
  ["street", "day", "day", 40, 300, HZ],       // 5  Leo + purple blob rips a car door off
  ["street", "day", "day", 40, 300, HZ],       // 6  Rose + red blob crushes a car roof
  ["street", "day", "day", 60, 420, HZ],       // 7  the rainbow blob towering over a crowd
  ["street", "day", "day", 30, 300, HZ],       // 8  Nox alone on the sidewalk
  ["street", "day", "day", 30, 300, HZ],       // 9  Nox climbs onto the narrator's shoulder
  ["street", "day", "day", 30, 300, HZ],       // 10 snarling blobs / Nox munches chocolate
  ["house", "kitchen", "none", 8, 40, MZ],     // 11 Nox vs the wooden chair
  ["street", "night", "night", 40, 420, NZ],   // 12 the town at night, lamps flickering
  ["street", "night", "night", 60, 600, NZ],   // 13 the blood-red moon rises
  ["street", "night", "night", 20, 200, NZ],   // 14 missing posters on a lamp post
  ["house", "homeN", "none", 6, 30, "#140c10"], // 15 the family photo -> dad's empty chair
  ["street", "morning", "day", 40, 300, HZ],   // 16 morning: nobody remembers dad
  ["house", "dark", "none", 4, 26, "#12060a"], // 17 alone in his room, red moonlight
  ["street", "night", "night", 60, 600, NZ],   // 18 on the roof, the red moon ahead
  ["street", "night", "night", 40, 420, NZ],   // 19 Ash walks the empty street (from the roof)
  ["street", "night", "night", 30, 300, NZ],   // 20 Ash's body ripples with colours
  ["street", "night", "night", 60, 500, NZ],   // 21 Ash becomes the giant
  ["street", "night", "night", 60, 500, NZ],   // 22 the giant grabs a man
  ["street", "night", "night", 30, 300, NZ],   // 23 the giant roars (close-up)
  ["street", "night", "night", 40, 420, NZ],   // 24 the phone call; Leo + Rose run
  ["street", "night", "night", 60, 500, NZ],   // 25 Leo + Rose turn into their blobs and attack
  ["street", "night", "night", 60, 500, NZ],   // 26 the giant swallows them
  ["street", "night", "night", 30, 300, NZ],   // 27 dad's face inside the giant
  ["street", "night", "night", 40, 420, NZ],   // 28 the run; Nox lands on Ash's arm
  ["street", "night", "night", 50, 450, NZ],   // 29 black spreads; everybody falls out
  ["street", "night", "night", 40, 420, NZ],   // 30 Ash is a boy again; Nox glows; the moon turns white
];
export const SHOTS: ShotDef[] = SD.map(([loc, light, sky, fn, ff, fog], i) => ({
  id: i + 1, scene: i + 1, a: F(c(CUT_AT[i])), b: i + 1 < CUT_AT.length ? F(c(CUT_AT[i + 1])) : TOTAL, loc, light, sky, fogNear: fn, fogFar: ff, fog }));
export const SH = (scene: number) => scene;
export const XFADE: Record<number, number> = { 12: 16, 16: 12 };
export const FLASHES: [number, string][] = [[F(W.giant21 + 0.3), "#ffd0f0"], [F(W.out29), "#ffffff"], [F(W.land28 + 0.15), "#c8a8ff"]];
export const flashAt = (f: number): { a: number; c: string } => {
  for (const [s, col] of FLASHES) if (f >= s && f < s + 8) return { a: [0.85, 0.7, 0.5, 0.36, 0.24, 0.14, 0.07, 0.03][f - s] * 0.6, c: col };
  return { a: 0, c: "#fff" };
};
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- the moon: per shot position (world), radius (m), redness 0..1 ----------------
export type MoonPlace = { pos: V3; r: number; red: number };
export const moonAt = (id: number, t: number): MoonPlace | null => {
  const sc = SHOTS[id - 1].scene;
  if (SHOTS[id - 1].sky !== "night") return null;
  if (sc === 12) return { pos: [-30, 26, -150], r: 7, red: 0.15 };
  if (sc === 13) { const u = smooth((t - W.moon13) / 3.2); return { pos: [-6, 10 + 22 * u, -150], r: 18, red: smooth((t - W.moon13 - 0.4) / 2.2) }; }
  if (sc === 14) return { pos: [60, 40, 30], r: 10, red: 1 };
  if (sc === 18) return { pos: [80, 26, 4], r: 11, red: 1 };
  if (sc === 19) return null;
  if (sc === 30) { const u = smooth((t - W.understood30) / 6); return { pos: [-40, 34, -120], r: 12, red: 1 - u }; }
  return { pos: [-40, 34, -120], r: 12, red: 1 };
};

// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number; dof: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
const mixC = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3, look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k, dof: a.dof + (b.dof - a.dof) * k,
});
const full = (cc: Shot): Cam => ({ fov: 40, roll: 0, dof: 6, ...cc });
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
const pushK = (f: number, f0: number, rate: number) => Math.exp(-rate * Math.max(0, f - f0));
/** push the camera toward the look point; the push is a fraction of the distance, capped at 8 m (far look targets) */
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot => {
  const d: V3 = [look[0] - pos[0], look[1] - pos[1], look[2] - pos[2]], L = Math.hypot(...d) || 1, m = (Math.min(L, 8) * (1 - k)) / L;
  return { pos: [pos[0] + d[0] * m, pos[1] + d[1] * m, pos[2] + d[2] * m], look, ...rest };
};
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
type KO = { fov?: number; dof?: number; roll?: number; rate?: number; cut?: boolean; dur?: number };
const ck = (t: number, pos: V3, look: V3, o: KO = {}): Key => ({ f: F(t), cut: o.cut ?? true, dur: o.dur,
  s: (f) => dolly(pos, look, pushK(f, F(t), o.rate ?? 0.0012), { fov: o.fov ?? 40, dof: o.dof ?? 6, roll: o.roll ?? 0 }) });
const mk = (t: number, fn: (tt: number) => Shot, o: KO = {}): Key => ({ f: F(t), cut: o.cut ?? true, dur: o.dur, s: (f) => ({ fov: 40, dof: 6, ...fn(T(f)) }) });
export const st = (i: number) => T(SHOTS[i - 1].a);
const en = (i: number) => T(SHOTS[i - 1].b);
const lerp3 = (a: V3, b: V3, u: number): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
const uIn = (i: number, t: number) => clamp01((t - st(i)) / Math.max(0.1, en(i) - st(i)));
// positions shared with cast.ts
export const P = {
  chest2: [-1.4, 0, 1.0] as V3, girl3: [-1.2, 0, -2.0] as V3,
  car5: [2.9, 0, -3.0] as V3, leo5: [1.0, 0, -2.4] as V3, pblob5: [1.25, 0, -3.5] as V3,
  car6: [2.9, 0, -14.0] as V3, rose6: [0.9, 0, -13.0] as V3, rblob6: [1.4, 0, -14.3] as V3, narr6: [-1.8, 0, -10.0] as V3,
  giant7: [0, 0, -34] as V3, nox8: [-5.0, SW, 3.0] as V3, narr9: [-5.0, SW, 2.2] as V3,
  chair11: [802.6, 0, 2.4] as V3, narr11: [802.7, 0, 2.6] as V3,
  narr16: [-6.9, 0, 0.6] as V3, mom16: [-8.4, 0, 1.4] as V3,
  bed17: [828.95, 0, -1.6] as V3,
};
export const ashWalk = (t: number): V3 => [1.0, 0, 6 - 1.0 * (t - st(19))];
export const ASH20: V3 = [1.0, 0, -8];
export const leoRun = (t: number): V3 => [0.2, 0, 22 - 4.6 * Math.max(0, t - W.run24)];
export const roseRun = (t: number): V3 => [2.0, 0, 22.8 - 4.6 * Math.max(0, t - W.run24 - 0.1)];
export const narrRun = (t: number): V3 => [-0.6, 0, 7 - 3.6 * Math.max(0, t - W.ran28 + 0.3)];

const CAMS: Record<number, Key[]> = {
  1: [ck(0, [-2.6, 1.6, 15.5], [-4.6, 1.3, 2.0], { fov: 50, dof: 0, rate: 0.0018 })],
  2: [ck(st(2), add(P.chest2, [0.2, 0.9, 1.5]), add(P.chest2, [0, 0.78, 0]), { fov: 38, dof: 10, rate: 0.0024 })],
  3: [ck(st(3), add(P.girl3, [0.5, 0.75, 2.6]), add(P.girl3, [0, 1.45, 0]), { fov: 40, dof: 10, rate: 0.0014 })],
  4: [mk(st(4), (t) => { const u = uIn(4, t); return { pos: [-3.2 + 5.6 * u, 1.35, 3.6], look: [-2.8 + 5.6 * u, 1.25, -2.4], fov: 50, dof: 0 }; })],
  5: [ck(st(5), [-2.6, 0.55, 2.0], [1.9, 1.15, -3.1], { fov: 48, dof: 0, rate: 0.0012 })],
  6: [ck(st(6), [-2.9, 1.55, -7.6], [1.0, 1.15, -13.4], { fov: 40, dof: 8, rate: 0.0012 })],
  7: [mk(st(7), (t) => { const u = glide(uIn(7, t)); return { pos: [1.2, 0.35, -15], look: [0, 3.5 + 10 * u, -34], fov: 58, dof: 0 }; })],
  8: [ck(st(8), add(P.nox8, [0.35, 1.45, 0.9]), add(P.nox8, [0, 0.12, 0]), { fov: 40, dof: 8, rate: 0.0018 })],
  9: [ck(st(9), add(P.narr9, [2.0, 1.45, 2.6]), add(P.narr9, [0, 1.05, 0]), { fov: 40, dof: 10, rate: 0.0016 })],
  10: [ck(st(10), [-5.3, 1.6, 5.4], [-0.6, 1.0, -4.4], { fov: 46, dof: 4, rate: 0.0006 }),
    ck(W.choc10 - 0.6, [-4.5, 1.36, 4.05], [-3.1, 1.05, 1.4], { fov: 40, dof: 12, rate: 0.0016, cut: false, dur: 40 })],
  11: [ck(st(11), [802.45, 1.05, 0.25], [802.7, 0.8, 2.9], { fov: 44, dof: 4, rate: 0 })],
  12: [ck(st(12), [2.2, 2.6, 26], [-1.0, 2.6, -40], { fov: 52, dof: 0, rate: 0.0012 })],
  13: [ck(st(13), [1.0, 0.6, 14], [-2, 12, -60], { fov: 54, dof: 0, rate: 0.0008 })],
  14: [mk(st(14), (t) => { const u = uIn(14, t); return { pos: [-3.6, 1.7, 5.6 - 0.9 * u], look: [-5.2, 1.62, 5.25 - 0.1 * u], fov: 44, dof: 8 }; })],
  15: [ck(st(15), [797.4, 1.6, -1.2], [796.05, 1.52, -1.2], { fov: 38, dof: 6, rate: 0.0 }),
    ck(st(15) + 1.6, [799.2, 1.55, 1.9], [801.35, 0.75, -0.6], { fov: 44, dof: 6, rate: 0.0016, cut: false, dur: 70 })],
  16: [ck(st(16), [-1.6, 1.5, 3.0], [-5.0, 1.2, -0.8], { fov: 44, dof: 10, rate: 0.0012 })],
  17: [ck(st(17), [831.4, 1.25, 0.9], add(P.bed17, [0.1, 0.85, 0]), { fov: 44, dof: 8, rate: 0.0016 })],
  18: [ck(st(18), [-19.2, 10.2, 1.4], [20, 8.6, 1.0], { fov: 56, dof: 0, rate: 0.0010 })],
  19: [mk(st(19), (t) => { const a = ashWalk(t); return { pos: [-15.6, 10.6, 1.4], look: [a[0], 0.6, a[2]], fov: 34, dof: 0 }; })],
  20: [mk(st(20), (t) => { const u = t - st(20), a = 0.9 + 0.32 * u; return { pos: [ASH20[0] + Math.sin(a) * 2.9, 1.25, ASH20[2] + Math.cos(a) * 2.9], look: [ASH20[0], 1.15, ASH20[2]], fov: 40, dof: 6 }; })],
  21: [mk(st(21), (t) => { const u = glide(uIn(21, t)); return { pos: [-1.2, 0.4, 6.5], look: [1, 2 + 9 * u, -8], fov: 60, dof: 0 }; })],
  22: [ck(st(22), [-3.6, 0.8, 12.5], [2.6, 5.2, -6], { fov: 56, dof: 0, rate: 0.0008 })],
  23: [ck(st(23), [0.9, 8.3, 7.5], [1.0, 9.4, -3.4], { fov: 42, dof: 0, rate: 0.0022 })],
  24: [ck(st(24), add(RIDGE, [2.9, 0.35, 3.0]), add(RIDGE, [0.3, 0.75, 1.0]), { fov: 40, dof: 8, rate: 0.0012 })],
  25: [ck(st(25), [3.4, 1.0, 1.5], [1.0, 1.1, 9], { fov: 50, dof: 0, rate: 0.0 }),
    ck(W.attack25 + 0.75, [-6.5, 0.7, 12], [0.8, 3.6, -4], { fov: 56, dof: 0, rate: 0.0008 })],
  26: [ck(st(26), [-3.6, 1.35, 10.5], [0.8, 5.5, -8], { fov: 54, dof: 0, rate: 0.0006 })],
  27: [mk(st(27), (t) => { const u = glide(uIn(27, t)); return { pos: lerp3([0.0, 4.4, 5.0], [0.9, 4.95, -1.3], u), look: [1.0, 4.95, -5.0], fov: 40, dof: 0 }; })],
  28: [mk(st(28), (t) => { const n = narrRun(t), z = Math.max(-0.2, n[2]); return { pos: [n[0] - 0.7, 1.9, z + 3.0], look: [0.8, 2.8, -8], fov: 52, dof: 0 }; }),
    ck(W.jump28 + 0.35, [1.0, 1.75, -0.9], [0.0, 1.25, -2.6], { fov: 40, dof: 8, rate: 0.0016 })],
  29: [ck(st(29), [-3.5, 0.6, 9.5], [1.0, 5.5, -8], { fov: 58, dof: 0, rate: 0.0008 }),
    ck(W.out29 + 1.6, [-1.6, 1.3, 1.6], [0.6, 0.45, -2.6], { fov: 46, dof: 6, rate: 0.0012 })],
  30: [ck(st(30), [-3.8, 1.5, 0.9], [0.5, 0.85, -2.3], { fov: 46, dof: 6, rate: 0.0012 }),
    ck(W.understood30, [-2.1, 1.35, -0.1], [-0.5, 1.0, -1.25], { fov: 38, dof: 10, rate: 0.0018, cut: false, dur: 60 })],
};
/** impacts: [time, strength] */
const KICKS: [number, number][] = [[W.rip5 + 0.3, 0.5], [W.crush6 + 0.2, 0.8], [W.roar23 + 0.2, 0.7], [W.roar23 + 1.0, 0.6], [W.grab22 + 0.3, 0.4], [W.land28 + 0.15, 0.4], [W.out29 + 0.2, 0.7]];
export const kickAt = (t: number, shake = 1) => {
  let a = 0;
  for (const [t0, g] of KICKS) { const n = Math.floor((t - t0) * FPS + 1e-6); if (n >= 0 && n < 9) a += g * shake * (n % 2 ? -1 : 1) * (1 - n / 9) ** 1.5; }
  return a;
};
export const camAt = (id: number, f: number, shake = 1): Cam => {
  const cc = run(CAMS[id], f), a = kickAt(T(f), shake) + (id === 23 ? 0.25 * Math.sin(T(f) * 23) * shake : 0);
  let { look } = cc;
  const d: V3 = [look[0] - cc.pos[0], look[1] - cc.pos[1], look[2] - cc.pos[2]];
  const L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1, sd = Math.tan((cc.fov * Math.PI) / 360) * L;
  const t = T(f), dx = 0.006 * Math.sin(t * 0.9 + id), dy = 0.005 * Math.sin(t * 1.3 + 2 * id);
  look = [look[0] - (d[2] / h) * dx * sd, look[1] + dy * sd, look[2] + (d[0] / h) * dx * sd];
  if (!a) return { ...cc, look };
  const m = (3 / 640) * sd * a;
  return { ...cc, look: [look[0] - (d[2] / h) * m, look[1] + 0.6 * m, look[2] + (d[0] / h) * m], roll: cc.roll + a * 0.006 };
};
