// Timeline of "Future" (آینده; Persian narration [not in repo: future/vo.wav], 101.93 s, 30 fps), timed to
// [not in repo: future/segs.json] (faster-whisper medium word starts). 20 scenes (the user's prompts), every cut on a word.
// Places (metres): street at the origin (road along z, x -5..5, building fronts at x +-8, crosswalk at z 0, the shop with the
// OPEN sign at x -8 z -30, the vision wreck at z 60); bedroom at x 800; backyard at x -800 (house facade z -10 facing +z,
// fence at z 16); kitchen at z 800; the room of screens at z -800.
export const FPS = 30;
export const TOTAL = 3058; // 101.93 s (the end card is added in post by 3_finish.bat)
export type V3 = [number, number, number];
export const D0 = 0;
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 3;
export const F = (t: number) => Math.round(t * FPS);

/** word starts (s) */
export const W = {
  // 1 if you could see the future... in 3 s a car hits you, so you take one step back
  open: 0.0, future: 0.48, three: 2.62, car: 3.54, hits: 3.92, so1: 4.32, step: 5.02, back: 5.5,
  // 2 you see tomorrow's math test, so tonight you study only once
  math: 6.64, tomorrow: 7.38, see2: 7.9, tonight: 8.48, once: 10.36,
  // 3 you see your little brother falling off his bike, so you catch him
  see3: 12.5, bro3: 12.74, bike3: 13.82, fall3: 14.34, catch3: 15.46,
  // 4 you never lose rock-paper-scissors, your brother has to wash all the dishes
  never4: 16.72, rock: 17.42, scissors: 18.08, lose: 18.44, bro4: 19.52, dishes: 21.24,
  // 5 you see Saturday's lottery numbers on Friday
  numbers: 22.14, lotto: 23.12, saturday: 23.56, friday: 24.0,
  // 6 one day you're bored, out of curiosity you look 20 years ahead
  oneday: 25.84, bored: 26.1, curious: 27.56, twenty: 28.22, look6: 29.08,
  // 7 you're horrified. your brother dies at 28 on a motorbike
  horror: 30.74, bro7: 32.64, age28: 33.08, moto7: 33.88, dies: 34.2,
  // 8 he was never hurt, because you always saved him, so he was never afraid
  hurt: 35.24, saved: 37.8, afraid: 39.26,
  // 9 the small changes you made did this to him. so next time he falls, you keep your hands in your pockets
  changes: 41.32, next: 44.32, falls9: 45.8, hands: 46.82, pockets: 47.48,
  // 10 he's eight, breaks his arm, screams, doesn't understand, you don't love him anymore
  eight: 49.16, breaks: 50.8, yells: 52.62, understand: 53.78, love: 55.3,
  // 11 but at 28 he wears a helmet and survives
  but: 57.06, at28: 57.3, helmet: 58.08, survives: 60.22,
  // 12 you get obsessive, before every small change you check 50 years ahead
  obsess: 62.24, every: 64.12, fifty: 65.22, check: 66.14,
  // 13 the butterfly effect is cruel; fix one thing, something else breaks years later
  butterfly: 67.22, fix: 69.2, other: 70.2, years13: 71.02, breaks13: 71.74,
  // 14 you search for months for a version where nobody gets hurt; that version doesn't exist
  months: 73.54, nobody: 74.9, exist: 76.64,
  // 15 because if you look far enough ahead at anything, it ends
  because: 78.26, far: 79.74, ends: 80.76,
  // 16 in the future your father dies; if you say nothing his heart stops at 71 without warning
  father: 81.88, dad16: 82.34, say: 83.42, heart: 84.18, at71: 84.6, warning: 85.42,
  // 17 if you send him to the doctor he lives to 93, and for the last 8 years he doesn't know your name
  doctor: 86.98, at93: 88.68, last8: 90.32, name: 91.1,
  // 18 you have to choose; everything ends; you can't stop it
  choose: 92.46, ends18: 93.66, stop: 94.98,
  // 19 you can only decide how
  how: 96.36, decide: 96.92,
  // 20 and doing nothing is a decision too, and it's on you
  nothing: 98.72, decision: 99.86, yours: 100.8, end: 101.93,
};

