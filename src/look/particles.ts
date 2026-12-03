// CLEAN look: deterministic particle systems (Hark, 2026-12-03). Every position is a pure function of (seed, t):
// no Math.random at render time, no simulation state, so any frame renders the same in any order (Remotion-safe).
//   new ParticleField({ kind: "snow", center, box, count })   GPU instanced camera-facing quads:
//       snow       falling flakes in a wrapping box (wind + sway), soft round, NOT HDR (never blooms)
//       rain       fast streaks stretched along their velocity
//       dust       kicked-up dirt puffs from an origin (burst at t0 or a looping trail; originAt(t) follows a wheel/foot)
//       embers     rising, flickering HDR sparks from an origin (bloom)
//       fireflies  wandering, blinking HDR points in a box (bloom)
//       motes      tiny floating dust in sun shafts (dim)
//   new DebrisBurst({ origin, t0, count })                    CPU InstancedMesh pebbles / falling rocks: ballistic arcs,
//       up to 3 damped bounces on groundY, then rest; lit PBR rock (casts shadows).
//   Both: add `.object` to the scene, call `.update(t)` every frame (t in seconds).
import * as THREE from "three";
import { worldMat } from "./pbr";

type V3 = [number, number, number];
export type ParticleKind = "snow" | "rain" | "dust" | "embers" | "fireflies" | "motes";
export type FieldOpts = {
  kind: ParticleKind;
  count?: number; seed?: number;
  /** volume centre + FULL size (snow / rain / fireflies / motes) */
  center?: V3; box?: V3;
  /** emitter (dust / embers): fixed origin, or originAt(t) = where the emitter was when the particle was born */
  origin?: V3; originAt?: (t: number) => V3;
  /** burst: particles born over [t0, t0 + dur]; loop: continuous (default true for embers, false for dust) */
  t0?: number; dur?: number; loop?: boolean;
  /** particle life (s), size (m), speed (m/s), spread (dust / ember radius, m) */
  life?: number; size?: number; speed?: number; spread?: number;
  /** linear colour multiplier (HDR > 1.5 blooms); default per kind */
  color?: string; intensity?: number; alpha?: number;
  wind?: V3;
  /** fade particles out between these view distances (m) so nothing huge sits in the lens; default snow/rain 1.2-2.4, others 0.35-0.9 */
  nearFade?: [number, number];
};

const DEF: Record<ParticleKind, Required<Pick<FieldOpts, "count" | "life" | "size" | "speed" | "spread" | "color" | "intensity" | "alpha">> & { add: boolean }> = {
  snow: { count: 1400, life: 1, size: 0.022, speed: 0.75, spread: 0, color: "#ffffff", intensity: 0.95, alpha: 0.95, add: false },
  rain: { count: 1600, life: 1, size: 0.012, speed: 9, spread: 0, color: "#c8d4e8", intensity: 0.8, alpha: 0.45, add: false },
  dust: { count: 160, life: 1.6, size: 0.35, speed: 1.6, spread: 0.25, color: "#b89a74", intensity: 1, alpha: 0.35, add: false },
  embers: { count: 90, life: 2.2, size: 0.025, speed: 0.9, spread: 0.25, color: "#ff8a30", intensity: 6, alpha: 1, add: true },
  fireflies: { count: 60, life: 1, size: 0.035, speed: 0.3, spread: 0, color: "#d8ff70", intensity: 5, alpha: 1, add: true },
  motes: { count: 260, life: 1, size: 0.008, speed: 0.08, spread: 0, color: "#fff4dc", intensity: 1.2, alpha: 0.6, add: true },
};
const KIND_ID: Record<ParticleKind, number> = { snow: 0, rain: 1, dust: 2, embers: 3, fireflies: 4, motes: 5 };

const rngOf = (seed: number) => { let s = (seed >>> 0) % 2147483647 || 1; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; };

