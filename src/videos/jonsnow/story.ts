// JonSnowSheet: a character-sheet composition (1080 x 1920, 30 fps). Five held views of the northern swordsman in a
// snowy night clearing (world.ts), 30 frames each (still at the middle frame):
//   1 hero (front, low angle, hand on the hilt, the white wolf at his side)  frames   0..29  -> still 15
//   2 front 3/4                                                              frames  30..59  -> still 45
//   3 side profile                                                           frames  60..89  -> still 75
//   4 back (the wolf beside him, looking into the forest)                    frames  90..119 -> still 105
//   5 face close-up (frosty breath)                                          frames 120..149 -> still 135
export const FPS = 30;
export const D0 = 0;
export const SHOT_LEN = 30;
export const TOTAL = SHOT_LEN * 5;
export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };

/** the swordsman stands at the centre of the clearing; the wolf at his left */
export const JON: V3 = [0, 0, 0];
export const WOLF_AT: Record<number, V3> = { 1: [0.8, 0, -0.35], 4: [0.72, 0, 0.35] };

export type Sky = "night";
export type LightK = "night";
export type ShotDef = { id: number; a: number; b: number; light: LightK; sky: Sky; fogNear: number; fogFar: number; fog: string; sunAz: number; sunEl: number };
const S = (id: number, sunAz: number, sunEl: number): ShotDef => ({ id, a: (id - 1) * SHOT_LEN, b: id * SHOT_LEN, light: "night", sky: "night", fogNear: 14, fogFar: 150, fog: "#1d2850", sunAz, sunEl });
/** sunAz / sunEl: the moon key light relative to the view direction (deg; 0 = from behind the camera, + = from the right) */
export const SHOTS: ShotDef[] = [S(1, -55, 38), S(2, -50, 40), S(3, -60, 40), S(4, 150, 35), S(5, -45, 32)];
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number) => [{ id: shotAt(f).id, alpha: 1 }];
export const flashAt = (_f: number) => ({ a: 0, c: "#fff" });
export const whipAt = (_f: number) => ({ yaw: 0, k: 0 });

// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number; dof: number };
const CAMS: Record<number, Cam> = {
  1: { pos: [0.55, 0.42, 5.9], look: [0.42, 1.38, 0], fov: 40, roll: 0, dof: 1.5 },
  2: { pos: [0.0, 1.05, 4.3], look: [0.0, 1.0, 0], fov: 36, roll: 0, dof: 2 },
  3: { pos: [0.0, 1.05, 4.3], look: [0.0, 1.0, 0], fov: 36, roll: 0, dof: 2 },
  4: { pos: [0.4, 1.3, -5.2], look: [0.45, 1.15, 0], fov: 40, roll: 0, dof: 1 },
  5: { pos: [0.05, 1.42, 2.35], look: [0.0, 1.36, 0], fov: 32, roll: 0, dof: 6 },
};
/** a held camera with a very slow creep in (pure function of the frame) */
export const camAt = (id: number, f: number, _shake = 1): Cam => {
  const c = CAMS[id], s = SHOTS[id - 1], k = 1 - 0.004 * Math.max(0, f - s.a);
  return { ...c, pos: [c.look[0] + (c.pos[0] - c.look[0]) * k, c.look[1] + (c.pos[1] - c.look[1]) * k, c.look[2] + (c.pos[2] - c.look[2]) * k] };
};
