// Timeline of the "Death Note" retelling short (Persian narration vo.wav, 112.91 s, 30 fps), timed to
// [not in repo: deathnote/segs.json] (whisper word starts). Every cut sits on the frame of its word.
// Camera grammar (as Quarry): smootherstep glides, every hold creeps, hard cuts on words, punch-ins, whip pans,
// shake on impacts. ALL characters are original bean-head designs (chars.ts), not the anime's.
export const FPS = 30;
export const TOTAL = 3387; // 112.9 s (the end card is added in post by 3_finish.bat)
export const D0 = 0;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 3;
export const F = (t: number) => Math.round(t * FPS);

/** word starts (s) from the transcript */
export const W = {
  // 1 hook: if you had a notebook...
  agar: 0.0, daftar0: 0.5, name0: 1.96, har: 2.42, dies0: 3.62, what: 5.06,
  // 2 Light, bored genius
  light: 7.30, student: 8.86, genius: 9.40, world: 10.88, crime: 11.72, tired: 12.52,
  // 3 one day a black notebook falls in front of him
  day: 13.96, daftar1: 14.96, black: 15.32, sky: 16.04, front: 16.82, death: 17.76,
  // 4 its owner, the spirit, a god of death, dropped it for fun
  owner: 19.34, ryuk: 20.02, god: 20.78, fun: 22.18, dropped: 23.30,
  // 5 the rule
  rule: 25.42, simple: 26.44, name: 27.50, write: 28.34, face: 29.02, imagine: 29.94, dies: 31.20,
  // 6 he does not believe it; tests it; a criminal dies before his eyes
  first: 32.92, test: 35.12, criminal: 36.44, eyes: 36.94, crDies: 37.78, decide: 39.16,
  // 7 kill all criminals, build a clean world
  withThis: 41.04, all: 41.98, kills: 42.82, clean: 44.10, builds: 45.64,
  // 8 people call him Kira
  people: 47.06, kira: 47.98, but: 49.84, deaths: 50.24,
  // 9 the attention of L, the greatest detective
  L: 52.22, greatest: 52.98, detective: 53.62, attract: 54.54,
  // 10 a mind game of cat and mouse
  L2: 55.82, game: 57.14, start: 58.76, each: 59.78, identity: 61.26, expose: 62.32,
  // 11 Misa finds a notebook, falls for Kira; the eyes of a god of death; sees everyone's name
  middle: 63.76, girl: 65.08, misa: 65.82, nb2: 67.00, love: 68.36, eyesG: 70.44, godE: 71.88, look: 73.74, names: 74.66, sees: 75.96,
  // 12 Light joins the investigation team
  light3: 77.50, near: 78.94, joins: 80.02, team: 80.60, inside: 82.08, helps: 83.08,
  // 13 L understands Light is Kira, cannot prove it
  L3: 84.58, knows: 86.12, isKira: 86.68, but2: 87.80, prove: 88.48,
  // 14 before he can act, he dies; Light takes his place
  before: 89.96, dies3: 91.68, light4: 93.18, place: 93.84,
  // 15 but the game is not over; Near, the successor, a precise plan
  notOver: 95.66, nearN: 97.78, successor: 98.22, plan: 99.86, precise: 100.50,
  // 16 sets a trap and exposes Light in front of everyone
  trap: 101.00, lightX: 102.26, everyone: 102.86, exposed: 103.60,
  // 17 Light runs, is hit, and dies alone
  light5: 104.12, runs: 105.40, hit: 106.80, sameWay: 108.02, god5: 108.98, alone: 111.44, end: 112.44,
};

