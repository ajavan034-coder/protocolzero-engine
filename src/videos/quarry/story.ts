// Timeline of the "Quarry" short (Persian narration, 300.28 s, 30 fps), timed to [not in repo: quarry/segs.json.]
// Every visual beat sits on the frame of its word (W.* = whisper word starts, seconds).
// Camera grammar (as Berserk): smootherstep glides, every hold creeps, hard cuts on words, punch-ins, whip pans
// (blurred), shake on impacts / knocks. All characters and the creature are original designs (chars.ts).
export const FPS = 30;
export const TOTAL = 9009; // 300.3 s (the end card is added in post by 3_finish.bat)
export const D0 = 0;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 3;
export const F = (t: number) => Math.round(t * FPS);

/** word starts (s) from the transcript */
export const W = {
  ten: 2.48, off1: 4.10, ifOut: 5.26, dontRun: 6.40, likes: 7.46, ten2: 9.32, all: 11.32, sudden: 13.20, till: 14.72, nobody: 16.58,
  then: 19.32, quarry: 20.68, out: 22.88, before: 23.88, sound: 25.00,
  hands: 26.28, like: 28.22, hollow: 29.76, k1: 30.96, k2: 31.78, k3: 32.62,
  fours: 33.56, long: 35.72, smoke: 38.92, breath: 41.06, fast: 42.60, child: 43.98,
  chases: 46.46, ifWalk: 48.84, behind: 50.16, close: 51.60, cant: 54.82, ifRun: 56.74, run: 57.02, catch: 57.62, always: 59.02,
  morning: 60.90, laces: 63.40, noone: 65.06,
  so: 67.76, rule: 69.12, after10: 73.10, slow: 75.10, never: 76.56, elders: 79.36, ran: 82.84, practice: 83.74,
  every: 84.84, blind: 87.30, dad: 88.84, team: 92.50, six: 95.74,
  october: 98.70, oldmen: 100.78, hang: 103.30, clap: 104.32,
  owen: 105.76, eleven: 107.04, brace: 109.68, slowest: 112.30, neverRan: 114.66, live: 116.96,
  nightly: 120.14, coat: 122.88, goesOut: 124.18,
  back: 125.82, walksSlow: 128.80, bed: 129.98, nevSays: 131.78, mom: 133.62, eachNight: 135.90, hurt: 138.82,
  fest: 141.86, curtains: 144.94, thought: 147.00, followed: 148.92,
  other: 150.60, iCant: 153.80, only: 155.30,
  went: 160.04, block: 163.86, tenB: 166.38, lightsOff: 168.88, moon: 169.70,
  quarrySound: 172.28, t1: 174.82, t2: 175.58, t3: 176.22,
  stood: 177.18, said: 181.70, eli: 182.46, climbed: 184.02, front: 186.34, notHim: 187.64, meet: 189.28,
  home: 191.46, crawled: 195.34, mailbox: 198.46, smell: 202.30,
  handsH: 204.06, inches: 207.18,
  head: 209.70, spoke: 212.56, childVoice: 213.48, saidC: 215.54, chet: 216.46, why: 217.38, noAnswer: 218.60, noTurn: 220.34, justWalk: 222.26,
  door: 224.50, slam: 226.32, teen: 227.66, fastest: 232.28, saw: 235.86, teenRun: 236.16, left: 238.40, after: 239.96,
  c1: 241.32, c2: 241.66, c3: 242.12, faster: 242.72, four: 244.16, caught: 245.04, breathStop: 246.44, grandNo: 248.22, walkHome: 251.62,
  sneakers: 255.90, tied: 259.98,
  breakfast: 261.18, knows: 264.34, coffee: 267.78, shook: 269.46,
  name: 274.22, twelve: 275.92, friends: 277.24, made: 279.26, neverAsk: 282.06, wasKid: 284.32, meets: 286.60,
  made2: 290.22, octoberB: 292.46, clapB: 295.94, now: 297.16, lanterns: 298.24,
};

// ---------------- places ----------------
/** the town: Mill Street runs along -z from z +40 to the quarry; house fronts at x = +-7.5, lamps at x = +-4.2 */
export const LAMPS: V3[] = (() => { const l: V3[] = []; let i = 0; for (let z = 38; z > -160; z -= 15, i++) l.push([i % 2 ? -4.3 : 4.3, 5.0, z]); return l; })();
export const LAST_LAMP: V3 = [3.4, 0, -165.5]; // the last streetlight, by the quarry fence
export const FENCE_Z = -170;
export const RIM_Z = -178; // quarry pit rim
export const PIT_Y = -24;
export const HOME = { x: -11.5, z: -30, front: -7.5, doorZ: -30, winZ: -32.3, winY: 3.55, curtZ: -27.4 }; // the family's house (left side)
export const MAILBOX: V3 = [4.9, 0, -156.5];
export const YARD: V3 = [-25, 0, -34]; // the dark backyard behind Mill Street
export const SCHOOL: V3 = [0, 0, 800]; // corridor along z, x +-2.6
export const HALL: V3 = [800, 0, 0]; // home hallway, front door at z +6
export const KITCH: V3 = [806, 0, 0]; // kitchen, table centre
export type Loc = "town" | "school" | "home";

