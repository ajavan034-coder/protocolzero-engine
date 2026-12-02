// Cinematic look post effects (postprocessing 6 Effects): haze + key glow, god rays, finish (CA, teal/amber split tone,
// contrast, saturation, hand-drawn hatching + paper grain, vignette, film grain). Order in the composer:
//   [short's own ink pass] -> Haze -> LensBlur pre/main -> GodRays -> Bloom -> ToneMapping(NEUTRAL) -> Finish
// All pixel sizes are given at 1080x1920 and scaled by output height / 1920.
import { Effect, EffectAttribute, BlendFunction } from "postprocessing";
import * as THREE from "three";
import { Uniform, Vector2, Vector3 } from "three";
import type { LookPreset } from "./preset";

const lin = (hex: string, k = 1) => { const c = new THREE.Color(hex); return new Vector3(c.r * k, c.g * k, c.b * k); };
const srgb = (hex: string) => { const c = new THREE.Color(hex).convertLinearToSRGB(); return new Vector3(c.r, c.g, c.b); };

// ---------------- haze: depth fog toward the teal fill + warm forward-scatter glow around the key's screen position
const hazeFrag = /* glsl */ `
uniform vec3 hzCol; uniform vec3 hzGlowCol; uniform vec2 hzLight; uniform float hzOn;
uniform float hzDensity; uniform float hzMax; uniform float hzAmt; uniform float hzGlow; uniform float hzGlowR;
void mainImage(const in vec4 inputColor, const in vec2 uv, const in float depth, out vec4 outputColor) {
  float d = min(-getViewZ(depth), 2000.0);
  float h = (1.0 - exp(-d * hzDensity)) * hzMax * hzAmt;
  vec2 q = (uv - hzLight) * vec2(resolution.x / resolution.y, 1.0);
  float g = exp(-dot(q, q) / (hzGlowR * hzGlowR)) * hzGlow * hzOn * hzAmt;
  vec3 c = mix(inputColor.rgb, hzCol, h);
  c += hzGlowCol * g * (0.25 + 1.5 * h);
  outputColor = vec4(c, inputColor.a);
}`;
export class HazeEffect extends Effect {
  constructor() {
    super("HazeEffect", hazeFrag, {
      blendFunction: BlendFunction.NORMAL, attributes: EffectAttribute.DEPTH,
      uniforms: new Map<string, Uniform>([
        ["hzCol", new Uniform(new Vector3())], ["hzGlowCol", new Uniform(new Vector3())], ["hzLight", new Uniform(new Vector2(0.5, 0.7))],
        ["hzOn", new Uniform(1)], ["hzDensity", new Uniform(0.02)], ["hzMax", new Uniform(0.35)], ["hzAmt", new Uniform(1)],
        ["hzGlow", new Uniform(0.4)], ["hzGlowR", new Uniform(0.5)],
      ]),
    });
  }
  u(n: string) { return this.uniforms.get(n)!; }
}

// ---------------- god rays: screen-space radial gather of bright pixels toward the key's screen position
const raysFrag = /* glsl */ `
uniform vec2 grLight; uniform float grAmt; uniform float grLen; uniform float grThr; uniform vec3 grCol; uniform float grOn;
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  if (grOn * grAmt < 0.001) { outputColor = inputColor; return; }
  vec2 dir = (grLight - uv) * grLen / float(GR_TAPS);
  vec2 p = uv; vec3 acc = vec3(0.0); float w = 1.0, ws = 0.0;
  for (int i = 0; i < GR_TAPS; i++) {
    p += dir;
    vec3 c = texture2D(inputBuffer, clamp(p, 0.001, 0.999)).rgb;
    float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
    acc += c * smoothstep(grThr, grThr + 0.6, l) * w; ws += w; w *= 0.955;
  }
  outputColor = vec4(inputColor.rgb + acc / ws * grAmt * grOn * grCol, inputColor.a);
}`;
export class GodRaysEffect extends Effect {
  constructor(taps = 28) {
    super("GodRaysEffect", raysFrag, {
      blendFunction: BlendFunction.NORMAL, attributes: EffectAttribute.CONVOLUTION,
      defines: new Map([["GR_TAPS", String(taps)]]),
      uniforms: new Map<string, Uniform>([
        ["grLight", new Uniform(new Vector2(0.5, 0.7))], ["grAmt", new Uniform(0.4)], ["grLen", new Uniform(0.5)],
        ["grThr", new Uniform(0.6)], ["grCol", new Uniform(new Vector3(1, 0.8, 0.6))], ["grOn", new Uniform(1)],
      ]),
    });
  }
  u(n: string) { return this.uniforms.get(n)!; }
}

