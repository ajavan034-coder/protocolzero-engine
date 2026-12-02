// Timeline of "خرس گمشده" (the lost bear) — Persian narration [not in repo: bear/vo.wav] (52.10 s, 30 fps), 16 scenes
// (scene 13 and 16 are two shots each). Every cut ~0.1 s before its word (word starts: faster-whisper + silence scan,
// [not in repo: bear/words.txt]).
// Places (metres):
//   street — origin; road x -4..4 along z, sidewalks to x +-6.2 (top SW), steps STEPS (west, z 52), palms from z 110.
//   park   — x 400 (PK), path along z, the rain bench BENCH, the apartment building APT (front z -40, green awning).
//   sea    — x -400 (SEA), the promenade, railing at x -394.2, the sea beyond (+x).
//   market — x 800 (MK), stalls along z, the hungry boy's crate at (802.75..803.35, MK z).
//   school — x 1200 (SCH), the classroom (desks face -z).
//   stair  — x 1600 (STR), three flights (y 0 -> 9), the grey door DOOR at y 9 (z -6.4), the hallway behind it (-z).
export const FPS = 30;
export const D0 = 0;
export const VO_END = 1563; // 52.10 s: the narration ends here
/** + the silent payoff (shots 19-20: the bear goes to the little girl's empty bed), 177 frames; no end card in post */
export const TOTAL = 1740; // 58.00 s
export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const F = (t: number) => Math.round(t * FPS);
/** word start times (s) the cuts and beats hang on */
export const W = {
  bill2: 4.88, umb3: 7.5, arrow3: 8.82, rain4: 9.72, ethan5: 11.3, food6: 13.68, pencil7: 16.1, day8: 19.25, around9: 23.55,
  let10: 26.1, bear10: 27.42, ran11: 29.58, apt12: 31.62, bear13: 33.16, door13: 34.44, knock14: 36.22, woman14: 37.2, ask14: 38.4,
  stare15: 40.94, daughter15: 42.72, same15: 43.28, look16: 45.38, walls16: 47.06, but16: 49.6, still16: 50.7,
  free19: 52.2, room20: 54.6, // the silent payoff (cut times +0.1, like the word starts)
};
export const SW = 0.14;                        // sidewalk top
export const STEPS: V3 = [-5.6, 0, 52];         // the stone steps (west side)
export const PK: V3 = [400, 0, 0];
export const BENCH: V3 = [403.2, 0, 10];        // the rain bench (faces -x)
export const APT: V3 = [400, 0, -40];           // apartment front centre (faces +z)
export const SEA: V3 = [-400, 0, 0];
export const MK: V3 = [800, 0, -6];
export const SCH: V3 = [1200, 0, 0];
export const STR: V3 = [1600, 0, 0];
export const DOOR: V3 = [1601.4, 9, -6.4];      // centre of the door opening (hinge at x -0.5)

// ---------------- shots ----------------
export type Sky = "day" | "sunny" | "rain" | "golden" | "none";
export type LightK = "day" | "golden" | "dusk" | "morning" | "school" | "homeN" | "kitchen";
export type Loc = "street" | "park" | "sea" | "market" | "school" | "stair";
export type ShotDef = { id: number; scene: number; a: number; b: number; loc: Loc; light: LightK; sky: Sky; fogNear: number; fogFar: number; fog: string };
const HZ = "#c6d8ee", SZ = "#d8ecf8", RZ = "#9aa4b0", GZ = "#f2b888", IZ = "#d8d0c0";
const c = (t: number) => Math.max(0, t - 0.1);
const CUT_AT: number[] = [0, W.bill2, W.umb3, W.rain4, W.ethan5, W.food6, W.pencil7, W.day8, W.around9, W.let10, W.ran11, W.apt12, W.bear13, W.door13,
  W.knock14, W.stare15, W.look16, W.but16, W.free19, W.room20];