// ---------------- places ----------------
export type Loc = "street" | "room" | "yard" | "kitchen" | "screens";
export const ROOM: V3 = [800, 0, 0];
export const DESK: V3 = [802.6, 0, 0];         // desk against the +x wall (x 803.5), monitor faces -x
export const SEAT2: V3 = [801.55, 0, 0.05];     // the teen at the desk (facing +x)
export const YARD: V3 = [-800, 0, 0];
export const HOUSE = { x: -800, z: -14, w: 15, d: 8, h: 6.2 }; // facade at z -10 (door at x -800)
export const BENCH: V3 = [-806, 0, 2.6];        // white bench (faces +z)
export const TABLE: V3 = [-796.5, 0, 1.2];      // picnic table (long along x)
export const GRILL: V3 = [-791.2, 0, -4.0];
export const KITCHEN: V3 = [0, 0, 800];
export const FRIDGE: V3 = [-1.0, 0, 797.55];    // fridge against the back wall (z 797.1), door faces +z
export const DTABLE: V3 = [1.6, 0, 800.6];      // dinner table (scene 10)
export const SCR: V3 = [0, 0, -800];            // room of screens: wall at z -806.5
export const TAXI_X = 1.8;
export const SHOP_Z = -30;

// ---------------- shots ----------------
export type Sky = "day" | "golden" | "dusk" | "night" | "none";
export type LightK = "day" | "golden" | "dusk" | "night" | "dark" | "homeN" | "kitchen";
export type ShotDef = { id: number; a: number; b: number; loc: Loc; light: LightK; sky: Sky; fogNear: number; fogFar: number; fog: string };
const S = (id: number, t0: number, t1: number, loc: Loc, light: LightK, sky: Sky, fogNear: number, fogFar: number, fog: string): ShotDef =>
  ({ id, a: F(t0), b: t1 >= W.end ? TOTAL : F(t1), loc, light, sky, fogNear, fogFar, fog });
const HZ = "#c6d8ee", GZ = "#f2c08e", NZ = "#0e1626", DZ = "#3a3050";
const c = (t: number) => Math.max(0, t - 0.08); // cut just before the word
export const CUTS = [0, c(W.math), c(W.see3), c(W.never4), c(W.numbers), c(W.oneday), c(W.horror), c(W.hurt), c(W.changes), c(W.eight), c(W.but),
  c(W.obsess), c(W.butterfly), c(W.months), c(W.because), c(W.father), c(W.doctor), c(W.choose), 96.3, 98.66, W.end];