const VERT = /* glsl */ `
attribute vec4 aSeed; attribute vec3 aOrigin;
uniform float uTime; uniform vec3 uCenter; uniform vec3 uBox; uniform vec3 uWind; uniform float uSize; uniform float uSpeed;
uniform float uLife; uniform float uT0; uniform float uDur; uniform float uLoop; uniform float uSpread;
varying vec2 vUv; varying float vA;
vec3 wrapBox(vec3 p) { return uCenter + mod(p - uCenter + 0.5 * uBox, uBox) - 0.5 * uBox; }
void main() {
  vUv = position.xy + 0.5;
  vec4 s = aSeed; float t = uTime;
  vec3 p; vec3 vel = vec3(0.0, -1.0, 0.0); float size = uSize; float a = 1.0;
#if KIND == 0
  p = uCenter + (s.xyz - 0.5) * uBox;
  float sp = uSpeed * (0.7 + 0.6 * s.w);
  p += vec3(uWind.x, -sp, uWind.z) * t;
  p.x += sin(t * (0.9 + s.w) + s.x * 40.0) * 0.18; p.z += cos(t * (0.8 + s.y) + s.z * 40.0) * 0.18;
  p = wrapBox(p); size *= 0.55 + 0.9 * s.w;
#elif KIND == 1
  p = uCenter + (s.xyz - 0.5) * uBox;
  float sp = uSpeed * (0.85 + 0.3 * s.w);
  vel = normalize(vec3(uWind.x, -sp, uWind.z)) ;
  p += vec3(uWind.x, -sp, uWind.z) * t;
  p = wrapBox(p);
#elif KIND == 2 || KIND == 3
  float ph = s.x * (uLoop > 0.5 ? uLife : uDur);
  float born = uLoop > 0.5 ? uT0 + ph + floor((t - uT0 - ph) / uLife) * uLife : uT0 + ph;
  float life = uLife * (0.6 + 0.8 * s.y);
  float age = t - born;
  if (age < 0.0 || age > life || t < uT0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vA = 0.0; return; }
  float u = age / life, an = s.z * 6.2831853;
  #if KIND == 2
    vec3 dir = normalize(vec3(cos(an), 0.35 + 0.65 * s.w, sin(an)));
    float dist = uSpeed * life * (1.0 - pow(1.0 - u, 2.2)) * (0.5 + 0.5 * s.w);
    p = aOrigin + dir * dist + vec3(cos(an), 0.0, sin(an)) * uSpread * s.y + uWind * age;
    p.y += 0.15 * u;
    size *= 0.4 + 1.6 * sqrt(u);
    a = pow(1.0 - u, 1.4) * smoothstep(0.0, 0.08, age);
  #else
    p = aOrigin + vec3(cos(an), 0.0, sin(an)) * uSpread * sqrt(s.w) + vec3(0.0, uSpeed * age, 0.0) + uWind * age;
    p.x += sin(age * 5.0 + s.x * 30.0) * 0.08 * u; p.z += cos(age * 4.3 + s.y * 30.0) * 0.08 * u;
    size *= 1.0 - 0.6 * u;
    a = (1.0 - u) * (0.6 + 0.4 * sin(age * 23.0 + s.w * 50.0));
  #endif
#elif KIND == 4 || KIND == 5
  p = uCenter + (s.xyz - 0.5) * uBox;
  float k = KIND == 4 ? 0.5 : 0.25;
  p += vec3(sin(t * uSpeed * (1.0 + s.w) + s.x * 40.0), 0.5 * sin(t * uSpeed * 0.8 + s.y * 40.0), cos(t * uSpeed * (1.1 + s.z) + s.z * 40.0)) * k;
  #if KIND == 4
    a = pow(0.5 + 0.5 * sin(t * (1.2 + 2.0 * s.w) + s.x * 60.0), 3.0);
  #else
    a = 0.4 + 0.6 * s.w;
  #endif
  size *= 0.6 + 0.8 * s.w;
#endif
  vec4 mv = viewMatrix * vec4(p, 1.0);
  vec2 c = position.xy;
#if KIND == 1
  vec3 vv = (viewMatrix * vec4(vel, 0.0)).xyz;
  vec2 ax = length(vv.xy) > 1e-4 ? normalize(vv.xy) : vec2(0.0, 1.0);
  vec2 px = vec2(-ax.y, ax.x);
  mv.xy += px * c.x * size + ax * c.y * size * 28.0;
#else
  mv.xy += c * size;
#endif
  float vz = -mv.z;
  a *= smoothstep(NEAR0, NEAR1, vz);   // no giant flakes in the lens
  vA = a;
  gl_Position = projectionMatrix * mv;
}`;
const FRAG = /* glsl */ `
uniform vec3 uColor; uniform float uAlpha;
varying vec2 vUv; varying float vA;
void main() {
  float r = length(vUv - 0.5) * 2.0;
#if KIND == 1
  float m = (1.0 - smoothstep(0.4, 1.0, abs(vUv.x - 0.5) * 2.0)) * (1.0 - smoothstep(0.6, 1.0, abs(vUv.y - 0.5) * 2.0));
#elif KIND == 2
  float m = (1.0 - smoothstep(0.0, 1.0, r)); m *= m;
#elif KIND == 0
  float m = 1.0 - smoothstep(0.55, 1.0, r);
#else
  float m = 1.0 - smoothstep(0.0, 1.0, r); m = m * m * (0.6 + 0.4 * (1.0 - smoothstep(0.0, 0.35, r)));
#endif
  float al = m * vA * uAlpha;
  if (al < 0.003) discard;
  gl_FragColor = vec4(uColor, al);
}`;

