// Timeline of the Berserk Part 1 short, timed to [not in repo: berserk/segs.json] (voice 78.2 s, 30 fps).
// Every visual beat sits on the frame of its word (W.* below = whisper word starts, seconds).
// Camera grammar: smootherstep glides, every hold creeps, hard cuts on words, punch-ins, whip pans (blurred), shake on
// impacts. All characters are original designs (chars.ts).
export const FPS = 30;
export const TOTAL = 2350; // 78.33 s (the end card is added in post by 3_finish.bat)
export const D0 = 0;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 3;
export const F = (t: number) => Math.round(t * FPS);

/** word starts (s) from the transcript */
export const W = {
  sacrifice: 4.24, whatDo: 5.46,
  guts: 6.8, sword: 9.36, bigger: 11.58, alone: 12.68,
  battle: 16.42, youth: 17.18, griffith: 18.88, leader: 20.42, loved: 22.44,
  beat: 24.94, forced: 25.86, join: 27.06,
  trio: 27.76, casca: 29.0, fought: 29.9, band: 30.82, grew: 31.64, grew2: 32.38,
  family: 34.36,
  but: 35.92, dream: 37.42, king: 38.58, anyCost: 39.86,
  realize: 41.3, tool: 42.68, left: 45.28, own: 46.6,
  fell: 49.3, mistake: 50.36, caught: 52.08, torture: 52.86,
  back: 54.14, save: 55.14, notSame: 56.4, wasnt: 58.06,
  pendant: 59.6, demonic: 60.18, activate: 61.02,
  all: 62.18, sacrifice2: 63.14, became: 64.48, god: 65.74,
  survived: 67.24, eye: 68.88, mark: 70.64, neck: 72.22,
  now: 73.1, alone2: 74.86, goal: 76.5, revenge: 77.24,
};

// ---------------- places ----------------
export const ALTAR: V3 = [0, 0, 0];
export const ALTAR_TOP = 6.2; // hill plateau height; the altar slab adds 0.6
export const FIELD: V3 = [400, 0, 0];
export const FIELD2: V3 = [440, 0, 0];
export const CAMP: V3 = [-400, 0, 0];
export const BALC: V3 = [0, 20, 800]; // balcony floor
export const FARC: V3 = [0, 0, 560]; // the shining castle
export const ROAD: V3 = [-400, 0, 400];
export const CELL: V3 = [400, 0, 400]; // cell floor centre; room x/z +-3, 5 m high
export const RUINS: V3 = [400, 0, -400];
export const NIGHT: V3 = [-400, 0, -400];
export type Loc = "altar" | "field" | "camp" | "balc" | "road" | "cell" | "ruins" | "night";

// actor marks used by cameras and cast
export const GUTS2 = (t: number): V3 => [396 + 1.0 * (t - W.guts), 0, 0];
export const G3: V3 = [406, 0, 1]; export const GR3: V3 = [410.5, 0, -4.5];
export const G4: V3 = [407.5, 0, -3]; export const GR4: V3 = [408.5, 0, -3];
export const TRIO5 = (t: number) => { const z = -6 + 2.2 * Math.min(t - W.trio, 1.5) + 0.6 * Math.max(0, t - W.trio - 1.5); return { g: [439, 0, z] as V3, gr: [440.3, 0, z - 0.6] as V3, c: [441.5, 0, z + 0.2] as V3 }; };
export const GRIFF_ALTAR: V3 = [0, ALTAR_TOP + 0.6, 0];
export const RIDER_Y = 0.72; // rider card origin above the horse card origin
export const G_CELL: V3 = [400, 0, 397.7]; // the prisoner, kneeling, chained to the back wall
export const G13: V3 = [400, 0, -400];
export const ROAD_WALK = (t: number): V3 => [-400 + 0.15 * Math.sin(t), 0, 404 - 1.15 * Math.max(0, t - W.left)];
export const NIGHT_WALK = (t: number): V3 => [-400 + 0.9 * (t - W.now), 0, -400 - 0.3 * (t - W.now)];

