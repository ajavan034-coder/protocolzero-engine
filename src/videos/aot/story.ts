// Timeline of the giant-wall short: 13 shots timed to [not in repo: aot/segs.json] (voice 63.95 s, 30 fps).
// Camera grammar kept from the bridge template: smootherstep glides, every hold creeps, cuts on big jumps,
// flip kicks on impacts. All characters are our own original designs (see cast.ts).
export const FPS = 30;
export const TOTAL = 1920; // 64.0 s (the end card is added in post)
export const D0 = 0; // ground height (build.ts houses sit on it)
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 3;

// ---------------- world constants ----------------
export const WALL_H = 50;
export const R_OUT = 300, R_MID = 200, R_IN = 110; // three concentric walls
export const WALL_T = 8; // thickness
export const BREACH: V3 = [0, 0, R_OUT]; // the gate district faces +z
export const HOLE_W = 16, HOLE_H = 20;
export const KICK_T = 24.44; // "لگد"
export const PLUG_T = 55.04; // "بست"
export const MARKET: V3 = [0, 0, 252];
export const YARD: V3 = [-150, 0, -60]; // training ground (inside the middle wall)
export const STREET: V3 = [30, 0, 262]; // the boy's street

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type Sky = "storm" | "sunset" | "day" | "mist" | "smoke" | "clear";
export type ShotDef = { id: number; a: number; b: number; light: Light; sky: Sky; fogNear?: number; fogFar?: number; sunAz?: number; sunEl?: number };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 176, light: "golden", sky: "storm", sunAz: 150, sunEl: 10 },
  { id: 2, a: 176, b: 304, light: "day", sky: "day", fogNear: 400, fogFar: 2600, sunAz: 120, sunEl: 40 },
  { id: 3, a: 304, b: 480, light: "day", sky: "mist", fogNear: 10, fogFar: 170, sunAz: 140, sunEl: 35 },
  { id: 4, a: 480, b: 600, light: "golden", sky: "clear", sunAz: 150, sunEl: 32 },
  { id: 5, a: 600, b: 801, light: "golden", sky: "sunset", fogNear: 60, fogFar: 700, sunAz: 155, sunEl: 10 },
  { id: 6, a: 801, b: 853, light: "golden", sky: "sunset", fogNear: 40, fogFar: 500, sunAz: 40, sunEl: 10 },
  { id: 7, a: 853, b: 1011, light: "golden", sky: "smoke", fogNear: 20, fogFar: 260, sunAz: 120, sunEl: 12 },
  { id: 8, a: 1011, b: 1110, light: "golden", sky: "storm", fogNear: 40, fogFar: 600, sunAz: 150, sunEl: 12 },
  { id: 9, a: 1110, b: 1232, light: "day", sky: "day", sunAz: 110, sunEl: 45 },
  { id: 10, a: 1232, b: 1360, light: "day", sky: "smoke", fogNear: 30, fogFar: 420, sunAz: 120, sunEl: 35 },
  { id: 11, a: 1360, b: 1522, light: "golden", sky: "smoke", fogNear: 30, fogFar: 420, sunAz: 120, sunEl: 14 },
  { id: 12, a: 1522, b: 1700, light: "day", sky: "day", fogNear: 60, fogFar: 700, sunAz: 120, sunEl: 35 },
  { id: 13, a: 1700, b: TOTAL, light: "golden", sky: "clear", fogNear: 300, fogFar: 5200, sunAz: 22, sunEl: 9 },
];
/** crossfades at place / time changes */
export const XFADE: Record<number, number> = { 9: 10, 13: 0 };
/** white flashes: after the hook, the giant appearing, the hero's change */
export const FLASHES = [176, 683, 1476];
export const FLASH_AT = FLASHES[0];
export const flashAt = (f: number) => {
  let a = 0;
  for (const s of FLASHES) if (f >= s && f < s + 5) a = Math.max(a, [1, 0.8, 0.55, 0.3, 0.12][f - s]);
  return a;
};

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
const mix = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3, look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k,
});
const full = (c: Shot): Cam => ({ fov: 40, roll: 0, ...c });
const run = (keys: Key[], f: number) => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? full(k.s(f)) : mix(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 24)));
  }
  return cur;
};
const T = (f: number) => f / FPS;
const pushK = (f: number, f0: number, rate: number, punch = 0, n = 35) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++) s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
  return Math.exp(-s);
};
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });
const zoom = (pos: V3, look: V3, fov: number, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos, look, fov: (360 / Math.PI) * Math.atan(Math.tan((fov * Math.PI) / 360) * k), ...rest });
const rolled = (s: (f: number) => Shot, roll: number) => (f: number): Shot => ({ ...s(f), roll });

const Z = BREACH[2] - WALL_T / 2; // inner face of the outer wall
// hero giant path in shot 12 and the boulder
export const HERO12 = (t: number): V3 => { const u = smooth((t - 50.9) / 4.0); return [2 + (0 - 2) * u, 0, 262 + (Z - 9 - 262) * u]; };

