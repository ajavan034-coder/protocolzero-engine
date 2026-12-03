// CLEAN look: physically based world light rig (Hark, 2026-12-03). ONE motivated key sun + hemisphere bounce + the
// sky's image-based light (sky.ts), soft shadows fitted to the action area.
//   const rig = new WorldRig({ mapSize: 4096 });           // once; add rig.group to the scene
//   const dir = rig.update(cam, pal, focus, { radius: 8 }); // per frame (or per shot camera for a fixed sun)
// Soft shadows: the canvas runs PCF (`shadows="percentage"`, see cleanCanvasShadows) and the sun's shadow.radius
// widens the filter; or VSM (`shadows="variance"`, blurSamples). The shadow box is fitted + texel-snapped by
// look/shadows.ts fitShadow (bias / normalBias in texels: no acne, no peter-panning), and the shadow floor
// (setShadowFloor) keeps shadowed faces at albedo x tinted floor, never black.
import * as THREE from "three";
import { keyDir } from "./light";
import { fitShadow, setShadowFloor } from "./shadows";
import type { ScenePalette } from "./palettes";

export type ShadowKind = "pcf" | "vsm";
export type WorldRigOpts = { mapSize?: number; shadow?: ShadowKind };
export type RigUpdate = {
  /** action-area radius (m) for the shadow box; default 7 */
  radius?: number;
  /** world direction TOWARD the sun; default from the palette (world or camera-relative az/el of `dirCam`) */
  dir?: THREE.Vector3;
  /** camera the camera-relative sun is derived from (default: cam). Pass the shot's base camera so the sun does not
   *  swing with camera drift inside a shot. */
  dirCam?: THREE.Camera;
  /** PCF filter radius in texels (default 2.2) / VSM blur radius */
  softness?: number;
  /** depth slack in front of the shadow box (m) for tall casters between the sun and the area */
  depth?: number;
  /** multiplies the sun (cloud shadow, flicker); default 1 */
  gain?: number;
};

export function sunDirOf(cam: THREE.Camera, p: ScenePalette, out = new THREE.Vector3()) {
  if (p.sun.world) return out.set(...p.sun.world).normalize();
  return keyDir(cam, { az: p.sun.az, el: p.sun.el }, out);
}

export class WorldRig {
  readonly sun = new THREE.DirectionalLight("#ffffff", 3);
  readonly hemi = new THREE.HemisphereLight("#b8d0ee", "#e4e8ee", 0.7);
  /** soft fill from the camera side (no shadow): faces stay readable on their shadow side */
  readonly fill = new THREE.DirectionalLight("#ffffff", 0.5);
  readonly group = new THREE.Group();
  readonly kind: ShadowKind;
  private dir = new THREE.Vector3(0, 1, 0);
  constructor(o: WorldRigOpts = {}) {
    this.kind = o.shadow ?? "pcf";
    const s = o.mapSize ?? 4096;
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(s, s);
    if (this.kind === "vsm") { this.sun.shadow.blurSamples = 16; this.sun.shadow.radius = 6; }
    else this.sun.shadow.radius = 2.2;
    this.group.name = "cleanWorldRig";
    this.fill.castShadow = false;
    this.group.add(this.sun, this.sun.target, this.hemi, this.fill, this.fill.target);
  }
  update(cam: THREE.Camera, p: ScenePalette, focus: THREE.Vector3, o: RigUpdate = {}) {
    const d = o.dir ? this.dir.copy(o.dir).normalize() : sunDirOf(o.dirCam ?? cam, p, this.dir);
    this.sun.color.set(p.sun.color); this.sun.intensity = p.sun.intensity * (o.gain ?? 1);
    this.hemi.color.set(p.hemi.sky); this.hemi.groundColor.set(p.hemi.ground); this.hemi.intensity = p.hemi.intensity;
    // fill: from the camera, raised 25 deg, aimed at the focus
    const cp = (cam as THREE.PerspectiveCamera).position;
    this.fill.color.set(p.fill.color); this.fill.intensity = p.fill.intensity;
    this.fill.position.copy(cp).sub(focus).setY(0).normalize().multiplyScalar(Math.cos(0.44)).add(new THREE.Vector3(0, Math.sin(0.44), 0)).multiplyScalar(20).add(focus);
    this.fill.target.position.copy(focus); this.fill.target.updateMatrixWorld(); this.fill.updateMatrixWorld();
    const radius = o.radius ?? 7;
    fitShadow(this.sun, { center: focus, radius, dir: d, depth: o.depth ?? radius * 3, normalTexels: 1.2, depthTexels: 0.8 });
    if (this.kind === "pcf") this.sun.shadow.radius = o.softness ?? 2.2;
    else this.sun.shadow.radius = (o.softness ?? 6);
    this.sun.updateMatrixWorld();
    setShadowFloor(p.shadow.floor, p.shadow.floorK);
    return d;
  }
}

/** ThreeCanvas `shadows` prop for the CLEAN look (PCF: per-light radius works; VSM: blurred) */
export const cleanCanvasShadows = (k: ShadowKind = "pcf") => (k === "vsm" ? "variance" : "percentage") as "variance" | "percentage";
