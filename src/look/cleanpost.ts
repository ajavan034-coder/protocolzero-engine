// CLEAN look post effects (postprocessing 6 Effects). Chain (CleanFX in cleanfx.tsx):
//   [short's own passes] -> N8AO (subtle AO, contact darkening) -> Atmos (palette fog + height haze + sun scatter,
//   exposure) -> [LensBlur, opt-in, faces kept sharp by band] -> Bloom (HDR threshold: practicals only) ->
//   ToneMapping (AgX / ACES / Neutral) -> CleanFinish (saturation, gentle contrast, warmth, faint vignette).
// No film grain, no chromatic aberration, no hatching, no god rays: the clean reference has none.
import { Effect, EffectAttribute, BlendFunction } from "postprocessing";
import * as THREE from "three";
import { Uniform, Vector3 } from "three";
import type { ScenePalette } from "./palettes";

const lin = (hex: string, k = 1) => { const c = new THREE.Color(hex); return new Vector3(c.r * k, c.g * k, c.b * k); };
const srgb = (hex: string) => { const c = new THREE.Color(hex).convertLinearToSRGB(); return new Vector3(c.r, c.g, c.b); };

// ---------------- atmosphere: exp^2 distance fog + analytic exponential height haze + sun forward scatter
const atmosFrag = /* glsl */ `
uniform vec3 atCol; uniform vec3 atSun; uniform vec3 atSunDir; uniform vec3 atCamPos;
uniform mat4 atInvProj; uniform mat4 atCamWorld;
uniform float atDensity; uniform float atHeight; uniform float atBase; uniform float atFalloff; uniform float atMax;
uniform float atExposure; uniform float atOn;
void mainImage(const in vec4 inputColor, const in vec2 uv, const in float depth, out vec4 outputColor) {
  vec3 c = inputColor.rgb;
  if (atOn > 0.5 && depth < 0.999999) {
    vec4 ndc = vec4(uv * 2.0 - 1.0, depth * 2.0 - 1.0, 1.0);
    vec4 vp = atInvProj * ndc; vp /= vp.w;
    vec3 wp = (atCamWorld * vec4(vp.xyz, 1.0)).xyz;
    vec3 rd = wp - atCamPos; float d = length(rd); vec3 dir = rd / max(d, 1e-4);
    float fd = 1.0 - exp(-(d * atDensity) * (d * atDensity));
    float b = max(atFalloff, 1e-3), y0 = atCamPos.y - atBase, dy = rd.y;
    float fh = abs(b * dy) > 1e-3 ? (1.0 - exp(-b * dy)) / (b * dy) : 1.0;
    float hf = atHeight * exp(-b * y0) * fh * d;
    float f = 1.0 - (1.0 - fd) * exp(-max(hf, 0.0));
    f = min(f, atMax);
    float s = pow(max(dot(dir, atSunDir), 0.0), 5.0);
    c = mix(c, atCol + atSun * s, f);
  }
  outputColor = vec4(c * atExposure, inputColor.a);
}`;
export class AtmosEffect extends Effect {
  constructor() {
    super("CleanAtmosEffect", atmosFrag, {
      blendFunction: BlendFunction.NORMAL, attributes: EffectAttribute.DEPTH,
      uniforms: new Map<string, Uniform>([
        ["atCol", new Uniform(new Vector3(0.7, 0.8, 0.9))], ["atSun", new Uniform(new Vector3())], ["atSunDir", new Uniform(new Vector3(0, 1, 0))],
        ["atCamPos", new Uniform(new Vector3())], ["atInvProj", new Uniform(new THREE.Matrix4())], ["atCamWorld", new Uniform(new THREE.Matrix4())],
        ["atDensity", new Uniform(0.015)], ["atHeight", new Uniform(0.05)], ["atBase", new Uniform(0)], ["atFalloff", new Uniform(0.3)],
        ["atMax", new Uniform(0.7)], ["atExposure", new Uniform(1)], ["atOn", new Uniform(1)],
      ]),
    });
  }
  u(n: string) { return this.uniforms.get(n)!; }
  /** per frame: camera matrices + palette */
  set(cam: THREE.PerspectiveCamera, p: ScenePalette, sunDir: THREE.Vector3, on = true, exposureMul = 1) {
    cam.updateMatrixWorld(); cam.updateProjectionMatrix();
    (this.u("atInvProj").value as THREE.Matrix4).copy(cam.projectionMatrixInverse);
    (this.u("atCamWorld").value as THREE.Matrix4).copy(cam.matrixWorld);
    (this.u("atCamPos").value as Vector3).setFromMatrixPosition(cam.matrixWorld);
    (this.u("atSunDir").value as Vector3).copy(sunDir).normalize();
    this.u("atCol").value = lin(p.fog.color);
    this.u("atSun").value = lin(p.sun.color, p.fog.sunScatter);
    this.u("atDensity").value = p.fog.density; this.u("atHeight").value = p.fog.height; this.u("atBase").value = p.fog.base;
    this.u("atFalloff").value = p.fog.falloff; this.u("atMax").value = p.fog.max;
    this.u("atExposure").value = p.exposure * exposureMul; this.u("atOn").value = on ? 1 : 0;
  }
}

// ---------------- finish (after tone mapping, display-referred): saturation, gentle contrast, warmth, vignette
const finishFrag = /* glsl */ `
uniform float cfSat; uniform float cfContrast; uniform float cfWarm; uniform float cfVig; uniform vec3 cfLift; uniform float cfLiftK;
vec3 cfEnc(vec3 c) { c = clamp(c, 0.0, 1.0); return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c)); }
vec3 cfDec(vec3 c) { return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(vec3(0.04045), c)); }
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec3 c = cfEnc(inputColor.rgb);
  const vec3 W = vec3(0.2126, 0.7152, 0.0722);
  vec3 sc = c * c * (3.0 - 2.0 * c);
  c = mix(c, sc, cfContrast);
  float y = dot(c, W);
  c = vec3(y) + cfSat * (c - vec3(y));
  c += vec3(cfWarm, cfWarm * 0.35, -cfWarm) * (0.35 + 0.65 * y);
  c += cfLift * cfLiftK * (1.0 - smoothstep(0.0, 0.3, y));
  vec2 p = uv * 2.0 - 1.0; float r = length(p * vec2(1.0, 0.75)) * 0.75;
  c *= 1.0 - cfVig * smoothstep(0.45, 1.1, r);
  outputColor = vec4(cfDec(clamp(c, 0.0, 1.0)), inputColor.a);
}`;
export class CleanFinishEffect extends Effect {
  constructor() {
    super("CleanFinishEffect", finishFrag, {
      blendFunction: BlendFunction.NORMAL,
      uniforms: new Map<string, Uniform>([
        ["cfSat", new Uniform(1.1)], ["cfContrast", new Uniform(0.12)], ["cfWarm", new Uniform(0)], ["cfVig", new Uniform(0.15)],
        ["cfLift", new Uniform(new Vector3())], ["cfLiftK", new Uniform(0)],
      ]),
    });
  }
  u(n: string) { return this.uniforms.get(n)!; }
  set(p: ScenePalette, on = true) {
    const g = p.grade;
    this.u("cfSat").value = on ? g.sat : 1; this.u("cfContrast").value = on ? g.contrast : 0; this.u("cfWarm").value = on ? g.warmth : 0;
    this.u("cfVig").value = on ? g.vignette : 0; this.u("cfLift").value = srgb(g.lift); this.u("cfLiftK").value = on ? g.liftK : 0;
  }
}
