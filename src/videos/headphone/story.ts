// Timeline of "Headphone" (Persian narration [not in repo: headphone/vo.wav], 97.06 s, 30 fps). 24 scenes, every cut
// ~0.1 s before its word (word starts from faster-whisper, [not in repo: headphone/segs.json]).
// Places (metres): street = road along z (x -4..4), sidewalks to x +-6.2 (top y SW), the school yard z -42..-12,
// crosswalk at CROSS_Z. Rooms / bus / yard / cemetery live far away on x (see world.ts).
export const FPS = 30;
export const D0 = 0;
export const VO_END = 97.06;
export const TOTAL = 2913; // 97.10 s (the end card is added in post by 3_finish.bat)
export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const F = (t: number) => Math.round(t * FPS);
/** word start times (s) the cuts and beats hang on */
export const W = {
  phones2: 6.70, dog3: 11.20, since4: 15.52, name5: 19.62, fourYears6: 25.20, sorry6: 29.34, but7: 30.36, every8: 34.60,
  mon9: 37.82, love9: 39.66, still9: 40.54, tue10: 41.96, sweat10: 43.44, fidget10: 44.62, wed11: 46.42, asked11: 49.28,
  drill12: 51.64, grab12: 53.46, thu13: 55.92, dream13: 58.12, fri14: 60.12, today14: 62.72, off15: 64.40, love15: 66.83,
  stop16: 68.13, red16: 69.57, hands16: 70.77, run17: 72.37, shout17: 74.95, brake18: 75.71, after18: 77.39, silence18: 79.57,
  stone19: 80.33, now20: 83.21, hear21: 85.93, love21: 87.67, still22: 89.03, q23: 91.79, if24: 94.37,
};
export const SW = 0.14;                       // sidewalk top
export const CROSS_Z = 40;                    // the crosswalk
export const SCH: V3 = [860, 0, 0];           // classroom centre
export const BOY_X = 800, GIRL_X = 830, BUS_X = 900, YARD_X = -300, CEM_X = 300;
export const MIRROR_Z = -3;                   // the mirror plane in the boy's room
export const HEAD = 1.27;                     // boy's head centre above his feet (teen x 1.6)
export const BLACK_AT = 77.15;                // scene 18 hard cut to black (overlay) until scene 19 fades in

// ---------------- shots ----------------
export type Sky = "day" | "morning" | "grey" | "night" | "none";
export type LightK = "day" | "golden" | "dusk" | "night" | "dark" | "dawn" | "morning" | "school" | "homeN" | "kitchen";
export type Loc = "street" | "class" | "boyroom" | "girlroom" | "bus" | "yard" | "cemetery";
export type ShotDef = { id: number; scene: number; a: number; b: number; loc: Loc; light: LightK; sky: Sky; fogNear: number; fogFar: number; fog: string };
const MZ = "#e6dccc", SZ = "#e8dfd2", GZ = "#d4d8de";
const c = (t: number) => Math.max(0, t - 0.1);
const CUT_AT: number[] = [0, W.phones2, W.dog3, W.since4, W.name5, W.fourYears6, W.but7, W.every8, W.mon9, W.tue10, W.wed11, W.drill12,
  W.thu13, W.fri14, W.off15, W.stop16, W.run17, W.brake18, W.stone19, W.now20, W.hear21, W.still22, W.q23, W.if24];
