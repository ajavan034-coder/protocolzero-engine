// chars3d QA scenes: the poses / holds / reaches the QA contact sheet (QASheet.tsx, composition Chars3DQA) draws and
// the numeric QA script (scripts/chars3d-qa.mjs) checks. Pure in t. Each scene returns the characters to pose in its
// cell (origin o, world space) and which props it shows.
import * as THREE from "three";
import type { CharSpec, V3 } from "./types";
import type { CharState } from "./rig";
import { toonMat, hullMats, addHull } from "./mat";
import { BLONDE_BOY_PJ, RED_BOY_JACKET, MOTHER_NIGHTGOWN, FATHER_CAP, GIRL_BOB, TALL_MONSTER } from "./presets";
import { walkPath } from "./poses";
import { resolveDims } from "./dims";

export type QAProps = { teddy: THREE.Group; teddy2: THREE.Group; teddy3: THREE.Group; ball2: THREE.Group; umbrella: THREE.Group; box: THREE.Group; burger: THREE.Group; ball: THREE.Group; cushion: THREE.Group; umbrella2: THREE.Group };
export type QAChar = { key: string; spec: CharSpec; st: CharState };
export type QAScene = { name: string; page: number; props: (keyof QAProps)[]; chars: (t: number, o: THREE.Vector3, P: QAProps) => QAChar[] };

const HULL = hullMats(1, 0.3);
const mesh = (g: THREE.Group, geo: THREE.BufferGeometry, col: string, p: V3, s: V3 = [1, 1, 1], r: V3 = [0, 0, 0]) => {
  const m = new THREE.Mesh(geo, toonMat(col)); m.position.set(...p); m.scale.set(...s); m.rotation.set(...r); m.castShadow = true; m.receiveShadow = true;
  addHull(m, HULL, false); g.add(m); return m;
};
const teddy = (col: string) => {
  const g = new THREE.Group(), S = (r: number) => new THREE.SphereGeometry(r, 16, 12);
  mesh(g, S(0.065), col, [0, 0, 0], [1, 1.1, 0.85]);            // body (origin = body centre)
  mesh(g, S(0.055), col, [0, 0.1, 0.005]);                       // head
  for (const s of [-1, 1]) { mesh(g, S(0.022), col, [s * 0.04, 0.15, 0]); mesh(g, S(0.025), col, [s * 0.07, 0.015, 0.01], [1, 1.4, 1]); mesh(g, S(0.027), col, [s * 0.035, -0.07, 0.02]); }
  mesh(g, S(0.02), "#f2e2c8", [0, 0.09, 0.05], [1.2, 0.9, 0.7]);  // snout
  return g;
};
export function makeQAProps(): QAProps {
  const umb = (col: string) => {
    const g = new THREE.Group();
    mesh(g, new THREE.CylinderGeometry(0.008, 0.008, 0.78, 8), "#3a3030", [0, 0.39, 0]);
    mesh(g, new THREE.ConeGeometry(0.32, 0.13, 16, 1, true), col, [0, 0.76, 0]).material = toonMat(col, { side: THREE.DoubleSide });
    mesh(g, new THREE.TorusGeometry(0.025, 0.007, 6, 12, Math.PI), "#3a3030", [0.025, 0.0, 0], [1, 1, 1], [0, 0, Math.PI]);
    return g; // origin = the bottom of the handle
  };
  const box = new THREE.Group(); mesh(box, new THREE.BoxGeometry(0.24, 0.18, 0.18), "#c89a5a", [0, 0, 0]);
  const burger = new THREE.Group();
  mesh(burger, new THREE.SphereGeometry(0.045, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), "#d89a48", [0, 0.012, 0], [1, 0.75, 1]);
  mesh(burger, new THREE.CylinderGeometry(0.046, 0.046, 0.014, 14), "#6a3a20", [0, 0.002, 0]);
  mesh(burger, new THREE.CylinderGeometry(0.044, 0.044, 0.012, 14), "#d89a48", [0, -0.012, 0]);
  const mkBall = () => { const b = new THREE.Group(); mesh(b, new THREE.SphereGeometry(0.03, 14, 10), "#e84a3a", [0, 0, 0]); return b; };
  const ball = mkBall(), ball2 = mkBall();
  const cushion = new THREE.Group(); mesh(cushion, new THREE.SphereGeometry(0.13, 18, 12), "#8a6ad0", [0, 0, 0], [1.05, 0.95, 0.7]);
  return { teddy: teddy("#b07a48"), teddy2: teddy("#d8b088"), teddy3: teddy("#9a6a40"), ball2, umbrella: umb("#d8463a"), umbrella2: umb("#3a8ad8"), box, burger, ball, cushion };
}

