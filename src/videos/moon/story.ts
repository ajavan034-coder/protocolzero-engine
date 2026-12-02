// Timeline of "Moon" (ماه; Persian narration [not in repo: moon/vo.wav], 250.01 s, 30 fps), timed to
// [not in repo: moon/segs.json] + tr2.log (faster-whisper medium word starts). 32 scenes (the user's prompts) + one extra
// shot (10b, the same night street as scene 10) for the 13 s about Leo's open window; every cut sits on a word.
// Places (metres):
//   street  — road along z (x -4..4), house fronts at x +-13; the hero's stone house at x -13 (facade faces +x, z 0),
//             Leo's brick house across the road at x +13, z 0 (facade faces -x); more streets at x +-40, +-80 (aerial)
//   house   — inside the hero's house at x 800: bedroom (x 797..803, z -3..3; boarded window on the back wall z -3,
//             door on the +x wall), living room at x 820, hallway at x 840 (runs along z)
//   bakery  — z 800;  tower — the church bell tower at z -800;  lunar — the moon's surface at x -800
export const FPS = 30;
export const TOTAL = 7500; // 250.0 s (the end card is added in post by 3_finish.bat)
export type V3 = [number, number, number];
export const D0 = 0;
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 3;
export const F = (t: number) => Math.round(t * FPS);

/** word starts (s) */
export const W = {
  open: 0.0, sky: 2.16, windows: 3.4, sees: 5.68, morning: 7.24, every2: 9.38, boards2: 11.18, bell2: 14.02, nail2: 16.4,
  bed3: 19.92, rule3: 21.8, hear4: 24.44, midnight4: 26.38, best4: 28.5,
  lullaby5: 30.9, dad5: 34.08, check5: 35.36, gaze6: 36.54, low6: 39.52, roofs6: 42.42,
  face7: 44.62, eyes7: 46.42, house7: 48.58, crack7: 49.96, finds7: 52.32, bed8: 54.12, open8: 55.7,
  leo9: 57.86, across10: 61.16, afraid11: 64.02, said11: 67.62, sad11: 69.9,
  thick10b: 72.0, window10b: 74.78, lawn10b: 77.22, took10b: 79.92, porch10b: 82.0,
  bakery12: 84.86, nothing12: 87.24, week13: 89.22, drawings13: 92.82, smiling13: 95.02,
  last14: 98.04, mom14: 100.7, boards14: 103.0, crack14: 106.06,
  understand15: 109.08, kind15: 109.68, attention15: 111.98, after16: 114.78, fingers16: 116.08, dad16: 118.52,
  door17: 120.78, scratch17: 122.1, hand17: 124.1, asked17: 126.2, dog17: 128.22, nodog17: 129.22,
  tonight18: 131.62, bell18: 133.7, hammer19: 135.4, nail19: 137.42, nail19b: 139.46, nail19c: 140.62, kiss19: 142.0, night19: 143.52, heard19: 145.76,
  smile20: 147.16, wide20: 148.36, midnight21: 150.82, hall21: 152.8, crawl21: 154.74, nails21: 156.34, hum21: 158.72, wrong21: 161.84,
  sniff22: 164.42, door22: 166.32, knock22: 167.98, mommy22: 169.52, open22: 171.16,
  screw23: 173.06, pull23: 174.88, light23: 176.36, floor23: 178.22, eye24: 179.4, notme24: 182.08, past24: 183.58,
  handle25: 186.1, creak25: 187.78, moonlight25: 189.54, gown26: 192.58, taller26: 194.2, arms26: 196.14, jaw26: 198.26,
  hit27: 200.18, scream27: 201.6, board27: 203.46, lift27: 205.28, sky27: 207.38,
  town28: 209.24, behind28: 211.8, hall28: 214.1, things28: 215.28, toward28: 217.16,
  never29: 220.04, saving29: 221.98, boards29: 223.74, see30: 226.16, parents30: 228.64, become30: 230.54,
  leo31: 232.88, wave31: 235.2, grin31: 236.9, kids31: 239.14, safe31: 242.04, remember32: 243.0, sister32: 246.16, still32: 247.98,
  end: 250.0,
};