// ---------------- places ----------------
export type Loc = "city" | "class" | "room" | "hq" | "nroom" | "ware";
/** the city: one long street along z (road x +-5, building fronts at x +-8); schoolyard at the north end */
export const NB_LAND: V3 = [2.0, 0, 92];          // where the notebook lands on the schoolyard grass
export const SCHOOL_Z = 122;                      // school building front face
export const CRIM: V3 = [1.0, 0, -30];            // scene 6, the criminal on the street (day)
export const ROOF_Y = 36;                         // rooftop of the tall building at x -9 .. -25, z -170 .. -186
export const ROOF_EDGE: V3 = [-9.9, ROOF_Y, -178];
export const MISA: V3 = [0, 0, -140];
export const CLASS: V3 = [800, 0, 0];             // classroom, window wall at x 804.6
export const DESK2: V3 = [803.4, 0, 0];           // the student's desk by the window (he sits at it)
export const ROOM: V3 = [-800, 0, 0];             // the student's bedroom, desk against the -z wall
export const SEAT4: V3 = [-800, 0, -1.35];        // his chair
export const PAGE: V3 = [-800, 0.775, -1.92];     // the open notebook on the desk
export const HQ: V3 = [0, 0, 800];                // investigation HQ: monitor wall at z 789
export const DET9: V3 = [0, 0, 792.2];            // the detective's chair before the monitors
export const CHESS: V3 = [-5, 0, 800];            // chess table
export const TABLE = { x0: 1.5, x1: 2.5, z0: 801.2, z1: 812.5, y: 0.76 }; // long investigation table
export const DET12: V3 = [2.0, 0, 800.5];         // detective at the near end (scene 12)
export const STU12: V3 = [2.85, 0, 806.4];        // the student along the table
export const DET13: V3 = [1.3, 0, 808.2];        // scenes 13-14: the two face each other across the table
export const STU13: V3 = [2.7, 0, 808.2];
export const DET14: V3 = [0, 0, 792.2];           // scene 14: the detective (in his monitor chair) falls toward the floor camera
export const STU14: V3 = [0.72, 0, 790.55];       // the student rises behind him, before the monitor wall
export const NROOM: V3 = [0, 0, 1600];            // the boy's white room (top-down)
export const WARE: V3 = [0, 0, -800];             // warehouse
export const STU16: V3 = [0, 0, -809];
export const NEAR16: V3 = [0.55, 0, -802.2];

// ---------------- actor paths ----------------
/** scene 1: the notebook falling from the clouds and tumbling down onto the grass (lands at LAND_T) */
export const LAND_T = 6.45;
export const NBF = (t: number): { p: V3; rx: number; ry: number; rz: number } => {
  const u = clamp01(t / LAND_T), k = 1 - u;
  const y = 52 * k * k * (0.35 + 0.65 * k) + 0.02;
  const x = NB_LAND[0] + 3.2 * k * Math.sin(t * 0.9), z = NB_LAND[2] - 6 * k * k + 1.4 * k * Math.sin(t * 0.6);
  if (t >= LAND_T) return { p: [...NB_LAND] as V3, rx: 0, ry: 0.5, rz: 0 };
  return { p: [x, y, z], rx: t * 3.1, ry: 0.5 + t * 1.3, rz: t * 2.2 };
};
/** scene 6: the criminal walks along the street, stops (clutch) and falls */
export const CRIM6 = (t: number): V3 => [CRIM[0], 0, CRIM[2] + 1.1 * (Math.min(t, W.eyes) - W.first) - 3.5];
/** scene 17: the student runs down the rainy street, stumbles at HIT and slides down */
export const RUN17 = (t: number): V3 => {
  const tr = Math.min(t, W.hit + 0.15);
  let z = -30 - 5.4 * (tr - W.light5);
  if (t > W.hit + 0.15) z -= 2.2 * easeOut((t - W.hit - 0.15) / 0.8);
  return [0.6 + 0.35 * Math.sin(tr * 1.7), 0, z];
};
export const FALL17 = RUN17(W.hit + 2);

