// Shadow hygiene (Hark, 2026-12-02): no pure-black shadows, no acne.
//  SHADOW_FLOOR              global uniform: the minimum light any patched material gets, as an albedo multiplier
//                            (linear RGB, tinted by the look's fill). Shadowed / unlit faces read as albedo x floor,
//                            never black. Lit faces are untouched (the floor only fills what is below it).
//  withShadowFloor(mat)      patch a MeshToon / Lambert / Phong / Standard material (chains an existing onBeforeCompile).
//                            chars3d toonMat / limbMat and look toonify() apply it by default.
//  setShadowFloor(fillHex, k) per frame: floor = k x the fill colour normalised to luminance 1 (default k 0.2).
//  fitShadow(light, o)       directional shadow camera fitted to the shot's action area: ortho box +-radius around the
//                            centre, texel-snapped, depth range from the radius, bias / normalBias scaled to the texel.
//  ensureFill(hemi, minLum)  hemisphere/ambient never darker than minLum (luminance x intensity).
// Opt-out: --props='{"shadowFix":false}' (floor 0, fitShadow leaves bias to the caller).
import * as THREE from "three";
import { getInputProps } from "remotion";

export const shadowFixEnabled = () => { const v = (getInputProps() as { shadowFix?: unknown }).shadowFix; return v !== false && v !== "off"; };

export const SHADOW_FLOOR = { uShFloor: { value: new THREE.Vector3(0.2, 0.2, 0.22) } };

const lum = (c: THREE.Color) => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
/** floor = k x fill colour (normalised to luminance 1, saturation halved so it tints but does not paint) */
export function setShadowFloor(fill: THREE.ColorRepresentation = "#6a7890", k = 0.2) {
  if (!shadowFixEnabled()) { SHADOW_FLOOR.uShFloor.value.set(0, 0, 0); return; }
  const c = new THREE.Color(fill), l = Math.max(1e-3, lum(c));
  const n = [c.r / l, c.g / l, c.b / l].map((v) => 0.5 + 0.5 * Math.min(v, 2.5));
  SHADOW_FLOOR.uShFloor.value.set(n[0] * k, n[1] * k, n[2] * k);
}

const FLOOR_GLSL = /* glsl */ `
	{ // Hark shadow floor: shadowed / unlit diffuse never below albedo x uShFloor (no pure black)
		vec3 shTot = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
		vec3 shMin = diffuseColor.rgb * uShFloor;
		reflectedLight.indirectDiffuse += max( shMin - shTot, vec3( 0.0 ) );
	}
`;
type Patchable = THREE.Material & { onBeforeCompile: (sh: THREE.WebGLProgramParametersWithUniforms, r: THREE.WebGLRenderer) => void };
const TAG = "_hkShFloor";
/** add the shadow floor to a lit material (idempotent; call AFTER any other onBeforeCompile is set) */
export function withShadowFloor<T extends THREE.Material>(m: T): T {
  const mm = m as unknown as Patchable & Record<string, unknown>;
  if (mm[TAG] === mm.onBeforeCompile) return m;
  const prev = mm.onBeforeCompile, prevKey = m.customProgramCacheKey;
  const fn = (sh: THREE.WebGLProgramParametersWithUniforms, r: THREE.WebGLRenderer) => {
    prev?.call(m, sh, r);
    if (!sh.fragmentShader.includes("#include <lights_fragment_end>")) return;
    Object.assign(sh.uniforms, SHADOW_FLOOR);
    sh.fragmentShader = "uniform vec3 uShFloor;\n" + sh.fragmentShader.replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\n" + FLOOR_GLSL);
  };
  mm.onBeforeCompile = fn; mm[TAG] = fn;
  m.customProgramCacheKey = () => prevKey.call(m) + "|shf";
  return m;
}

export type FitShadowOpts = {
  /** centre of the action area (world) and its radius (m) */
  center: THREE.Vector3; radius: number;
  /** direction TOWARD the light (world, normalised) */
  dir: THREE.Vector3;
  /** depth slack in front of the box (m, tall walls / roofs between the light and the area); default 3 x radius */
  depth?: number;
  /** bias in texels (default 1.0 normal, 0.6 depth) */
  normalTexels?: number; depthTexels?: number;
};
const _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), _c = new THREE.Vector3();
/** fit the directional light's ortho shadow camera to the action area (deterministic per frame; snapped to texels) */
export function fitShadow(light: THREE.DirectionalLight, o: FitShadowOpts) {
  const map = light.shadow.mapSize.x || 2048, R = Math.max(0.5, o.radius), texel = (2 * R) / map, depth = o.depth ?? R * 3;
  // snap the centre to the texel grid in light space (no shimmer while the area drifts)
  _m.lookAt(new THREE.Vector3(), o.dir.clone().negate(), new THREE.Vector3(0, 1, 0)); _q.setFromRotationMatrix(_m);
  _c.copy(o.center).applyQuaternion(_q.clone().invert());
  _c.x = Math.round(_c.x / texel) * texel; _c.y = Math.round(_c.y / texel) * texel;
  const c = _c.applyQuaternion(_q);
  light.position.copy(c).addScaledVector(o.dir, depth + R); light.target.position.copy(c);
  light.target.updateMatrixWorld();
  const sc = light.shadow.camera;
  sc.left = -R; sc.right = R; sc.top = R; sc.bottom = -R; sc.near = 0.1; sc.far = depth + 3 * R; sc.updateProjectionMatrix();
  if (shadowFixEnabled()) {
    light.shadow.normalBias = texel * (o.normalTexels ?? 1.0);
    light.shadow.bias = -(texel * (o.depthTexels ?? 0.6)) / (sc.far - sc.near);
  }
  light.shadow.needsUpdate = true;
  return { texel };
}

/** hemisphere / ambient minimum: intensity raised so luminance(colour) x intensity >= minLum */
export function ensureFill(l: THREE.HemisphereLight | THREE.AmbientLight, minLum = 0.35) {
  if (!shadowFixEnabled()) return;
  const L = Math.max(1e-3, lum(l.color));
  if (L * l.intensity < minLum) l.intensity = minLum / L;
}