// ---------------- finish (after tone mapping, display-referred)
const finishFrag = /* glsl */ `
uniform float fnCA; uniform float fnAmt; uniform vec3 fnTS; uniform vec3 fnTH; uniform float fnSplit; uniform float fnSat;
uniform float fnContrast; uniform float fnLift; uniform float fnHatch; uniform float fnPeriod; uniform float fnPaper;
uniform vec2 fnVig; uniform float fnGrain; uniform float fnCell; uniform float fnSeed;
vec3 fnEnc(vec3 c) { c = clamp(c, 0.0, 1.0); return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c)); }
vec3 fnDec(vec3 c) { return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(vec3(0.04045), c)); }
float fnH(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float fnN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(fnH(i), fnH(i + vec2(1, 0)), f.x), mix(fnH(i + vec2(0, 1)), fnH(i + vec2(1, 1)), f.x), f.y); }
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  float s = resolution.y / 1920.0;
  vec2 px = uv * resolution / s;                       // px at 1080x1920
  // chromatic aberration (radial, grows toward the corners)
  vec2 cd = (uv - 0.5); float r2 = dot(cd * vec2(0.5625, 1.0), cd * vec2(0.5625, 1.0)) * 4.0;
  vec2 off = cd * fnCA * s * texelSize * 2.0 * r2;
  vec3 lc = vec3(texture2D(inputBuffer, uv + off).r, inputColor.g, texture2D(inputBuffer, uv - off).b);
  vec3 src = fnEnc(inputColor.rgb);
  vec3 c = fnEnc(lc);
  const vec3 W = vec3(0.2126, 0.7152, 0.0722);
  // contrast S-curve around 0.45 + black lift toward the shadow tint
  vec3 sc = c * c * (3.0 - 2.0 * c);
  c = mix(c, sc, fnContrast);
  float y = dot(c, W);
  c = vec3(y) + fnSat * (c - vec3(y));
  // split tone: zero-luma chroma offsets toward teal (shadows) and amber (highlights)
  float wS = 1.0 - smoothstep(0.0, 0.55, y), wH = smoothstep(0.42, 1.0, y);
  c += fnSplit * (wS * (fnTS - vec3(dot(fnTS, W))) * 0.55 + wH * (fnTH - vec3(dot(fnTH, W))) * 0.45);
  c += fnLift * fnTS * (1.0 - smoothstep(0.0, 0.25, y));
  // hand-drawn hatching in the mid-darks (diagonal, wobbly, cross-hatched in the deep darks) + paper grain
  float wob = fnN(px * 0.035) * 1.6 + fnN(px * 0.11) * 0.5;
  float l1 = abs(fract((px.x + px.y * 0.82) / fnPeriod + wob) - 0.5) * 2.0;
  float l2 = abs(fract((px.x - px.y * 0.9) / (fnPeriod * 1.3) + wob * 0.8) - 0.5) * 2.0;
  float brk = smoothstep(0.25, 0.6, fnN(px * vec2(0.02, 0.06) + 7.0));       // broken strokes
  float st1 = (1.0 - smoothstep(0.18, 0.5, l1)) * brk;
  float st2 = (1.0 - smoothstep(0.18, 0.5, l2)) * brk;
  float yd = dot(c, W);
  float mid = smoothstep(0.06, 0.25, yd) * (1.0 - smoothstep(0.32, 0.62, yd));  // not in ink, not in lights
  float deep = smoothstep(0.04, 0.12, yd) * (1.0 - smoothstep(0.12, 0.3, yd));
  c *= 1.0 - fnHatch * (st1 * mid + 0.8 * st2 * deep);
  float pap = fnN(px * 0.06) * 0.6 + fnN(px * 0.21) * 0.3 + fnN(px * 0.9) * 0.1;
  c *= 1.0 + fnPaper * (pap - 0.5) * 2.0;
  // vignette
  vec2 p = uv * 2.0 - 1.0; float r = length(p) * 0.70710678;
  c *= 1.0 - fnVig.x * smoothstep(fnVig.y, 1.05, r);
  // film grain (moves per frame, deterministic per frame)
  vec2 gp = px / fnCell + vec2(fract(fnSeed * 0.1713) * 97.0, fract(fnSeed * 0.317) * 89.0); // small offsets: large ones (seed * 31.7) lost all float32 precision in fnH -> vertical stripes (fixed 2026-11-28)
  float g = fnN(gp) - 0.5;
  float lw = dot(c, W); c += g * fnGrain * 2.6 * (0.3 + 0.7 * clamp(4.0 * lw * (1.0 - lw), 0.0, 1.0));
  c = clamp(c, 0.0, 1.0);
  outputColor = vec4(fnDec(mix(src, c, fnAmt)), inputColor.a);
}`;
export class FinishEffect extends Effect {
  constructor() {
    super("FinishEffect", finishFrag, {
      blendFunction: BlendFunction.NORMAL, attributes: EffectAttribute.CONVOLUTION,
      uniforms: new Map<string, Uniform>([
        ["fnCA", new Uniform(2)], ["fnAmt", new Uniform(1)], ["fnTS", new Uniform(new Vector3())], ["fnTH", new Uniform(new Vector3())],
        ["fnSplit", new Uniform(0.5)], ["fnSat", new Uniform(1.1)], ["fnContrast", new Uniform(0.5)], ["fnLift", new Uniform(0.02)],
        ["fnHatch", new Uniform(0.1)], ["fnPeriod", new Uniform(7)], ["fnPaper", new Uniform(0.04)],
        ["fnVig", new Uniform(new Vector2(0.4, 0.32))], ["fnGrain", new Uniform(0.03)], ["fnCell", new Uniform(1.4)], ["fnSeed", new Uniform(0)],
      ]),
    });
  }
  u(n: string) { return this.uniforms.get(n)!; }
}