// ---------------- places ----------------
export type Loc = "street" | "house" | "bakery" | "tower" | "lunar";
export const HERO_X = -13;      // facade plane of the hero's stone house (faces +x), centred z 0
export const LEO_X = 13;        // facade plane of Leo's brick house (faces -x), centred z 0
export const LAMP: V3 = [-5.3, 0, 5.2];
export const BED = { x: 798.25, z: -1.95, w: 1.0, l: 2.0 };   // bed along the -x wall, head at z -3 (pillow ~ z -2.7)
export const PILLOW: V3 = [798.25, 0.62, -2.62];
export const WIN: V3 = [800.55, 1.35, -3.0];                    // bedroom window centre on the back wall (1.1 x 1.1)
export const DOOR: V3 = [803.0, 0, 1.2];                        // bedroom door on the +x wall (0.9 x 2.05)
export const NIGHTSTAND: V3 = [799.2, 0, -2.72];
export const CHAIR: V3 = [800.3, 0, -2.0];      // father's armchair (faces +z), shown only in scene 16
export const DESK: V3 = [802.25, 0, -2.55];
export const LIV = 820;                                         // living room centre x (z -4..4), boarded window on z -4
export const LWIN: V3 = [820, 1.5, -4.0];
export const SWIN: V3 = [816.0, 1.45, 1.6];                     // small unboarded side window (scene 8), on the x 816 wall
export const HALL = 840;                                        // hallway x 839.2..840.8, z -6..6; corner at z -6 (opens +x)
export const HDOOR: V3 = [840.0, 0, 6.0];                       // the child's bedroom door at the end of the hallway (faces -z)
export const BAKERY: V3 = [0, 0, 800];
export const BTABLE: V3 = [0.4, 0, 800.6];
export const TOWER: V3 = [0, 0, -800];
export const LUNAR: V3 = [-800, 0, 0];

