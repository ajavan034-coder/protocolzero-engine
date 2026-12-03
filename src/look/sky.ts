// CLEAN look: gradient sky backdrop + image-based light made from the same sky (Hark, 2026-12-03).
//   GradientSky       a camera-following backdrop sphere (no depth write, depth stays 1 -> no AO / fog on it):
//                     zenith -> mid -> horizon band -> ground, sun disc + glow, soft painted cloud streaks, stars.
//                     Clean negative space by design: smooth gradients, no texture noise, nothing busy behind faces.
//   SkyEnv            PMREM environment from that gradient (PMREMGenerator.fromScene), cached per GL context and sky
//                     key. Sets scene.environment + environmentIntensity. Only PBR materials (MeshStandard/Physical)
//                     read it: chars3d toon characters ignore scene.environment, so their shading does not change.
// Deterministic: no time-dependent noise unless `drift` (clouds slide with t) is set.
import * as THREE from "three";
import type { ScenePalette } from "./palettes";
import { skyKey } from "./palettes";

const lin = (hex: string, k = 1) => { const c = new THREE.Color(hex); return new THREE.Vector3(c.r * k, c.g * k, c.b * k); };

const VERT = /* glsl */ `
varying vec3 vSkyDir;
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vSkyDir = wp.xyz - cameraPosition;
  gl_Position = projectionMatrix * viewMatrix * wp;
  gl_Position.z = gl_Position.w; // on the far plane
}`;
const FRAG = /* glsl */ `
uniform vec3 uTop; uniform vec3 uMid; uniform vec3 uHor; uniform vec3 uGround; uniform vec3 uSunCol; uniform vec3 uCloud;
uniform vec3 uSunDir; uniform float uBand; uniform float uMidAt; uniform float uDisc; uniform float uGlow;
uniform float uClouds; uniform float uStars; uniform float uGain; uniform float uTime; uniform float uEnv;
varying vec3 vSkyDir;
float h21(vec2 p) { p = fract(p * vec2(233.34, 851.73)); p += dot(p, p + 23.45); return fract(p.x * p.y); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++) { s += a * vn(p); p = p * 2.03 + 17.1; a *= 0.5; } return s; }
void main() {
  vec3 d = normalize(vSkyDir);
  float e = d.y;
  vec3 c;
  if (e < 0.0) c = mix(uHor, uGround, smoothstep(0.0, 0.06, -e));
  else {
    float hb = max(0.02, uBand * 0.6);
    float t1 = smoothstep(0.0, uMidAt, pow(e, 0.85) + hb * 0.15);
    vec3 low = mix(uHor, uMid, smoothstep(0.0, 1.0, t1));
    float t2 = smoothstep(uMidAt * 0.6, 1.0, e);
    c = mix(low, uTop, t2);
    // thin bright horizon band
    c = mix(c, uHor, (1.0 - smoothstep(0.0, hb, e)) * 0.6);
  }
  // sun
  float sd = max(dot(d, normalize(uSunDir)), 0.0);
  c += uSunCol * (pow(sd, 6.0) * 0.35 + pow(sd, 48.0) * 0.6) * uGlow;
  c += uSunCol * smoothstep(0.9993, 0.9997, sd) * uDisc * 3.0 * (1.0 - uEnv);
  if (uEnv < 0.5) {
    // soft cloud streaks (stretched horizontally, only above the horizon)
    if (uClouds > 0.001 && e > 0.0) {
      vec2 q = d.xz / (e + 0.12);
      q = vec2(q.x * 0.55, q.y * 1.6) + vec2(uTime * 0.01, 0.0);
      float n = fbm(q * 0.9);
      float m = smoothstep(0.52, 0.78, n) * smoothstep(0.0, 0.08, e) * (1.0 - smoothstep(0.35, 0.8, e));
      vec3 cc = mix(uCloud, uCloud * 0.82 + uSunCol * 0.08, smoothstep(0.6, 0.9, n));
      c = mix(c, cc, m * uClouds);
    }
    // stars (night): hashed cells on the sphere, round points, twinkle-free (no time)
    if (uStars > 0.001 && e > 0.05) {
      vec2 sp = vec2(atan(d.z, d.x) * 120.0, asin(clamp(e, -1.0, 1.0)) * 120.0);
      vec2 ci = floor(sp), cf = fract(sp) - 0.5;
      float r = h21(ci);
      if (r > 0.985) {
        vec2 o = vec2(h21(ci + 7.1), h21(ci + 3.3)) - 0.5;
        float dd = length(cf - o * 0.6);
        float b = (1.0 - smoothstep(0.03, 0.12, dd)) * (0.4 + 0.6 * fract(r * 91.7));
        c += vec3(0.9, 0.95, 1.0) * b * uStars * 1.4 * smoothstep(0.05, 0.3, e);
      }
    }
  }
  gl_FragColor = vec4(c * uGain, 1.0);
}`;

