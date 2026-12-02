// Camera helpers: no locked-off frames. Apply AFTER the short positions its camera for the frame.
//  cineDrift(cam, focus, u, opts)  - slow push-in toward the focus + lateral sway + tiny bob/roll. u = 0..1 through the
//                                    shot (deterministic, cut-safe: it restarts at every shot).
//  corridor(opts, u)               - one-point-perspective dolly down a corridor / alley / street toward a bright end.
import * as THREE from "three";

export type DriftOpts = {
  push?: number; sway?: number; bob?: number; roll?: number; seed?: number; enabled?: boolean;
  /** opt-in handheld "breathing" (2026-12-02): a slow multi-sine drift of the lens in TIME (needs `t`, seconds), as a
   *  fraction of the camera-to-focus distance (0.004 = subtle). Default 0: cineDrift already keeps every shot moving.
   *  Apply camGuard after it, as always. */
  handheld?: number; t?: number;
};
const smooth = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
const f = new THREE.Vector3(), r = new THREE.Vector3(), up = new THREE.Vector3();

/** push = fraction of the camera-to-focus distance travelled over the shot (0.07 = 7 %); sway/bob = fraction of the
 *  distance (lateral / vertical sine drift); roll = radians. Keeps looking at the focus point. */
export function cineDrift(cam: THREE.PerspectiveCamera, focus: THREE.Vector3, u: number, o: DriftOpts = {}) {
  if (o.enabled === false) return;
  const push = o.push ?? 0.07, sway = o.sway ?? 0.035, bob = o.bob ?? 0.012, roll = o.roll ?? 0.004, sd = o.seed ?? 0;
  const dist = cam.position.distanceTo(focus);
  if (dist < 1e-3) return;
  const baseRoll = new THREE.Euler().setFromQuaternion(cam.quaternion, "YXZ").z;
  f.copy(focus).sub(cam.position).normalize();
  r.crossVectors(f, cam.up).normalize(); up.crossVectors(r, f).normalize();
  const k = smooth(u) * 0.6 + u * 0.4;                                    // eased but never stopped
  const sx = Math.sin(u * Math.PI * 0.9 + sd) - Math.sin(sd), sy = Math.sin(u * Math.PI * 1.3 + sd * 1.7) - Math.sin(sd * 1.7);
  cam.position.addScaledVector(f, push * dist * k).addScaledVector(r, sway * dist * sx).addScaledVector(up, bob * dist * sy);
  const hh = o.handheld ?? 0;
  if (hh > 0 && o.t !== undefined) {
    const t = o.t, hx = 0.6 * Math.sin(t * 1.43 + sd * 3.1) + 0.4 * Math.sin(t * 2.31 + sd * 1.3), hy = 0.6 * Math.sin(t * 1.61 + sd * 2.2) + 0.4 * Math.sin(t * 0.97 + sd * 0.7);
    cam.position.addScaledVector(r, hh * dist * hx).addScaledVector(up, hh * dist * hy);
  }
  cam.lookAt(focus);
  cam.rotateZ(baseRoll + roll * Math.sin(u * Math.PI + sd));   // keep the shot's own roll
  cam.updateMatrixWorld();
}

export type CorridorOpts = { from: [number, number, number]; to: [number, number, number]; eye?: number; lookAhead?: number; sway?: number };
/** one-point perspective: camera centred in the corridor axis, eye-level, looking straight down it */
export function corridor(o: CorridorOpts, u: number) {
  const a = new THREE.Vector3(...o.from), b = new THREE.Vector3(...o.to), eye = o.eye ?? 1.4;
  const k = smooth(u) * 0.5 + u * 0.5;
  const pos = a.clone().lerp(b, k); pos.y += eye;
  const dir = b.clone().sub(a).normalize();
  const side = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 1, 0)).normalize();
  pos.addScaledVector(side, (o.sway ?? 0.05) * Math.sin(u * Math.PI));
  const look = pos.clone().addScaledVector(dir, o.lookAhead ?? 30); look.y = a.y + eye * 0.95;
  return { pos: pos.toArray() as [number, number, number], look: look.toArray() as [number, number, number] };
}
