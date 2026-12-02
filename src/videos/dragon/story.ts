// Timeline of "The Sleeping Dragon" (Persian narration vo.wav, 135.64 s, 30 fps), timed to
// [not in repo: dragon/segs.json] (faster-whisper medium word starts). Every cut sits on the frame of its word.
// Camera grammar (as Death Note): smootherstep glides, every hold creeps, hard cuts on words, punch-ins, whip pans,
// shake on impacts. ALL characters are original bean-head designs (chars.ts).
// World layout (metres): the town square at the origin; the dragon's coil is a ring of radius 82 around the town
// (neck at angle 25 deg, tail ending at 300 deg, +x = 0 deg, +z = 90 deg); its head rests at +x (snout toward -z).
export const FPS = 30;
export const TOTAL = 4069; // 135.63 s (the end card is added in post by 3_finish.bat)
export const D0 = 0;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 3;
export const easeIn = (u: number) => clamp01(u) ** 3;
export const F = (t: number) => Math.round(t * FPS);

/** word starts (s) from the transcript */
export const W = {
  // 1 in this town nobody may make a sound; a mountain-sized dragon sleeps here, coiled around the town
  open: 0.0, sound: 2.18, because: 3.18, mountain: 4.32, coiled: 5.30, wrapped: 6.52,
  // 2 its tail is our town wall, its snores are our wind
  tail: 7.32, wall: 7.60, snore: 8.70,
  // 3 so we wear socks instead of shoes
  socks0: 10.06, socks: 11.20,
  // 4 school bells are flags; we push the cars, engines are illegal
  bell: 12.06, flagW: 12.86, cars: 13.54, engine: 14.60,
  // 5 at birthdays we clap in oven mitts
  party: 15.86, mitts: 16.84, clap: 17.32,
  // 6 the rich buy soundproof glass houses to laugh and sing in
  rich: 18.16, glass: 19.06, laugh: 20.68, sing: 21.20,
  // 7 the poor live by the dragon's ear
  poor: 22.16, ear: 23.04,
  // 8 my name is Theo; my house is the closest to the dragon
  name: 24.58, theo: 25.00, house: 25.40, closest: 26.60,
  // 9 just me and my little sister Lily; deaf since birth; we talk with our hands; the town pities us; she fears nothing
  sister: 27.62, lily: 28.44, deaf: 29.42, hands: 31.22, pity: 33.16, fear: 34.82, dragonF: 35.94,
  // 10 today I woke up with hiccups and held my mouth
  today: 37.22, hic: 37.74, mouth: 38.78,
  // 11 a guard turned toward me
  guard: 39.92, turned: 40.54,
  // 12 I held my breath; drank water upside down
  breath: 41.52, water: 42.78, upside: 43.12,
  // 13 Lily jumped out to scare me; nothing stopped it
  scare: 44.14, jumped: 44.50, noStop: 45.96,
  // 14 now the guards chase me, fuzzy slippers, little red flags
  chase: 47.60, slippers: 49.86, flags: 50.94,
  // 15 I ran into the square, right in the mayor's silent speech
  square: 52.64, speech: 54.78, mayor: 55.76,
  // 16 a thousand people turned and looked at me
  thousand: 56.32, look: 57.42,
  // 17 I shut my mouth tight, my face turned purple, I couldn't stop it
  shut: 58.16, purple: 59.84, couldnt: 60.54,
  // 18 my hiccup came out and bounced off every building; nobody breathed
  hicBig: 62.26, bounce: 63.84, echo: 64.94, noBreath: 65.68,
  // 19 the ground shook; the wall started sliding; an eye as big as a house opened above us
  ground: 67.66, shook: 68.24, slide: 69.44, eye: 71.60, opened: 73.58,
  // 20 everyone ran; the mayor locked himself in his glass mansion
  ran: 74.28, mayorRun: 75.88, lock: 77.62,
  // 21 the giant head rose over the rooftops and stopped right in front of me; I couldn't move
  head: 78.60, rose: 81.00, front: 81.36, frozen: 83.08,
  // 22 a little hand let go of mine; Lily walked straight to the dragon's nose
  letGo: 85.22, lilyGo: 86.74, nose: 88.12,
  // 23 raised her hands and said in sign language: hello
  raise: 89.08, hello: 90.96,
  // 24 the dragon didn't move; then very slowly it raised a claw and signed back: hello; it is deaf; never heard a sound
  still: 91.42, slowly: 93.84, claw: 96.26, answered: 97.90, hello2: 99.00, deafD: 99.54, never: 101.56,
  // 25 I turned and screamed with all my might: HEY! It didn't even blink. A hundred years of silence. For nothing.
  scream: 104.22, hey: 106.24, blink: 106.84, years: 108.88, nothing: 110.56,
  // 26 the whole town turned to the mayor, who owns the sock factory and sells all the glass houses
  townTurn: 111.86, factory: 114.80, sells: 115.70,
  // 27 Lily asked why it coils around us; it signed: to keep you warm; I only wanted someone to say hello
  ask: 117.78, answer: 120.02, warm: 121.40, wanted: 122.72, sayHello: 123.88,
  // 28 Lily hugged the big nose; the chest filled with air; a blast of fire across the square; the mansion shattered
  hug: 125.08, chest: 128.18, fire: 130.38, blast: 130.88, mansion: 132.88, destroyed: 134.78, end: 135.63,
};