export class ParticleField {
  readonly mesh: THREE.Mesh;
  readonly object: THREE.Object3D;
  readonly mat: THREE.ShaderMaterial;
  private born?: Float32Array; private seeds: Float32Array; private origin: THREE.InstancedBufferAttribute;
  constructor(readonly o: FieldOpts) {
    const d = DEF[o.kind], n = o.count ?? d.count, r = rngOf(o.seed ?? 1234 + KIND_ID[o.kind] * 77);
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    this.seeds = new Float32Array(n * 4); for (let i = 0; i < this.seeds.length; i++) this.seeds[i] = r();
    g.setAttribute("aSeed", new THREE.InstancedBufferAttribute(this.seeds, 4));
    const org = new Float32Array(n * 3), base = o.origin ?? o.center ?? [0, 0, 0];
    for (let i = 0; i < n; i++) org.set(base, i * 3);
    this.origin = new THREE.InstancedBufferAttribute(org, 3); g.setAttribute("aOrigin", this.origin);
    g.instanceCount = n;
    const col = new THREE.Color(o.color ?? d.color).multiplyScalar(o.intensity ?? d.intensity);
    const loop = o.loop ?? o.kind === "embers";
    this.mat = new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG, defines: { KIND: KIND_ID[o.kind], NEAR0: (o.nearFade?.[0] ?? (o.kind === "snow" || o.kind === "rain" ? 1.2 : 0.35)).toFixed(3), NEAR1: (o.nearFade?.[1] ?? (o.kind === "snow" || o.kind === "rain" ? 2.4 : 0.9)).toFixed(3) },
      transparent: true, depthWrite: false, depthTest: true, blending: d.add ? THREE.AdditiveBlending : THREE.NormalBlending, fog: false, toneMapped: false,
      uniforms: {
        uTime: { value: 0 }, uCenter: { value: new THREE.Vector3(...(o.center ?? [0, 2, 0])) }, uBox: { value: new THREE.Vector3(...(o.box ?? [12, 6, 12])) },
        uWind: { value: new THREE.Vector3(...(o.wind ?? [0.25, 0, 0.1])) }, uSize: { value: o.size ?? d.size }, uSpeed: { value: o.speed ?? d.speed },
        uLife: { value: o.life ?? d.life }, uT0: { value: o.t0 ?? 0 }, uDur: { value: o.dur ?? 0.4 }, uLoop: { value: loop ? 1 : 0 }, uSpread: { value: o.spread ?? d.spread },
        uColor: { value: new THREE.Vector3(col.r, col.g, col.b) }, uAlpha: { value: o.alpha ?? d.alpha },
      },
    });
    this.mesh = new THREE.Mesh(g, this.mat);
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 10; this.mesh.castShadow = false; this.mesh.receiveShadow = false;
    this.mesh.name = "particles_" + o.kind; this.mesh.userData.keepMaterial = true;
    this.object = this.mesh;
    if (o.originAt) this.born = new Float32Array(n);
  }
  /** t = seconds (frame / fps). Pure in t. */
  update(t: number) {
    this.mat.uniforms.uTime.value = t;
    const o = this.o;
    if (o.originAt && (o.kind === "dust" || o.kind === "embers")) {
      const u = this.mat.uniforms, life = u.uLife.value as number, dur = u.uDur.value as number, t0 = u.uT0.value as number, loop = (u.uLoop.value as number) > 0.5;
      const n = this.seeds.length / 4, arr = this.origin.array as Float32Array;
      for (let i = 0; i < n; i++) {
        const ph = this.seeds[i * 4] * (loop ? life : dur);
        const born = loop ? t0 + ph + Math.floor((t - t0 - ph) / life) * life : t0 + ph;
        const p = o.originAt(born); arr[i * 3] = p[0]; arr[i * 3 + 1] = p[1]; arr[i * 3 + 2] = p[2];
      }
      this.origin.needsUpdate = true;
    }
  }
}