const SCN = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 13, 14, 15, 16, 16, 17, 18];
const SD: [Loc, LightK, Sky, number, number, string][] = [
  ["street", "day", "day", 40, 320, HZ],       // 1  the man in the grey suit, the bill slips and flies
  ["street", "day", "day", 40, 320, HZ],       // 2  the bill floats into the homeless man's hands
  ["street", "day", "sunny", 40, 340, SZ],     // 3  the umbrella drops and shoots away (palms)
  ["park", "morning", "rain", 12, 90, RZ],     // 4  the soaked teen on the bench, the umbrella lands
  ["sea", "day", "sunny", 60, 600, SZ],        // 5  Ethan on the promenade
  ["market", "day", "day", 30, 260, HZ],       // 6  the burger flies to the hungry boy
  ["school", "school", "none", 8, 40, IZ],     // 7  the red pencil
  ["street", "golden", "golden", 30, 300, GZ], // 8  the teddy bear on the sidewalk
  ["street", "golden", "golden", 30, 300, GZ], // 9  Ethan holds it, looks around
  ["street", "golden", "golden", 40, 340, GZ], // 10 he lets go, it shoots down the street
  ["park", "golden", "golden", 30, 300, GZ],   // 11 the chase through the park
  ["park", "golden", "golden", 40, 340, GZ],   // 12 the apartment building
  ["stair", "kitchen", "none", 6, 40, IZ],     // 13a the stairwell (bottom)
  ["stair", "kitchen", "none", 6, 40, IZ],     // 13b the stairwell (top, the grey door)
  ["stair", "homeN", "none", 6, 40, IZ],       // 14 the knock, the woman
  ["stair", "homeN", "none", 6, 40, IZ],       // 15 her close-up
  ["stair", "homeN", "none", 6, 40, IZ],       // 16a the posters
  ["stair", "homeN", "none", 6, 40, IZ],       // 16b the bear tugs
  ["stair", "homeN", "none", 6, 40, IZ],       // 17 (silent) it tugs free, floats past the woman, down the poster hallway
  ["stair", "homeN", "none", 6, 40, IZ],       // 18 (silent) the little girl's bedroom: it settles on the empty bed's pillow
];
export const SHOTS: ShotDef[] = SD.map(([loc, light, sky, fn, ff, fog], i) => ({
  id: i + 1, scene: SCN[i], a: F(c(CUT_AT[i])), b: i + 1 < CUT_AT.length ? F(c(CUT_AT[i + 1])) : TOTAL, loc, light, sky, fogNear: fn, fogFar: ff, fog }));