const CAMS: Record<number, Key[]> = {
  1: [ // low angle at the inner face of the wall, townsfolk tiny at its foot
    { f: 0, s: (f) => zoom([9, 1.5, 232], [0, 17, Z], 58, pushK(f, 0, 0.0015)) },
    { f: 92, dur: 30, s: (f) => zoom([5, 1.2, 236], [0, 19, Z], 56, pushK(f, 92, 0.002), { roll: -0.06 }) },
    { f: 108, cut: true, s: (f) => zoom([4, 1.2, 244], [0, 21, Z], 54, pushK(f, 108, 0.0025, 0.006, 30), { roll: 0.05 }) },
  ],
  2: [ // aerial of the three rings
    { f: 176, s: (f) => dolly([160, 470, 640], [0, 0, 40], pushK(f, 176, 0.0015), { fov: 46 }) },
    { f: 240, dur: 40, s: (f) => dolly([110, 380, 560], [0, 0, 80], pushK(f, 240, 0.0015), { fov: 44, roll: 0.03 }) },
  ],
  3: [ // giants outside, wall behind them, misty
    { f: 304, s: (f) => dolly([10, 2.8, 392], [-1, 12, 330], pushK(f, 304, 0.0018), { fov: 54 }) },
    { f: 374, cut: true, s: (f) => dolly([0.5, 5.0, 370], [-2.4, 8.4, 355], pushK(f, 374, 0.002, 0.006, 30), { fov: 42, roll: -0.04 }) },
    { f: 430, dur: 30, s: (f) => dolly([2.5, 4.4, 373], [-2.4, 8.8, 356], pushK(f, 430, 0.0025), { fov: 44, roll: 0.03 }) },
  ],
  4: [ // market square, golden
    { f: 480, s: (f) => dolly([9, 3.6, 234], [0, 2.0, 256], pushK(f, 480, 0.002), { fov: 52 }) },
    { f: 540, dur: 30, s: (f) => dolly([-5, 1.7, 239], [1, 2.0, 252], pushK(f, 540, 0.0025), { fov: 46, roll: 0.035 }) },
  ],
  5: [ // the huge one over the wall, the kick
    { f: 600, s: (f) => zoom([-14, 2.2, 222], [0, 34, Z], 52, pushK(f, 600, 0.0015)) },
    { f: 681, cut: true, s: (f) => zoom([-10, 1.8, 214], [0, 52, Z], 58, pushK(f, 681, 0.002, 0.005, 30), { roll: -0.04 }) },
    { f: 731, cut: true, s: (f) => zoom([6, 2.0, 238], [0, 14, Z], 54, pushK(f, 731, 0.003), { roll: 0.05 }) },
    { f: 760, dur: 24, s: (f) => zoom([6, 2.0, 238], [0, 12, Z], 54, pushK(f, 731, 0.003), { roll: -0.02 }) },
  ],
  6: [ // giants walking in, people running at the lens
    { f: 801, s: (f) => dolly([10, 2.2, 246], [0, 6, 286], pushK(f, 801, 0.003), { fov: 50, roll: 0.03 }) },
  ],
  7: [ // the boy and his mother, then his face
    { f: 853, s: (f) => dolly([STREET[0] + 3.2, 1.6, STREET[2] - 8.0], [STREET[0] - 0.4, 1.6, STREET[2]], pushK(f, 853, 0.002), { fov: 44 }) },
    { f: 940, dur: 26, s: (f) => dolly([STREET[0] + 2.6, 1.3, STREET[2] - 7.5], [STREET[0] - 0.4, 2.3, STREET[2] + 0.5], pushK(f, 940, 0.002), { fov: 48, roll: -0.03 }) },
    { f: 974, cut: true, s: (f) => dolly([STREET[0] + 0.55, 0.8, STREET[2] - 4.4], [STREET[0] + 0.5, 0.8, STREET[2] - 2.5], pushK(f, 974, 0.003), { fov: 38, roll: 0.03 }) },
  ],
  8: [ // low angle, angry and determined, wall + storm behind
    { f: 1011, s: (f) => dolly([STREET[0] + 0.62, 0.3, STREET[2] - 4.9], [STREET[0] + 0.5, 1.15, STREET[2] - 2.5], pushK(f, 1011, 0.0025), { fov: 42 }) },
    { f: 1040, dur: 30, s: (f) => dolly([STREET[0] + 0.55, 0.35, STREET[2] - 4.3], [STREET[0] + 0.5, 1.12, STREET[2] - 2.5], pushK(f, 1040, 0.003, 0.006, 30), { fov: 40, roll: 0.045 }) },
  ],
  9: [ // training yard, five years later
    { f: 1105, s: (f) => dolly([YARD[0] + 2.5, 1.7, YARD[2] - 9.5], [YARD[0], 1.3, YARD[2]], pushK(f, 1105, 0.002), { fov: 44 }) },
    { f: 1168, dur: 30, s: (f) => dolly([YARD[0] - 0.8, 1.5, YARD[2] - 5.8], [YARD[0] + 0.1, 1.45, YARD[2]], pushK(f, 1168, 0.002), { fov: 40, roll: 0.03 }) },
  ],
  10: [ // the siege: giants in the streets, soldiers on ropes
    { f: 1232, s: (f) => dolly([-16, 16, 228], [0, 9, 268], pushK(f, 1232, 0.002), { fov: 50 }) },
    { f: 1300, dur: 30, s: (f) => dolly([-11, 12, 236], [2, 9, 268], pushK(f, 1300, 0.002), { fov: 48, roll: -0.04 }) },
  ],
  11: [ // swallowed (cut away), then the change
    { f: 1360, s: (f) => dolly([1.5, 9.5, 246], [0, 10.5, 262], pushK(f, 1360, 0.003), { fov: 42 }) },
    { f: 1394, cut: true, s: (f) => dolly([1.5, 9.5, 246], [0, 10.0, 262], pushK(f, 1394, 0.004), { fov: 42, roll: 0.05 }) },
    { f: 1476, cut: true, s: (f) => zoom([9, 1.8, 226], [0, 9.5, 262], 52, pushK(f, 1476, 0.003, 0.006, 30), { roll: -0.04 }) },
  ],
  12: [ // the boulder into the hole
    { f: 1522, s: (f) => dolly([34, 12, 228], [0, 15, 280], pushK(f, 1522, 0.0015), { fov: 54 }) },
    { f: 1600, dur: 36, s: (f) => dolly([28, 9, 244], [0, 14, Z - 4], pushK(f, 1600, 0.002), { fov: 54, roll: 0.03 }) },
    { f: 1666, cut: true, s: (f) => dolly([-6, 1.7, 265], [4, 6, 283], pushK(f, 1666, 0.0025), { fov: 48 }) },
  ],
  13: [ // feared: rifles on the boy; then beyond the walls
    { f: 1700, s: (f) => dolly([MARKET[0] + 7, 3.2, MARKET[2] - 17], [MARKET[0], 1.2, MARKET[2] - 8], pushK(f, 1700, 0.002), { fov: 50 }) },
    { f: 1774, cut: true, s: (f) => dolly([MARKET[0] + 0.3, 1.45, MARKET[2] - 10.6], [MARKET[0], 1.55, MARKET[2] - 8], pushK(f, 1774, 0.003, 0.006, 30), { fov: 38 }) },
    { f: 1840, cut: true, s: (f) => dolly([0, WALL_H + 3.4, BREACH[2] - 5], [0, WALL_H - 14, BREACH[2] + 420], pushK(f, 1840, 0.002), { fov: 54 }) },
  ],
};