// ---------------- debris / pebbles (CPU, instanced, lit) ----------------
export type DebrisOpts = {
  origin: V3; t0: number; count?: number; seed?: number;
  /** "burst" = kicked up from the origin (wheels, impacts); "fall" = rocks dropping from the origin height over dur */
  mode?: "burst" | "fall"; dur?: number;
  speed?: number; up?: number; spread?: number; dir?: V3;
  size?: number; color?: string; groundY?: number; bounce?: number; castShadow?: boolean;
};
type Piece = { t0: number; p: THREE.Vector3; v: THREE.Vector3; w: THREE.Vector3; s: THREE.Vector3 };
const G = 9.81;
export class DebrisBurst {
  readonly mesh: THREE.InstancedMesh;
  readonly object: THREE.Object3D;
  private pcs: Piece[] = [];
  private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private e = new THREE.Euler(); private pos = new THREE.Vector3();
  constructor(readonly o: DebrisOpts) {
    const n = o.count ?? 24, r = rngOf(o.seed ?? 4711), mode = o.mode ?? "burst";
    const geo = new THREE.IcosahedronGeometry(1, 0);
    this.mesh = new THREE.InstancedMesh(geo, worldMat("rock", o.color ?? "#8a7a68"), n);
    this.mesh.castShadow = o.castShadow ?? true; this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; this.mesh.name = "debris";
    this.object = this.mesh;
    const dir = new THREE.Vector3(...(o.dir ?? [0, 0, 1])).setY(0); if (dir.lengthSq() < 1e-6) dir.set(0, 0, 1); dir.normalize();
    const side = new THREE.Vector3(-dir.z, 0, dir.x);
    for (let i = 0; i < n; i++) {
      const sz = (o.size ?? 0.06) * (0.4 + 1.2 * r() * r());
      const sp = (o.speed ?? 2.5) * (0.4 + 0.8 * r()), spr = (o.spread ?? 0.7) * (r() * 2 - 1);
      const v = mode === "fall"
        ? new THREE.Vector3((r() - 0.5) * 0.6, -r() * 0.5, (r() - 0.5) * 0.6).addScaledVector(dir, 0.6 * sp)
        : dir.clone().multiplyScalar(sp).addScaledVector(side, spr * sp).setY((o.up ?? 3) * (0.5 + 0.6 * r()));
      this.pcs.push({
        t0: o.t0 + (mode === "fall" ? r() * (o.dur ?? 1.5) : r() * (o.dur ?? 0.12)),
        p: new THREE.Vector3(...o.origin).add(new THREE.Vector3((r() - 0.5) * 0.3, mode === "fall" ? r() * 0.6 : 0.02, (r() - 0.5) * 0.3)),
        v, w: new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(14), s: new THREE.Vector3(sz * (0.8 + 0.4 * r()), sz * (0.55 + 0.3 * r()), sz * (0.8 + 0.4 * r())),
      });
    }
    this.update(-1e6);
  }
  update(t: number) {
    const gy = this.o.groundY ?? 0, bounce = this.o.bounce ?? 0.35;
    this.pcs.forEach((pc, i) => {
      let age = t - pc.t0;
      if (age < 0) { this.m.makeScale(0, 0, 0); this.mesh.setMatrixAt(i, this.m); return; }
      // piecewise ballistic with up to 3 bounces, then sliding to rest
      const p = this.pos.copy(pc.p); const v = pc.v.clone(); let spin = 0;
      const rest = pc.s.y;
      for (let b = 0; b < 4; b++) {
        const y0 = p.y - (gy + rest), disc = v.y * v.y + 2 * G * Math.max(0, y0), tHit = (v.y + Math.sqrt(disc)) / G;
        if (age < tHit || b === 3) {
          const tt = b === 3 ? Math.min(age, 0) : age;
          p.addScaledVector(v, tt); p.y -= 0.5 * G * tt * tt; spin += tt;
          if (b === 3) p.y = gy + rest;
          age = -1; break;
        }
        p.addScaledVector(v, tHit); p.y = gy + rest; spin += tHit; age -= tHit;
        v.y = -(v.y - G * tHit) * bounce; v.x *= 0.55; v.z *= 0.55;
        if (Math.abs(v.y) < 0.4) { // settle: slide a little then stop
          const slide = Math.min(age, 0.25); p.x += v.x * slide * 0.5; p.z += v.z * slide * 0.5; spin += slide * 0.5; p.y = gy + rest; age = -1; break;
        }
      }
      if (p.y < gy + rest) p.y = gy + rest;
      this.e.set(pc.w.x * spin, pc.w.y * spin, pc.w.z * spin); this.q.setFromEuler(this.e);
      this.m.compose(p, this.q, pc.s); this.mesh.setMatrixAt(i, this.m);
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
