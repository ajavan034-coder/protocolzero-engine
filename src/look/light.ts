// Lighting preset: ONE warm motivated key per shot + teal-blue fill, high contrast.
//  keyDir(cam, key)       -> world direction TOWARD the key, from camera-relative az/el (same convention as lights.ts)
//  twoToneFromKey(key)    -> lit/shade/lift/charTint values for custom two-tone worlds (dragon shade.ts TONE/CHAR)
//  KeyRig                 -> plain three.js lights for normal (toon / standard) scenes: shadow-casting directional key,
//                            hemisphere teal fill, faint teal ambient
import * as THREE from "three";
import type { KeyLight } from "./preset";

type C3 = [number, number, number];
const linC = (hex: string): C3 => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };

export function keyDir(cam: THREE.Camera, key: Pick<KeyLight, "az" | "el">, out = new THREE.Vector3()) {
  const f = new THREE.Vector3(); cam.getWorldDirection(f); f.y = 0;
  if (f.lengthSq() < 1e-6) f.set(0, 0, -1); f.normalize();
  const az = THREE.MathUtils.degToRad(key.az), el = THREE.MathUtils.degToRad(key.el);
  // +az rotates toward screen right
  const r = new THREE.Vector3().crossVectors(f, new THREE.Vector3(0, 1, 0)).normalize();
  const h = f.clone().multiplyScalar(Math.cos(az)).addScaledVector(r, Math.sin(az));
  return out.copy(h.multiplyScalar(Math.cos(el))).add(new THREE.Vector3(0, Math.sin(el), 0)).normalize();
}

export function twoToneFromKey(k: KeyLight) {
  const kc = linC(k.color), fc = linC(k.fill);
  const kl = Math.max(1e-3, 0.2126 * kc[0] + 0.7152 * kc[1] + 0.0722 * kc[2]);
  const fl = Math.max(1e-3, 0.2126 * fc[0] + 0.7152 * fc[1] + 0.0722 * fc[2]);
  const lit: C3 = kc.map((v) => (0.4 + 0.6 * (v / kl)) * k.intensity * 0.92) as C3;   // warm but not monochrome orange
  const shadeK = k.fillK * (1 - 0.55 * k.contrast) * 1.6;
  const shade: C3 = fc.map((v) => (0.45 + 0.55 * (v / fl)) * shadeK * 0.55) as C3;
  const lift: C3 = fc.map((v) => (v / fl) * 0.035) as C3;
  // characters: lighter tint (faces must stay readable), teal far side
  const charTint: C3 = kc.map((v) => 0.55 + 0.45 * (v / Math.max(kc[0], kc[1], kc[2]))) as C3;
  const sideTint: C3 = fc.map((v) => 0.7 + 0.3 * (v / Math.max(fc[0], fc[1], fc[2]))) as C3;
  return { lit, shade, lift, charTint, sideTint, keyLinear: kc, fillLinear: fc };
}

/** standard three.js light rig (for shorts that use toonify / standard materials) */
export class KeyRig {
  readonly key = new THREE.DirectionalLight("#ffae5c", 3);
  readonly fill = new THREE.HemisphereLight("#3d7f9e", "#1a2a33", 0.6);
  readonly amb = new THREE.AmbientLight("#3d7f9e", 0.12);
  readonly group = new THREE.Group();
  constructor(shadowMap = 2048) {
    this.key.castShadow = true; this.key.shadow.mapSize.set(shadowMap, shadowMap); this.key.shadow.bias = -0.0004;
    this.group.add(this.key, this.key.target, this.fill, this.amb);
  }
  /** aim the key at `target` from the camera-relative az/el; `dist` = light distance (shadow camera depth) */
  update(cam: THREE.Camera, k: KeyLight, target: THREE.Vector3, dist = 40, radius = 12) {
    const d = keyDir(cam, k);
    this.key.color.set(k.color); this.key.intensity = 3 * k.intensity;
    this.key.position.copy(target).addScaledVector(d, dist); this.key.target.position.copy(target);
    const sc = this.key.shadow.camera; sc.left = -radius; sc.right = radius; sc.top = radius; sc.bottom = -radius; sc.near = 0.5; sc.far = dist * 2.5; sc.updateProjectionMatrix();
    this.fill.color.set(k.fill); this.fill.intensity = 1.6 * k.fillK * (1 - 0.5 * k.contrast);
    this.amb.color.set(k.fill); this.amb.intensity = 0.25 * k.fillK;
    return d;
  }
}