export const XFADE: Record<number, number> = { 5: 10, 8: 12 };
export const flashAt = (_f: number): { a: number; c: string } => ({ a: 0, c: "#fff" });
/** black dips (HTML overlay over the canvases): before the bear's story begins, and before the stairwell */
export const blackAt = (f: number) => {
  const dip = (cf: number, half: number) => clamp01(1 - Math.abs(f - cf) / half);
  return Math.max(dip(SHOTS[12].a, 4), clamp01((f - (TOTAL - 16)) / 15)); // + a slow fade out over the last half second
};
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
  suit1: [-4.75, SW, 29.0] as V3,          // scene 1: walks +z on the west sidewalk
  old2: [-5.72, SW, 52.0] as V3,          // scene 2: sits on the steps (faces +x)
  suit3: [5.05, SW, 162.5] as V3,         // scene 3: walks -z on the east sidewalk (palms)
  teen4: [403.2, 0, 10] as V3,            // scene 4: on the bench, faces -x
  ethan5: [-395.4, 0, 0] as V3,           // scene 5: faces -x (toward the land), the sea behind
  ethan6: [800.3, 0, 7.5] as V3, boy6: [803.05, 0, -6.0] as V3,
  ethan7: [1198.25, 0, 1.12] as V3, mate7: [1199.45, 0, 1.12] as V3,
  bear8: [5.25, SW, 40] as V3,
  ethan9: [5.0, SW, 41.2] as V3,
  ethan14: [1601.35, 9, -5.35] as V3, woman14: [1601.4, 9, -7.05] as V3,
};
// ---------------- the stairwell path (scene 13): s metres from the bottom -> position on the treads ----------------
const STAIR_PTS: V3[] = [
  [1600.65, 0, 1.5], [1600.65, 0, 0], [1600.65, 3, -4.8], [1600.65, 3, -5.6], [1602.2, 3, -5.6], [1602.2, 3, -4.8], [1602.2, 6, 0],
  [1602.2, 6, 0.45], [1600.65, 6, 0.45], [1600.65, 6, 0], [1600.65, 9, -4.8], [1601.35, 9, -5.4],
];
const STAIR_L = STAIR_PTS.slice(1).map((p, i) => Math.hypot(p[0] - STAIR_PTS[i][0], p[1] - STAIR_PTS[i][1], p[2] - STAIR_PTS[i][2]));
export const STAIR_LEN = STAIR_L.reduce((a, b) => a + b, 0);
export const stairAt = (s: number): { pos: V3; yaw: number } => {
  let d = Math.max(0, Math.min(STAIR_LEN - 1e-4, s));
  for (let i = 0; i < STAIR_L.length; i++) {
    if (d <= STAIR_L[i]) {
      const a = STAIR_PTS[i], b = STAIR_PTS[i + 1], u = d / STAIR_L[i];
      return { pos: [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u], yaw: Math.atan2(b[0] - a[0], b[2] - a[2]) };
    }
    d -= STAIR_L[i];
  }
  return { pos: STAIR_PTS[STAIR_PTS.length - 1], yaw: Math.PI };
};
/** scene 13: the bear's / Ethan's distance along the stairs at time t (Ethan ~2.6 m behind, both stop at the door) */
export const bearS13 = (t: number) => STAIR_LEN * smooth((t - (W.bear13 - 0.3)) / (W.knock14 - W.bear13 - 0.2)) ;
export const ethanS13 = (t: number) => Math.max(0, Math.min(STAIR_LEN - 0.35, bearS13(t - 0.35) - 2.2));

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
export const lerp3 = (a: V3, b: V3, u: number): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
type KO = { fov?: number; dof?: number; roll?: number; rate?: number; cut?: boolean; dur?: number };
const ck = (t: number, pos: V3, look: V3, o: KO = {}): Key => ({ f: F(t), cut: o.cut ?? true, dur: o.dur,
  s: (f) => dolly(pos, look, pushK(f, F(t), o.rate ?? 0.0012), { fov: o.fov ?? 40, dof: o.dof ?? 6, roll: o.roll ?? 0 }) });
const mk = (t: number, fn: (tt: number) => Shot, o: KO = {}): Key => ({ f: F(t), cut: o.cut ?? true, dur: o.dur, s: (f) => ({ fov: 40, dof: 6, ...fn(T(f)) }) });
export const st = (i: number) => T(SHOTS[i - 1].a);
export const en = (i: number) => T(SHOTS[i - 1].b);
export const uIn = (i: number, t: number) => clamp01((t - st(i)) / Math.max(0.1, en(i) - st(i)));

