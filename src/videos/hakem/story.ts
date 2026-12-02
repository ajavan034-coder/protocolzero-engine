// Timeline of "Hakem" (Persian narration [not in repo: hakem/vo.wav], 89.29 s, 30 fps). 19 scenes, every cut ~0.1 s
// before its word (word starts from faster-whisper, [not in repo: hakem/words.txt]).
// Places (metres):
//   city   — the square x/z -20..20 (fountain at 0,-2), clock tower at (0,-30), main street south z 20..130 (road x -4..4),
//            THE WALL with the framed portrait at WALL (west row, faces +x), the bakery at x -6.2 z 34 (faces +x).
//   home   — bedroom x 797..803 (bed along the x 797 wall, the radio on the nightstand), living room x 826.5..833.5 (TV).
//   school — classroom x 855..865, blackboard on z -4.
export const FPS = 30;
export const D0 = 0;
export const TOTAL = 2679; // 89.30 s (the end card is added in post by 3_finish.bat)
export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const F = (t: number) => Math.round(t * FPS);
/** word start times (s) the cuts and beats hang on */
export const W = {
  city2: 5.78, radio3: 11.88, tv3: 13.54, msg3: 15.48, square4: 18.38, baker5: 24.0, money5: 26.74, teacher6: 28.12, news7: 30.04,
  young8: 35.06, finally8: 36.48, old9: 39.18, seen9: 41.04, promise9: 42.30, noon10: 44.9, people11: 49.4, kids11: 50.7,
  dusk12: 53.8, frames12: 56.82, face12: 58.66, realize13: 60.3, notchanged13: 61.76, faces13: 63.16, but14: 65.44, talk14: 68.8,
  one15: 70.48, other16: 72.34, wait16: 73.46, look17: 74.36, idk17: 77.02, know18: 79.28, still18: 80.36, here18: 82.02, q19: 83.96,
};
export const PLACES = { WALL: 0 };
export const WALL: V3 = [-19.9, 3.4, 6];      // centre of the framed portrait on the west row (faces +x)
export const BAKERY: V3 = [-6.2, 0, 34];      // bakery front (faces +x)
export const TV: V3 = [830, 0.925, -2.7];     // TV screen centre-ish (screen plane at z -2.575)
export const RADIO1: V3 = [799.1, 0, -2.5];   // the bedroom nightstand (radio on top, y 0.55..0.8)
export const BED: V3 = [798.0, 0, -1.95];     // bed centre (head end at z -2.95)
export const SCH: V3 = [860, 0, 0];           // classroom centre
export const SW = 0.14;                       // sidewalk top

// ---------------- shots ----------------
export type Sky = "day" | "dawn" | "golden" | "dusk" | "night" | "none";
export type LightK = "day" | "golden" | "dusk" | "night" | "dark" | "dawn" | "morning" | "school" | "homeN" | "kitchen";
export type Loc = "city" | "home" | "school";
export type ShotDef = { id: number; scene: number; a: number; b: number; loc: Loc; light: LightK; sky: Sky; fogNear: number; fogFar: number; fog: string };
const HZ = "#c6d8ee", DZ = "#f0c8a0", GZ = "#f2b888", UZ = "#b88a90", NZ = "#141a30", MZ = "#e4dccc";
const c = (t: number) => Math.max(0, t - 0.1);
const CUT_AT: number[] = [0, W.city2, W.radio3, W.square4, W.baker5, W.teacher6, W.news7, W.young8, W.old9, W.noon10, W.people11, W.dusk12,
  W.realize13, W.but14, W.one15, W.other16, W.look17, W.know18, W.q19];
