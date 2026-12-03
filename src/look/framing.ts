// CLEAN look: composition helpers (Hark, 2026-12-03). One hero subject per shot, large and centred, camera at the
// subject's height (or a low hero angle), clean background. Pure functions of the subject + preset: deterministic.
//   const fr = frameSubject({ base: [x, 0, z], height: dims.total, yaw: charYaw }, "hero", { az: 25 });
//   applyFrame(cam, fr);                      // sets position / fov / lookAt
//   cineDrift(cam, fr.look, u, {...})          // optional slow move (look/camera.ts)
//   camGuard(cam, { subjects, main: head })    // ALWAYS last (look/camguard.ts): faces <= 70 % of frame, no walls
//   declutter(cam, fr.look, props)             // optional: hide props that block the camera -> subject line
// Presets (fill = fraction of the frame HEIGHT the subject's full height takes, 9:16):
//   hero      0.52, camera at 0.62 x height (eye-ish for chibi heads), 3/4 view, subject centred slightly low
//   heroLow   0.56, camera at 0.22 x height looking up (power / triumph), sky behind the head = negative space
//   medium    0.48, camera at subject height, a bit of world around
//   wide      0.24, camera at 0.8 x height (level horizon), subject in the lower third, the place reads above it
//   closeup   head fills ~0.5 of the frame (guard allows <= 0.7), camera at head height
//   twoShot   0.5, for a pair: pass the pair's midpoint base and the taller height; az 0 = straight on
import * as THREE from "three";

type V3 = [number, number, number];
export type FramePreset = "hero" | "heroLow" | "medium" | "wide" | "closeup" | "twoShot";
export type Subject = {
  /** ground point under the subject */
  base: V3 | THREE.Vector3;
  /** full standing height (m) (chars3d: resolveDims(spec).total x scale) */
  height: number;
  /** subject facing yaw (rad, chars3d convention: 0 faces +z) */
  yaw?: number;
  /** head height (m) for closeups (chars3d dims.hh); default 0.45 x height */
  headH?: number;
};
export type FrameOpts = {
  /** azimuth of the camera around the subject relative to its facing (deg, + = camera to the subject's left) */
  az?: number;
  /** vertical fov (deg); default per preset (lens choice: 35-45 is the clean reference) */
  fov?: number;
  aspect?: number;
  /** override fill (fraction of frame height) */
  fill?: number;
  /** screen-space vertical offset of the subject centre in NDC (-1..1, negative = lower); default per preset */
  yOff?: number;
  /** camera height override (fraction of subject height) */
  camH?: number;
};
type PresetDef = { fill: number; camH: number; lookH: number; az: number; fov: number; yOff: number };
export const FRAME_PRESETS: Record<FramePreset, PresetDef> = {
  hero: { fill: 0.52, camH: 0.62, lookH: 0.5, az: 25, fov: 38, yOff: -0.06 },
  heroLow: { fill: 0.56, camH: 0.22, lookH: 0.55, az: 20, fov: 42, yOff: -0.1 },
  medium: { fill: 0.48, camH: 0.7, lookH: 0.55, az: 20, fov: 38, yOff: -0.04 },
  wide: { fill: 0.24, camH: 0.8, lookH: 0.7, az: 30, fov: 42, yOff: -0.32 },
  closeup: { fill: 0.0, camH: 0.82, lookH: 0.8, az: 18, fov: 32, yOff: 0.0 },
  twoShot: { fill: 0.5, camH: 0.62, lookH: 0.5, az: 0, fov: 40, yOff: -0.06 },
};
export type Frame = { pos: THREE.Vector3; look: THREE.Vector3; fov: number; dist: number };

const v3 = (p: V3 | THREE.Vector3) => (p instanceof THREE.Vector3 ? p.clone() : new THREE.Vector3(...p));

/** camera placement for one hero subject */
export function frameSubject(s: Subject, preset: FramePreset = "hero", o: FrameOpts = {}): Frame {
  const P = FRAME_PRESETS[preset], fov = o.fov ?? P.fov, H = s.height, base = v3(s.base);
  const tv = Math.tan(THREE.MathUtils.degToRad(fov) / 2);
  // distance so the subject (or the head for closeups) fills `fill` of the frame height
  const span = preset === "closeup" ? (s.headH ?? 0.45 * H) / 0.5 : H / (o.fill ?? P.fill);
  const dist = span / (2 * tv);
  const yaw = (s.yaw ?? 0) + THREE.MathUtils.degToRad(o.az ?? P.az);
  const camY = base.y + H * (o.camH ?? P.camH);
  const look = new THREE.Vector3(base.x, base.y + H * P.lookH, base.z);
  const horiz = Math.sqrt(Math.max(0.01, dist * dist - (camY - look.y) ** 2));
  const pos = new THREE.Vector3(base.x + Math.sin(yaw) * horiz, camY, base.z + Math.cos(yaw) * horiz);
  // shift the aim so the subject centre lands at yOff in NDC (negative = subject sits lower, headroom above)
  const yOff = o.yOff ?? P.yOff;
  if (yOff) look.y -= yOff * tv * pos.distanceTo(look);
  return { pos, look, fov, dist };
}

export function applyFrame(cam: THREE.PerspectiveCamera, fr: Frame) {
  cam.position.copy(fr.pos); cam.fov = fr.fov; cam.up.set(0, 1, 0);
  cam.updateProjectionMatrix(); cam.lookAt(fr.look); cam.updateMatrixWorld();
  return cam;
}

const _b = new THREE.Box3(), _r = new THREE.Ray(), _hit = new THREE.Vector3();
/** hide props whose bounds cross the camera -> target segment (plus `margin` m). Returns the hidden objects. Call each
 *  frame AFTER the camera is final (it restores what it hid on the previous call). */
export function declutter(cam: THREE.Camera, target: THREE.Vector3, props: THREE.Object3D[], margin = 0.15, state: { hidden: THREE.Object3D[] } = { hidden: [] }) {
  for (const o of state.hidden) o.visible = true;
  state.hidden = [];
  const from = cam.position, d = target.clone().sub(from), len = d.length(); d.normalize();
  _r.set(from, d);
  for (const o of props) {
    if (!o.visible) continue;
    _b.setFromObject(o).expandByScalar(margin);
    if (_b.containsPoint(target)) continue;
    const h = _r.intersectBox(_b, _hit);
    if (h && h.distanceTo(from) < len - margin) { o.visible = false; state.hidden.push(o); }
  }
  return state;
}

/** pacing helper: cut points every `minS..maxS` seconds, snapped to word starts (seconds). One subject per shot. */
export function wordLockedCuts(wordStarts: number[], minS = 2, maxS = 5, targetS = 3.2): number[] {
  const ws = [...wordStarts].sort((a, b) => a - b), cuts: number[] = [];
  let last = ws.length ? Math.min(0, ws[0]) : 0;
  for (;;) {
    const win = ws.filter((w) => w - last >= minS && w - last <= maxS);
    let next: number | undefined;
    if (win.length) next = win.reduce((a, b) => (Math.abs(b - last - targetS) < Math.abs(a - last - targetS) ? b : a));
    else next = ws.find((w) => w - last > maxS);
    if (next === undefined) break;
    cuts.push(next); last = next;
  }
  return cuts;
}