// ---- moving things the cameras follow (shared with cast.ts) ----
/** scene 1: the suit man walks +z at 1.1 m/s */
export const suit1Z = (t: number) => P.suit1[2] + 1.1 * (t - st(1));
/** scene 1/2: the bill — slips at 1.9 s into scene 1, drifts up and ahead; scene 2: floats down into the old man's hands */
export const billAt = (t: number): { pos: V3; rot: V3 } => {
  if (t < W.bill2 - 0.1) {
    const u = Math.max(0, t - (st(1) + 1.9)), z = suit1Z(st(1) + 1.9) + 0.6 * u + 0.25 * u * u;
    return { pos: [-5.05 + 0.35 * Math.sin(u * 2.1), 1.05 + 0.55 * u + 0.12 * Math.sin(u * 5), z], rot: [0.3 * Math.sin(u * 3.2), u * 1.4, 0.6 * Math.sin(u * 4.1)] };
  }
  const u = smooth((t - st(2)) / 1.9), hand: V3 = [-5.08, 0.86, 52.0], top: V3 = [-4.3, 2.6, 51.0];
  const p = lerp3(top, hand, u), w = (1 - u);
  return { pos: [p[0] + 0.35 * Math.sin(t * 3.1) * w, p[1], p[2] + 0.3 * Math.sin(t * 2.3) * w], rot: [(-0.95) * u + 0.5 * Math.sin(t * 4) * w, 0.4 + 1.0 * w * Math.sin(t * 1.7), 0.4 * w * Math.sin(t * 3.7)] };
};
/** scene 3: the umbrella — dropped at drop3, hangs, then shoots away -z */
export const drop3 = () => st(3) + 0.5;
export const umb3 = (t: number): V3 => {
  const z0 = P.suit3[2] - 1.0 * (drop3() - st(3)), u = t - drop3();
  if (u < 0) return [P.suit3[0] - 0.3, 0.95, z0];
  const fall = Math.min(u, 0.25), hang = 0.95 - 1.4 * fall * fall;
  const go = Math.max(0, t - (W.arrow3 - 0.08));
  return [P.suit3[0] - 0.3 - 1.2 * go, hang + 0.8 * Math.min(go, 0.5), z0 - 30 * go * go - 6 * go];
};
/** scene 6: the burger flies from Ethan's hand to the boy (u 0..1 over the flight) */
export const burgerU = (t: number) => smooth((t - (st(6) + 0.9)) / 1.4);
export const burgerAt = (t: number): V3 => {
  const u = burgerU(t), a: V3 = [P.ethan6[0] - 0.25, 1.0, P.ethan6[2] + 0.35], b: V3 = [P.boy6[0] - 0.45, 0.95, P.boy6[2] + 0.05];
  const p = lerp3(a, b, u);
  return [p[0] + 1.4 * Math.sin(u * Math.PI * 2) * (1 - u), p[1] + 1.9 * Math.sin(u * Math.PI) + 0.25 * Math.sin(u * 14) * (1 - u), p[2]];
};
/** scene 10: release time and the bear's flight down the street (+z) */
export const rel10 = () => st(10) + 0.55;
export const go10 = () => W.bear10 - 0.05;
export const bear10 = (t: number): V3 => {
  const h: V3 = [4.55, 1.22, 40.55];
  if (t < go10()) return [h[0], h[1] + (t > rel10() ? 0.05 * Math.sin((t - rel10()) * 6) + 0.06 : 0), h[2]];
  const u = t - go10();
  return [h[0] - 1.6 * Math.min(1, u), h[1] + 0.2 * Math.min(1, u), h[2] + 8 * u + 22 * u * u];
};
/** scene 11: Ethan runs -z along the park path at 5.2 m/s; the bear 4 m ahead */
export const run11 = (t: number) => 58 - 5.2 * (t - st(11));
/** scene 12: the bear zooms into the door */
export const bear12 = (t: number): V3 => { const u = smooth((t - st(12) - 0.1) / 1.0); return lerp3([401.5, 1.2, -26], [400, 1.25, -40.4], u); };

/** the little girl's bedroom, through the doorway in the hallway's end wall (z -12.4) */
export const KID = { doorX0: 1600.95, doorX1: 1601.85, wallZ: -12.4, x0: 1599.4, x1: 1605.2, z1: -17.0 };
export const PILLOW: V3 = [1602.7, 9.585, -12.86];   // where the bear comes to rest (its base)
const cr = (p0: V3, p1: V3, p2: V3, p3: V3, u: number): V3 => p1.map((_, i) => { const a = p0[i], b = p1[i], c2 = p2[i], d = p3[i];
  return 0.5 * (2 * b + (-a + c2) * u + (2 * a - 5 * b + 4 * c2 - d) * u * u + (-a + 3 * b - 3 * c2 + d) * u * u * u); }) as V3;
const path = (pts: V3[], u: number): V3 => { const n = pts.length - 1, x = clamp01(u) * n, i = Math.min(n - 1, Math.floor(x));
  return cr(pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(n, i + 2)], x - i); };