// ---------------- actor paths ----------------
export const CR4 = (t: number): V3 => [0.8, 0, -38 + 1.7 * (t - W.fours)];
export const BOY5 = (t: number): V3 => {
  const z0 = -52 + 0.9 * (Math.min(t, W.run) - 46.44), run = Math.max(0, Math.min(t, 57.95) - W.run);
  return [-1.2, 0, z0 + 4.2 * run];
};
export const SHOES1: V3 = [-1.2, 0, BOY5(57.95)[2] + 0.4];
export const OM12 = (t: number): V3 => {
  if (t < 129.6) return [-5.6, 0, -36.4 + 0.9 * (t - W.back)];
  const k = smooth((t - 129.6) / 1.4); return [-5.6 - 1.9 * k, 0, -32.9 + 2.6 * k];
};
export const OM_LEAVE = (t: number): V3 => [-4.8 + 1.5 * smooth((t - W.eachNight) / 2), 0, -31 - 0.85 * (t - W.eachNight)];
export const BOY14 = (t: number): V3 => t < W.other ? [-7.3 + 1.2 * smooth((t - W.followed) / 1.5), 0, -30.6] : [-5.6 + 0.4 * smooth((t - W.other) / 3), 0, -31.2 - 0.62 * (t - W.other)];
export const OM15 = (t: number): V3 => [0.6, 0, -70 - 0.95 * (t - W.went)];
export const BOY15 = (t: number): V3 => [-2.2, 0, Math.min(-70 - 0.95 * (t - W.went) + 14, -70 - 0.95 * (W.lightsOff - W.went) + 14)];
export const OM16: V3 = [LAST_LAMP[0] - 0.4, 0, LAST_LAMP[2] - 1.6];
/** the creature at the fence: climbing up (k 0..1) then dropping in front of him */
export const CR16 = (t: number): { p: V3; climb: number } => {
  const k = smooth((t - W.climbed) / 1.7), d = smooth((t - 185.9) / 0.5);
  return { p: [OM16[0] + 0.1, 1.35 * k * (1 - d), FENCE_Z - 0.6 + 2.2 * d], climb: k };
};
export const BOY_HIDE: V3 = [MAILBOX[0] + 0.15, 0, MAILBOX[2] + 0.9];
export const OM17 = (t: number): V3 => [1.4, 0, OM16[2] + 0.92 * Math.max(0, t - W.home - 0.6)];
export const CR17 = (t: number): V3 => { const o = OM17(t - 0.25); return [o[0] + 0.15, 0, o[2] - 1.45]; };
export const TEEN = (t: number): V3 => {
  if (t < W.saw) return [-5.6, 0, -100 - 1.05 * (Math.max(t, W.teen) - W.teen)];
  const zs = -100 - 1.05 * (W.saw - W.teen);
  if (t < 236.44) return [-5.6, 0, zs];
  return [-5.6 + 3.0 * smooth((t - 236.44) / 1.2), 0, zs + 6.2 * (Math.min(t, W.caught) - 236.44)];
};
export const CATCH20: V3 = TEEN(W.caught);
export const CR20 = (t: number): V3 => {
  const o = CR17(Math.min(t, W.left));
  if (t < W.left) return o;
  const u = clamp01((t - W.left) / (W.caught - W.left)), k = u ** 1.7;
  return [o[0] + (CATCH20[0] - o[0]) * smooth(u * 1.5), 0, o[2] + (CATCH20[2] - 1.0 - o[2]) * k];
};

// ---------------- shots ----------------
export type Sky = "night" | "dark" | "morning" | "fest" | "none";
export type LightK = "night" | "dark" | "morning" | "fest" | "school" | "homeN" | "kitchen";
export type ShotDef = { id: number; a: number; b: number; loc: Loc; light: LightK; sky: Sky; fogNear: number; fogFar: number; fog: string; sunAz?: number; sunEl?: number };
const S = (id: number, a: number, b: number, loc: Loc, light: LightK, sky: Sky, fogNear: number, fogFar: number, fog: string, x: Partial<ShotDef> = {}): ShotDef => ({ id, a, b, loc, light, sky, fogNear, fogFar, fog, ...x });
export const SHOTS: ShotDef[] = [
  S(1, 0, F(19.30), "town", "night", "night", 6, 120, "#1a2238"),
  S(2, F(19.30), F(26.26), "town", "dark", "dark", 4, 90, "#121826"),
  S(3, F(26.26), F(33.54), "town", "dark", "dark", 2, 40, "#121826"),
  S(4, F(33.54), F(46.44), "town", "dark", "dark", 3, 60, "#121826"),
  S(5, F(46.44), F(60.86), "town", "dark", "dark", 3, 60, "#121826"),
  S(6, F(60.86), F(67.74), "town", "morning", "morning", 3, 70, "#a8adb4"),
  S(7, F(67.74), F(98.66), "town", "dark", "dark", 3, 50, "#141a28"),
  S(8, F(98.66), F(105.72), "town", "fest", "fest", 8, 150, "#2a2030"),
  S(9, F(105.72), F(116.92), "school", "school", "none", 10, 80, "#cfd6dc"),
  S(10, F(116.92), F(120.10), "town", "night", "night", 6, 120, "#1a2238"),
  S(11, F(120.10), F(125.78), "home", "homeN", "none", 6, 40, "#100c10"),
  S(12, F(125.78), F(141.82), "town", "dark", "dark", 4, 80, "#141a28"),
  S(13, F(141.82), F(148.88), "town", "fest", "fest", 8, 150, "#2a2030"),
  S(14, F(148.88), F(160.00), "town", "night", "night", 5, 100, "#1a2238"),
  S(15, F(160.00), F(177.14), "town", "night", "night", 5, 100, "#1a2238"),
  S(16, F(177.14), F(191.42), "town", "dark", "dark", 3, 70, "#121826"),
  S(17, F(191.42), F(204.02), "town", "dark", "dark", 3, 60, "#121826"),
  S(18, F(204.02), F(209.66), "town", "dark", "dark", 2, 40, "#121826"),
  S(19, F(209.66), F(224.10), "town", "dark", "dark", 3, 60, "#121826"),
  S(20, F(224.10), F(255.86), "town", "dark", "dark", 4, 80, "#121826"),
  S(21, F(255.86), F(261.14), "town", "morning", "morning", 3, 70, "#a8adb4"),
  S(22, F(261.14), F(274.18), "home", "kitchen", "none", 8, 40, "#c8ccd0"),
  S(23, F(274.18), F(290.18), "home", "kitchen", "none", 8, 40, "#c8ccd0"),
  S(24, F(290.18), TOTAL, "town", "fest", "dark", 10, 200, "#1a1626"),
];
/** crossfades at place / time changes (frames) */
export const XFADE: Record<number, number> = { 6: 12, 7: 10, 8: 12, 9: 10, 10: 10, 11: 10, 12: 10, 13: 12, 14: 12, 21: 14, 22: 12, 24: 16 };
/** flashes: [frame, colour] */
export const FLASHES: [number, string][] = [[F(W.sudden), "#000000"], [F(W.lightsOff), "#000000"], [F(W.catch), "#000000"], [F(W.caught), "#000000"], [F(W.slam), "#fff2d0"]];
export const flashAt = (f: number): { a: number; c: string } => {
  for (const [s, c] of FLASHES) if (f >= s && f < s + 6) return { a: [0.95, 0.75, 0.5, 0.3, 0.15, 0.06][f - s] * (c === "#fff2d0" ? 0.35 : 0.9), c };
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

// ---------------- light state ----------------
/** streetlights 0..1 for shot id at time t; `near` = the close-up lamp of shot 1 */
export const lampsAt = (id: number, t: number, near = false): number => {
  const flick = (t0: number) => { const n = Math.floor((t - t0) * 30); return n < 0 ? 1 : n < 9 ? [0, 1, 0.2, 0, 1, 0, 0, 0.6, 0][n] : 0; };
  if (id === 1) {
    if (t >= W.sudden) return flick(W.sudden - 0.05) * 0;
    if (t >= W.ten2) return 1;
    if (near) return t < W.off1 - 0.3 ? 1 : flick(W.off1 - 0.3);
    return 1;
  }
  if (id === 8 || id === 10 || id === 13 || id === 14) return 1;
  if (id === 11) return 1;
  if (id === 15) return t < W.lightsOff ? 1 : 0;
  return 0;
};
/** fraction of lit windows (and the time the dark wave starts in shot 1) */
export const windowsAt = (id: number, t: number): { frac: number; wave: number } => {
  if (id === 1) return { frac: 0.75, wave: t >= W.till ? (t - W.till) / 4.2 : -1 };
  if (id === 10) return { frac: 0.75, wave: -1 };
  if (id === 8 || id === 13) return { frac: 0.55, wave: -1 };
  if (id === 14) return { frac: 0.45, wave: -1 };
  if (id === 15) return { frac: t < W.lightsOff ? 0.4 : 0.12, wave: -1 };
  if (id === 24) return { frac: 0.1, wave: -1 };
  if (id === 6 || id === 21) return { frac: 0, wave: -1 };
  return { frac: 0.16, wave: -1 };
};
export const lanternsAt = (id: number) => (id === 8 || id === 13 || id === 24 ? 1 : 0);

// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number; dof: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
const mixC = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3, look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k, dof: a.dof + (b.dof - a.dof) * k,
});
const full = (c: Shot): Cam => ({ fov: 40, roll: 0, dof: 6, ...c });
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
/** slow creep + optional punch (fast push over the first frames of a key) */
const pushK = (f: number, f0: number, rate: number, punch = 0, n = 14) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > 0) s += punch * glide(Math.min(1, x / n));
  return Math.exp(-s);
};
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
type KO = { fov?: number; dof?: number; roll?: number; rate?: number; punch?: number; cut?: boolean; dur?: number };
/** static key on word time t: pos/look, slow creep (rate) + punch */
const ck = (t: number, pos: V3, look: V3, o: KO = {}): Key => ({ f: F(t), cut: o.cut ?? true, dur: o.dur,
  s: (f) => dolly(pos, look, pushK(f, F(t), o.rate ?? 0.003, o.punch ?? 0), { fov: o.fov ?? 40, dof: o.dof ?? 6, roll: o.roll ?? 0 }) });