// ---------------- shots ----------------
export type Sky = "storm" | "grey" | "dusk" | "night" | "fest" | "rain" | "none";
export type LightK = "battle" | "morning" | "school" | "dark" | "homeN" | "dusk" | "night" | "prison" | "fest" | "kitchen";
export type ShotDef = { id: number; a: number; b: number; loc: Loc; light: LightK; sky: Sky; fogNear: number; fogFar: number; fog: string; sunAz?: number; sunEl?: number };
const S = (id: number, a: number, b: number, loc: Loc, light: LightK, sky: Sky, fogNear: number, fogFar: number, fog: string, x: Partial<ShotDef> = {}): ShotDef => ({ id, a, b, loc, light, sky, fogNear, fogFar, fog, ...x });
export const SHOTS: ShotDef[] = [
  S(1, 0, F(W.light), "city", "battle", "storm", 20, 260, "#5d6470", { sunAz: 160, sunEl: 40 }),
  S(2, F(W.light), F(W.day), "class", "school", "none", 10, 80, "#c9ced4"),
  S(3, F(W.day), F(W.owner), "city", "morning", "storm", 8, 120, "#8a9098"),
  S(4, F(W.owner), F(W.rule), "room", "night", "none", 6, 30, "#0c0e18"),
  S(5, F(W.rule), F(W.first), "room", "homeN", "none", 6, 30, "#140e0c"),
  S(6, F(W.first), F(W.withThis), "city", "battle", "grey", 15, 160, "#9aa0a8", { sunAz: 70, sunEl: 50 }),
  S(7, F(W.withThis), F(W.people), "city", "dusk", "dusk", 30, 420, "#c07a68"),
  S(8, F(W.people), F(W.L), "city", "night", "night", 10, 220, "#141a30"),
  S(9, F(W.L), F(W.L2), "hq", "prison", "none", 6, 40, "#05070d"),
  S(10, F(W.L2), F(W.middle), "hq", "prison", "none", 6, 40, "#05070d"),
  S(11, F(W.middle), F(W.light3), "city", "fest", "fest", 10, 200, "#2a1e30"),
  S(12, F(W.light3), F(W.L3), "hq", "kitchen", "none", 8, 45, "#1a1e26"),
  S(13, F(W.L3), F(W.before), "hq", "kitchen", "none", 8, 45, "#1a1e26"),
  S(14, F(W.before), F(W.notOver), "hq", "prison", "none", 6, 40, "#05070d"),
  S(15, F(W.notOver), F(W.trap), "nroom", "school", "none", 10, 60, "#e8eaee"),
  S(16, F(W.trap), F(W.light5), "ware", "morning", "none", 10, 90, "#5a6068"),
  S(17, F(W.light5), TOTAL, "city", "night", "rain", 6, 130, "#141a2a"),
];
/** crossfades at place / time changes (frames) */
export const XFADE: Record<number, number> = { 7: 10, 11: 12, 15: 12, 17: 10 };
/** flashes: [frame, colour] */
export const FLASHES: [number, string][] = [[F(LAND_T), "#ffffff"], [F(W.crDies), "#ffffff"], [F(W.kira), "#ffffff"], [F(W.eyesG), "#ff2a2a"], [F(W.dies3), "#000000"], [F(W.hit), "#ffffff"]];
export const flashAt = (f: number): { a: number; c: string } => {
  for (const [s, c] of FLASHES) if (f >= s && f < s + 6) return { a: [0.85, 0.6, 0.4, 0.24, 0.12, 0.05][f - s] * (c === "#ffffff" ? 0.55 : c === "#ff2a2a" ? 0.4 : 0.9), c };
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
/** fraction of lit city windows per shot */
export const windowsAt = (id: number) => (id === 8 ? 0.62 : id === 11 ? 0.55 : id === 7 ? 0.42 : id === 17 ? 0.3 : 0);
/** the TV screens: 0 off, 1 news, 2 KIRA */
export const screensAt = (id: number, t: number) => (id === 8 ? (t >= W.kira - 0.05 ? 2 : 1) : id === 11 ? 1 : id === 17 ? 3 : 0);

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
const pushK = (f: number, f0: number, rate: number, punch = 0, n = 14) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > 0) s += punch * glide(Math.min(1, x / n));
  return Math.exp(-s);
};
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
type KO = { fov?: number; dof?: number; roll?: number; rate?: number; punch?: number; cut?: boolean; dur?: number };
/** static key on word time t: pos/look, slow creep (rate) + punch */
const ck = (t: number, pos: V3, look: V3, o: KO = {}): Key => ({ f: F(t), cut: o.cut ?? true, dur: o.dur,
  s: (f) => dolly(pos, look, pushK(f, F(t), o.rate ?? 0.003, o.punch ?? 0), { fov: o.fov ?? 40, dof: o.dof ?? 6, roll: o.roll ?? 0 }) });