// ---------------- shots ----------------
export type Sky = "day" | "golden" | "dusk" | "night" | "space" | "none";
export type LightK = "day" | "golden" | "dusk" | "night" | "dark" | "homeN" | "kitchen" | "morning";
export type ShotDef = { id: number; scene: number; a: number; b: number; loc: Loc; light: LightK; sky: Sky; fogNear: number; fogFar: number; fog: string };
const HZ = "#c6d8ee", GZ = "#f2c08e", NZ = "#0c1424", DZ = "#3a3050";
const c = (t: number) => Math.max(0, t - 0.08); // cut just before the word
/** shot list: [scene number, cut time] (scene 10 has two shots: 10 and 10b at index 11) */
const CUT_AT: [number, number][] = [
  [1, 0], [2, c(W.morning)], [3, c(W.bed3)], [4, c(W.hear4)], [5, c(W.lullaby5)], [6, c(W.gaze6)], [7, c(W.face7)], [8, c(W.bed8)],
  [9, c(W.leo9)], [10, c(W.across10)], [11, c(W.afraid11)], [10, c(W.thick10b)], [12, c(W.bakery12)], [13, c(W.week13)], [14, c(W.last14)],
  [15, c(W.understand15)], [16, c(W.after16)], [17, c(W.door17)], [18, c(W.tonight18)], [19, c(W.hammer19)], [20, c(W.smile20)],
  [21, c(W.midnight21)], [22, c(W.sniff22)], [23, c(W.screw23)], [24, c(W.eye24)], [25, c(W.handle25)], [26, c(W.gown26)], [27, c(W.hit27)],
  [28, c(W.town28)], [29, c(W.never29)], [30, c(W.see30)], [31, c(W.leo31)], [32, c(W.remember32)],
];
const SD: [Loc, LightK, Sky, number, number, string][] = [
  ["street", "night", "night", 40, 420, NZ],       // 1  moon face over the boarded house
  ["street", "day", "day", 60, 420, HZ],           // 2  stone house by day, boarded
  ["house", "homeN", "none", 6, 30, "#141018"],    // 3  boy in bed, lamp
  ["house", "dark", "none", 4, 26, "#070a14"],     // 4  scratched door, moonlight
  ["house", "homeN", "none", 8, 40, "#161216"],    // 5  boy before the boarded window, parents behind
  ["street", "night", "night", 60, 600, NZ],       // 6  ECU moon: yellow eye + teeth over a roof
  ["street", "night", "night", 60, 600, NZ],       // 7  moon drifts over the rooftops
  ["house", "morning", "none", 8, 40, "#d8dce4"],  // 8  small window by day, green hills, empty room
  ["street", "golden", "golden", 50, 380, GZ],     // 9  Leo runs across his yard at sunset
  ["street", "night", "night", 40, 420, NZ],       // 10 quiet street, lamp post, boarded house, moon low
  ["street", "day", "day", 60, 420, HZ],           // 11 two boys on the sidewalk
  ["street", "night", "night", 40, 420, NZ],       // 10b Leo's house: window open, boards on the lawn
  ["bakery", "kitchen", "none", 8, 40, "#e8d8c0"], // 12 Leo's mum laughing in the bakery
  ["house", "homeN", "none", 6, 30, "#141018"],    // 13 crayon moon page
  ["house", "homeN", "none", 6, 30, "#141018"],    // 14 handwritten page
  ["house", "dark", "none", 4, 26, "#070a14"],     // 15 sister looks at the window, boy in bed
  ["house", "dark", "none", 4, 26, "#070a14"],     // 16 boy asleep, father asleep in a chair
  ["house", "dark", "none", 4, 26, "#070a14"],     // 17 boy stares at the scratches
  ["tower", "dusk", "dusk", 60, 500, DZ],          // 18 church bell
  ["house", "homeN", "none", 6, 30, "#141018"],    // 19 mum hammers the board on
  ["house", "homeN", "none", 6, 30, "#141018"],    // 20 mum's far-too-wide grin
  ["house", "dark", "none", 3, 20, "#05070e"],     // 21 hallway: grin around the corner
  ["house", "dark", "none", 3, 20, "#05070e"],     // 22 door with a line of light under it
  ["house", "dark", "none", 4, 24, "#070a14"],     // 23 pulling the nail, silver light
  ["house", "dark", "none", 4, 24, "#070a14"],     // 24 the eye in the crack looks past him
  ["house", "dark", "none", 4, 24, "#070a14"],     // 25 door opens: the figure in the nightgown
  ["house", "dark", "none", 4, 24, "#070a14"],     // 26 the monster full body
  ["house", "dark", "none", 4, 24, "#070a14"],     // 27 white light bursts in, the board flies off
  ["street", "night", "night", 120, 900, NZ],      // 28 the town from above
  ["street", "night", "night", 60, 600, NZ],       // 29 ECU moon, soft sad eyes
  ["house", "dark", "none", 3, 20, "#05070e"],     // 30 monster crawls down the hallway
  ["lunar", "night", "space", 80, 900, "#000000"], // 31 Leo waves on the moon
  ["street", "night", "night", 40, 420, NZ],       // 32 the house, one window still boarded
];
export const SHOTS: ShotDef[] = SD.map(([loc, light, sky, fn, ff, fog], i) => ({
  id: i + 1, scene: CUT_AT[i][0], a: F(CUT_AT[i][1]), b: i + 1 < CUT_AT.length ? F(CUT_AT[i + 1][1]) : TOTAL, loc, light, sky, fogNear: fn, fogFar: ff, fog }));