const SD: [Loc, LightK, Sky, number, number, string][] = [
  ["street", "morning", "morning", 40, 320, SZ],   // 1  the boy walks alone toward school (from behind)
  ["street", "morning", "morning", 30, 260, SZ],   // 2  CU his broken headphones, students passing
  ["yard", "golden", "morning", 30, 220, "#e8d0b0"], // 3  flashback: the younger boy beside his dog
  ["street", "morning", "morning", 30, 260, SZ],   // 4  he puts them on, blank stare, the yard crowd moves around him
  ["street", "morning", "morning", 30, 260, SZ],   // 5  the girl walks beside him, smiling
  ["class", "school", "none", 8, 40, MZ],          // 6  she stands silent in the noisy classroom
  ["street", "morning", "morning", 30, 260, SZ],   // 7  side by side, she talks about her cat
  ["street", "morning", "morning", 30, 260, SZ],   // 8  ECU her lips
  ["street", "morning", "morning", 30, 260, SZ],   // 9  Monday: the whisper, he freezes
  ["street", "morning", "morning", 30, 260, SZ],   // 10 Tuesday: hands fidget, tilt up
  ["girlroom", "homeN", "none", 6, 30, "#101830"], // 11 Wednesday night: whale books, lamplight
  ["street", "morning", "morning", 30, 260, SZ],   // 12 fire drill: he grabs her hand
  ["bus", "day", "none", 6, 40, MZ],               // 13 Thursday: she sleeps on the bus
  ["boyroom", "morning", "none", 6, 40, MZ],       // 14 Friday: the mirror
  ["street", "morning", "morning", 30, 260, SZ],   // 15 he pulls the headphones off and speaks
  ["street", "morning", "morning", 30, 260, SZ],   // 16 she blushes, covers her face
  ["street", "morning", "morning", 30, 260, SZ],   // 17 she runs skipping into the road, arms wide
  ["street", "morning", "morning", 30, 260, SZ],   // 18 headlights + brakes -> black
  ["cemetery", "day", "grey", 30, 240, GZ],        // 19 the stone with the whale
  ["street", "morning", "morning", 40, 320, SZ],   // 20 alone on the same street (matches 1)
  ["street", "morning", "morning", 30, 260, SZ],   // 21 ECU the headphone, her voice echoes
  ["street", "morning", "morning", 30, 260, SZ],   // 22 he stands still, eyes closed
  ["boyroom", "homeN", "none", 6, 40, "#101830"],  // 23 awake in bed at night (overhead)
  ["street", "morning", "morning", 40, 320, SZ],   // 24 the empty street, he walks away
];
export const SHOTS: ShotDef[] = SD.map(([loc, light, sky, fn, ff, fog], i) => ({
  id: i + 1, scene: i + 1, a: F(c(CUT_AT[i])), b: i + 1 < CUT_AT.length ? F(c(CUT_AT[i + 1])) : TOTAL, loc, light, sky, fogNear: fn, fogFar: ff, fog }));
/** crossfades (frames) INTO these shots; the other cuts are hard */
export const XFADE: Record<number, number> = { 3: 14, 4: 12, 11: 14, 23: 14 };
/** flashback grade (CSS filter on the shot's layer) */
export const FILTER: Record<number, string> = { 3: "sepia(0.38) saturate(0.72) brightness(1.04) contrast(0.95)", 23: "brightness(0.74) saturate(0.85)" };
export const flashAt = (_f: number): { a: number; c: string } => ({ a: 0, c: "#fff" });
/** opacity of the black overlay: the hard cut to black in scene 18, fading up into scene 19 */
export const blackAt = (f: number) => {
  const t = f / FPS, s19 = SHOTS[18].a / FPS;
  if (t >= BLACK_AT && t < s19) return 1;
  if (t >= s19 && t < s19 + 0.7) return 1 - smooth((t - s19) / 0.7);
  return 0;
};
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- motion paths shared with cast.ts ----------------
export const st = (i: number) => SHOTS[i - 1].a / FPS;
export const en = (i: number) => SHOTS[i - 1].b / FPS;
export const uIn = (i: number, t: number) => clamp01((t - st(i)) / Math.max(0.1, en(i) - st(i)));
/** the walk lanes on the west sidewalk (they walk toward the school, -z) */
/** scene 2: he walks up the (car-free) end of the road to the school gate */
export const X2 = -1.2;
export const LANE_B = -5.35, LANE_G = -4.6, WALK_V = 0.95;
/** where the boy (and girl) are along z during a walking shot */
export const walkZ = (id: number, t: number) => {
  const z0: Record<number, number> = { 1: 72, 2: 4, 5: 64, 7: 60, 9: 52.5, 10: 50, 20: 72, 24: 61 };
  if (id === 12) return -34 + 1.35 * (t - st(12)); // the fire drill: out of the school, toward +z
  return (z0[id] ?? 60) - WALK_V * (t - st(id)) * (id === 24 ? 1.25 : 1);
};
/** scene 9: he freezes mid-step at this time */
export const FREEZE9 = W.love9 + 0.15;
export const P = {
  boy4: [1.0, 0, -22] as V3,
  girl6: [860.0, 0, 0.7] as V3,
  girlDesk: [829.8, 0, -1.62] as V3,
  busG: [901.0, 0, 0.92] as V3, busB: [900.56, 0, 0.92] as V3,
  mirrorBoy: [800.85, 0, -1.9] as V3,
  boy15: [-5.1, SW, 46.9] as V3, girl15: [-4.85, SW, 45.55] as V3,
  boy21: [-5.1, SW, 30] as V3,
  bed: [797.65, 0.5, -0.72] as V3,
  stone: [300, 0.75, 0.13] as V3,
  dog: [-300, 0, 0.6] as V3, kid3: [-299.72, 0, -0.05] as V3,
};
/** scene 17: her x while she runs into the road */
export const run17 = (t: number) => -4.6 + 5.0 * smooth((t - st(17) - 0.15) / 2.4);
/** scene 18: the truck's front (z) braking toward the lens */
export const truck18 = (t: number) => { const u = clamp01((t - st(18)) / 1.6); return 70 - 22 * (1 - (1 - u) * (1 - u)); };

// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number; dof: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
const mixC = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3, look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k, dof: a.dof + (b.dof - a.dof) * k,
});
const full = (cc: Shot): Cam => ({ fov: 40, roll: 0, dof: 0, ...cc });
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
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const lerp3 = (a: V3, b: V3, u: number): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
/** a camera key built from a function of shot-time t */
const mk = (i: number, fn: (t: number, u: number) => Shot): Key => ({ f: SHOTS[i - 1].a, cut: true, s: (f) => fn(T(f), uIn(i, T(f))) });
/** slow push-in toward look by `k` of the distance over the shot */
const push = (pos: V3, look: V3, k: number): V3 => lerp3(pos, look, k);
/** handheld wobble (scene 12) */
const shake = (t: number, a: number): V3 => [a * (Math.sin(t * 7.1) * 0.6 + Math.sin(t * 13.3) * 0.4), a * (Math.sin(t * 9.7 + 1) * 0.5 + Math.sin(t * 17.9) * 0.3), 0];

const CAMS: Record<number, Key[]> = {
  1: [mk(1, (t) => { const z = walkZ(1, t); return { pos: [LANE_B + 0.9, 2.05, z + 5.6], look: [LANE_B - 0.1, 1.15, z - 6], fov: 44, dof: 3 }; })],
  2: [mk(2, (t, u) => { const z = walkZ(2, t), d = 2.9 - 0.4 * u; return { pos: [X2 + d * 0.7, HEAD + 0.25, z - d * 0.7], look: [X2 - 0.05, HEAD + 0.12, z], fov: 34, dof: 6 }; })],
  3: [mk(3, (_t, u) => { const e = glide(u); return { pos: [P.kid3[0] + 0.9 + 0.5 * e, 0.5 + 0.12 * e, 2.0 + 1.0 * e], look: [P.kid3[0] - 0.12, 0.6, 0.25], fov: 40 + 8 * e, dof: 3 }; })],
  4: [mk(4, (_t, u) => ({ pos: push([P.boy4[0] + 0.45, 1.42, P.boy4[2] + 3.6], [P.boy4[0], 1.25, P.boy4[2]], 0.04 * u), look: [P.boy4[0], 1.24, P.boy4[2]], fov: 40, dof: 4 }))],
  5: [mk(5, (t) => { const z = walkZ(5, t); return { pos: [-2.0, 1.45, z - 1.7], look: [-5.0, 1.22, z - 0.2], fov: 40, dof: 4 }; })],
  6: [mk(6, (_t, u) => ({ pos: push([P.girl6[0] + 0.5, 2.0, 4.6], [P.girl6[0], 1.15, P.girl6[2]], 0.28 * glide(u)), look: [P.girl6[0], 1.05, P.girl6[2]], fov: 46, dof: 0 }))],
  7: [mk(7, (t) => { const z = walkZ(7, t); return { pos: [(LANE_B + LANE_G) / 2 + 0.15, 1.38, z - 3.9], look: [(LANE_B + LANE_G) / 2, 1.2, z], fov: 40, dof: 3 }; })],
  8: [mk(8, (t) => { const z = walkZ(7, st(8)) - 1.2; return { pos: [LANE_G + 0.02, SW + 1.17, z - 1.45 + 0.03 * (t - st(8))], look: [LANE_G, SW + 1.13, z], fov: 30, dof: 0 }; })],
  9: [mk(9, (t, u) => { const z = Math.max(walkZ(9, t), walkZ(9, FREEZE9)); return { pos: push([LANE_G + 0.95, 1.55, z - 1.75], [LANE_B, SW + HEAD, z], 0.12 * glide(u)), look: [LANE_B + 0.05, SW + HEAD - 0.02, z], fov: 38, dof: 4 }; })],
  10: [mk(10, (t, u) => { const z = walkZ(10, st(10)), e = glide((t - W.fidget10 + 0.4) / 1.3); return { pos: [LANE_B + 0.35, SW + 1.0 + 0.32 * e, z - 2.1 + 0.15 * u], look: [LANE_B, SW + 0.78 + 0.5 * e, z], fov: 34, dof: 5 }; })],
  11: [mk(11, (_t, u) => { const e = glide(u); return { pos: [P.girlDesk[0] - 0.38, 1.5, -2.8], look: [P.girlDesk[0] + 0.02, 1.02, -1.65], fov: 52 - 12 * e, dof: 0 }; })],
  12: [mk(12, (t) => { const z = walkZ(12, t), s = shake(t, 0.03); return { pos: [-1.1 + s[0], 1.45 + s[1], z + 3.9], look: [-1.0 + s[0] * 0.5, 1.15, z], fov: 42, dof: 3 }; })],
  13: [mk(13, (t) => { const e = glide((t - W.dream13 + 0.6) / 1.6); return { pos: [900.62 - 0.12 * e, 1.18, -1.05], look: lerp3([P.busG[0] + 0.05, 1.02, P.busG[2]], [P.busB[0], 1.08, P.busB[2]], e), fov: 34, dof: 5 }; })],
  14: [mk(14, (_t, u) => ({ pos: push([801.75, 1.47, -0.2], [800.9, 1.3, -4.1], 0.14 * glide(u)), look: [800.92, 1.3, -4.1], fov: 36, dof: 0 }))],
  15: [mk(15, (_t, u) => ({ pos: push([P.girl15[0] + 1.25, 1.52, P.girl15[2] - 0.95], add(P.boy15, [0, HEAD, 0]), 0.16 * glide(u)), look: add(P.boy15, [0, HEAD - 0.02, 0]), fov: 36, dof: 5 }))],
  16: [mk(16, (_t, u) => { const z = glide((u - 0.35) / 0.65); return { pos: push([P.boy15[0] + 1.3, 1.45, P.boy15[2] + 1.0], add(P.girl15, [0, 1.2, 0]), 0.3 * z), look: add(P.girl15, [0, 1.12, 0]), fov: 38, dof: 4 }; })],
  17: [mk(17, (t) => { const x = run17(t); return { pos: [x + 3.3, 0.55, CROSS_Z - 2.6], look: [x + 0.1, 1.05, CROSS_Z + 0.3], fov: 48, dof: 0 }; })],
  18: [mk(18, (t) => { const u = glide((t - st(18)) / 1.4); return { pos: [0.9, 1.0, CROSS_Z + 0.4 + 2.0 * u], look: [0.6, 1.2, 60], fov: 50 - 22 * u, roll: 0.03 * u, dof: 0 }; })],
  19: [mk(19, (t) => { const u = glide((t - st(19) - 0.2) / 2.2); return { pos: [P.stone[0] + 0.35 + 0.15 * u, 3.4 - 2.25 * u, 3.4 - 0.9 * u], look: [P.stone[0], 0.95 - 0.25 * u, 0], fov: 40, dof: 4 }; })],
  20: [mk(20, (t) => { const z = walkZ(20, t); return { pos: [LANE_B + 2.2, 2.4, z + 9.5], look: [LANE_B - 0.4, 1.0, z - 10], fov: 46, dof: 0 }; })],
  21: [mk(21, (_t, u) => ({ pos: push(add(P.boy21, [1.95, HEAD + 0.12, -1.25]), add(P.boy21, [0.2, HEAD, 0]), 0.2 * glide(u)), look: add(P.boy21, [0.16, HEAD - 0.02, 0]), fov: 32, dof: 0 }))],
  22: [mk(22, (_t, u) => ({ pos: push(add(P.boy21, [0.35, 1.42, -3.1]), add(P.boy21, [0, HEAD, 0]), 0.04 * u), look: add(P.boy21, [0, HEAD - 0.05, 0]), fov: 40, dof: 4 }))],
  23: [mk(23, (_t, u) => { const e = glide(u); return { pos: [P.bed[0] + 0.02, 2.62, -1.62 - 0.05 * e], look: [P.bed[0], 0.5, -1.92], fov: 46 + 20 * e, dof: 0 }; })],
  24: [mk(24, (t) => ({ pos: [-3.2, 1.5, 70], look: [-4.6, 1.1, 40], fov: 40 + 0 * t, dof: 0 }))],
};
export const camAt = (id: number, f: number): Cam => {
  const cc = run(CAMS[id], f);
  let { look } = cc;
  const d: V3 = [look[0] - cc.pos[0], look[1] - cc.pos[1], look[2] - cc.pos[2]];
  const L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1, sd = Math.tan((cc.fov * Math.PI) / 360) * L;
  const t = T(f), dx = 0.003 * Math.sin(t * 0.9 + id), dy = 0.002 * Math.sin(t * 1.3 + 2 * id);
  look = [look[0] - (d[2] / h) * dx * sd, look[1] + dy * sd, look[2] + (d[0] / h) * dx * sd];
  return { ...cc, look };
};