// ---------------- places ----------------
export type Loc = "town" | "room";
export const RING = 82;                       // dragon coil centre-line radius
export const SQ_R = 24;                        // square radius (cobbles)
export const STAGE: V3 = [-18, 1.2, 0];        // the mayor on his stage (faces +x)
export const MANSION = { x0: -50, x1: -32, z0: -11, z1: 11, h: 10.5 }; // the mayor's glass mansion (door on x1, z 0)
export const THEO_SQ: V3 = [11, 0, 0];         // Theo in the square (scenes 15..28)
export const LILY_HUG: V3 = [20.3, 0, 0.25];   // Lily at the nose
export const THEO_HOUSE = { x: 52, z: -15, w: 6, d: 6, h: 4.6 }; // closest house to the head (front faces -x)
export const PARTY: V3 = [-30, 0, 30];         // backyard birthday table (long along x)
export const GLASSH = { x0: -34, x1: -22, z0: -42, z1: -33, h: 5.6 }; // a rich family's glass house (front z1)
export const SCHOOL = { x0: -24, x1: -9, z0: 40, z1: 52, h: 8 }; // school on the north street (front x1)
export const POLE: V3 = [-7.5, 0, 44];        // the school's flag pole (replaces the bell)
export const ROOM: V3 = [800, 0, 0];           // Theo's room: bed along -z wall, window on +x wall, door on -x wall
export const BED: V3 = [801.6, 0, -1.8];
export const SEAT9_T: V3 = [799.45, 0, 0.6];   // scene 9: Theo (stool) and Lily (bed edge) face each other
export const SEAT9_L: V3 = [800.75, 0, 0.6];
export const DOOR: V3 = [797.6, 0, 1.2];       // door frame centre on the -x wall
export const THEO13: V3 = [799.2, 0, 0.2];
export const CAR0: V3 = [2.2, 0, 26];          // the pushed car starts here and rolls +z

// ---------------- the dragon's head pose ----------------
/** head pose: cranium centre, yaw (rad, local +x = snout), pitch (rad, + = nose down), jaw open, eye lid (1 closed, 0 open), chest swell */
export type HeadPose = { p: V3; yaw: number; pitch: number; lid: number; blinkLid: number; swell: number; slide: number; claw: number; clawWave: number; clawSign: number };
export const HEAD_REST: V3 = [70, 9, 0];
export const HEAD_UP: V3 = [57, 18, 0];
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const headPose = (t: number): HeadPose => {
  // eye: shut until 'eye' word, opens over 2 s (scene 19) and stays open
  const lid = t < W.eye - 0.4 ? 1 : 1 - smooth((t - (W.eye - 0.4)) / 2.2);
  const rise = smooth((t - (W.head + 0.1)) / (W.front - W.head + 0.1));
  const yaw = lerp(Math.PI / 2, Math.PI, rise), pitch = lerp(0.04, 0.36, rise);
  const p: V3 = [lerp(HEAD_REST[0], HEAD_UP[0], rise), lerp(HEAD_REST[1], HEAD_UP[1], rise) + 6 * Math.sin(Math.PI * rise), lerp(HEAD_REST[2], HEAD_UP[2], rise)];
  // breathing: slow sway while asleep
  if (t < W.ground) p[1] += 0.25 * Math.sin(t * 0.8);
  // the chest fills (scene 28): head lifts up, then the blast
  const sw = smooth((t - W.chest) / 1.6) * (1 - smooth((t - W.fire - 0.3) / 0.8));
  p[1] += 2.5 * sw;
  const pitch2 = pitch - 0.22 * sw + 0.1 * smooth((t - W.fire) / 0.3) * (1 - smooth((t - W.mansion) / 1.5));
  // claw lift (scene 24) and down after 'deaf'; wave on 'hello2'; answer sign (scene 27)
  const claw = smooth((t - W.claw + 0.6) / 2.4) * (1 - smooth((t - W.never - 0.5) / 1.6)) + smooth((t - W.answer + 0.4) / 1.0) * (1 - smooth((t - W.hug + 0.2) / 1.2));
  const clawWave = t >= W.hello2 - 0.5 && t < W.deafD + 1.2 ? Math.sin((t - W.hello2 + 0.5) * 5.5) : 0;
  const clawSign = t >= W.answer ? smooth((t - W.answer) / 0.6) : 0;
  const slide = smooth((t - W.slide) / 3.0) * 0.035;
  return { p, yaw, pitch: pitch2, lid, blinkLid: 0, swell: sw, slide, claw, clawWave, clawSign };
};

