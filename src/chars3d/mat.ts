// chars3d materials: matte toon (MeshToonMaterial on the look's hard gradient map), limb toon with a per-vertex
// pattern mask, and the screen-space inverted-hull outline (ink ring + optional white sticker rim).
// The outline shares the look's STK uniforms (setStickerFromPreset drives cards AND 3D characters):
//   look ON  -> ink = uStkInkPx (3.2 px @1080x1920), rim = uStkRimPx outside it (outer silhouette only, see C3RIM)
//   look OFF -> ink = C3U.uC3BasePx (3 px), no rim.
import * as THREE from "three";
import { STK } from "../look/outline";
import { gradientMap } from "../look/toon";
import { withShadowFloor } from "../look/shadows";

/** global chars3d uniforms. uC3Res = render size ratio (only the aspect matters; widths are in 1080x1920 design px). */
export const C3U = {
  uC3Res: { value: new THREE.Vector2(1080, 1920) },
  uC3BasePx: { value: 3.0 },
};
export const setChars3DViewport = (w: number, h: number) => { C3U.uC3Res.value.set(w, h); };

export function toonMat(color: THREE.ColorRepresentation, o: { map?: THREE.Texture | null; vertexColors?: boolean; side?: THREE.Side; steps?: number; transparent?: boolean } = {}) {
  const m = new THREE.MeshToonMaterial({
    color, map: o.map ?? null, gradientMap: gradientMap(o.steps ?? 3), vertexColors: !!o.vertexColors, side: o.side ?? THREE.FrontSide,
  });
  if (o.transparent) { m.transparent = true; m.depthWrite = false; m.alphaTest = 0.02; }
  return withShadowFloor(m); // shadowed faces never pure black (look/shadows.ts SHADOW_FLOOR)
}

/** limb tube material: vertex colours per band; where aPat = 1 the band shows the pattern map (real colours) instead */
export function limbMat(map: THREE.Texture | null, steps = 3) {
  const m = toonMat("#ffffff", { vertexColors: true, map, steps });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = "attribute float aPat;\nvarying float vPat;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n\tvPat = aPat;");
    sh.fragmentShader = "varying float vPat;\n" + sh.fragmentShader.replace("#include <map_fragment>",
      "#ifdef USE_MAP\n\tvec4 c3Tex = texture2D( map, vMapUv );\n\tdiffuseColor.rgb *= mix( vec3( 1.0 ), c3Tex.rgb, vPat );\n#endif");
  };
  m.customProgramCacheKey = () => "c3limb";
  return withShadowFloor(m);
}

const HULL_V = /* glsl */ `
	{
		vec3 c3N = normalize( normalMatrix * normal );
		vec2 c3D = ( projectionMatrix * vec4( c3N, 0.0 ) ).xy * uC3Res;
		float c3L = length( c3D ); c3D = c3L > 1e-6 ? c3D / c3L : vec2( 0.0 );
		float c3Px = uStkOn > 0.5 ? uStkInkPx : uC3BasePx;
#ifdef C3RIM
		c3Px += uStkOn > 0.5 ? uStkRimPx : 0.0;
#endif
		c3Px *= uC3Scale;
		gl_Position.xy += c3D * c3Px * 2.0 / uC3Res * gl_Position.w;
#ifdef C3RIM
		// push the white rim's DEPTH (not its size) behind the character, so it only shows around the outer silhouette
		vec4 c3Z = projectionMatrix * vec4( mvPosition.xyz + normalize( mvPosition.xyz ) * uC3Push, 1.0 );
		gl_Position.z = clamp( c3Z.z / c3Z.w, -1.0, 0.99999 ) * gl_Position.w;
#endif
	}
`;

export type HullMats = { ink: THREE.MeshBasicMaterial; rim: THREE.MeshBasicMaterial; scale: { value: number }; push: { value: number } };
/** one ink + one rim hull material per character (scale = outline width multiplier, push = rim depth push in metres) */
export function hullMats(scale = 1, push = 0.3): HullMats {
  const sU = { value: scale }, pU = { value: push };
  const mk = (rim: boolean) => {
    const m = new THREE.MeshBasicMaterial({ color: "#000000", side: THREE.BackSide });
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, STK, C3U, { uC3Scale: sU, uC3Push: pU });
      sh.vertexShader = (rim ? "#define C3RIM\n" : "") +
        "uniform vec2 uC3Res; uniform float uStkInkPx; uniform float uStkRimPx; uniform float uStkOn; uniform float uC3BasePx; uniform float uC3Scale; uniform float uC3Push;\n" +
        sh.vertexShader.replace("#include <project_vertex>", "#include <project_vertex>\n" + HULL_V);
      sh.fragmentShader = "uniform vec3 uStkInk; uniform vec3 uStkRim;\n" +
        sh.fragmentShader.replace("vec4 diffuseColor = vec4( diffuse, opacity );", `vec4 diffuseColor = vec4( ${rim ? "uStkRim" : "uStkInk"}, opacity );`);
    };
    m.customProgramCacheKey = () => (rim ? "c3hullRim" : "c3hullInk");
    return m;
  };
  return { ink: mk(false), rim: mk(true), scale: sU, push: pU };
}

export type HullTag = { _c3hull?: "ink" | "rim" };
/** add ink (+ rim) hull children that share the mesh geometry (so animated tubes stay outlined for free) */
export function addHull(mesh: THREE.Mesh, h: HullMats, rim: boolean) {
  for (const k of rim ? (["ink", "rim"] as const) : (["ink"] as const)) {
    const s = new THREE.Mesh(mesh.geometry, h[k]);
    (s as unknown as HullTag)._c3hull = k;
    s.castShadow = false; s.receiveShadow = false; s.frustumCulled = mesh.frustumCulled;
    s.renderOrder = mesh.renderOrder - (k === "rim" ? 0.2 : 0.1);
    mesh.add(s);
  }
}

// ---------------- small canvas textures ----------------
export function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, repeat = false) {
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
  const g = cv.getContext("2d")!;
  draw(g);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (repeat) { t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping; }
  t.needsUpdate = true;
  return t;
}

export const shade = (hex: string, k: number) => { const c = new THREE.Color(hex); c.multiplyScalar(k); return "#" + c.getHexString(); };
export const mixHex = (a: string, b: string, t: number) => "#" + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();