/** body-space point of a character standing at `pos` facing `yaw` -> world */
const bodyW = (pos: V3, yaw: number, b: V3): V3 => { const c = Math.cos(yaw), s = Math.sin(yaw); return [pos[0] + c * b[0] + s * b[2], pos[1] + b[1], pos[2] - s * b[0] + c * b[2]]; };
/** world -> body space of a character at `pos` facing `yaw` (scale 1, no root offset) */
const toBody = (pos: V3, yaw: number, w: V3): V3 => { const x = w[0] - pos[0], z = w[2] - pos[2], c = Math.cos(yaw), s = Math.sin(yaw); return [c * x - s * z, w[1] - pos[1], s * x + c * z]; };
const at = (o: THREE.Vector3, x: number, y: number, z: number): V3 => [o.x + x, o.y + y, o.z + z];
const Y = 0.55; // 3/4 view toward the camera
export const QA_SCENES: QAScene[] = [
  // ---- page 0: holding things ----
  { name: "teddy one hand (by the ear)", page: 0, props: ["teddy"], chars: (t, o, P) => [{ key: "q0", spec: BLONDE_BOY_PJ, st: { t, pose: "idle", position: at(o, 0, 0, 0), yaw: Y, expr: "happy", hold: { obj: P.teddy, hand: "R", grip: "top" } } }] },
  { name: "teddy hug, two hands at the chest", page: 0, props: ["teddy2"], chars: (t, o, P) => [{ key: "q1", spec: GIRL_BOB, st: { t, pose: "idle", position: at(o, 0, 0, 0), yaw: Y, expr: "happy", hold: { obj: P.teddy2, hand: "both", at: "chest" } } }] },
  { name: "box carried in front", page: 0, props: ["box"], chars: (t, o, P) => [{ key: "q2", spec: FATHER_CAP, st: { t, pose: "idle", position: at(o, 0, 0, 0), yaw: Y, expr: "neutral", hold: { obj: P.box, hand: "both", at: "front", align: "upright" } } }] },
  { name: "umbrella up (hand target + hold)", page: 0, props: ["umbrella"], chars: (t, o, P) => {
    const d = resolveDims(MOTHER_NIGHTGOWN);
    return [{ key: "q3", spec: MOTHER_NIGHTGOWN, st: { t, pose: "idle", position: at(o, 0, 0, 0), yaw: Y, expr: "happy", handTargets: { R: { at: [-(d.hw * 0.5 + d.handR * 1.3), d.standHips + d.torsoH * 0.95, d.upper * 0.55], space: "body" } }, hold: { obj: P.umbrella, hand: "R", grip: [0, 0.1, 0] } } }];
  } },
  { name: "burger in the palm, elbow bent", page: 0, props: ["burger"], chars: (t, o, P) => {
    const d = resolveDims(RED_BOY_JACKET);
    return [{ key: "q4", spec: RED_BOY_JACKET, st: { t, pose: "idle", position: at(o, 0, 0, 0), yaw: Y, expr: "grin", handTargets: { R: { at: [-d.torsoW * 0.35, d.standHips + d.torsoH * 0.55, d.torsoD * 0.5 + d.upper * 0.85], space: "body", hand: "open" } }, hold: { obj: P.burger, hand: "R", grip: "bottom", rot: [0, 0, 0] } } }];
  } },
  { name: "sit, hugging a teddy", page: 0, props: ["teddy3"], chars: (t, o, P) => [{ key: "q5", spec: BLONDE_BOY_PJ, st: { t, pose: "sit", poseOpts: { seatH: 0.12 }, position: at(o, 0, 0, 0), yaw: Y, expr: "happy", hold: { obj: P.teddy3, hand: "both", at: "chest" } } }] },
  // ---- page 1: gestures ----
  { name: "reach to a floating ball", page: 1, props: ["ball"], chars: (t, o, P) => {
    const pos = at(o, -0.1, 0, 0), b = bodyW(pos, Y, [0.19 + 0.02 * Math.sin(t * 3), 0.41, 0.19]); P.ball.position.set(...b);
    return [{ key: "g0", spec: GIRL_BOB, st: { t, pose: "idle", position: pos, yaw: Y, expr: "surprised", lookAt: b, handTargets: { L: { at: b, hand: "open" } } } }];
  } },
  { name: "point at the ball", page: 1, props: ["ball2"], chars: (t, o, P) => {
    const pos = at(o, 0.12, 0, 0), yaw = Y - 0.3, b = at(o, -0.42, 0.95, 0.45); P.ball2.position.set(...b);
    return [{ key: "g1", spec: MOTHER_NIGHTGOWN, st: { t, pose: "point", position: pos, yaw, expr: "surprised", lookAt: b, poseOpts: { side: "R", at: toBody(pos, yaw, b) } } }];
  } },
  { name: "wave", page: 1, props: [], chars: (t, o) => [{ key: "g2", spec: RED_BOY_JACKET, st: { t, pose: "wave", position: at(o, 0, 0, 0), yaw: Y, expr: "happy" } }] },
  { name: "hug pose around a cushion", page: 1, props: ["cushion"], chars: (t, o, P) => [{ key: "g3", spec: GIRL_BOB, st: { t, pose: "idle", position: at(o, 0, 0, 0), yaw: Y, expr: "happy", hold: { obj: P.cushion, hand: "both", at: "chest" } } }] },
  { name: "cower (hands may cover the face)", page: 1, props: [], chars: (t, o) => [{ key: "g4", spec: BLONDE_BOY_PJ, st: { t, pose: "cower", position: at(o, 0, 0, 0), yaw: Y, expr: "scared" } }] },
  { name: "hammer", page: 1, props: [], chars: (t, o) => [{ key: "g5", spec: FATHER_CAP, st: { t, pose: "hammer", position: at(o, 0, 0, 0), yaw: Y, expr: "angry" } }] },
  // ---- page 2: motion ----
  { name: "walk (foot-locked)", page: 2, props: [], chars: (t, o) => { const w = walkPath([at(o, -0.35, 0, -0.2), at(o, 0.35, 0, 0.2)], 0.35, t % 2, resolveDims(BLONDE_BOY_PJ)); return [{ key: "m0", spec: BLONDE_BOY_PJ, st: { t, pose: "walk", poseOpts: { phase: w.phase }, position: w.pos, yaw: w.yaw, expr: "happy" } }]; } },
  { name: "run", page: 2, props: [], chars: (t, o) => { const w = walkPath([at(o, -0.4, 0, -0.1), at(o, 0.4, 0, 0.3)], 1.2, (t % 0.6), resolveDims(RED_BOY_JACKET), "run"); return [{ key: "m1", spec: RED_BOY_JACKET, st: { t, pose: "run", poseOpts: { phase: w.phase }, position: w.pos, yaw: w.yaw, expr: "grin" } }]; } },
  { name: "creep walk", page: 2, props: [], chars: (t, o) => { const w = walkPath([at(o, -0.3, 0, -0.3), at(o, 0.2, 0, 0.1)], 0.25, t % 2, resolveDims(TALL_MONSTER), "creepWalk"); return [{ key: "m2", spec: TALL_MONSTER, st: { t, pose: "creepWalk", poseOpts: { phase: w.phase / 0.75 }, position: w.pos, yaw: w.yaw, expr: "creep", scale: 0.75 } }]; } },
  { name: "track: idle -> wave -> point (eased + follow-through)", page: 2, props: [], chars: (t, o) => [{ key: "m3", spec: GIRL_BOB, st: { t: t % 3, pose: "idle", position: at(o, 0, 0, 0), yaw: Y, expr: "happy", track: [{ at: 0, pose: "idle" }, { at: 0.4, pose: "wave", blend: 0.4 }, { at: 1.6, pose: "point", blend: 0.45, ease: "settle" }] } }] },
  { name: "kneel", page: 2, props: [], chars: (t, o) => [{ key: "m4", spec: MOTHER_NIGHTGOWN, st: { t, pose: "kneel", position: at(o, 0, 0, 0), yaw: Y, expr: "worried" } }] },
  { name: "walk with an umbrella", page: 2, props: ["umbrella2"], chars: (t, o, P) => {
    const d = resolveDims(FATHER_CAP), w = walkPath([at(o, -0.3, 0, -0.2), at(o, 0.3, 0, 0.2)], 0.35, t % 2, d);
    return [{ key: "m5", spec: FATHER_CAP, st: { t, pose: "walk", poseOpts: { phase: w.phase }, position: w.pos, yaw: w.yaw, expr: "neutral", handTargets: { R: { at: [-(d.hw * 0.5 + d.handR * 1.3), d.standHips + d.torsoH * 0.9, d.upper * 0.5], space: "body" } }, hold: { obj: P.umbrella2, hand: "R", grip: [0, 0.1, 0] } } }];
  } },
];
export const QA_PAGES = 3;