const SD: [Loc, LightK, Sky, number, number, string][] = [
  ["home", "morning", "none", 6, 40, MZ],      // 1  the young man wakes, reaches for the radio
  ["city", "dawn", "dawn", 80, 520, DZ],       // 2  the old city at dawn, the portrait everywhere
  ["home", "dark", "none", 4, 26, "#0a0c14"],  // 3  the dark living room, the TV's one line, the silent radio
  ["city", "day", "day", 60, 420, HZ],     // 4  the crowded square, confused groups
  ["city", "day", "day", 40, 320, HZ],     // 5  the baker opens his shutter, a loaf in hand
  ["school", "school", "none", 8, 40, MZ],     // 6  the teacher at the empty blackboard
  ["city", "day", "day", 30, 300, HZ],     // 7  the old newspaper seller
  ["city", "day", "day", 40, 320, HZ],         // 8  the young man shouts with joy
  ["city", "day", "day", 30, 300, HZ],         // 9  the old woman shakes her head
  ["city", "day", "day", 50, 380, HZ],         // 10 noon: shutters open one by one, bread carried home
  ["city", "day", "day", 40, 320, HZ],         // 11 children walk to school with their mothers
  ["city", "golden", "golden", 50, 380, GZ],   // 12 workers hang the NEW portrait in the same frame
  ["city", "golden", "golden", 30, 300, GZ],   // 13 the young man looks up, realising
  ["city", "dusk", "dusk", 50, 380, UZ],       // 14 the square at dusk, animated groups
  ["city", "dusk", "dusk", 30, 300, UZ],       // 15 a hopeful man
  ["city", "dusk", "dusk", 30, 300, UZ],       // 16 "wait and see"
  ["city", "dusk", "dusk", 30, 300, UZ],       // 17 the young man looks at the new portrait, thoughtful
  ["city", "night", "night", 90, 460, NZ],     // 18 the city at night, lit windows
  ["city", "night", "night", 40, 360, NZ],     // 19 the young man turns to the camera and asks
];
export const SHOTS: ShotDef[] = SD.map(([loc, light, sky, fn, ff, fog], i) => ({
  id: i + 1, scene: i + 1, a: F(c(CUT_AT[i])), b: i + 1 < CUT_AT.length ? F(c(CUT_AT[i + 1])) : TOTAL, loc, light, sky, fogNear: fn, fogFar: ff, fog }));
export const XFADE: Record<number, number> = { 2: 14, 12: 12, 18: 14 };
export const flashAt = (_f: number): { a: number; c: string } => ({ a: 0, c: "#fff" });
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- positions shared with cast.ts ----------------
export const P = {
  narrBed: [798.0, 0.52, -1.18] as V3,           // lying: root = feet end, head toward -z
  baker: [-4.45, SW, 34.6] as V3,
  teacher: [860.35, 0, -3.35] as V3,
  seller: [14.0, 0, 16.4] as V3,
  narr8: [1.4, 0, 7.0] as V3, oldW: [2.55, 0, 7.55] as V3,
  narrWall: [-15.6, 0, 6.7] as V3,
  manA: [6.2, 0, 4.2] as V3, manB: [7.25, 0, 3.3] as V3,
  narr19: [0.2, 0, 9.5] as V3,
};

export const SELLER_YAW = Math.atan2(-14.0, -16.4) + 0.25;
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
export const en = (i: number) => T(SHOTS[i - 1].b);
const lerp3 = (a: V3, b: V3, u: number): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
export const uIn = (i: number, t: number) => clamp01((t - st(i)) / Math.max(0.1, en(i) - st(i)));
/** scene 10: the camera tracks down the main street (z 30 -> 52) */
export const track10 = (t: number) => 28 + 20 * uIn(10, t);
/** scene 11: kids + mothers walking north on the east sidewalk */
export const walk11 = (t: number) => 64 - 1.05 * (t - st(11));