/** shot 19: the bear tugs (0..0.35 s), slips free and floats over the woman's shoulder, down the hallway into the bedroom door */
export const FREE19 = 0.35;
export const bear19 = (t: number): { pos: V3; fly: number } => {
  const u0 = t - st(19);
  if (u0 < FREE19) return { pos: [1601.4, 10.14, -5.9 - 0.1 * Math.abs(Math.sin(u0 * 10))], fly: 0 };
  const u = smooth((u0 - FREE19) / 2.05);
  return { pos: path([[1601.4, 10.14, -5.95], [1601.7, 10.76, -7.25], [1601.5, 10.45, -9.9], [1601.4, 10.22, -12.75]], u), fly: smooth((u0 - FREE19) / 0.4) };
};
/** shot 20: in through the doorway, an easing arc down onto the pillow (lands at ~1.5 s), then still */
export const LAND20 = 1.5;
export const bear20 = (t: number): { pos: V3; settle: number } => {
  const u0 = t - st(20), x = clamp01(u0 / LAND20), u = 1 - Math.pow(1 - x, 2.4);
  const p = path([[1601.4, 10.22, -12.3], [1601.95, 10.2, -12.62], [1602.45, 9.95, -12.84], PILLOW], u);
  const bob = u0 > LAND20 ? 0.012 * Math.sin((u0 - LAND20) * 9) * Math.exp(-(u0 - LAND20) * 5) : 0;
  return { pos: [p[0], p[1] + bob, p[2]], settle: smooth((x - 0.45) / 0.55) };
};