/** moving key: pos / look follow an actor path */
const mk = (t: number, fn: (tt: number) => Shot, o: KO = {}): Key => ({ f: F(t), cut: o.cut ?? true, dur: o.dur, s: (f) => ({ fov: 40, dof: 6, ...fn(T(f)) }) });
/** moving key with a creep / punch on top */
const mkp = (t: number, fn: (tt: number) => { pos: V3; look: V3 }, o: KO = {}): Key => ({ f: F(t), cut: o.cut ?? true, dur: o.dur,
  s: (f) => { const s = fn(T(f)); return dolly(s.pos, s.look, pushK(f, F(t), o.rate ?? 0.003, o.punch ?? 0), { fov: o.fov ?? 40, dof: o.dof ?? 6, roll: o.roll ?? 0 }); } });

const HZ = HOME.z, HF = HOME.front;
const CAMS: Record<number, Key[]> = {
  1: [ // the town at night: lamps, the close lamp dies, all lamps die at once, windows go dark one by one
    { f: 0, s: (f) => { const k = smooth(f / 75); return { pos: [14 - 4 * k, 26 - 8 * k, 58 - 6 * k], look: [0, 2, -40], fov: 42, dof: 0, roll: -0.03 + 0.02 * k }; } },
    ck(W.ten, [LAMPS[1][0] + 2.6, 4.5, LAMPS[1][2] + 2.8], [LAMPS[1][0] + 0.1, 4.95, LAMPS[1][2]], { fov: 34, dof: 12, rate: 0.004 }),
    ck(W.ifOut, [-1.4, 1.05, 30], [0.4, 1.6, -20], { fov: 46, dof: 3, rate: 0.004, roll: 0.02 }),
    ck(W.likes, [0.6, 0.6, 14], [0, 1.2, -70], { fov: 30, dof: 2, rate: 0.006, punch: 0.08 }),
    ck(W.ten2, [7, 12, 46], [0, 1.5, -30], { fov: 44, dof: 0, rate: 0.0025 }),
    ck(W.all, [-2.6, 1.4, 20], [3.2, 4.6, -40], { fov: 46, dof: 2, rate: 0.003 }),
    ck(W.sudden, [-2.6, 1.4, 20], [3.2, 4.6, -40], { fov: 46, dof: 2, rate: 0.003, punch: 0.1 }),
    ck(W.till, [-2.0, 4.2, -4], [9, 3.2, -18], { fov: 48, dof: 2, rate: 0.002 }),
    ck(W.nobody, [2.4, 3.6, 2], [-7.5, 3.4, -9], { fov: 40, dof: 4, rate: 0.003, roll: -0.02 }),
  ],
  2: [ // the quarry: over the fence into the pit, the creature climbs out
    ck(W.then, [2.4, 4.2, FENCE_Z + 9], [0, -6, RIM_Z - 30], { fov: 46, dof: 0, rate: 0.003 }),
    ck(W.quarry, [0.6, 2.2, FENCE_Z - 2], [0, -14, RIM_Z - 24], { fov: 50, dof: 0, rate: 0.006, punch: 0.06 }),
    ck(W.out, [1.2, 0.5, RIM_Z + 5.2], [0, 0.9, RIM_Z], { fov: 44, dof: 6, rate: 0.004, roll: 0.03 }),
    ck(W.before, [-3.4, 0.35, FENCE_Z + 6], [0, 1.0, FENCE_Z - 3], { fov: 40, dof: 4, rate: 0.003 }),
    ck(W.sound, [0.2, 1.05, RIM_Z + 3.4], [0, 1.0, RIM_Z + 0.9], { fov: 32, dof: 12, rate: 0.006, punch: 0.12 }),
  ],
  3: [ // the knocking hands on the empty road
    ck(W.hands, [1.6, 0.35, -16.5], [0.6, 0.12, -20], { fov: 40, dof: 10, rate: 0.003 }),
    ck(W.like, [-0.6, 0.18, -18.6], [0.7, 0.14, -20.2], { fov: 34, dof: 12, rate: 0.004 }),
    ck(W.k1, [0.7, 0.55, -18.4], [0.7, 0.06, -20.2], { fov: 38, dof: 10, rate: 0.002, punch: 0.06 }),
    ck(W.k2, [2.0, 0.25, -19.2], [0.6, 0.1, -20.4], { fov: 36, dof: 12, rate: 0.002, punch: 0.08 }),
    ck(W.k3, [0.4, 0.9, -15.4], [0.6, 0.2, -20.4], { fov: 40, dof: 8, rate: 0.002, punch: 0.1 }),
  ],
  4: [ // on all fours down the dark street, smoke drifting off it
    mk(W.fours, (t) => { const c = CR4(t); return { pos: [c[0] + 6.5, 0.9, c[2] + 1.2], look: [c[0], 0.95, c[2] - 0.2], fov: 42, dof: 4, roll: 0.02 }; }),
    mk(W.long, (t) => { const c = CR4(t); return { pos: [c[0] + 3.2, 0.25, c[2] + 6.8], look: [c[0], 1.3, c[2]], fov: 46, dof: 4, roll: -0.03 }; }),
    mkp(W.smoke, (t) => { const c = CR4(t); return { pos: [c[0] + 1.6, 1.7, c[2] + 0.6], look: [c[0], 1.35, c[2] - 0.3] }; }, { fov: 40, dof: 10, rate: 0.003 }),
    mkp(W.breath, (t) => { const c = CR4(t); return { pos: [c[0] + 0.9, 1.15, c[2] + 2.7], look: [c[0], 1.0, c[2]] }; }, { fov: 34, dof: 12, rate: 0.004, punch: 0.1 }),
    mk(W.child, (t) => { const c = CR4(t); return { pos: [c[0] - 1, 0.6, c[2] + 9 - 0.5 * (t - W.child)], look: [c[0], 1.0, c[2]], fov: 38, dof: 5 }; }),
  ],
  5: [ // walk and it walks behind you; run and it gets you
    mk(W.chases, (t) => { const b = BOY5(t); return { pos: [b[0] + 7, 3.4, b[2] + 4], look: [b[0], 1.0, b[2] - 1], fov: 40, dof: 2 }; }),
    mk(W.ifWalk, (t) => { const b = BOY5(t); return { pos: [b[0] + 0.3, 1.0, b[2] + 7.5], look: [b[0], 1.05, b[2] - 0.5], fov: 26, dof: 6 }; }),
    mkp(W.close, (t) => { const b = BOY5(t); return { pos: [b[0] + 2.0, 0.5, b[2] + 0.3], look: [b[0], 0.6, b[2] - 0.35] }; }, { fov: 46, dof: 10, rate: 0.003, roll: 0.03 }),
    mkp(W.cant, (t) => { const b = BOY5(t); return { pos: [b[0] + 0.15, 1.08, b[2] + 1.35], look: [b[0], 1.08, b[2]] }; }, { fov: 34, dof: 12, rate: 0.004, punch: 0.08 }),
    mk(W.run, (t) => { const b = BOY5(t); return { pos: [b[0] + 4.5, 1.2, b[2] + 1.6], look: [b[0], 1.0, b[2] - 0.6], fov: 46, dof: 3, roll: -0.04 }; }),
    ck(W.always, [4, 6.5, SHOES1[2] + 16], [SHOES1[0], 0.6, SHOES1[2]], { fov: 40, dof: 0, rate: 0.002 }),
  ],
  6: [ // morning: the empty shoes, laces still tied
    ck(W.morning - 0.2, [SHOES1[0] + 0.9, 0.22, SHOES1[2] + 1.0], [SHOES1[0], 0.1, SHOES1[2]], { fov: 40, dof: 12, rate: 0.003 }),
    ck(W.laces, [SHOES1[0] + 0.12, 0.3, SHOES1[2] + 0.55], [SHOES1[0], 0.1, SHOES1[2]], { fov: 34, dof: 14, rate: 0.004, punch: 0.06 }),
    ck(W.noone, [SHOES1[0] + 5, 9, SHOES1[2] + 14], [SHOES1[0], 0.1, SHOES1[2]], { fov: 40, dof: 0, rate: -0.0015 }),
  ],
  7: [ // the rule, the blindfold practice in a dark backyard
    ck(W.so - 0.2, add(YARD, [9, 5.5, 10]), add(YARD, [0, 0.8, -1]), { fov: 44, dof: 0, rate: 0.002 }),
    ck(W.after10, add(YARD, [0.4, 1.05, 6]), add(YARD, [0, 1.0, 0.6]), { fov: 30, dof: 8, rate: 0.003 }),
    ck(W.never, add(YARD, [0.1, 1.08, 2.1]), add(YARD, [0, 1.08, 0.6]), { fov: 32, dof: 12, rate: 0.004, punch: 0.06 }),
    ck(W.elders, add(YARD, [2.6, 0.4, 2.5]), add(YARD, [0, 1.3, -0.2]), { fov: 44, dof: 6, rate: 0.003, roll: 0.03 }),
    ck(W.ran, add(YARD, [-0.5, 1.6, -3.2]), add(YARD, [0, 1.2, 1]), { fov: 38, dof: 6, rate: 0.004, punch: 0.08 }),
    ck(W.practice, add(YARD, [-6, 3.2, 8]), add(YARD, [0, 0.8, -1]), { fov: 44, dof: 0, rate: 0.002 }),
    ck(W.every, add(YARD, [5.5, 1.2, 3]), add(YARD, [-1, 1.0, -0.5]), { fov: 40, dof: 4, rate: 0.003 }),
    ck(W.dad, add(YARD, [2.7, 0.72, 1.3]), add(YARD, [0, 0.7, 0.55]), { fov: 40, dof: 8, rate: 0.003, roll: -0.02 }),
    ck(W.team, add(YARD, [0.5, 1.1, 9]), add(YARD, [0, 1.0, -2]), { fov: 34, dof: 4, rate: 0.003 }),
    ck(W.six, add(YARD, [7, 2.2, 1]), add(YARD, [0, 0.9, -1]), { fov: 40, dof: 3, rate: 0.002 }),
  ],
  8: [ // lantern night: the old men hang the lanterns, the town claps
    ck(W.october - 0.2, [5, 2.0, -50], [-1, 5.0, -100], { fov: 46, dof: 0, rate: 0.003, roll: 0.02 }),
    ck(W.oldmen, [-1.2, 1.4, -78], [-4.6, 3.6, -84], { fov: 40, dof: 5, rate: 0.003 }),
    ck(W.hang, [-2.4, 2.7, -80.2], [-6.1, 3.9, -83.0], { fov: 38, dof: 8, rate: 0.004, punch: 0.06 }),
    ck(W.clap, [2.5, 1.4, -86], [-1, 1.5, -96], { fov: 42, dof: 4, rate: 0.003 }),
  ],
  9: [ // the school hallway: the boy with the brace, kids running past
    ck(W.owen - 0.2, add(SCHOOL, [0.4, 1.15, 5]), add(SCHOOL, [0, 1.05, 0]), { fov: 36, dof: 8, rate: 0.003 }),
    ck(W.eleven, add(SCHOOL, [0.12, 1.08, 1.5]), add(SCHOOL, [0, 1.08, 0]), { fov: 32, dof: 12, rate: 0.004, punch: 0.05 }),
    ck(W.brace, add(SCHOOL, [-0.9, 0.35, 1.1]), add(SCHOOL, [-0.08, 0.38, 0]), { fov: 38, dof: 12, rate: 0.004, punch: 0.08 }),
    ck(W.slowest, add(SCHOOL, [1.6, 1.6, 9]), add(SCHOOL, [0, 0.9, 0]), { fov: 34, dof: 4, rate: 0.002 }),
    ck(W.neverRan, add(SCHOOL, [0.25, 1.0, 1.7]), add(SCHOOL, [0, 1.06, 0]), { fov: 34, dof: 12, rate: 0.004 }),
  ],
  10: [ // home at night: mom and grandpa
    ck(W.live - 0.2, [5.5, 2.0, HZ + 9], [HF, 3.0, HZ - 1], { fov: 44, dof: 2, rate: 0.003 }),
  ],
  11: [ // 9:55: grandpa puts on his coat and hat, walks out into the dark
    ck(W.nightly - 0.2, add(HALL, [0.4, 1.5, 1.6]), add(HALL, [-1.0, 1.7, 4.2]), { fov: 42, dof: 6, rate: 0.003 }),
    ck(121.04, add(HALL, [-1.1, 1.85, 3.6]), add(HALL, [-1.4, 1.9, 3.95]), { fov: 30, dof: 12, rate: 0.004, punch: 0.06 }),
    ck(W.coat, add(HALL, [1.0, 1.55, 1.7]), add(HALL, [0.5, 1.35, 4.3]), { fov: 40, dof: 8, rate: 0.003 }),
    ck(W.goesOut, add(HALL, [0.2, 1.6, 0.2]), add(HALL, [0, 1.3, 6.5]), { fov: 40, dof: 3, rate: 0.004 }),
  ],
  12: [ // 10:10: he walks home slowly, straight to bed; the boy watches from the window
    mk(W.back - 0.2, (t) => { const o = OM12(t); return { pos: [o[0] + 0.6, 1.2, o[2] + 8], look: [o[0], 1.2, o[2]], fov: 30, dof: 4 }; }),
    mk(W.walksSlow, (t) => { const o = OM12(t); return { pos: [o[0] + 3.2, 0.8, o[2] + 1.6], look: [o[0], 1.1, o[2]], fov: 40, dof: 6, roll: 0.02 }; }),
    ck(W.bed, [-1.0, 2.4, HZ - 6], [HF - 1.2, 2.6, HZ - 0.8], { fov: 40, dof: 3, rate: 0.003 }),
    ck(W.nevSays, [HF + 2.8, HOME.winY + 1.0, HOME.winZ + 0.5], [HF - 0.6, HOME.winY + 0.65, HOME.winZ], { fov: 30, dof: 10, rate: 0.004, punch: 0.06 }),
    ck(W.mom, [HF + 2.2, 1.6, HOME.curtZ + 0.6], [HF - 1.0, 1.55, HOME.curtZ], { fov: 34, dof: 8, rate: 0.003 }),
    mk(W.eachNight, (t) => { const o = OM_LEAVE(t); return { pos: [o[0] - 0.6, 1.5, o[2] + 6.5], look: [o[0], 1.2, o[2] - 2], fov: 38, dof: 3 }; }),
    mk(W.hurt, (t) => { const o = OM_LEAVE(t); return { pos: [1.5, 3.5, -22], look: [o[0], 1.0, o[2]], fov: 34, dof: 0 }; }),
  ],
  13: [ // lantern night: everyone claps; grandpa draws the curtains
    ck(W.fest - 0.2, [5.6, 6.5, -46], [-2, 4.2, -92], { fov: 44, dof: 0, rate: 0.003 }),
    ck(W.curtains, [HF + 2.5, 1.5, HOME.curtZ + 0.4], [HF - 0.6, 1.6, HOME.curtZ], { fov: 34, dof: 8, rate: 0.004, punch: 0.05 }),
    ck(W.thought, [HF + 2.2, HOME.winY + 0.85, HOME.winZ + 0.2], [HF - 0.6, HOME.winY + 0.62, HOME.winZ], { fov: 30, dof: 12, rate: 0.006, punch: 0.1 }),
  ],
  14: [ // I followed him. I can't run.
    ck(W.followed - 0.2, [-1.8, 1.0, HZ + 3.4], [HF, 1.1, HZ - 0.4], { fov: 40, dof: 4, rate: 0.003 }),
    mk(W.other, (t) => { const b = BOY14(t); return { pos: [b[0] + 2.2, 1.0, b[2] - 3.6], look: [b[0], 0.95, b[2]], fov: 38, dof: 6, roll: -0.02 }; }),
    mkp(W.iCant, (t) => { const b = BOY14(t); return { pos: [b[0] + 1.0, 0.32, b[2] - 0.6], look: [b[0] - 0.05, 0.36, b[2]] }; }, { fov: 40, dof: 12, rate: 0.003, punch: 0.06 }),
    mk(W.only, (t) => { const b = BOY14(t); return { pos: [b[0] + 4, 11, b[2] + 6], look: [b[0], 0.6, b[2] - 1], fov: 36, dof: 0 }; }),
  ],
  15: [ // a block behind; 10:00, every light dies at once; only the moon; the knocks from the quarry
    mk(W.went - 0.2, (t) => { const b = BOY15(t); return { pos: [b[0] - 0.5, 1.5, b[2] + 4.5], look: [b[0] + 1.2, 1.0, b[2] - 14], fov: 34, dof: 3 }; }),
    mk(W.block, (t) => { const b = BOY15(t); return { pos: [b[0] + 3.4, 1.0, b[2] - 1.2], look: [b[0], 1.0, b[2]], fov: 40, dof: 6 }; }),
    ck(W.tenB, [LAMPS[8][0] - 2.2, 4.6, LAMPS[8][2] + 2.6], [LAMPS[8][0] - 0.1, 4.95, LAMPS[8][2]], { fov: 34, dof: 12, rate: 0.004 }),
    ck(167.9, [-3.2, 1.3, -60], [2.2, 4.5, -120], { fov: 46, dof: 2, rate: 0.003 }),
    mk(W.moon, (t) => { const k = smooth((t - W.moon) / 1.8), b = BOY15(t); return { pos: [b[0] + 0.6, 1.0, b[2] + 2.2], look: [b[0] - 4 * k, 1.2 + 40 * k, b[2] - 60 - 30 * k], fov: 44, dof: 0 }; }),
    mkp(W.quarrySound, (t) => { const b = BOY15(t); return { pos: [b[0] + 0.1, 1.07, b[2] - 1.4], look: [b[0], 1.07, b[2]] }; }, { fov: 34, dof: 12, rate: 0.003 }),
    mkp(W.t1, (t) => { const b = BOY15(t); return { pos: [b[0] - 0.4, 1.1, b[2] + 1.0], look: [b[0] + 1, 1.0, b[2] - 40] }; }, { fov: 30, dof: 2, rate: 0.003, punch: 0.06 }),
    mkp(W.t2, (t) => { const b = BOY15(t); return { pos: [b[0] - 0.4, 1.1, b[2] + 1.0], look: [b[0] + 1, 1.0, b[2] - 40] }; }, { fov: 30, dof: 2, rate: 0.003, punch: 0.12 }),
    mkp(W.t3, (t) => { const b = BOY15(t); return { pos: [b[0] + 0.1, 1.07, b[2] - 1.1], look: [b[0], 1.07, b[2]] }; }, { fov: 32, dof: 12, rate: 0.005, punch: 0.12 }),
  ],
  16: [ // the last streetlight by the fence: "Eli, I'm here." It climbs over, right in front of him
    ck(W.stood - 0.2, [OM16[0] + 3.5, 2.2, OM16[2] + 10], [OM16[0], 2.0, FENCE_Z - 2], { fov: 40, dof: 2, rate: 0.003 }),
    ck(W.said, [OM16[0] + 0.3, 1.45, OM16[2] - 2.3], [OM16[0], 1.42, OM16[2]], { fov: 32, dof: 12, rate: 0.004, punch: 0.05 }),
    ck(W.climbed, [OM16[0] - 0.4, 0.9, OM16[2] + 2.6], [OM16[0] + 0.1, 1.8, FENCE_Z - 0.4], { fov: 44, dof: 4, rate: 0.003, roll: 0.03 }),
    ck(W.front, [OM16[0] + 4.6, 1.45, OM16[2] - 0.45], [OM16[0], 1.42, OM16[2] - 0.4], { fov: 36, dof: 6, rate: 0.003, punch: 0.08 }),
    ck(W.notHim, [BOY_HIDE[0] - 0.9, 1.0, BOY_HIDE[2] + 1.2], [BOY_HIDE[0] - 0.1, 0.95, BOY_HIDE[2]], { fov: 36, dof: 10, rate: 0.004 }),
    ck(W.meet, [OM16[0] - 5, 4, OM16[2] + 9], [OM16[0], 1.0, OM16[2] - 1], { fov: 38, dof: 0, rate: 0.002 }),
  ],
  17: [ // he walks home slowly, it crawls right behind him; the boy behind the mailbox
    mk(W.home - 0.2, (t) => { const o = OM17(t); return { pos: [o[0] + 6.5, 1.2, o[2] - 0.8], look: [o[0], 1.05, o[2] - 0.6], fov: 40, dof: 3 }; }),
    mk(W.crawled, (t) => { const o = OM17(t); return { pos: [o[0] + 0.5, 0.9, o[2] + 8], look: [o[0], 1.1, o[2] - 1], fov: 26, dof: 5 }; }),
    mk(W.mailbox, (t) => { const o = OM17(t); return { pos: [BOY_HIDE[0] + 1.4, 1.2, BOY_HIDE[2] + 0.9], look: [o[0] + 0.8, 0.95, o[2] - 0.2], fov: 42, dof: 3 }; }),
    mkp(W.smell, (t) => { void t; return { pos: [BOY_HIDE[0] - 0.3, 1.0, BOY_HIDE[2] + 1.1], look: [BOY_HIDE[0] - 0.05, 0.98, BOY_HIDE[2]] }; }, { fov: 34, dof: 12, rate: 0.004, punch: 0.06 }),
  ],
  18: [ // long black hands touching the road inches from his heels
    mk(W.handsH - 0.2, (t) => { const o = OM17(t); return { pos: [o[0] + 2.6, 0.26, o[2] - 0.42], look: [o[0], 0.16, o[2] - 0.4], fov: 40, dof: 12 }; }),
    mkp(W.inches, (t) => { const o = OM17(t); return { pos: [o[0] + 1.5, 0.15, o[2] - 0.38], look: [o[0], 0.1, o[2] - 0.36] }; }, { fov: 36, dof: 14, rate: 0.003, punch: 0.06 }),
  ],
  19: [ // it lifts its head close to his back and speaks with a child's voice; he does not turn
    mk(W.head - 0.2, (t) => { const o = OM17(t); return { pos: [o[0] + 4.2, 1.3, o[2] - 0.9], look: [o[0], 1.35, o[2] - 0.8], fov: 40, dof: 4 }; }),
    mkp(W.childVoice, (t) => { const o = OM17(t); return { pos: [o[0] + 2.7, 1.68, o[2] - 0.3], look: [o[0], 1.62, o[2] - 0.25] }; }, { fov: 36, dof: 10, rate: 0.003 }),
    mkp(W.chet, (t) => { const o = OM17(t); return { pos: [o[0] + 0.25, 1.55, o[2] + 2.5], look: [o[0], 1.55, o[2] - 0.2] }; }, { fov: 34, dof: 10, rate: 0.004, punch: 0.08 }),
    mk(W.noAnswer, (t) => { const o = OM17(t); return { pos: [o[0] + 3, 0.9, o[2] + 2.5], look: [o[0], 1.3, o[2] - 0.7], fov: 42, dof: 4, roll: 0.02 }; }),
    mk(W.justWalk, (t) => { const o = OM17(t); return { pos: [o[0] - 2, 6, o[2] + 12], look: [o[0], 0.8, o[2] - 1], fov: 38, dof: 0 }; }),
  ],
  20: [ // a door slams; the fastest kid in school sees it and runs; four steps
    ck(W.door, [-2, 2.5, -104], [-9.5, 1.4, -110.5], { fov: 40, dof: 2, rate: 0.003 }),
    mk(W.teen, (t) => { const p = TEEN(t); return { pos: [p[0] + 2.6, 1.3, p[2] - 3.4], look: [p[0], 1.3, p[2]], fov: 38, dof: 6 }; }),
    mkp(W.fastest, (t) => { const p = TEEN(t); return { pos: [p[0] + 0.4, 1.5, p[2] - 1.5], look: [p[0], 1.48, p[2]] }; }, { fov: 34, dof: 12, rate: 0.003 }),
    mkp(W.saw, (t) => { const p = TEEN(t); return { pos: [p[0] + 0.15, 1.5, p[2] - 1.0], look: [p[0], 1.5, p[2]] }; }, { fov: 30, dof: 12, rate: 0.004, punch: 0.14 }),
    mk(W.teenRun, (t) => { const p = TEEN(t); return { pos: [p[0] + 5, 1.2, p[2] + 2], look: [p[0], 1.1, p[2] - 0.5], fov: 46, dof: 3, roll: -0.04 }; }),
    mk(W.left, (t) => { const c = CR20(t); return { pos: [c[0] + 3.2, 0.7, c[2] + 6], look: [c[0], 1.0, c[2]], fov: 42, dof: 4, roll: 0.03 }; }),
    mk(W.c1, (t) => { const c = CR20(t); return { pos: [c[0] + 5.5, 1.1, c[2] + 0.6], look: [c[0], 1.0, c[2] + 0.8], fov: 44, dof: 3, roll: -0.04 }; }),
    mk(W.faster, (t) => { const c = CR20(t), p = TEEN(t); return { pos: [c[0] - 1.6, 1.3, c[2] - 3.2], look: [p[0], 1.2, p[2]], fov: 40, dof: 2, roll: 0.05 }; }),
    ck(W.caught + 0.12, [CATCH20[0] + 5, 2.6, CATCH20[2] + 9], [CATCH20[0], 1.0, CATCH20[2]], { fov: 40, dof: 0, rate: 0.002 }),
    mk(W.grandNo, (t) => { const o = OM17(t); return { pos: [o[0] + 0.2, 1.6, o[2] - 3.2], look: [o[0], 1.5, o[2]], fov: 36, dof: 6 }; }),
    mk(W.walkHome, (t) => { const o = OM17(t); return { pos: [o[0] - 3, 9, o[2] - 14], look: [o[0], 0.8, o[2] + 2], fov: 38, dof: 0 }; }),
  ],
  21: [ // morning: the sneakers, laces tied
    ck(W.sneakers - 0.2, [CATCH20[0] + 1.0, 0.25, CATCH20[2] - 0.9], [CATCH20[0], 0.1, CATCH20[2]], { fov: 40, dof: 12, rate: 0.003 }),
    ck(W.tied, [CATCH20[0] + 0.15, 0.32, CATCH20[2] - 0.55], [CATCH20[0], 0.1, CATCH20[2]], { fov: 34, dof: 14, rate: 0.004, punch: 0.05 }),
  ],
  22: [ // breakfast: I told him. He put his coffee down. His hand shook.
    ck(W.breakfast - 0.2, add(KITCH, [2.4, 1.6, 2.6]), add(KITCH, [0, 0.95, 0]), { fov: 40, dof: 4, rate: 0.003 }),
    ck(W.knows, add(KITCH, [-0.4, 1.25, 0.1]), add(KITCH, [0.9, 1.2, -0.05]), { fov: 34, dof: 10, rate: 0.004, punch: 0.06 }),
    ck(W.coffee, add(KITCH, [0.85, 0.95, 0.75]), add(KITCH, [0.45, 0.82, 0.1]), { fov: 36, dof: 12, rate: 0.004 }),
    ck(W.shook, add(KITCH, [0.78, 0.98, 0.62]), add(KITCH, [0.5, 0.84, 0.1]), { fov: 34, dof: 14, rate: 0.004, punch: 0.06 }),
    ck(271.2, add(KITCH, [-0.1, 1.28, 0.35]), add(KITCH, [0.95, 1.25, -0.05]), { fov: 30, dof: 12, rate: 0.005 }),
  ],
  23: [ // his name was Eli Cobb; the town made him
    ck(W.name - 0.2, add(KITCH, [0, 1.15, 3.0]), add(KITCH, [0, 1.0, 0]), { fov: 38, dof: 4, rate: 0.003 }),
    ck(W.friends, add(KITCH, [-0.3, 1.28, 0.2]), add(KITCH, [0.95, 1.25, -0.05]), { fov: 30, dof: 12, rate: 0.004 }),
    ck(W.made, add(KITCH, [-2.6, 1.9, 0.9]), add(KITCH, [0.6, 0.95, -0.15]), { fov: 44, dof: 0, rate: 0.002 }),
    ck(W.neverAsk, add(KITCH, [-0.15, 1.27, 0.25]), add(KITCH, [0.95, 1.24, -0.05]), { fov: 28, dof: 12, rate: 0.005, punch: 0.05 }),
    ck(W.wasKid, add(KITCH, [0.4, 1.0, 0.2]), add(KITCH, [-0.9, 1.0, 0]), { fov: 32, dof: 12, rate: 0.004 }),
    ck(W.meets, add(KITCH, [-1.6, 1.4, 1.2]), add(KITCH, [1.3, 1.3, -2.6]), { fov: 40, dof: 4, rate: 0.003 }),
  ],
  24: [ // the boy at his window at night; the lanterns glow far down Mill Street
    ck(W.made2 - 0.25, [HF + 2.4, HOME.winY + 0.9, HOME.winZ + 1.4], [HF - 1.1, HOME.winY + 0.8, HOME.winZ], { fov: 38, dof: 8, rate: 0.003 }),
    ck(W.octoberB, [HF + 0.4, HOME.winY + 0.95, HOME.winZ], [HF + 6.5, HOME.winY + 0.9, HOME.winZ - 40], { fov: 44, dof: 0, rate: 0.002 }), // his view: the lanterns far down Mill Street
    ck(W.now, [HF + 0.9, HOME.winY + 0.82, HOME.winZ + 0.5], [HF - 1.1, HOME.winY + 0.8, HOME.winZ], { fov: 34, dof: 12, rate: 0.004 }),
    ck(W.lanterns, [HF + 0.4, HOME.winY + 0.95, HOME.winZ], [HF + 6.8, HOME.winY + 1.1, HOME.winZ - 60], { fov: 36, dof: 0, rate: 0.004 }),
  ],
};