/** moving key: pos / look follow a path */
const mk = (t: number, fn: (tt: number) => Shot, o: KO = {}): Key => ({ f: F(t), cut: o.cut ?? true, dur: o.dur, s: (f) => ({ fov: 40, dof: 6, ...fn(T(f)) }) });
const mkp = (t: number, fn: (tt: number) => { pos: V3; look: V3 }, o: KO = {}): Key => ({ f: F(t), cut: o.cut ?? true, dur: o.dur,
  s: (f) => { const s = fn(T(f)); return dolly(s.pos, s.look, pushK(f, F(t), o.rate ?? 0.003, o.punch ?? 0), { fov: o.fov ?? 40, dof: o.dof ?? 6, roll: o.roll ?? 0 }); } });
const lerp3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

const NL = NB_LAND;
/** the pen tip on the page (world), mirrors chars.ts pageTip */
export const tipW = (prog: number): V3 => { const u = clamp01(prog); return [PAGE[0] + ((560 + 380 * u) / 1024 - 0.5) * 0.38, PAGE[1] + 0.006, PAGE[2] + ((262 - 14 * Math.sin(u * 40)) / 700 - 0.5) * 0.26]; };
const CAMS: Record<number, Key[]> = {
  1: [ // the black notebook tumbles out of storm clouds toward the schoolyard; low angle, looking up, tracking it
    mk(0, (t) => { const n = NBF(t).p; return { pos: [NL[0] + 7, 0.5, NL[2] + 9], look: [n[0], n[1], n[2]], fov: 52, dof: 0, roll: 0.06 }; }),
    mk(W.har, (t) => { const n = NBF(t).p; return { pos: [n[0] + 1.3, Math.max(0.45, n[1] - 2.3), n[2] + 1.5], look: n, fov: 44, dof: 3, roll: -0.08 }; }, { cut: false, dur: 40 }),
    mk(W.what, (t) => { const n = NBF(t).p; return { pos: [NL[0] + 1.7, 0.22, NL[2] + 2.0], look: [n[0], Math.max(0.06, n[1]), n[2]], fov: 40, dof: 4, roll: 0.03 }; }),
    ck(LAND_T + 0.05, [NL[0] + 1.25, 0.16, NL[2] + 1.35], [NL[0], 0.05, NL[2]], { fov: 34, dof: 10, rate: 0.004, punch: 0.06 }),
  ],
  2: [ // classroom: side profile, chin on hand, staring out at the grey city; shallow focus
    ck(W.light - 0.1, add(DESK2, [-1.2, 1.12, 2.6]), add(DESK2, [0.32, 1.02, 0.02]), { fov: 30, dof: 10, rate: 0.003 }),
    ck(W.genius, add(DESK2, [-0.75, 1.15, 1.8]), add(DESK2, [0.32, 1.08, 0.0]), { fov: 28, dof: 12, rate: 0.004, punch: 0.06 }),
    ck(W.world, add(DESK2, [-1.5, 1.35, 2.9]), add(DESK2, [1.4, 1.5, -1.2]), { fov: 34, dof: 6, rate: 0.003 }), // past him: the grey city
    ck(W.tired, add(DESK2, [-0.8, 1.15, 1.9]), add(DESK2, [0.32, 1.1, 0.0]), { fov: 28, dof: 12, rate: 0.005 }),
  ],
  3: [ // the notebook on the grass, cover catching the light; a hand reaches in; low-angle close-up
    ck(W.day - 0.1, [NL[0] + 0.85, 0.11, NL[2] + 0.52], [NL[0], 0.04, NL[2]], { fov: 34, dof: 12, rate: 0.003 }),
    ck(W.sky, [NL[0] + 0.62, 0.09, NL[2] + 0.36], [NL[0] - 0.02, 0.04, NL[2]], { fov: 36, dof: 14, rate: 0.004, punch: 0.05 }),
    ck(W.death, [NL[0] + 0.42, 0.34, NL[2] + 0.18], [NL[0], 0.02, NL[2]], { fov: 34, dof: 12, rate: 0.006, punch: 0.1 }),
  ],
  4: [ // dark room: the spirit looms behind the student, low angle wide
    ck(W.owner - 0.1, add(SEAT4, [-2.1, 0.42, 1.25]), add(SEAT4, [0.25, 1.75, 0.45]), { fov: 50, dof: 2, rate: 0.003, roll: 0.03 }),
    ck(W.god, add(SEAT4, [-1.75, 1.45, 2.0]), add(SEAT4, [0.7, 2.1, 0.3]), { fov: 40, dof: 8, rate: 0.004, punch: 0.08 }),
    ck(W.fun, add(SEAT4, [-1.7, 0.5, 1.7]), add(SEAT4, [0.3, 1.9, 0.5]), { fov: 46, dof: 3, rate: 0.004, roll: -0.03 }),
    ck(W.dropped, add(SEAT4, [-0.95, 1.05, 0.35]), add(SEAT4, [0.0, 1.0, -0.12]), { fov: 34, dof: 10, rate: 0.004, punch: 0.06 }),
  ],
  5: [ // ECU over the shoulder: the pen writes a name, letters forming
    ck(W.rule - 0.1, add(PAGE, [0.42, 0.42, 0.62]), add(PAGE, [-0.02, 0.0, 0.0]), { fov: 34, dof: 10, rate: 0.003 }),
    mkp(W.name, (t) => { const tp = tipW(clamp01((t - W.name) / 3.0)); return { pos: [tp[0] + 0.1, tp[1] + 0.26, tp[2] + 0.26], look: [tp[0] - 0.02, tp[1], tp[2]] }; }, { fov: 34, dof: 14, rate: 0.002, punch: 0.05 }),
    ck(W.face, add(SEAT4, [-2.05, 1.15, -0.45]), add(SEAT4, [0.0, 0.95, -0.3]), { fov: 30, dof: 10, rate: 0.004 }), // his face over the page
    ck(W.dies, add(PAGE, [0.16, 0.22, 0.2]), add(PAGE, [0.09, 0, -0.04]), { fov: 32, dof: 14, rate: 0.006, punch: 0.12 }),
  ],
  6: [ // the street from high above; the criminal clutches his chest and falls; bystanders freeze
    ck(W.first - 0.1, add(CRIM, [8, 12, 8]), add(CRIM, [0, 0, -2]), { fov: 44, dof: 0, rate: 0.002 }),
    ck(W.criminal, add(CRIM, [3.2, 7.2, 3.6]), add(CRIM, [0, 0.6, 0.3]), { fov: 38, dof: 3, rate: 0.004, punch: 0.06 }),
    ck(W.crDies, add(CRIM, [1.8, 5.4, 3.0]), add(CRIM, [-0.4, 0.2, 1.0]), { fov: 42, dof: 3, rate: 0.003, punch: 0.08 }),
    mk(W.decide, (t) => { const k = smooth((t - W.decide) / 1.9); return { pos: add(CRIM, [2 + 6 * k, 6 + 9 * k, 3 + 5 * k]), look: add(CRIM, [0, 0, 0.6]), fov: 38, dof: 0, roll: 0.05 * k }; }),
  ],
  7: [ // rooftop at dusk: wide from behind, low angle, the city lights below
    ck(W.withThis - 0.2, add(ROOF_EDGE, [-4.4, 0.45, 1.4]), add(ROOF_EDGE, [8, 3.2, -1.5]), { fov: 46, dof: 0, rate: 0.003 }),
    ck(W.kills, add(ROOF_EDGE, [-1.7, 0.6, 0.65]), add(ROOF_EDGE, [2, 1.9, -0.8]), { fov: 40, dof: 4, rate: 0.004 }),
    ck(W.clean, add(ROOF_EDGE, [1.05, 1.62, 0.55]), add(ROOF_EDGE, [0, 1.56, 0]), { fov: 30, dof: 12, rate: 0.004, punch: 0.05 }), // calm, determined
    ck(W.builds, add(ROOF_EDGE, [-6.5, 1.0, 3.0]), add(ROOF_EDGE, [10, 4, -4]), { fov: 50, dof: 0, rate: -0.004 }),
  ],
  8: [ // night street, crowds, tilt up to the glowing screens: KIRA
    mk(W.people - 0.1, (t) => { const k = smooth((t - W.people) / 2.6); return { pos: [1.2, 1.5, -66 + 1.2 * k], look: [-0.5, 1.7 + 12 * k, -92 - 6 * k], fov: 50, dof: 1, roll: -0.03 }; }),
    ck(W.kira + 0.02, [-2.6, 9.6, -78], [-7.9, 12.6, -85.5], { fov: 36, dof: 3, rate: 0.006, punch: 0.1 }),
    ck(W.but, [4.2, 1.2, -82], [-1.5, 2.6, -94], { fov: 44, dof: 3, rate: 0.003, roll: 0.03 }),
    ck(W.deaths, [0.5, 2.4, -72], [0, 14, -118], { fov: 46, dof: 0, rate: 0.004 }),
  ],
  9: [ // the detective crouched on his chair among the monitors, a sweet in hand; slightly low
    ck(W.L - 0.1, add(DET9, [0.35, 0.72, 3.4]), add(DET9, [0, 1.15, 0]), { fov: 40, dof: 4, rate: 0.003 }),
    ck(W.greatest, add(DET9, [0.15, 0.95, 2.2]), add(DET9, [0, 1.05, 0]), { fov: 34, dof: 10, rate: 0.005, punch: 0.06 }),
    ck(W.attract, add(DET9, [-0.9, 0.6, 1.5]), add(DET9, [0.05, 1.1, 0]), { fov: 38, dof: 8, rate: 0.004, roll: -0.03 }),
  ],
  10: [ // chess: both profiles side-on, pieces in the foreground
    ck(W.L2 - 0.1, add(CHESS, [0.08, 0.96, -4.4]), add(CHESS, [0, 1.0, 0]), { fov: 30, dof: 5, rate: 0.003 }),
    ck(W.game, add(CHESS, [-0.45, 0.84, -1.45]), add(CHESS, [0.42, 1.0, 0]), { fov: 34, dof: 10, rate: 0.004, punch: 0.06 }),
    ck(W.start, add(CHESS, [-1.5, 1.15, -1.25]), add(CHESS, [0.3, 1.12, 0]), { fov: 32, dof: 10, rate: 0.004 }), // over the detective: the student
    ck(W.each, add(CHESS, [1.5, 1.12, -1.25]), add(CHESS, [-0.3, 1.1, 0]), { fov: 32, dof: 10, rate: 0.004 }), // reverse: the detective
    ck(W.identity, add(CHESS, [0.06, 1.0, -4.8]), add(CHESS, [0, 1.0, 0]), { fov: 30, dof: 5, rate: 0.005, punch: 0.04 }),
  ],
  11: [ // the blonde woman: close on her face, eyes glow; then the crowd with floating names
    ck(W.middle - 0.2, add(MISA, [0.25, 1.4, 2.4]), add(MISA, [0, 1.25, 0]), { fov: 38, dof: 8, rate: 0.003 }),
    ck(W.nb2, add(MISA, [0.15, 1.25, 1.9]), add(MISA, [0.0, 1.2, 0]), { fov: 34, dof: 12, rate: 0.004, punch: 0.05 }),
    ck(W.love, add(MISA, [0.05, 1.47, 1.15]), add(MISA, [0, 1.45, 0]), { fov: 32, dof: 12, rate: 0.004 }),
    ck(W.eyesG, add(MISA, [0.03, 1.46, 0.95]), add(MISA, [0, 1.44, 0]), { fov: 32, dof: 14, rate: 0.006, punch: 0.12 }),
    ck(W.look, add(MISA, [0.2, 1.8, 1.6]), add(MISA, [-0.2, 1.5, -8]), { fov: 46, dof: 0, rate: 0.003 }), // over her shoulder: the crowd
    ck(W.sees, add(MISA, [0.4, 4.2, -3]), add(MISA, [0, 1.8, -15]), { fov: 44, dof: 0, rate: 0.003 }),
  ],
  12: [ // the long investigation table: wide down the table, over the detective's shoulder
    ck(W.light3 - 0.1, add(DET12, [-0.6, 1.85, -2.6]), add(STU12, [-0.2, 0.9, 0]), { fov: 46, dof: 0, rate: 0.003 }),
    ck(W.joins, add(STU12, [-0.9, 1.25, -2.8]), add(STU12, [0.0, 1.05, 0]), { fov: 36, dof: 8, rate: 0.003 }),
    ck(W.inside, add(DET12, [-0.45, 1.8, -1.9]), add(STU12, [0, 1.1, 0]), { fov: 30, dof: 1, rate: 0.006, punch: 0.06 }),
  ],
  13: [ // tight two-shot of the profiles: suspicion; calm
    ck(W.L3 - 0.1, [2.0, 1.25, 802.6], [2.0, 1.15, 808.2], { fov: 28, dof: 6, rate: 0.004 }),
    ck(W.isKira, add(DET13, [0.95, 1.25, -2.0]), add(DET13, [0.25, 1.18, 0]), { fov: 32, dof: 12, rate: 0.005, punch: 0.08 }), // the detective's eyes
    ck(W.but2, add(STU13, [-0.95, 1.25, -2.0]), add(STU13, [-0.25, 1.15, 0]), { fov: 32, dof: 12, rate: 0.004 }), // the student, calm
    ck(W.prove, [2.0, 1.2, 803.2], [2.0, 1.15, 808.2], { fov: 28, dof: 6, rate: 0.006, punch: 0.06 }),
  ],
  14: [ // low angle from the floor: the detective falls toward us in the foreground, the student rises behind; monitors frame them
    ck(W.before - 0.1, [0.25, 0.12, 795.0], [0.1, 1.15, 791.8], { fov: 48, dof: 3, rate: 0.003 }),
    ck(W.dies3, [0.3, 0.1, 794.5], [0.05, 0.75, 792.4], { fov: 42, dof: 6, rate: 0.004, punch: 0.06, roll: 0.05 }),
    ck(W.light4, [0.15, 0.14, 795.3], [0.45, 1.45, 790.8], { fov: 44, dof: 2, rate: 0.003, roll: -0.03 }),
  ],
  15: [ // top-down bird's eye: the white-haired boy arranging toys and dice like a plan
    mk(W.notOver - 0.1, (t) => { const k = smooth((t - W.notOver) / 4); return { pos: add(NROOM, [0.05, 3.6 - 0.8 * k, 0.12]), look: add(NROOM, [0.05, 0, 0]), fov: 40, dof: 0, roll: 0.25 * k }; }),
    ck(W.plan, add(NROOM, [0.55, 1.25, 0.06]), add(NROOM, [0.55, 0, 0.02]), { fov: 38, dof: 4, rate: 0.004, punch: 0.06, roll: 0.4 }),
  ],
  16: [ // the warehouse: the boy small in the foreground, the student exposed in the centre, everyone turns
    ck(W.trap - 0.1, add(WARE, [1.6, 1.0, 1.3]), add(STU16, [0, 1.2, 0]), { fov: 40, dof: 2, rate: 0.003 }),
    ck(W.lightX, add(NEAR16, [0.55, 0.85, 1.2]), add(STU16, [0.1, 1.1, 0]), { fov: 34, dof: 4, rate: 0.004, punch: 0.06 }),
    ck(W.everyone, add(STU16, [0.35, 1.5, 2.6]), add(STU16, [0, 1.35, 0]), { fov: 34, dof: 6, rate: 0.006, punch: 0.06 }),
  ],
  17: [ // rain: he runs alone, stumbles and falls; high-angle crane pulls up and away
    mk(W.light5 - 0.1, (t) => { const r = RUN17(t); return { pos: [r[0] + 3.2, 4.2, r[2] + 6.2], look: [r[0], 0.9, r[2] - 0.6], fov: 42, dof: 2 }; }),
    mk(W.runs, (t) => { const r = RUN17(t); return { pos: [r[0] + 2.0, 2.1, r[2] - 3.6], look: [r[0], 1.0, r[2]], fov: 44, dof: 5, roll: -0.04 }; }),
    mk(W.hit - 0.05, (t) => { const r = RUN17(t); return { pos: [r[0] + 2.3, 3.8, r[2] + 3.2], look: [r[0], 0.4, r[2] - 0.5], fov: 40, dof: 3 }; }),
    mk(W.sameWay, (t) => { const k = smooth((t - W.sameWay) / 4.4), f = FALL17; return { pos: [f[0] + 2.4 + 5 * k, 4.5 + 26 * k, f[2] + 3.4 + 14 * k], look: [f[0], 0.2, f[2] - 2 * k], fov: 40 + 6 * k, dof: 0, roll: 0.04 * k }; }),
  ],
};
void lerp3;