const SD: [Loc, LightK, Sky, number, number, string][] = [
  ["street", "day", "day", 60, 420, HZ],     // 1 taxi
  ["room", "homeN", "none", 6, 30, "#141826"], // 2 desk at night
  ["yard", "day", "day", 40, 300, HZ],       // 3 bike fall
  ["kitchen", "kitchen", "none", 8, 40, "#d8d4cc"], // 4 rock paper scissors
  ["yard", "day", "day", 40, 300, HZ],       // 5 bench + ticket
  ["yard", "day", "day", 40, 300, HZ],       // 6 bike past + IN 20 YEARS
  ["street", "dark", "none", 8, 70, NZ],     // 7 the vision: wreck
  ["yard", "night", "night", 20, 160, NZ],   // 8 hologram rider + insets
  ["yard", "day", "day", 40, 300, HZ],       // 9 hands in pockets
  ["kitchen", "homeN", "none", 8, 40, "#2a2420"], // 10 cast at dinner
  ["yard", "night", "night", 20, 160, NZ],   // 11 porch at night
  ["street", "dusk", "dusk", 30, 260, DZ],   // 12 OPEN sign
  ["street", "day", "day", 60, 420, HZ],     // 13 two versions
  ["screens", "dark", "none", 6, 60, "#06080e"], // 14 wall of screens
  ["screens", "dark", "none", 4, 40, "#06080e"], // 15 cold close-up
  ["yard", "day", "day", 40, 300, HZ],       // 16 grill AT 71
  ["yard", "day", "day", 40, 300, HZ],       // 17 grill AT 93
  ["yard", "golden", "golden", 40, 300, GZ], // 18 family table
  ["yard", "golden", "golden", 40, 300, GZ], // 19 phone
  ["yard", "golden", "golden", 40, 300, GZ], // 20 father + plate
];
export const SHOTS: ShotDef[] = SD.map(([loc, light, sky, fn, ff, fog], i) => S(i + 1, CUTS[i], CUTS[i + 1], loc, light, sky, fn, ff, fog));
/** crossfades (frames) into the vision and out of it */
export const XFADE: Record<number, number> = { 7: 10, 8: 10 };
export const FLASHES: [number, string][] = [[F(W.horror - 0.08), "#8fd0ff"], [F(W.breaks13), "#ff8a8a"]];
export const flashAt = (f: number): { a: number; c: string } => {
  for (const [s, col] of FLASHES) if (f >= s && f < s + 6) return { a: [0.7, 0.5, 0.34, 0.2, 0.1, 0.04][f - s] * 0.6, c: col };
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

// ---------------- actor paths ----------------
/** scene 1: the taxi (lane x 1.8) speeds -z through the crosswalk; the teen walks -x, stops, steps back */
export const TAXIZ = (t: number) => 13 * (5.62 - t);
export const TEEN1 = (t: number): number => { const walk = 6.6 - 1.15 * Math.min(t, 3.55); return walk + 1.15 * smooth((t - W.step) / 0.42); };
/** scene 3: the little brother rides +x on the grass, wobbles, the teen grabs the bike */
export const BIKE3 = (t: number) => -804.2 + 1.25 * Math.min(t - W.see3, 2.9) + 0.25 * smooth((t - W.see3 - 2.9) / 0.6);
export const TEEN3 = (t: number) => -797.2 - 1.7 * smooth((t - (W.catch3 - 0.75)) / 0.75);
/** scene 6: the brother rides +x past the teen */
export const BIKE6 = (t: number) => -806.5 + 1.5 * (t - W.oneday);
/** scene 9: the brother rides +x toward the teen, wobbles and tips over near the end */
export const BIKE9 = (t: number) => -806.8 + 0.9 * Math.min(t - W.changes, 6.9);
export const FALL9 = (t: number) => smooth((t - (W.pockets + 0.6)) / 0.7);
/** scene 12: the teen walks -z along the left sidewalk past the shop */
export const TEEN12 = (t: number) => -25.2 - 1.05 * (t - W.obsess);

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
const pushK = (f: number, f0: number, rate: number, punch = 0, n = 14) => { const x = Math.max(0, f - f0); let s = rate * x; if (punch > 0) s += punch * glide(Math.min(1, x / n)); return Math.exp(-s); };
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
type KO = { fov?: number; dof?: number; roll?: number; rate?: number; punch?: number; cut?: boolean; dur?: number };
const ck = (t: number, pos: V3, look: V3, o: KO = {}): Key => ({ f: F(t), cut: o.cut ?? true, dur: o.dur,
  s: (f) => dolly(pos, look, pushK(f, F(t), o.rate ?? 0.002, o.punch ?? 0), { fov: o.fov ?? 40, dof: o.dof ?? 6, roll: o.roll ?? 0 }) });
const mk = (t: number, fn: (tt: number) => Shot, o: KO = {}): Key => ({ f: F(t), cut: o.cut ?? true, dur: o.dur, s: (f) => ({ fov: 40, dof: 6, ...fn(T(f)) }) });
const Y = (x: number, y: number, z: number): V3 => [YARD[0] + x, y, YARD[2] + z];
const CAMS: Record<number, Key[]> = {
  1: [ // low wide from the taxi's side; the teen mid-step in the crosswalk; pan with the taxi as it rushes past
    ck(0, [-2.2, 1.4, 11.5], [3.6, 1.7, -1], { fov: 46, dof: 0, rate: 0.0016 }),
    mk(W.three - 0.1, (t) => { const k = smooth((t - W.three + 0.1) / 1.2), f2 = smooth((t - 4.4) / 1.4);
      return { pos: [-1.4, 0.4 + 1.0 * (1 - k), 7.2 + 4.3 * (1 - k)], look: [3.0 - 1.1 * f2, 1.25 + 0.45 * (1 - k), -0.4 - 1.4 * f2], fov: 50 - 4 * (1 - k), dof: 0, roll: -0.03 * k }; }, { cut: false, dur: 30 }),
  ],
  2: [ // over the shoulder: screen + thought bubble in frame
    ck(W.math - 0.08, add([800, 0, 0], [-0.05, 1.85, 1.05]), [803.4, 1.45, -0.15], { fov: 46, dof: 8, rate: 0.0016 }),
    ck(W.tonight, add([800, 0, 0], [0.1, 1.85, 0.98]), [803.4, 1.5, -0.05], { fov: 44, dof: 8, rate: 0.0014, cut: false, dur: 40 }),
  ],
  3: [ // wide side shot of the yard: the bike, the ghost fall, the catch
    mk(W.see3 - 0.08, (t) => { const x = BIKE3(t); return { pos: [x + 0.8, 1.15, 9.6], look: [x + 1.0, 0.85, 2.6], fov: 44, dof: 0 }; }),
  ],
  4: [ // kitchen: medium side shot, both hands in frame, the chore chart on the fridge door
    ck(W.never4 - 0.08, [FRIDGE[0] + 0.15, 1.3, 802.7], [FRIDGE[0] + 0.12, 1.05, 798.7], { fov: 42, dof: 6, rate: 0.0012 }),
    ck(W.scissors, [FRIDGE[0] + 0.15, 1.15, 801.9], [FRIDGE[0] + 0.12, 1.02, 798.7], { fov: 40, dof: 8, rate: 0.0016, punch: 0.04 }),
    ck(W.bro4, [FRIDGE[0] + 0.15, 1.3, 802.5], [FRIDGE[0] + 0.12, 1.05, 798.6], { fov: 42, dof: 6, rate: 0.0012, cut: false, dur: 30 }),
  ],
  5: [ // low angle up at the teen on the bench, trees and sky
    ck(W.numbers - 0.08, add(BENCH, [0.55, 0.12, 2.9]), add(BENCH, [0.05, 1.55, 0]), { fov: 52, dof: 3, rate: 0.0016 }),
  ],
  6: [ // wide from behind the teen: the bike passes, the hologram rises above
    ck(W.oneday - 0.08, Y(-1.6, 1.7, 13.2), Y(-1.0, 1.9, 1.0), { fov: 50, dof: 0, rate: 0.0012 }),
    ck(W.twenty - 0.2, Y(-1.6, 1.5, 13.4), Y(-0.9, 2.9, 1.0), { fov: 52, dof: 0, rate: 0.0015, cut: false, dur: 26 }),
  ],
  7: [ // the vision: close-up on the wreck, wet asphalt at night, slow push
    ck(W.horror - 0.08, [2.0, 3.4, 63.3], [0.9, 0.0, 60.1], { fov: 44, dof: 4, rate: 0.0016 }),
  ],
  8: [ // medium on the rider inside the vision, the teen watching from below
    ck(W.hurt - 0.08, Y(-0.5, 1.1, 11.2), Y(0, 2.6, 1.2), { fov: 50, dof: 0, rate: 0.0016 }),
  ],
  9: [ // wide side: the brother rides toward the teen, who stands still, hands in pockets
    ck(W.changes - 0.08, Y(-1.1, 1.2, 11.6), Y(-0.9, 0.95, 3.0), { fov: 46, dof: 0, rate: 0.0010 }),
    ck(W.hands - 0.3, Y(-0.6, 1.1, 10.6), Y(-0.6, 0.95, 3.0), { fov: 44, dof: 0, rate: 0.0012, cut: false, dur: 30 }),
  ],
  10: [ // close-up on the brother's face and cast, the teen blurred behind
    ck(W.eight - 0.08, add(DTABLE, [-0.25, 1.02, 1.95]), add(DTABLE, [0.02, 0.98, 0.2]), { fov: 36, dof: 14, rate: 0.0025 }),
    ck(W.understand, add(DTABLE, [-0.2, 1.0, 1.65]), add(DTABLE, [0.02, 1.0, 0.2]), { fov: 34, dof: 16, rate: 0.003, cut: false, dur: 40 }),
  ],
  11: [ // night: wide from the yard, the brother alone on the porch steps, the house lit behind
    ck(W.but - 0.08, Y(-0.5, 1.25, 1.8), Y(0, 2.3, -9.2), { fov: 48, dof: 0, rate: 0.0012 }),
  ],
  12: [ // tracking down the sidewalk past the man with the small hologram, the OPEN sign
    mk(W.obsess - 0.08, (t) => { const z = TEEN12(t); return { pos: [-3.0, 1.5, z + 2.8], look: [-7.1, 1.65, z - 0.6], fov: 48, dof: 4 }; }),
  ],
  13: [ // wide front shot, two versions face each other, city behind
    ck(W.butterfly - 0.08, [0, 1.6, -42.4], [0, 2.1, -50], { fov: 48, dof: 0, rate: 0.0009 }),
    ck(W.breaks13, [0.12, 1.55, -43.2], [0.1, 2.1, -50], { fov: 46, dof: 0, rate: 0.0014, punch: 0.04 }),
  ],
  14: [ // wide from behind the teen before the wall of screens
    ck(W.months - 0.08, add(SCR, [0.45, 1.55, 3.6]), add(SCR, [0, 3.0, -6.5]), { fov: 56, dof: 0, rate: 0.0007 }),
  ],
  15: [ // tight close-up, cold blue light
    ck(W.because - 0.08, add(SCR, [0.0, 1.62, 0.95]), add(SCR, [0, 1.6, -1.0]), { fov: 34, dof: 16, rate: 0.004 }),
  ],
  16: [ // the father at the grill, side shot
    ck(W.father - 0.08, [GRILL[0] - 6.2, 1.5, GRILL[2] + 3.6], [GRILL[0] - 0.6, 2.0, GRILL[2] - 0.4], { fov: 46, dof: 2, rate: 0.0018 }),
  ],
  17: [ // same framing as 16
    ck(W.doctor - 0.08, [GRILL[0] - 6.2, 1.5, GRILL[2] + 3.6], [GRILL[0] - 0.6, 2.0, GRILL[2] - 0.4], { fov: 46, dof: 2, rate: 0.0022 }),
  ],
  18: [ // golden hour: the family around the picnic table, string lights, the dog
    ck(W.choose - 0.08, add(TABLE, [0.3, 2.5, 6.6]), add(TABLE, [0, 0.95, -0.6]), { fov: 46, dof: 0, rate: 0.0014 }),
  ],
  19: [ // tight close-up on the phone screen, the yard blurred
    ck(96.3, add(TABLE, [-0.95, 1.12, 2.35]), add(TABLE, [-0.95, 1.0, 1.55]), { fov: 36, dof: 16, rate: 0.003 }),
  ],
  20: [ // medium two-shot: the father with a plate looks at the teen at the table, fence behind
    ck(98.66, add(TABLE, [0.6, 1.55, -4.9]), add(TABLE, [0.65, 1.2, 0.8]), { fov: 44, dof: 5, rate: 0.0014 }),
  ],
};
/** impacts: [time, strength] */
const KICKS: [number, number][] = [[5.55, 0.9], [W.fall3 + 0.3, 0.4], [W.breaks + 0.1, 0.5], [W.breaks13, 0.5], [W.pockets + 1.25, 0.6]];
export const kickAt = (t: number, shake = 1) => {
  let a = 0;
  for (const [t0, g] of KICKS) { const n = Math.floor((t - t0) * FPS + 1e-6); if (n >= 0 && n < 9) a += g * shake * (n % 2 ? -1 : 1) * (1 - n / 9) ** 1.5; }
  return a;
};
export const camAt = (id: number, f: number, shake = 1): Cam => {
  const cc = run(CAMS[id], f), a = kickAt(T(f), shake);
  let { look } = cc;
  const d: V3 = [look[0] - cc.pos[0], look[1] - cc.pos[1], look[2] - cc.pos[2]];
  const L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1, sd = Math.tan((cc.fov * Math.PI) / 360) * L;
  const t = T(f), dx = 0.006 * Math.sin(t * 0.9 + id), dy = 0.005 * Math.sin(t * 1.3 + 2 * id);
  look = [look[0] - (d[2] / h) * dx * sd, look[1] + dy * sd, look[2] + (d[0] / h) * dx * sd];
  if (!a) return { ...cc, look };
  const m = (3 / 640) * sd * a;
  return { ...cc, look: [look[0] - (d[2] / h) * m, look[1] + 0.6 * m, look[2] + (d[0] / h) * m], roll: cc.roll + a * 0.006 };
};
export const camKeysOf = (id: number) => CAMS[id];