/** push a preset's static values into the effects (call when the preset changes; cheap) */
export function configurePost(L: LookPreset, fx: { haze: HazeEffect; rays: GodRaysEffect; finish: FinishEffect }) {
  const h = fx.haze, r = fx.rays, f = fx.finish;
  h.u("hzCol").value = lin(L.key.fill, 0.55);
  h.u("hzGlowCol").value = lin(L.key.color, 0.9);
  h.u("hzDensity").value = L.haze.density; h.u("hzMax").value = L.haze.max; h.u("hzAmt").value = L.haze.amount;
  h.u("hzGlow").value = L.haze.glow; h.u("hzGlowR").value = L.haze.glowRadius;
  r.u("grAmt").value = L.godRays.enabled ? L.godRays.amount : 0; r.u("grLen").value = L.godRays.length; r.u("grThr").value = L.godRays.threshold;
  r.u("grCol").value = lin(L.key.color, 1);
  f.u("fnCA").value = L.chroma.amount; f.u("fnAmt").value = L.grade.amount;
  f.u("fnTS").value = srgb(L.grade.shadowTint); f.u("fnTH").value = srgb(L.grade.highTint);
  f.u("fnSplit").value = L.grade.split; f.u("fnSat").value = L.grade.sat; f.u("fnContrast").value = L.key.contrast * 0.6; f.u("fnLift").value = L.grade.lift;
  f.u("fnHatch").value = L.toon.hatch ? L.hatch.amount : 0; f.u("fnPeriod").value = L.hatch.periodPx; f.u("fnPaper").value = L.hatch.paper;
  (f.u("fnVig").value as Vector2).set(L.vignette.amount, L.vignette.start);
  f.u("fnGrain").value = L.grain.amount; f.u("fnCell").value = L.grain.cellPx;
}

const tmp = new THREE.Vector3();
/** screen uv (0..1, y up) of a world direction toward the key light; `on` fades out when the key is behind the camera */
export function lightScreen(cam: THREE.Camera, worldDir: THREE.Vector3, out = new Vector2()): { uv: Vector2; on: number } {
  tmp.copy(cam.position).addScaledVector(worldDir, 1000).project(cam);
  const camFwd = new THREE.Vector3(); cam.getWorldDirection(camFwd);
  const facing = worldDir.dot(camFwd);
  out.set(tmp.x * 0.5 + 0.5, tmp.y * 0.5 + 0.5);
  if (facing <= 0) out.set(0.5 + (out.x - 0.5) * -1, 1.15); // behind camera: glow from above the frame, faint
  const offs = Math.max(0, Math.hypot(out.x - 0.5, out.y - 0.5) - 0.7);
  const on = (facing > 0 ? 1 : 0.35) * Math.max(0, 1 - offs * 1.2);
  return { uv: out, on };
}