/** whip pans: [cut frame, direction]; the camera yaws out over 4 frames before the cut and in over 4 after */
export const WHIPS: [number, number][] = [[F(W.likes), 1], [F(W.out), -1], [F(W.run), 1], [F(W.ran), -1], [F(W.teenRun), 1], [F(W.left), -1], [F(W.faster), 1], [F(W.climbed), 1]];
export const whipAt = (f: number) => {
  for (const [w, d] of WHIPS) {
    if (f >= w - 4 && f < w) return { yaw: d * 0.42 * glide((f - (w - 4) + 1) / 4), k: (f - (w - 4) + 1) / 4 };
    if (f >= w && f < w + 4) return { yaw: -d * 0.42 * (1 - glide((f - w + 1) / 4)), k: 1 - (f - w + 1) / 4 };
  }
  return { yaw: 0, k: 0 };
};
/** knock times of the hands on the road (shake + dust + sfx) */
export const KNOCKS = [27.3, 28.9, W.k1, W.k2, W.k3, W.t1, W.t2, W.t3, W.c1, W.c2, W.c3, 242.5, 242.85, 243.2, 243.55, 243.9, 244.2, 244.45, 244.7];
/** impacts: [time, strength] */
const KICKS: [number, number][] = [[W.sudden, 1.0], [W.k1, 1.0], [W.k2, 1.1], [W.k3, 1.3], [W.catch, 2.2], [W.lightsOff, 0.8], [W.t1, 0.7], [W.t2, 0.9], [W.t3, 1.1],
  [W.climbed + 1.85, 1.4], [W.slam, 1.0], [W.c1, 0.8], [W.c2, 0.9], [W.c3, 1.0], [243.2, 1.0], [243.9, 1.1], [244.45, 1.2], [W.caught, 2.4], [W.coffee + 0.5, 0.5]];