const KICKS: [number, number][] = [[3.66, 1.0], [KICK_T, 2.2], [24.8, 0.8], [27.0, 0.6], [27.6, 0.5], [46.46, 0.8], [49.2, 2.0], [PLUG_T, 2.0]];
export const kickAt = (t: number) => {
  let a = 0;
  for (const [t0, g] of KICKS) {
    const n = Math.floor((t - t0) * FPS + 1e-6);
    if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5;
  }
  return a;
};
export const camAt = (id: number, f: number): Cam => {
  const c = run(CAMS[id], f), a = kickAt(T(f));
  if (!a) return c;
  const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]];
  const L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1;
  const m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a;
  return { ...c, look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m], roll: c.roll + a * 0.004 };
};

// ---------------- lens ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: 0, cInf: 0 },
  { f: 304, cInf: 4 },
  { f: 374, cInf: 9 },
  { f: 480, cInf: 8, focus: () => [0.5, 1.4, 250] },
  { f: 540, dur: 30, cInf: 11, focus: () => [0.8, 1.2, 249] },
  { f: 600, cInf: 0 },
  { f: 853, cInf: 9, focus: () => [STREET[0], 1.0, STREET[2] - 2.5] },
  { f: 940, cInf: 4 },
  { f: 974, cInf: 14, focus: () => [STREET[0] + 0.5, 0.8, STREET[2] - 2.5] },
  { f: 1011, cInf: 13, focus: () => [STREET[0] + 0.5, 1.05, STREET[2] - 2.5] },
  { f: 1105, cInf: 10, focus: () => [YARD[0], 1.4, YARD[2]] },
  { f: 1168, dur: 30, cInf: 12, focus: () => [YARD[0], 1.45, YARD[2]] },
  { f: 1232, cInf: 0 },
  { f: 1360, cInf: 7 },
  { f: 1476, cInf: 0 },
  { f: 1666, cInf: 8, focus: () => [0, 4, 278] },
  { f: 1700, cInf: 7, focus: () => [MARKET[0], 1.3, MARKET[2] - 8] },
  { f: 1774, cInf: 14, focus: () => [MARKET[0], 1.55, MARKET[2] - 8] },
  { f: 1840, cInf: 0 },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
export const keyEnd = (id: number, f: number) => {
  let e = 0;
  for (const k of CAMS[id]) if (f >= k.f) e = k.f + (k.cut ? 0 : k.dur ?? 24);
  return Math.max(f, e);
};
export const T_OF = T;