const CAMS: Record<number, Key[]> = {
  1: [mk(st(1), (t) => { const z = suit1Z(t), u = uIn(1, t); return { pos: [-3.9, 0.55, z + 4.3 - 0.6 * u], look: [-4.75, 1.3 + 0.45 * u, z + 0.3 + 0.6 * u], fov: 44, dof: 6 }; })],
  2: [ck(st(2), [-3.35, 1.0, 53.6], [-5.6, 1.02, 52.0], { fov: 38, dof: 8, rate: 0.0018 })],
  3: [mk(st(3), (t) => { const u = glide((t - (W.arrow3 - 0.05)) / 0.5), p = umb3(t), m: V3 = [P.suit3[0] - 0.2, 1.25, P.suit3[2] - 1.0 * Math.min(t - st(3), 1.0) - 0.3];
    return { pos: [2.6, 0.45, 156.6], look: lerp3(m, [p[0], Math.max(0.8, p[1]), Math.min(p[2], 150)], u), fov: 44, dof: 0 }; })],
  4: [ck(st(4), [400.3, 1.75, 11.5], [403.1, 1.05, 10.0], { fov: 40, dof: 6, rate: 0.001 })],
  5: [ck(st(5), [-400.6, 0.5, 1.1], [-395.4, 1.55, 0], { fov: 42, dof: 6, rate: 0.003 })],
  6: [mk(st(6), (t) => { const b = burgerAt(t), u = burgerU(t), k = smooth((u - 0.05) / 0.5); return { pos: [799.6, 1.75, 2.6], look: lerp3([800.3, 1.35, 7.5], [b[0], Math.max(0.8, b[1] - 0.2), b[2]], k), fov: 44, dof: 0 }; })],
  7: [ck(st(7), [1199.0, 1.5, -2.35], [1198.85, 0.78, 0.95], { fov: 44, dof: 4, rate: 0.001 })],
  8: [ck(st(8), [3.95, 1.45, 40.75], [5.5, 0.3, 40.0], { fov: 40, dof: 8, rate: 0.0016 })],
  9: [ck(st(9), [2.4, 1.5, 43.6], [5.0, 1.5, 41.2], { fov: 40, dof: 8, rate: 0.0022 })],
  10: [mk(st(10), (t) => { const b = bear10(t), u = glide((t - go10() + 0.05) / 0.38);
    return { pos: [3.25, 1.32, 39.6], look: lerp3([4.5, 1.2, 40.5], [b[0], b[1], Math.min(b[2], 75)], u), fov: 40 - 4 * u, dof: 0 }; })],
  11: [mk(st(11), (t) => { const z = run11(t); return { pos: [405.4, 1.45, z - 1.15], look: [400.2, 1.15, z - 1.15], fov: 46, dof: 0 }; })],
  12: [mk(st(12), (t) => { const u = glide((t - st(12) - 0.7) / 0.8); return { pos: [401.8, 0.25, -31.5], look: [400.2, 1.6 + 15 * u, -40], fov: 52, dof: 0 }; })],
  13: [mk(st(13), (t) => { const e = stairAt(ethanS13(t)).pos; return { pos: [1602.45, 0.45, 1.45], look: [1600.8, Math.min(4.2, e[1] + 1.3), Math.max(-4.8, e[2] - 0.8)], fov: 52, dof: 0 }; })],
  14: [ck(st(14), [1602.6, 6.55, 1.45], [1600.9, 9.4, -4.6], { fov: 50, dof: 0, rate: 0.0015 })],
  15: [ck(st(15), [1602.3, 10.4, -3.85], [1601.3, 10.4, -6.9], { fov: 42, dof: 5, rate: 0.0012 })],
  16: [ck(st(16), [1601.85, 10.12, -5.8], [1601.42, 10.5, -7.05], { fov: 44, dof: 8, rate: 0.0012 })],
  17: [mk(st(17), (t) => { const u = glide((t - st(17) - 0.2) / 3.2); return { pos: lerp3([1601.2, 10.45, -5.6], [1601.65, 10.35, -7.6], u), look: lerp3([1601.4, 10.5, -8], [1601.0, 10.25, -12.3], u), fov: 44, dof: 0 }; })],
  18: [ck(st(18), [1601.8, 10.2, -6.3], [1601.35, 10.0, -5.5], { fov: 52, dof: 4, rate: 0.0012 })],
  // over Ethan's right shoulder: the bear slips free, sails past the woman and down the poster hallway; the camera eases in and tightens
  19: [mk(st(19), (t) => { const b = bear19(t).pos, u = glide((t - st(19) - 0.25) / 2.0), k = smooth((t - st(19) - FREE19 + 0.1) / 0.5);
    return { pos: lerp3([1602.38, 10.8, -4.6], [1601.82, 10.52, -5.0], u), look: lerp3([1601.45, 10.25, -6.0], [b[0], b[1] + 0.04, b[2]], k), fov: 46 - 16 * u, dof: 0 }; })],
  // the bedroom, side-on to the bed with the doorway behind the pillow: follow the bear in, then a slow push-in hold
  20: [mk(st(20), (t) => { const b = bear20(t), u0 = t - st(20), k = smooth(u0 / 1.2), push = glide((u0 - 0.6) / 3.0);
    const tgt: V3 = [PILLOW[0], PILLOW[1] + 0.2, PILLOW[2]], look = lerp3([b.pos[0], b.pos[1] + 0.12, b.pos[2]], tgt, k);
    return { pos: lerp3([1604.5, 10.08, -13.52], [1603.78, 9.96, -13.28], push), look: [look[0], look[1] + 0.06 * push, look[2]], fov: 44, dof: 0 }; })],
};
export const camAt = (id: number, f: number, _shake = 1): Cam => {
  const cc = run(CAMS[id], f);
  let { look } = cc;
  const d: V3 = [look[0] - cc.pos[0], look[1] - cc.pos[1], look[2] - cc.pos[2]];
  const L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1, sd = Math.tan((cc.fov * Math.PI) / 360) * L;
  const t = T(f), dx = 0.004 * Math.sin(t * 0.9 + id), dy = 0.003 * Math.sin(t * 1.3 + 2 * id);
  look = [look[0] - (d[2] / h) * dx * sd, look[1] + dy * sd, look[2] + (d[0] / h) * dx * sd];
  return { ...cc, look };
};