// ---------------- shots ----------------
export type Sky = "eclipse" | "battle" | "dusk" | "night" | "dawn" | "none" | "ruins" | "night2";
export type LightK = "eclipse" | "battle" | "dusk" | "night" | "prison" | "dawn" | "ruins";
export type ShotDef = { id: number; a: number; b: number; loc: Loc; light: LightK; sky: Sky; fogNear: number; fogFar: number; fog: string; sunAz?: number; sunEl?: number };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 204, loc: "altar", light: "eclipse", sky: "eclipse", fogNear: 20, fogFar: 160, fog: "#3a0c12" },
  { id: 2, a: 204, b: 464, loc: "field", light: "battle", sky: "battle", fogNear: 8, fogFar: 110, fog: "#a08a80" },
  { id: 3, a: 464, b: 706, loc: "field", light: "battle", sky: "battle", fogNear: 8, fogFar: 110, fog: "#a08a80" },
  { id: 4, a: 706, b: 831, loc: "field", light: "battle", sky: "battle", fogNear: 6, fogFar: 90, fog: "#9a8478", sunAz: 100 },
  { id: 5, a: 831, b: 1002, loc: "field", light: "battle", sky: "battle", fogNear: 8, fogFar: 120, fog: "#a08a80" },
  { id: 6, a: 1002, b: 1076, loc: "camp", light: "dusk", sky: "dusk", fogNear: 12, fogFar: 150, fog: "#b05a3c" },
  { id: 7, a: 1076, b: 1236, loc: "balc", light: "night", sky: "night", fogNear: 60, fogFar: 900, fog: "#1b2546" },
  { id: 8, a: 1236, b: 1430, loc: "road", light: "dawn", sky: "dawn", fogNear: 20, fogFar: 260, fog: "#e7b896" },
  { id: 9, a: 1430, b: 1622, loc: "cell", light: "prison", sky: "none", fogNear: 2, fogFar: 14, fog: "#070a12" },
  { id: 10, a: 1622, b: 1763, loc: "cell", light: "prison", sky: "none", fogNear: 2, fogFar: 14, fog: "#070a12" },
  { id: 11, a: 1763, b: 1832, loc: "cell", light: "prison", sky: "none", fogNear: 2, fogFar: 12, fog: "#070a12" },
  { id: 12, a: 1832, b: 2015, loc: "altar", light: "eclipse", sky: "eclipse", fogNear: 16, fogFar: 140, fog: "#2a080e" },
  { id: 13, a: 2015, b: 2192, loc: "ruins", light: "ruins", sky: "ruins", fogNear: 6, fogFar: 70, fog: "#3a2624" },
  { id: 14, a: 2192, b: TOTAL, loc: "night", light: "night", sky: "night2", fogNear: 25, fogFar: 260, fog: "#0d1528" },
];
/** crossfades at place / time changes (frames) */
export const XFADE: Record<number, number> = { 6: 8, 7: 8, 8: 10, 9: 12, 13: 10, 14: 12 };
/** flashes: [frame, colour] */
export const FLASHES: [number, string][] = [[204, "#ffffff"], [F(W.beat) + 1, "#ffe9b8"], [F(W.activate), "#ff2a1a"], [F(W.god), "#ffffff"], [F(W.revenge), "#ff2a1a"], [F(W.fell), "#c8d8ff"]];
export const flashAt = (f: number): { a: number; c: string } => {
  for (const [s, c] of FLASHES) if (f >= s && f < s + 6) return { a: [0.95, 0.75, 0.5, 0.3, 0.15, 0.06][f - s] * (c === "#c8d8ff" ? 0.4 : c === "#ffe9b8" ? 0.6 : 1), c };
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
/** fSel picks the active key (the frame being exposed); f evaluates it, so a motion-blur sub-frame never crosses a cut */
const run = (keys: Key[], f: number, fSel = f) => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (fSel < k.f) break;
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
const A = (x: number, y: number, z: number): V3 => add(ALTAR, [x, y, z]);
const Fd = (x: number, y: number, z: number): V3 => add(FIELD, [x, y, z]);
const C = (x: number, y: number, z: number): V3 => add(CELL, [x, y, z]);

const AF = ALTAR_TOP + 0.6; // Griffith's feet on the altar
const CAMS: Record<number, Key[]> = {
  1: [ // the eclipse altar: low wide, hands seize the kneeling soldiers, punch on the leader's silhouette
    { f: 0, s: (f) => dolly(A(1.3, 6.9, 7.8), A(0, 7.6, 0), pushK(f, 0, 0.003), { fov: 46, dof: 2, roll: -0.02 }) },
    { f: F(W.sacrifice), cut: true, s: (f) => dolly(A(3.0, 1.8, 24.5), A(0, 0.8, 16.6), pushK(f, F(W.sacrifice), 0.003, 0.15), { fov: 46, dof: 4, roll: 0.04 }) },
    { f: F(W.whatDo), cut: true, s: (f) => dolly(A(0.7, AF + 1.2, 4.2), A(0, AF + 1.42, 0), pushK(f, F(W.whatDo), 0.003, 0.22), { fov: 34, dof: 10 }) },
  ],
  2: [ // the lone swordsman crossing the smoking field
    { f: 204, s: (f) => { const g = GUTS2(T(f)); return { pos: [g[0] + 3.2, 1.0, 7.6], look: [g[0] - 0.2, 1.25, 0], fov: 44, dof: 5 }; } },
    { f: F(W.sword), cut: true, s: (f) => { const g = GUTS2(T(f)); return dolly([g[0] + 0.9, 0.75, 3.6], [g[0] - 0.35, 0.8, 0], pushK(f, F(W.sword), 0.004, 0.2), { fov: 48, dof: 8, roll: 0.05 }); } },
    { f: F(W.bigger), cut: true, s: (f) => { const g = GUTS2(T(f)); return dolly([g[0] + 1.0, 0.35, 3.1], [g[0], 1.55, 0], pushK(f, F(W.bigger), 0.003, 0.12), { fov: 42, dof: 8, roll: -0.04 }); } },
    { f: F(W.alone), cut: true, s: (f) => { const g = GUTS2(T(f)); return dolly([g[0] + 9, 8.5, 21], [g[0], 0.8, 0], 1 + 0.0012 * (f - F(W.alone)), { fov: 38, dof: 0 }); } },
  ],
  3: [ // chaos, then the white rider
    { f: 464, s: (f) => dolly(Fd(4.5, 2.4, 12.5), Fd(8, 1.5, -2), pushK(f, 464, 0.002), { fov: 48, dof: 3, roll: 0.03 }) },
    { f: F(W.youth), cut: true, s: (f) => { const k = smooth((f - F(W.youth)) / 45); return { pos: add(GR3, [0.3, 0.9 + 0.9 * k, 4.6 - 0.6 * k]), look: add(GR3, [0, 0.8 + 1.25 * k, 0]), fov: 42, dof: 6 }; } },
    { f: F(W.griffith), cut: true, s: (f) => dolly(add(GR3, [0.25, 2.08, 1.7]), add(GR3, [0, 2.1, 0]), pushK(f, F(W.griffith), 0.003, 0.16), { fov: 34, dof: 12 }) },
    { f: F(W.leader), cut: true, s: (f) => dolly(Fd(7.6, 1.5, 6.2), Fd(8.4, 1.6, -2), pushK(f, F(W.leader), 0.002), { fov: 44, dof: 5, roll: -0.02 }) },
    { f: F(W.loved), cut: true, s: (f) => dolly(Fd(12.6, 1.4, -0.6), Fd(11.6, 2.0, -9), pushK(f, F(W.loved), 0.003, 0.1), { fov: 46, dof: 4, roll: 0.03 }) },
  ],
  4: [ // the duel
    { f: 706, s: (f) => dolly(Fd(8, 1.35, 1.9), Fd(8, 1.3, -3), pushK(f, 706, 0.004), { fov: 42, dof: 6 }) },
    { f: F(W.beat), cut: true, s: (f) => dolly(Fd(8.1, 1.8, -0.4), Fd(8.0, 1.75, -3), pushK(f, F(W.beat), 0.005, 0.12), { fov: 40, dof: 8, roll: 0.06 }) },
    { f: F(W.beat) + 12, cut: true, s: (f) => dolly(Fd(7.95, 0.8, 1.4), Fd(8.0, 1.15, -3), pushK(f, F(W.beat) + 12, 0.003), { fov: 52, dof: 4, roll: -0.03 }) },
    { f: F(W.forced), cut: true, s: (f) => dolly(Fd(8.2, 0.95, 0.5), Fd(8.05, 1.2, -3), pushK(f, F(W.forced), 0.003, 0.1), { fov: 50, dof: 6, roll: 0.02 }) },
  ],
  5: [ // fighting side by side, the band grows
    { f: 831, s: (f) => { const p = TRIO5(T(f)); return { pos: add(p.gr, [0.6, 1.0, 5.2]), look: add(p.gr, [0, 1.3, 0]), fov: 46, dof: 4, roll: -0.03 }; } },
    { f: F(W.casca), cut: true, s: (f) => { const p = TRIO5(T(f)); return dolly(add(p.c, [-0.45, 1.5, 1.6]), add(p.c, [0, 1.42, 0]), pushK(f, F(W.casca), 0.003, 0.14), { fov: 36, dof: 12, roll: 0.04 }); } },
    { f: F(W.fought), cut: true, s: (f) => { const p = TRIO5(T(f)); return dolly(add(p.g, [0.4, 1.5, 4.8]), add(p.g, [-0.7, 1.3, 0.5]), pushK(f, F(W.fought), 0.004, 0.08), { fov: 52, dof: 4, roll: -0.05 }); } },
    { f: F(W.band), cut: true, s: (f) => dolly(add(FIELD2, [2, 1.6, 7]), add(FIELD2, [0, 2.4, -6]), pushK(f, F(W.band), 0.002), { fov: 44, dof: 3 }) },
    { f: F(W.grew), cut: true, s: (f) => dolly(add(FIELD2, [4, 4.5, 15]), add(FIELD2, [0, 1.8, -8]), pushK(f, F(W.grew), 0.002), { fov: 46, dof: 0 }) },
    { f: F(W.grew2), cut: true, s: (f) => dolly(add(FIELD2, [8, 12, 30]), add(FIELD2, [0, 1, -10]), 1 + 0.002 * (f - F(W.grew2)), { fov: 46, dof: 0 }) },
  ],
  6: [ // the camp at dusk
    { f: 998, s: (f) => dolly(add(CAMP, [3.2, 2.2, 8.5]), add(CAMP, [0, 1, -1.5]), pushK(f, 998, 0.003), { fov: 46, dof: 3 }) },
    { f: F(W.family), cut: true, s: (f) => dolly(add(CAMP, [0.5, 0.75, 3.6]), add(CAMP, [0.3, 0.8, -1.25]), pushK(f, F(W.family), 0.003, 0.06), { fov: 46, dof: 7 }) },
  ],
  7: [ // ambition on the balcony
    { f: 1072, s: (f) => dolly(add(BALC, [0.55, 1.75, 1.9]), add(BALC, [-0.6, 1.0, -10]), pushK(f, 1072, 0.002), { fov: 44, dof: 4 }) },
    { f: F(W.dream), cut: true, s: (f) => dolly(add(BALC, [0.35, 1.42, -1.55]), add(BALC, [0, 1.4, 0]), pushK(f, F(W.dream), 0.004, 0.1), { fov: 36, dof: 12 }) },
    { f: F(W.king), cut: true, s: (f) => dolly(add(BALC, [1.4, 1.7, 3.2]), [FARC[0], 46, FARC[2]], pushK(f, F(W.king), 0.0, 0.0), { fov: 30 - 4 * smooth((f - F(W.king)) / 36), dof: 0 }) },
    { f: F(W.anyCost), cut: true, s: (f) => dolly(add(BALC, [0.42, 1.25, -1.3]), add(BALC, [0, 1.25, 0]), pushK(f, F(W.anyCost), 0.003, 0.12), { fov: 38, dof: 12, roll: 0.03 }) },
  ],
  8: [ // the dawn road: he leaves
    { f: 1231, s: (f) => dolly(add(ROAD, [0.4, 1.5, 2.3]), add(ROAD, [0, 1.55, 4]), pushK(f, 1231, 0.003), { fov: 38, dof: 11 }) },
    { f: F(W.tool), cut: true, s: (f) => dolly(add(ROAD, [-0.9, 1.6, 1.6]), add(ROAD, [0.6, 1.9, 16]), pushK(f, F(W.tool), 0.002), { fov: 40, dof: 4 }) },
    { f: F(W.left), cut: true, s: (f) => { const g = ROAD_WALK(T(f)); return { pos: [g[0] + 0.8, 1.0, g[2] + 4.2], look: [g[0], 1.3, g[2] - 6], fov: 44, dof: 3, roll: 0.02 }; } },
    { f: F(W.own), dur: 40, s: (f) => { const g = ROAD_WALK(T(f)); return { pos: [g[0] + 3, 7, g[2] + 13], look: [g[0], 1.0, g[2] - 10], fov: 44, dof: 0 }; } },
  ],
  9: [ // the cell
    { f: 1424, s: (f) => dolly(C(0.15, 1.4, 2.7), C(0, 1.3, 0), pushK(f, 1424, 0.002), { fov: 42, dof: 6 }) },
    { f: F(W.mistake), cut: true, s: (f) => dolly(C(2.2, 4.1, 2.6), C(0, 0.8, -2.0), pushK(f, F(W.mistake), 0.002), { fov: 46, dof: 0 }) },
    { f: F(W.caught), cut: true, s: (f) => dolly(C(0.9, 1.25, 0.6), G_CELL.map((v, i) => v + [0, 1.05, 0][i]) as V3, pushK(f, F(W.caught), 0.003, 0.1), { fov: 40, dof: 8, roll: 0.03 }) },
    { f: F(W.torture), cut: true, s: (f) => dolly(C(0.12, 1.08, -1.25), add(G_CELL, [0, 1.05, 0]), pushK(f, F(W.torture), 0.004, 0.12), { fov: 34, dof: 12 }) },
  ],
  10: [ // he comes back for him
    { f: 1622, s: (f) => dolly(C(-0.5, 1.2, -1.2), C(0, 1.4, 3), pushK(f, 1622, 0.003), { fov: 44, dof: 4 }) },
    { f: F(W.save), cut: true, s: (f) => dolly(C(2.3, 1.15, 0.9), C(0.3, 0.95, -1.9), pushK(f, F(W.save), 0.003), { fov: 42, dof: 7, roll: -0.02 }) },
    { f: F(W.notSame), cut: true, s: (f) => dolly(add(G_CELL, [0.06, 1.04, 1.4]), add(G_CELL, [0, 1.02, 0]), pushK(f, F(W.notSame), 0.004, 0.08), { fov: 32, dof: 12 }) },
    { f: F(W.wasnt), dur: 20, s: (f) => dolly(add(G_CELL, [0.05, 1.04, 1.15]), add(G_CELL, [0, 1.03, 0]), pushK(f, F(W.wasnt), 0.004), { fov: 30, dof: 12 }) },
  ],
  11: [ // the pendant
    { f: 1763, s: (f) => dolly(add(G_CELL, [0.9, 1.1, 2.0]), add(G_CELL, [0.1, 1.25, 0]), pushK(f, 1763, 0.004), { fov: 40, dof: 7 }) },
    { f: F(W.pendant), cut: true, s: (f) => dolly(add(G_CELL, [0.3, 1.22, 0.62]), add(G_CELL, [0.18, 1.16, 0.05]), pushK(f, F(W.pendant), 0.006, 0.1), { fov: 36, dof: 10, roll: 0.04 }) },
  ],
  12: [ // the eclipse: vortex, the demons, the rise
    { f: 1832, s: (f) => dolly(A(4.5, 2.6, 25), A(0, 8, 0), pushK(f, 1832, 0.003), { fov: 50, dof: 0, roll: 0.04 }) },
    { f: F(W.sacrifice2), cut: true, s: (f) => dolly(A(3.2, 1.4, 23.5), A(0, 1.2, 16.4), pushK(f, F(W.sacrifice2), 0.003), { fov: 48, dof: 4, roll: -0.05 }) },
    { f: F(W.became), cut: true, s: (f) => dolly(A(0.6, AF + 0.4, 8.4), A(0, AF + 2.0, 0), pushK(f, F(W.became), 0.003), { fov: 46, dof: 2 }) },
    { f: F(W.god), cut: true, s: (f) => dolly(A(0.22, AF + 1.55, 1.7), A(0, AF + 1.5, 0), pushK(f, F(W.god), 0.004, 0.1), { fov: 34, dof: 12 }) },
  ],
  13: [ // survived: ruins, the eye, the brand
    { f: 2010, s: (f) => dolly(add(RUINS, [3.4, 1.5, 6.5]), add(RUINS, [0, 1.25, 0]), pushK(f, 2010, 0.003), { fov: 44, dof: 4 }) },
    { f: F(W.eye), cut: true, s: (f) => dolly(add(G13, [0.05, 1.6, 1.3]), add(G13, [0, 1.6, 0]), pushK(f, F(W.eye), 0.004, 0.08), { fov: 32, dof: 12 }) },
    { f: F(W.mark), cut: true, s: (f) => dolly(add(G13, [-0.3, 1.42, 1.1]), add(G13, [-0.08, 1.4, 0]), pushK(f, F(W.mark), 0.004, 0.14), { fov: 34, dof: 12, roll: -0.03 }) },
    { f: F(W.neck), cut: true, s: (f) => dolly(add(G13, [1.3, 0.8, 2.8]), add(G13, [0, 1.3, 0]), pushK(f, F(W.neck), 0.003), { fov: 42, dof: 6 }) },
  ],
  14: [ // the lone road at night
    { f: 2186, s: (f) => { const g = NIGHT_WALK(T(f)); return dolly([g[0] - 7, 4.2, g[2] + 11], [g[0] + 2, 1.2, g[2] - 6], 1 + 0.001 * (f - 2186), { fov: 44, dof: 0 }); } },
    { f: F(W.alone2), cut: true, s: (f) => { const g = NIGHT_WALK(T(f)); return { pos: [g[0] + 2.2, 1.35, g[2] + 2.2], look: [g[0], 1.45, g[2]], fov: 40, dof: 6 }; } },
    { f: F(W.goal), cut: true, s: (f) => { const g = NIGHT_WALK(T(f)); return dolly([g[0] + 1.32, 1.62, g[2] - 0.2], [g[0], 1.61, g[2]], pushK(f, F(W.goal), 0.004), { fov: 34, dof: 12 }); } },
    { f: F(W.revenge), cut: true, s: (f) => { const g = NIGHT_WALK(T(f)); return dolly([g[0] + 1.45, 1.62, g[2] - 0.28], [g[0], 1.6, g[2]], pushK(f, F(W.revenge), 0.004, 0.12), { fov: 32, dof: 12, roll: 0.02 }); } },
  ],
};

/** whip pans: [cut frame, direction]; the camera yaws out over 4 frames before the cut and in over 4 after */
export const WHIPS: [number, number][] = [[F(W.sword), 1], [F(W.fought), -1], [F(W.tool), 1], [F(W.alone2), -1]];
export const whipAt = (f: number, fSel = f) => {
  for (const [w, d] of WHIPS) {
    if (fSel >= w - 4 && fSel < w) return { yaw: d * 0.42 * glide((f - (w - 4) + 1) / 4), k: (f - (w - 4) + 1) / 4 };
    if (fSel >= w && fSel < w + 4) return { yaw: -d * 0.42 * (1 - glide((f - w + 1) / 4)), k: 1 - (f - w + 1) / 4 };
  }
  return { yaw: 0, k: 0 };
};
/** impacts: [time, strength] */
const KICKS: [number, number][] = [[W.sacrifice, 0.8], [W.sword, 0.6], [W.beat, 2.4], [W.fought, 1.8], [W.fought + 0.36, 1.2], [W.fought + 0.72, 1.0],
  [W.fell, 1.8], [W.caught, 0.8], [W.back, 1.4], [W.activate, 2.4], [W.sacrifice2, 1.6], [W.god, 1.0], [W.eye, 0.6], [W.mark, 0.9], [W.revenge, 2.2]];
export const kickAt = (t: number, shake = 1, tRef = t) => {
  let a = 0;
  for (const [t0, g] of KICKS) {
    const n = Math.floor((tRef - t0) * FPS + 1e-6);
    if (n < 0 || n >= 9) continue;
    if (t === tRef) { a += g * shake * (n % 2 ? -1 : 1) * (1 - n / 9) ** 1.5; continue; }
    // motion-blur sub-frame: the per-frame jitter swings continuously through the exposure (same value at t = tRef)
    const x = Math.max(0, n + (t - tRef) * FPS);
    a += g * shake * Math.cos(Math.PI * x) * Math.max(0, 1 - x / 9) ** 1.5;
  }
  return a;
};
/** fRef = the whole frame being exposed (motion blur samples f around it; defaults to f = no blur) */
export const camAt = (id: number, f: number, shake = 1, fRef = f): Cam => {
  const c = run(CAMS[id], f, fRef), a = kickAt(T(f), shake, T(fRef)), w = whipAt(f, fRef);
  let { look } = c;
  const d: V3 = [look[0] - c.pos[0], look[1] - c.pos[1], look[2] - c.pos[2]];
  if (w.yaw) { const cs = Math.cos(w.yaw), sn = Math.sin(w.yaw); look = [c.pos[0] + d[0] * cs - d[2] * sn, look[1], c.pos[2] + d[0] * sn + d[2] * cs]; }
  if (!a) return { ...c, look };
  const L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1;
  const m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a;
  return { ...c, look: [look[0] - (d[2] / h) * m, look[1] + 0.6 * m, look[2] + (d[0] / h) * m], roll: c.roll + a * 0.006 };
};
export const T_OF = T;