export function skyMaterial() {
  return new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, side: THREE.BackSide, depthWrite: false, depthTest: true, fog: false, toneMapped: false,
    uniforms: {
      uTop: { value: new THREE.Vector3() }, uMid: { value: new THREE.Vector3() }, uHor: { value: new THREE.Vector3() }, uGround: { value: new THREE.Vector3() },
      uSunCol: { value: new THREE.Vector3() }, uCloud: { value: new THREE.Vector3() }, uSunDir: { value: new THREE.Vector3(0, 0.5, -1) },
      uBand: { value: 0.2 }, uMidAt: { value: 0.5 }, uDisc: { value: 0 }, uGlow: { value: 0 }, uClouds: { value: 0 }, uStars: { value: 0 },
      uGain: { value: 1 }, uTime: { value: 0 }, uEnv: { value: 0 },
    },
  });
}
export function setSkyUniforms(m: THREE.ShaderMaterial, p: ScenePalette, sunDir: THREE.Vector3, t = 0) {
  const u = m.uniforms, s = p.sky;
  u.uTop.value.copy(lin(s.top)); u.uMid.value.copy(lin(s.mid)); u.uHor.value.copy(lin(s.horizon)); u.uGround.value.copy(lin(s.ground));
  u.uSunCol.value.copy(lin(p.sun.color)); u.uCloud.value.copy(lin(s.cloudColor)); u.uSunDir.value.copy(sunDir);
  u.uBand.value = s.band; u.uMidAt.value = s.midAt; u.uDisc.value = s.sunDisc; u.uGlow.value = s.sunGlow;
  u.uClouds.value = s.clouds; u.uStars.value = s.stars; u.uGain.value = s.gain; u.uTime.value = t;
}

/** backdrop sphere that follows the camera (call update every frame) */
export class GradientSky {
  readonly mat = skyMaterial();
  readonly mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), this.mat);
  constructor() {
    this.mesh.frustumCulled = false; this.mesh.renderOrder = -1000; this.mesh.name = "cleanSky";
    (this.mesh as unknown as { _sky: boolean })._sky = true;
    this.mesh.castShadow = false; this.mesh.receiveShadow = false;
  }
  update(cam: THREE.PerspectiveCamera, p: ScenePalette, sunDir: THREE.Vector3, t = 0, drift = false) {
    const r = Math.min(cam.far * 0.9, 5000);
    this.mesh.position.copy(cam.position); this.mesh.scale.setScalar(r); this.mesh.updateMatrixWorld();
    setSkyUniforms(this.mat, p, sunDir, drift ? t : 0);
  }
}

// ---------------- image-based light from the sky ----------------
type EnvEntry = { rt: THREE.WebGLRenderTarget; key: string };
const envCache = new WeakMap<THREE.WebGLRenderer, Map<string, EnvEntry>>();
/** environment map (PMREM) of the palette's sky without clouds / stars, with a soft sun glow; cached per context */
export function skyEnvTexture(gl: THREE.WebGLRenderer, p: ScenePalette, sunDir: THREE.Vector3): THREE.Texture {
  let m = envCache.get(gl); if (!m) { m = new Map(); envCache.set(gl, m); }
  const q = sunDir.clone().multiplyScalar(20).round().divideScalar(20); // quantised: one env per palette + rough sun dir
  const key = skyKey(p) + p.sun.color + q.toArray().join(",");
  const hit = m.get(key); if (hit) return hit.rt.texture;
  const sc = new THREE.Scene(), mat = skyMaterial();
  setSkyUniforms(mat, p, q.clone().normalize());
  mat.uniforms.uEnv.value = 1; mat.uniforms.uGlow.value = Math.max(0.6, p.sky.sunGlow) * 1.5;
  const sph = new THREE.Mesh(new THREE.SphereGeometry(10, 48, 24), mat); sc.add(sph);
  // the sky sphere's vertex shader reads cameraPosition: PMREM renders from the origin, so dir = world position
  const pm = new THREE.PMREMGenerator(gl);
  const prevT = gl.getRenderTarget(), prevAuto = gl.autoClear;
  const rt = pm.fromScene(sc, 0, 0.1, 100);
  gl.setRenderTarget(prevT); gl.autoClear = prevAuto;
  pm.dispose(); sph.geometry.dispose(); mat.dispose();
  if (m.size > 12) { const first = m.keys().next().value as string; m.get(first)?.rt.dispose(); m.delete(first); }
  m.set(key, { rt, key });
  return rt.texture;
}
/** scene.environment from the palette sky (PBR world only) */
export function applySkyEnv(gl: THREE.WebGLRenderer, scene: THREE.Scene, p: ScenePalette, sunDir: THREE.Vector3) {
  scene.environment = skyEnvTexture(gl, p, sunDir);
  scene.environmentIntensity = p.env.intensity;
  scene.background = null; scene.fog = null;
}