/** whip pans: [cut frame, direction] */
export const WHIPS: [number, number][] = [[F(W.what), 1], [F(W.fun), -1], [F(W.each), 1], [F(W.start), -1], [F(W.look), 1], [F(W.but2), -1], [F(W.runs), 1]];
export const whipAt = (f: number) => {
  for (const [w, d] of WHIPS) {
    if (f >= w - 4 && f < w) return { yaw: d * 0.42 * glide((f - (w - 4) + 1) / 4), k: (f - (w - 4) + 1) / 4 };
    if (f >= w && f < w + 4) return { yaw: -d * 0.42 * (1 - glide((f - w + 1) / 4)), k: 1 - (f - w + 1) / 4 };
  }
  return { yaw: 0, k: 0 };
};
/** chess clacks / heartbeats (also read by the SFX) */
export const CLACKS = [W.game + 0.15, W.identity + 0.3];
export const BEATS = [W.dies - 0.05, W.dies + 0.55, W.eyes + 0.1, W.eyes + 0.62, W.dies3 - 0.4, W.dies3 + 0.1];
/** impacts: [time, strength] */
const KICKS: [number, number][] = [[LAND_T, 1.6], [W.dies, 0.6], [W.dies + 0.6, 0.6], [W.crDies + 0.55, 1.0], [W.kira, 0.8], [CLACKS[0], 0.4], [CLACKS[1], 0.5],
  [W.eyesG, 0.6], [W.isKira, 0.5], [W.dies3 + 0.45, 1.2], [W.exposed - 0.6, 0.7], [W.hit, 1.6], [W.hit + 0.55, 1.2]];
export const kickAt = (t: number, shake = 1) => {
  let a = 0;
  for (const [t0, g] of KICKS) {
    const n = Math.floor((t - t0) * FPS + 1e-6);
    if (n >= 0 && n < 9) a += g * shake * (n % 2 ? -1 : 1) * (1 - n / 9) ** 1.5;
  }
  return a;
};
/** slow handheld drift on top of every camera */
const drift = (t: number, id: number) => {
  const k = id === 15 ? 0.2 : id === 2 || id === 5 ? 0.5 : 1;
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