/** shot id of a scene (10b = shot 12) */
export const SH = (scene: number, second = false) => SHOTS.filter((s) => s.scene === scene)[second ? 1 : 0].id;
export const XFADE: Record<number, number> = { [SH(28)]: 14, [SH(31)]: 14 };
export const FLASHES: [number, string][] = [[F(W.board27), "#ffffff"], [F(W.scream27), "#e8f0ff"]];
export const flashAt = (f: number): { a: number; c: string } => {
  for (const [s, col] of FLASHES) if (f >= s && f < s + 8) return { a: [0.85, 0.7, 0.5, 0.36, 0.24, 0.14, 0.07, 0.03][f - s] * 0.7, c: col };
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

// ---------------- the moon in the sky: per shot position (world), radius (m), face ----------------
export type MoonFace = "grin" | "angry" | "sad";
export type MoonPlace = { pos: V3; r: number; face: MoonFace };
export const moonAt = (id: number, t: number): MoonPlace | null => {
  const sc = SHOTS[id - 1].scene;
  if (sc === 1) return { pos: [-26, 30 - 3.5 * smooth((t - W.sky) / 3.5), -8], r: 13, face: "grin" };
  if (sc === 6) return { pos: [-30, 17.5, 3], r: 11, face: "angry" };
  if (sc === 7) return { pos: [-44 + 1.6 * (t - W.face7), 24, -14 + 2.6 * (t - W.face7)], r: 10, face: "grin" };
  if (sc === 10 && id === SH(10)) return { pos: [0, 22, -110], r: 10, face: "grin" };
  if (sc === 10) return { pos: [70, 20, 30], r: 9, face: "grin" };
  if (sc === 28) return { pos: [-42, 42, -181], r: 30, face: "grin" };
  if (sc === 29) return { pos: [-30, 17.5, 3], r: 11, face: "sad" };
  if (sc === 32) return { pos: [-60, 34, 40], r: 10, face: "sad" };
  return null;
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
const pushK = (f: number, f0: number, rate: number, punch = 0, n = 14) => { const x = Math.max(0, f - f0); let s = rate * x; if (punch > 0) s += punch * glide(Math.min(1, x / n)); return Math.exp(-s); };
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
type KO = { fov?: number; dof?: number; roll?: number; rate?: number; punch?: number; cut?: boolean; dur?: number };
const ck = (t: number, pos: V3, look: V3, o: KO = {}): Key => ({ f: F(t), cut: o.cut ?? true, dur: o.dur,
  s: (f) => dolly(pos, look, pushK(f, F(t), o.rate ?? 0.0012, o.punch ?? 0), { fov: o.fov ?? 40, dof: o.dof ?? 6, roll: o.roll ?? 0 }) });
const mk = (t: number, fn: (tt: number) => Shot, o: KO = {}): Key => ({ f: F(t), cut: o.cut ?? true, dur: o.dur, s: (f) => ({ fov: 40, dof: 6, ...fn(T(f)) }) });
const st = (i: number) => SHOTS[i - 1] ? T(SHOTS[i - 1].a) : 0;
const H = (x: number, y: number, z: number): V3 => [800 + x, y, z];
export const LEO9 = (t: number) => -7.5 + 2.2 * (t - W.leo9); // scene 9: Leo runs along z in front of his house (x 10.2)
const CAMS: Record<number, Key[]> = {
  1: [ // wide low shot from the street: the small boarded house, the giant moon face looming above
    ck(0, [7.5, 1.0, 9.5], [-16, 11.5, -2.0], { fov: 52, dof: 0, rate: 0.0009 }),
  ],
  2: [ // wide from the front yard by day, then closer on the nailed boards
    ck(st(2), [-1.5, 1.6, 6.5], [-13, 3.6, -0.4], { fov: 50, dof: 0, rate: 0.0008 }),
    ck(W.bell2 - 0.3, [-5.5, 1.7, 3.6], [-13, 3.1, 0.2], { fov: 44, dof: 0, rate: 0.0010, cut: false, dur: 60 }),
  ],
  3: [ // medium from the foot of the bed, lamp glowing on the nightstand
    ck(st(3), H(-1.5, 1.1, 0.5), H(-1.4, 0.72, -2.6), { fov: 50, dof: 8, rate: 0.0016 }),
  ],
  4: [ // close-up on the inside of the bedroom door: long thin scratches in faint moonlight
    ck(st(4), H(0.85, 1.35, 0.15), H(3.0, 1.2, 1.2), { fov: 48, dof: 6, rate: 0.0018 }),
  ],
  5: [ // medium side shot: the boy before the boarded window, parents behind him
    ck(st(5), [LIV + 2.4, 1.35, -1.0], [LIV - 0.15, 1.2, -3.1], { fov: 50, dof: 6, rate: 0.0010 }),
  ],
  6: [ // extreme close-up: one huge glowing yellow eye and bared teeth just above a roof
    ck(st(6), [8, 4.0, 12], [-30, 16.0, 7.0], { fov: 30, dof: 0, rate: 0.0016 }),
  ],
  7: [ // wide tracking shot: the moon slides over the rooftops, house to house
    mk(st(7), (t) => { const u = t - W.face7; return { pos: [6 + 0.35 * u, 4.6, -16 + 1.2 * u], look: [-30 + 1.3 * u, 18, -12 + 2.4 * u], fov: 56, dof: 0 }; }),
  ],
  8: [ // close-up on a small window by day: green hills and mountains, the room empty
    ck(st(8), [817.9, 1.45, 1.75], [816.0, 1.45, 1.6], { fov: 44, dof: 4, rate: 0.0018 }),
  ],
  9: [ // wide side shot: Leo in his yellow jacket runs across the front yard of his brick house at sunset
    mk(st(9), (t) => { const z = LEO9(t); return { pos: [6.9, 1.0, z + 0.9], look: [12, 1.9, z + 0.2], fov: 54, dof: 0 }; }),
  ],
  10: [ // quiet street at night: the lamp post in the foreground, a boarded house, the moon low
    ck(st(10), [-4.8, 1.4, 9.5], [0, 4.5, -40], { fov: 50, dof: 0, rate: 0.0010 }),
  ],
  11: [ // medium two-shot on the sidewalk by day
    ck(st(11), [-0.6, 1.3, 2.4], [-4.9, 1.15, -0.3], { fov: 42, dof: 10, rate: 0.0012 }),
    ck(W.said11, [-0.9, 1.25, 2.1], [-4.9, 1.15, -0.2], { fov: 40, dof: 11, rate: 0.0014, cut: false, dur: 40 }),
  ],
  12: [ // shot 10b: Leo's house at night, the upstairs window open, boards lying on the lawn; then the porch
    ck(st(12), [-3.5, 1.4, 7.0], [13, 3.6, 0.2], { fov: 48, dof: 0, rate: 0.0009 }),
    ck(W.lawn10b - 0.2, [7.0, 1.25, 4.6], [11, 0.3, 1.0], { fov: 48, dof: 0, rate: 0.0012 }),
    ck(W.porch10b - 0.1, [8.0, 1.3, 2.6], [12.1, 1.0, -0.7], { fov: 46, dof: 4, rate: 0.0012 }),
  ],
  13: [ // medium across the bakery table: the red-haired woman laughing
    ck(st(13), [BTABLE[0] - 0.2, 1.25, BTABLE[2] + 2.0], [BTABLE[0], 1.12, BTABLE[2] - 0.6], { fov: 42, dof: 10, rate: 0.0015 }),
  ],
  14: [ // top-down close-up on the notebook: the crayon moon
    ck(st(14), H(2.25, 1.9, -2.35), H(2.25, 0.77, -2.55), { fov: 40, dof: 0, rate: 0.0016, roll: 0.06 }),
  ],
  15: [ // top-down: the handwritten page
    ck(st(15), H(2.25, 1.95, -2.35), H(2.25, 0.77, -2.55), { fov: 40, dof: 0, rate: 0.0012, roll: -0.03 }),
  ],
  16: [ // medium from the room corner: the sister looks at the window, the boy in bed
    ck(st(16), H(2.5, 1.55, 2.4), H(-0.4, 0.95, -2.2), { fov: 46, dof: 6, rate: 0.0012 }),
  ],
  17: [ // wide: the boy asleep in bed, the father asleep in a chair
    ck(st(17), H(1.6, 1.6, 2.5), H(-0.4, 0.75, -1.8), { fov: 52, dof: 0, rate: 0.0010 }),
  ],
  18: [ // close-up: the worried face, the scratches on the door at grown-up hand height
    ck(st(18), H(1.0, 1.25, -0.9), H(2.9, 1.4, 1.1), { fov: 46, dof: 4, rate: 0.0006 }),
  ],
  19: [ // low angle up at the old bell in the wooden tower, cloudy evening sky
    ck(st(19), add(TOWER, [0.4, 2.0, 3.6]), add(TOWER, [0, 5.6, 0]), { fov: 56, dof: 0, rate: 0.0014 }),
  ],
  20: [ // medium side: mum in her nightgown hammers a board over the window, the boy watches from bed
    ck(st(20), H(2.6, 1.4, 0.6), H(-0.8, 1.15, -2.6), { fov: 54, dof: 4, rate: 0.0012 }),
    ck(W.kiss19, H(1.0, 1.3, -0.3), H(-1.6, 0.95, -2.4), { fov: 48, dof: 6, rate: 0.0012, cut: false, dur: 40 }),
  ],
  21: [ // close-up on mum's face: the grin far too wide
    ck(st(21), H(-0.05, 1.62, -0.75), H(-0.75, 1.55, -2.05), { fov: 34, dof: 14, rate: 0.0026 }),
  ],
  22: [ // low shot down the dark hallway: a wide-grin face peeks around the corner
    ck(st(22), [HALL - 0.25, 0.45, 1.2], [HALL + 0.4, 0.95, -6.0], { fov: 44, dof: 4, rate: 0.0014 }),
  ],
  23: [ // low close-up on the bottom of the child's door in the dark hallway: a thin line of light under it
    ck(st(23), [HALL + 0.15, 0.42, 3.9], [HALL, 0.5, 6.0], { fov: 46, dof: 6, rate: 0.0018 }),
  ],
  24: [ // close-up on the hands pulling a nail with a screwdriver, silver light through the crack
    ck(st(24), H(0.75, 1.15, -2.15), H(0.45, 1.0, -2.95), { fov: 44, dof: 10, rate: 0.0018 }),
  ],
  25: [ // over the shoulder: the boy, the giant eye in the crack looking past him
    ck(st(25), H(2.4, 1.15, -0.2), H(0.5, 1.05, -3.0), { fov: 30, dof: 7, rate: 0.0005 }),
  ],
  26: [ // wide from the bed: the door creaks open, the tall thin figure in the doorway
    ck(st(26), H(-1.6, 0.95, -1.6), H(2.95, 1.55, 1.2), { fov: 50, dof: 0, rate: 0.0012 }),
  ],
  27: [ // full body: the monster in the bedroom
    ck(st(27), H(-0.3, 1.2, -1.5), H(1.8, 1.45, 0.7), { fov: 54, dof: 0, rate: 0.0012 }),
  ],
  28: [ // wide inside: the white light bursts through the window, the board flies off
    ck(st(28), H(2.3, 1.3, 2.3), H(0.3, 1.2, -2.6), { fov: 52, dof: 0, rate: 0.0014 }),
  ],
  29: [ // high aerial: the whole town at night, every house boarded, the moon over the rooftops
    ck(st(29), [30, 70, 110], [-5, 0, -30], { fov: 46, dof: 0, rate: 0.0006 }),
  ],
  30: [ // extreme close-up: the moon's soft, sad eyes
    ck(st(30), [8, 4.0, 12], [-30, 17.2, 3.0], { fov: 32, dof: 0, rate: 0.0012 }),
  ],
  31: [ // low from behind: the monster crawls down the hallway toward a child's door
    ck(st(31), [HALL + 0.1, 0.35, -4.8], [HALL, 0.8, 6.0], { fov: 48, dof: 0, rate: 0.0015 }),
  ],
  32: [ // medium: Leo waves on the moon's surface, the lost children behind, stars
    ck(st(32), add(LUNAR, [0.2, 1.3, 4.8]), add(LUNAR, [0, 1.2, 0]), { fov: 46, dof: 6, rate: 0.0012 }),
  ],
  33: [ // wide from the street: the stone house at night, one upstairs window still boarded, glowing faintly
    ck(st(33), [3.5, 1.5, 10], [-13, 4.2, -0.6], { fov: 48, dof: 0, rate: 0.0008 }),
  ],
};
/** impacts: [time, strength] */
const KICKS: [number, number][] = [[W.nail19 + 0.55, 0.35], [W.nail19b + 0.36, 0.35], [W.nail19c + 0.18, 0.35], [W.knock22 + 0.36, 0.3], [W.board27 + 0.1, 0.9], [W.scream27, 0.5]];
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