export const kickAt = (t: number, shake = 1) => {
  let a = 0;
  for (const [t0, g] of KICKS) {
    const n = Math.floor((t - t0) * FPS + 1e-6);
    if (n >= 0 && n < 9) a += g * shake * (n % 2 ? -1 : 1) * (1 - n / 9) ** 1.5;
  }
  return a;
};
/** slow handheld drift on top of every camera (breathing, uneasy) */
const drift = (t: number, id: number) => {
  const k = id === 9 || id >= 22 && id <= 23 ? 0.4 : 1;
  return [0.012 * k * Math.sin(t * 0.9 + id), 0.009 * k * Math.sin(t * 1.3 + 2 * id)] as const;
};
export const camAt = (id: number, f: number, shake = 1): Cam => {
  const c = run(CAMS[id], f), a = kickAt(T(f), shake), w = whipAt(f), [dx, dy] = drift(T(f), id);
  let { look } = c;
  const d: V3 = [look[0] - c.pos[0], look[1] - c.pos[1], look[2] - c.pos[2]];
  const L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1;
  const sd = Math.tan((c.fov * Math.PI) / 360) * L;
  look = [look[0] - (d[2] / h) * dx * sd, look[1] + dy * sd, look[2] + (d[0] / h) * dx * sd];
  if (w.yaw) { const cs = Math.cos(w.yaw), sn = Math.sin(w.yaw), e: V3 = [look[0] - c.pos[0], look[1] - c.pos[1], look[2] - c.pos[2]]; look = [c.pos[0] + e[0] * cs - e[2] * sn, look[1], c.pos[2] + e[0] * sn + e[2] * cs]; }
  if (!a) return { ...c, look };
  const m = (3 / 640) * sd * a;
  return { ...c, look: [look[0] - (d[2] / h) * m, look[1] + 0.6 * m, look[2] + (d[0] / h) * m], roll: c.roll + a * 0.006 };
};
export const T_OF = T;