const CAMS: Record<number, Key[]> = {
  1: [ck(0, [799.75, 2.1, -0.7], [798.05, 0.92, -2.42], { fov: 40, dof: 8, rate: 0.0016 })],
  2: [mk(st(2), (t) => { const u = uIn(2, t); return { pos: [8 - 4 * u, 46 - 3 * u, 150 - 22 * u], look: [0, 10, -10 - 8 * u], fov: 46, dof: 0 }; })],
  3: [mk(st(3), (t) => { const u = glide(uIn(3, t)); return { pos: [830.7, 1.22, 0.9], look: [830.15, 0.88, -2.6], fov: 46 - 14 * u, dof: 4 }; })],
  4: [mk(st(4), (t) => { const u = uIn(4, t); return { pos: [-4 + 8 * u, 8.5, 19.2], look: [-2.5 + 5 * u, 0.4, 2], fov: 46, dof: 0 }; })],
  5: [ck(st(5), [-0.2, 1.6, 38.6], [-4.6, 1.75, 34.3], { fov: 44, dof: 8, rate: 0.0008 })],
  6: [ck(st(6), [861.2, 2.35, 4.4], [860.3, 1.45, -3.8], { fov: 46, dof: 4, rate: 0.0035 })],
  7: [mk(st(7), (t) => { const u = glide((t - st(7) - 1.0) / 2.4), y = SELLER_YAW, s = P.seller; return { pos: [s[0] + Math.sin(y) * 3.0 + 0.3, 0.95 + 0.45 * u, s[2] + Math.cos(y) * 3.0], look: [s[0] + Math.sin(y) * 0.3, 0.85 + 0.55 * u, s[2] + Math.cos(y) * 0.3], fov: 38, dof: 6 }; })],
  8: [ck(st(8), [2.05, 0.5, 10.4], [1.4, 1.95, 7.0], { fov: 46, dof: 6, rate: 0.0018 })],
  9: [ck(st(9), [3.95, 1.62, 10.75], [2.45, 1.55, 7.6], { fov: 38, dof: 10, rate: 0.0011 })],
  10: [mk(st(10), (t) => { const z = track10(t); return { pos: [-0.6, 2.3, z - 12], look: [0.4, 1.6, z + 12], fov: 50, dof: 0 }; })],
  11: [mk(st(11), (t) => { const z = walk11(t); return { pos: [-0.4, 1.45, z - 3.2], look: [4.6, 1.0, z - 0.6], fov: 44, dof: 4 }; })],
  12: [ck(st(12), [-12.8, 2.5, 10.8], [-19.4, 2.6, 6.4], { fov: 42, dof: 0, rate: 0 })],
  13: [ck(st(13), [-18.6, 1.3, 7.9], [-15.6, 1.62, 6.7], { fov: 38, dof: 10, rate: 0.0016 })],
  14: [mk(st(14), (t) => { const u = uIn(14, t); return { pos: [4 - 8 * u, 8.5, 19.2], look: [2.5 - 5 * u, 0.4, 2], fov: 46, dof: 0 }; })],
  15: [ck(st(15), add(P.manA, [2.3, 1.62, 2.4]), add(P.manA, [0.3, 1.45, 0]), { fov: 40, dof: 10, rate: 0.0016 })],
  16: [ck(st(16), add(P.manA, [-0.35, 1.8, 2.3]), add(P.manB, [-0.3, 1.45, 0]), { fov: 42, dof: 10, rate: 0 })],
  17: [ck(st(17), [-18.7, 1.45, 8.3], [-15.6, 1.62, 6.7], { fov: 38, dof: 10, rate: 0 })],
  18: [mk(st(18), (t) => { const u = uIn(18, t); return { pos: [-22 + 4 * u, 34 + 9 * u, 118 - 20 * u], look: [0, 6, 0 - 6 * u], fov: 48, dof: 0 }; })],
  19: [ck(st(19), add(P.narr19, [0.3, 1.55, 4.4]), add(P.narr19, [0, 1.35, 0]), { fov: 42, dof: 10, rate: 0.0016 })],
};
void lerp3;
export const camAt = (id: number, f: number, _shake = 1): Cam => {
  const cc = run(CAMS[id], f);
  let { look } = cc;
  const d: V3 = [look[0] - cc.pos[0], look[1] - cc.pos[1], look[2] - cc.pos[2]];
  const L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1, sd = Math.tan((cc.fov * Math.PI) / 360) * L;
  const t = T(f), dx = 0.004 * Math.sin(t * 0.9 + id), dy = 0.003 * Math.sin(t * 1.3 + 2 * id);
  look = [look[0] - (d[2] / h) * dx * sd, look[1] + dy * sd, look[2] + (d[0] / h) * dx * sd];
  return { ...cc, look };
};