// ---------------- shots ----------------
export type Sky = "day" | "dust" | "none";
export type LightK = "day" | "golden" | "battle" | "morning" | "kitchen" | "homeN" | "school";
export type ShotDef = { id: number; a: number; b: number; loc: Loc; light: LightK; sky: Sky; fogNear: number; fogFar: number; fog: string; sunAz?: number; sunEl?: number };
const S = (id: number, a: number, b: number, loc: Loc, light: LightK, sky: Sky, fogNear: number, fogFar: number, fog: string, x: Partial<ShotDef> = {}): ShotDef => ({ id, a, b, loc, light, sky, fogNear, fogFar, fog, ...x });
const HZ = "#c6d8ee", DZ = "#c9bca8";
export const SHOTS: ShotDef[] = [
  S(1, 0, F(W.tail), "town", "day", "day", 420, 2400, HZ, { sunAz: 60, sunEl: 50 }),
  S(2, F(W.tail), F(W.socks0), "town", "day", "day", 40, 500, HZ),
  S(3, F(W.socks0), F(W.bell), "town", "day", "day", 25, 300, HZ),
  S(4, F(W.bell), F(W.party), "town", "day", "day", 30, 400, HZ),
  S(5, F(W.party), F(W.rich), "town", "day", "day", 25, 400, HZ),
  S(6, F(W.rich), F(W.poor), "town", "day", "day", 30, 400, HZ),
  S(7, F(W.poor), F(W.name), "town", "day", "day", 40, 500, HZ),
  S(8, F(W.name), F(W.sister), "town", "day", "day", 40, 500, HZ),
  S(9, F(W.sister), F(W.today), "room", "homeN", "none", 8, 40, "#2a2420"),
  S(10, F(W.today), F(W.guard), "room", "morning", "none", 8, 40, "#c8ccd0"),
  S(11, F(W.guard), F(W.breath), "town", "day", "day", 30, 400, HZ),
  S(12, F(W.breath), F(W.scare), "room", "morning", "none", 8, 40, "#c8ccd0"),
  S(13, F(W.scare), F(W.chase), "room", "morning", "none", 8, 40, "#c8ccd0"),
  S(14, F(W.chase), F(W.square), "town", "day", "day", 30, 400, HZ),
  S(15, F(W.square), F(W.thousand), "town", "day", "day", 40, 500, HZ),
  S(16, F(W.thousand), F(W.shut), "town", "day", "day", 40, 500, HZ),
  S(17, F(W.shut), F(W.hicBig), "town", "day", "day", 40, 500, HZ),
  S(18, F(W.hicBig), F(W.ground - 0.46), "town", "battle", "dust", 60, 700, DZ),
  S(19, F(W.ground - 0.46), F(W.ran), "town", "battle", "dust", 40, 600, DZ),
  S(20, F(W.ran), F(W.head), "town", "battle", "dust", 40, 600, DZ),
  S(21, F(W.head), F(W.letGo - 0.48), "town", "battle", "dust", 40, 600, DZ),
  S(22, F(W.letGo - 0.48), F(W.raise), "town", "day", "day", 40, 600, HZ),
  S(23, F(W.raise), F(W.still), "town", "day", "day", 30, 500, HZ),
  S(24, F(W.still), F(W.scream), "town", "day", "day", 40, 600, HZ),
  S(25, F(W.scream), F(W.townTurn), "town", "day", "day", 40, 600, HZ),
  S(26, F(W.townTurn), F(W.ask), "town", "day", "day", 40, 600, HZ),
  S(27, F(W.ask), F(W.hug), "town", "day", "day", 40, 700, HZ),
  S(28, F(W.hug), TOTAL, "town", "day", "day", 40, 700, HZ),
];
/** crossfades at place / time changes (frames) */
export const XFADE: Record<number, number> = { 9: 10, 22: 8 };
/** flashes: [frame, colour] */
export const FLASHES: [number, string][] = [[F(W.hicBig + 0.1), "#ffffff"], [F(W.hey), "#ffffff"], [F(W.fire + 0.15), "#ffd08a"], [F(W.mansion), "#ffffff"]];
export const flashAt = (f: number): { a: number; c: string } => {
  for (const [s, c] of FLASHES) if (f >= s && f < s + 6) return { a: [0.85, 0.6, 0.4, 0.24, 0.12, 0.05][f - s] * (c === "#ffffff" ? 0.45 : 0.6), c };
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
/** scene 3: sock walkers along the south street (x ~ +-1.5, walking -z) */
export const SOCKZ = (t: number) => -30 - 1.05 * (t - W.socks0);
/** scene 4: the car rolls +z while pushed */
export const CARZ = (t: number) => CAR0[2] + 1.15 * Math.max(0, t - W.cars + 0.3);
/** scene 14: Theo runs -x along the east street; guards behind */
export const RUNX = (t: number) => 46 - 4.4 * (t - W.chase);
/** scene 15: Theo bursts into the square from the east and stops at THEO_SQ */
export const RUN15 = (t: number): V3 => [THEO_SQ[0] + 12 * (1 - easeOut((t - W.square) / 2.4)), 0, THEO_SQ[2] - 0.4 * (1 - easeOut((t - W.square) / 2.4))];
/** scene 22: Lily walks from Theo to the nose */
export const LILY22 = (t: number): V3 => { const k = smooth((t - (W.lilyGo - 0.3)) / 3.0); return [THEO_SQ[0] + 0.9 + (LILY_HUG[0] - THEO_SQ[0] - 0.9) * k, 0, 0.7 + (LILY_HUG[2] - 0.7) * k]; };
/** scene 12/13: Lily jumps out from behind the door */
export const LILY13 = (t: number): V3 => { const k = smooth((t - (W.jumped - 0.3)) / 0.45); return [DOOR[0] + 0.25 + 0.55 * k, 0.32 * Math.sin(Math.PI * clamp01((t - W.jumped + 0.3) / 0.6)), DOOR[2] - 0.55 + 0.35 * k]; };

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
const lerp3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

const TQ = THEO_SQ, LH = LILY_HUG;
/** world points on the dragon head for a pose (mirrors dragon3d.ts local layout) */
export const headPt = (hp: HeadPose, l: V3): V3 => {
  const cp = Math.cos(-hp.pitch), sp = Math.sin(-hp.pitch);
  const x1 = l[0] * cp - l[1] * sp, y1 = l[0] * sp + l[1] * cp, z1 = l[2];
  const cy = Math.cos(hp.yaw), sy = Math.sin(hp.yaw);
  return [hp.p[0] + x1 * cy + z1 * sy, hp.p[1] + y1, hp.p[2] - x1 * sy + z1 * cy];
};
export const EYE_L: V3 = [9, 4.5, -10.2];   // town-side eye (local -z)
export const NOSE_L: V3 = [39, -2.2, 0];
export const EAR_L: V3 = [-8, 10, -9.5];
const eyeAt = (t: number) => headPt(headPose(t), EYE_L);
const OUT_L: V3 = [0.27, 0.12, -0.96];
/** a camera in front of the town-side eye: `d` metres out along its gaze, `up` metres up, `side` metres along the snout */
const eyeCam = (t: number, d: number, up: number, side: number): V3 => { const hp = headPose(t), e = headPt(hp, EYE_L), o = headPt(hp, [EYE_L[0] + OUT_L[0] + side * 0.1, EYE_L[1] + OUT_L[1], EYE_L[2] + OUT_L[2]]); return [e[0] + (o[0] - e[0]) * d, e[1] + (o[1] - e[1]) * d + up, e[2] + (o[2] - e[2]) * d]; };
const noseAt = (t: number) => headPt(headPose(t), NOSE_L);
const RESTP = headPose(0);
const EYE_REST = headPt(RESTP, EYE_L), EAR_REST = headPt(RESTP, EAR_L);
const TH = THEO_HOUSE;
const CAMS: Record<number, Key[]> = {
  1: [ // extreme wide aerial from above, slowly descending over the coiled dragon
    mk(0, (t) => { const k = smooth(t / 7.3); return { pos: [-30 + 40 * k, 330 - 170 * k, 210 - 60 * k], look: [6 + 16 * k, 0, 4 - 4 * k], fov: 50, dof: 0, roll: 0.04 * (1 - k) }; }),
  ],
  2: [ // the tail wall: low-angle wide looking up at the stone houses against the scales
    mk(W.tail - 0.1, (t) => { const k = smooth((t - W.tail) / 2.8); return { pos: [8 - 6 * k, 1.0, -34 + 1.5 * k], look: [-4, 13 + 3 * k, -76], fov: 54, dof: 0, roll: -0.03 }; }),
  ],
  3: [ // low tracking shot at foot level following the socks
    mk(W.socks0 - 0.1, (t) => { const z = SOCKZ(t); return { pos: [2.1, 0.2, z + 0.05], look: [0.2, 0.18, z + 0.05], fov: 30, dof: 9 }; }),
  ],
  4: [ // medium wide side view: the flag waves for the school bell, then a slow pan following the pushed car
    ck(W.bell - 0.1, [6, 2.2, 36], [-7.5, 5.5, 45], { fov: 44, dof: 2, rate: 0.003 }),
    mk(W.cars, (t) => { const z = CARZ(t); return { pos: [12.5, 1.8, z - 0.4], look: [2.2, 1.0, z - 1.0], fov: 44, dof: 3 }; }),
  ],
  5: [ // birthday party: medium from across the table, slight push-in
    ck(W.party - 0.1, add(PARTY, [0.2, 1.6, 5.4]), add(PARTY, [0, 1.12, -0.8]), { fov: 40, dof: 7, rate: 0.004 }),
    ck(W.clap, add(PARTY, [0.1, 1.5, 4.4]), add(PARTY, [0, 1.15, -0.8]), { fov: 38, dof: 9, rate: 0.005, punch: 0.05, cut: false, dur: 30 }),
  ],
  6: [ // the rich laugh and sing inside a soundproof glass house: exterior medium through the glass, static
    ck(W.rich - 0.1, [-26.5, 1.55, -29.4], [-26.5, 1.6, -37], { fov: 40, dof: 4, rate: 0.0015 }),
  ],
  7: [ // small poor houses crowd next to the giant ear, laundry lines: wide from behind the houses toward the ear
    ck(W.poor - 0.1, [36, 1.6, 24.2], [EAR_REST[0] - 4, EAR_REST[1] - 5, EAR_REST[2] + 2], { fov: 54, dof: 0, rate: 0.0012, roll: 0.03 }),
  ],
  8: [ // Theo at the window of the house closest to the head: exterior medium, eye level, slow push-in
    ck(W.name - 0.1, [TH.x - 7.2, 1.6, TH.z + 0.5], [TH.x - 3, 2.0, TH.z], { fov: 42, dof: 2, rate: 0.006 }),
    ck(W.closest, [TH.x - 9.5, 1.4, TH.z + 1.5], [TH.x + 4, 8.5, TH.z + 1], { fov: 50, dof: 0, rate: 0.003, cut: false, dur: 34 }),
  ],
  9: [ // Theo and Lily sit together; Lily signs, Theo watches: close two-shot, OTS of Theo
    ck(W.sister - 0.2, add(SEAT9_T, [-2.6, 1.0, 1.35]), add(SEAT9_L, [0, 0.82, 0]), { fov: 34, dof: 9, rate: 0.003 }),
    ck(W.hands, add(SEAT9_T, [-1.9, 0.95, 0.95]), add(SEAT9_L, [0, 0.8, 0]), { fov: 32, dof: 12, rate: 0.004, punch: 0.05 }),
    ck(W.pity, add(SEAT9_L, [1.55, 0.98, 0.55]), add(SEAT9_T, [0, 0.82, 0]), { fov: 34, dof: 9, rate: 0.003 }),
    ck(W.fear, add(SEAT9_T, [-1.4, 0.95, 1.55]), add(SEAT9_L, [0, 0.82, 0]), { fov: 30, dof: 12, rate: 0.005, punch: 0.04 }),
  ],
  10: [ // Theo wakes in bed with hiccups, eyes wide, hand to mouth: face close-up, handheld shake
    ck(W.today - 0.1, add(BED, [-0.05, 0.98, 2.35]), add(BED, [0, 0.96, 0]), { fov: 32, dof: 12, rate: 0.004 }),
    ck(W.mouth, add(BED, [-0.04, 0.98, 2.0]), add(BED, [0, 0.96, 0]), { fov: 32, dof: 14, rate: 0.004, punch: 0.06 }),
  ],
  11: [ // the quiet guard in fuzzy slippers turns toward Theo, a little red flag: medium from behind Theo
    ck(W.guard - 0.1, [TH.x - 2.5, 1.3, TH.z + 2.25], [TH.x - 9.5, 1.15, TH.z + 3.4], { fov: 40, dof: 6, rate: 0.004 }),
    ck(W.turned, [TH.x - 2.8, 1.25, TH.z + 2.3], [TH.x - 9.5, 1.15, TH.z + 3.4], { fov: 36, dof: 8, rate: 0.002, cut: false, dur: 20 }),
  ],
  12: [ // Theo drinks water upside down, bending over, dripping: low-angle close-up, static
    ck(W.breath - 0.1, [800.2, 0.95, 3.3], [800.2, 0.9, 1.8], { fov: 34, dof: 10, rate: 0.003 }),
    ck(W.water, [800.25, 0.3, 3.3], [800.2, 0.78, 1.8], { fov: 38, dof: 12, rate: 0.002 }),
  ],
  13: [ // Lily jumps from behind a door, arms up, grinning: medium, quick whip-pan to Lily
    ck(W.scare - 0.1, add(THEO13, [0.9, 1.05, 2.6]), add(THEO13, [0, 0.8, 0]), { fov: 38, dof: 6, rate: 0.003 }),
    ck(W.jumped, add(THEO13, [0.6, 0.95, 2.8]), [DOOR[0] + 0.7, 0.75, DOOR[2] - 0.3], { fov: 38, dof: 6, rate: 0.004, punch: 0.06 }),
    ck(W.noStop, add(THEO13, [0.05, 0.98, 1.8]), add(THEO13, [0, 0.82, 0]), { fov: 34, dof: 10, rate: 0.004 }),
  ],
  14: [ // guards in slippers chase Theo down the street waving red flags: side tracking at running pace
    mk(W.chase - 0.1, (t) => { const x = RUNX(t) + 2.2; return { pos: [x, 1.05, -10.5], look: [x, 1.25, 0], fov: 48, dof: 2, roll: 0.02 * Math.sin(t * 9) }; }),
  ],
  15: [ // Theo runs into the square during the mayor's silent speech: wide, crowd eye level
    ck(W.square - 0.1, [32, 1.6, 0.9], [-14, 2.2, 0], { fov: 44, dof: 0, rate: 0.002 }),
    ck(W.speech, [-6, 1.9, 7.5], [STAGE[0], 2.6, STAGE[2]], { fov: 34, dof: 4, rate: 0.004, punch: 0.04 }),
  ],
  16: [ // a thousand townspeople turn and stare at Theo: high-angle wide over the crowd toward Theo
    ck(W.thousand - 0.1, [-22, 15, 4], [TQ[0], 0.5, TQ[2]], { fov: 44, dof: 0, rate: 0.004, punch: 0.04 }),
  ],
  17: [ // Theo squeezes his mouth shut with both hands, face turning purple: extreme close-up
    ck(W.shut - 0.1, add(TQ, [-1.25, 1.0, 0.08]), add(TQ, [0, 0.98, 0]), { fov: 30, dof: 14, rate: 0.004 }),
    ck(W.purple, add(TQ, [-0.95, 1.02, 0.05]), add(TQ, [0, 1.0, 0]), { fov: 30, dof: 16, rate: 0.006, punch: 0.08, cut: false, dur: 16 }),
  ],
  18: [ // the hiccup ring bounces off every building, windows rattle: wide aerial over rooftops, slow orbit
    mk(W.hicBig - 0.1, (t) => { const a = 2.6 + 0.09 * (t - W.hicBig); return { pos: [TQ[0] + 62 * Math.cos(a), 46, TQ[2] + 62 * Math.sin(a)], look: [TQ[0] + 4, 0, TQ[2]], fov: 50, dof: 0, roll: 0.03 }; }),
  ],
  19: [ // ground shakes, tail-wall slides, a house-sized eye opens above the town: low-angle wide tilting up to the eye
    ck(W.ground - 0.46, [34, 1.2, -4], [44, 3, -6], { fov: 52, dof: 0, rate: 0.002 }),
    ck(W.slide, [6, 1.0, -36], [-6, 12, -76], { fov: 52, dof: 0, rate: 0.002 }),
    mk(W.eye - 0.35, (t) => { const k = smooth((t - W.eye + 0.35) / 2.0), e = EYE_REST; return { pos: [36, 1.2, -6], look: lerp3([44, 3, -8], e, k), fov: 54, dof: 0, roll: -0.02 * k }; }),
  ],
  20: [ // everyone flees; the mayor locks himself in his glass mansion: wide of the crowd, then a cut to the lock
    ck(W.ran - 0.1, [14, 4.5, 16], [-8, 1, -2], { fov: 50, dof: 0, rate: 0.003 }),
    ck(W.mayorRun, [-23.2, 1.6, 3.6], [MANSION.x1 - 1, 1.6, 0.2], { fov: 42, dof: 2, rate: 0.003 }),
    ck(W.lock - 0.1, [MANSION.x1 + 0.95, 1.12, 0.2], [MANSION.x1 + 0.02, 1.12, 0.2], { fov: 34, dof: 12, rate: 0.006, punch: 0.06 }),
  ],
  21: [ // the head rises over the rooftops and stops in front of Theo: low angle from behind Theo looking up
    ck(W.head - 0.1, add(TQ, [-3.4, 0.6, 0.15]), [22, 9, 0], { fov: 56, dof: 0, rate: 0.0005, roll: 0.03 }),
    ck(W.frozen, add(TQ, [-2.8, 0.7, -0.5]), [24, 7, 0.6], { fov: 50, dof: 2, rate: 0.001 }),
  ],
  22: [ // Lily lets go of Theo's hand and walks to the huge nose: wide side shot, Lily small against the nose
    ck(W.letGo - 0.5, [19, 2.6, 30], [19, 6, 0], { fov: 60, dof: 0, rate: 0.002 }),
  ],
  23: [ // Lily signs 'hello' with raised hands: close-up on her hands and face
    ck(W.raise - 0.1, add(LH, [1.55, 1.0, 0.9]), add(LH, [0, 0.82, 0]), { fov: 34, dof: 12, rate: 0.004 }),
    ck(W.hello, add(LH, [1.2, 0.95, 0.55]), add(LH, [0, 0.85, 0]), { fov: 34, dof: 14, rate: 0.006, punch: 0.06, cut: false, dur: 10 }),
  ],
  24: [ // the dragon does not move; slowly a claw lifts and signs 'hello' back: close-up on the claw, tilt up to the eye
    ck(W.still - 0.1, [13, 1.6, 10], [21, 3.5, 0], { fov: 44, dof: 3, rate: 0.002 }),
    ck(W.slowly, [14, 1.4, 9], [22, 3.5, 0], { fov: 42, dof: 3, rate: 0.003, cut: false, dur: 40 }),
    mk(W.claw - 0.6, (t) => { const k = smooth((t - W.hello2 - 0.2) / 2.0), e = eyeAt(t); return { pos: [15, 2.0, 15.5], look: lerp3([27, 9 - 4 * (1 - smooth((t - W.claw) / 2.6)), 9], e, k), fov: 44, dof: 4 * (1 - k) }; }),
    ck(W.never, eyeCam(W.never, 18, -1.5, -3), eyeAt(W.never), { fov: 36, dof: 0, rate: 0.003, cut: false, dur: 36 }),
  ],
  25: [ // Theo screams 'Hey!'; the dragon doesn't blink: medium of Theo screaming, then a cut to the unblinking eye
    ck(W.scream - 0.1, add(TQ, [2.5, 1.05, 1.2]), add(TQ, [0, 0.95, 0]), { fov: 38, dof: 8, rate: 0.003 }),
    ck(W.hey, add(TQ, [1.6, 0.95, 0.75]), add(TQ, [0, 1.0, 0]), { fov: 38, dof: 10, rate: 0.004, punch: 0.12 }),
    ck(W.blink, eyeCam(W.blink, 14, -0.8, -1.0), eyeAt(W.blink), { fov: 34, dof: 0, rate: 0.0025 }),
    ck(W.years, eyeCam(W.years, 22, -3, -4), eyeAt(W.years), { fov: 40, dof: 0, rate: -0.002, cut: false, dur: 50 }),
  ],
  26: [ // the town turns to look at the mayor in his glass mansion: wide of the crowd turning, slow zoom on the mayor
    mk(W.townTurn - 0.1, (t) => { const k = smooth((t - W.townTurn - 1.2) / 4.5); return { pos: [8 - 4 * k, 2.6 - 0.6 * k, 9], look: [MANSION.x1 - 4, 2.2 + 0.6 * k, 0], fov: 46 - 24 * k, dof: 0 }; }),
  ],
  27: [ // Lily asks why it coils around the town; the claw answers; the coil hugs the town; Lily and the eye
    ck(W.ask - 0.1, [19.6, 1.25, 7.2], [20.9, 2.2, 0], { fov: 44, dof: 4, rate: 0.002 }),
    mk(W.answer, (t) => { const e = eyeAt(t); return { pos: [15, 2.0, 15.5], look: lerp3([27, 9, 9], e, 0.25), fov: 44, dof: 3 }; }),
    mk(W.warm - 0.3, (t) => { const k = smooth((t - W.warm + 0.3) / 1.6); return { pos: [20 - 40 * k, 30 + 150 * k, 40 + 120 * k], look: [10, 0, 0], fov: 50, dof: 0 }; }),
    ck(W.wanted, [16.4, 0.8, 2.8], [21.5, 2.4, 0], { fov: 50, dof: 2, rate: 0.002 }),
  ],
  28: [ // Lily hugs the nose; the chest jumps; a fire blast across the square shatters the empty glass mansion
    ck(W.hug - 0.1, [8, 2.2, 13], [19, 2.2, 0], { fov: 44, dof: 0, rate: 0.006 }),
    ck(W.chest, [-8, 5, 26], [30, 10, 6], { fov: 54, dof: 0, rate: 0.003 }),
    ck(W.fire, [-14, 2.2, 22], [-36, 4.5, 0], { fov: 54, dof: 0, rate: 0.003 }),
    ck(W.mansion, [-14, 2.6, 24], [-40, 5, 0], { fov: 50, dof: 0, rate: 0.004, punch: 0.05 }),
  ],
};
void TQ;

/** whip pans: [cut frame, direction] */
export const WHIPS: [number, number][] = [[F(W.jumped), -1], [F(W.lock - 0.1), 1], [F(W.answer), 1]];
export const whipAt = (f: number) => {
  for (const [w, d] of WHIPS) {
    if (f >= w - 4 && f < w) return { yaw: d * 0.42 * glide((f - (w - 4) + 1) / 4), k: (f - (w - 4) + 1) / 4 };
    if (f >= w && f < w + 4) return { yaw: -d * 0.42 * (1 - glide((f - w + 1) / 4)), k: 1 - (f - w + 1) / 4 };
  }
  return { yaw: 0, k: 0 };
};
/** Theo's hiccups (s), also read by the SFX */
export const HICS = [W.hic + 0.05, W.mouth + 0.55, W.turned - 0.25, W.water + 0.8, W.jumped + 0.95, W.noStop + 0.6, W.chase + 0.9, W.flags + 0.4, W.square + 1.4, W.look - 0.2];
/** impacts: [time, strength] */
const KICKS: [number, number][] = [[W.hic + 0.05, 0.5], [W.mouth + 0.55, 0.5], [W.hicBig + 0.1, 1.4], [W.ground, 1.2], [W.shook, 1.4], [W.shook + 0.5, 1.0], [W.slide, 1.0],
  [W.opened, 0.6], [W.front, 1.0], [W.hey, 0.8], [W.blast, 1.6], [W.mansion, 1.4], [W.mansion + 0.4, 0.9]];
export const kickAt = (t: number, shake = 1) => {
  let a = 0;
  for (const [t0, g] of KICKS) {
    const n = Math.floor((t - t0) * FPS + 1e-6);
    if (n >= 0 && n < 9) a += g * shake * (n % 2 ? -1 : 1) * (1 - n / 9) ** 1.5;
  }
  // the long quake (scene 19)
  if (t > W.ground && t < W.ran + 0.8) a += 0.5 * shake * Math.sin(t * 61) * (1 - smooth((t - W.opened) / 1.2) * 0.7);
  return a;
};
/** slow handheld drift on top of every camera (scene 10 is a strong handheld shake) */
const drift = (t: number, id: number) => {
  const k = id === 10 ? 3.2 : id === 6 || id === 12 ? 0.25 : id === 1 ? 0.3 : 1;
  return [0.012 * k * Math.sin(t * 0.9 + id) + (id === 10 ? 0.006 * Math.sin(t * 7.3) : 0), 0.009 * k * Math.sin(t * 1.3 + 2 * id) + (id === 10 ? 0.005 * Math.sin(t * 9.1) : 0)] as const;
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
/** the camera keys of a shot (for the sight-line culler) */
export const camKeysOf = (id: number) => CAMS[id];
export const T_OF = T;
void EYE_REST; void lerp;
