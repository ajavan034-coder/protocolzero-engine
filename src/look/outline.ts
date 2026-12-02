// Character outlines for the cinematic look.
//  stickerOutline(mat)  - 2D card characters (map + alphaTest, e.g. cast.ts Actor cards): an outer heavy ink ring and an
//                         optional thin white rim OUTSIDE the drawing's alpha, found by dilating the alpha in screen px
//                         (12 directions x 2 radii). Constant on-screen width, follows every pose, no extra pass.
//  hullOutline(obj)     - real 3D meshes (GLB characters / props): inverted-hull back-face shell, widths in metres.
import * as THREE from "three";
import type { LookPreset } from "./preset";

export const STK = {
  uStkInk: { value: new THREE.Color("#140c12") }, uStkRim: { value: new THREE.Color("#fff6ea") },
  uStkInkPx: { value: 3.2 }, uStkRimPx: { value: 2.4 }, uStkPxScale: { value: 1 }, uStkOn: { value: 1 },
};
export const setStickerFromPreset = (L: LookPreset, renderH: number) => {
  STK.uStkInk.value.set(L.outline.ink); STK.uStkRim.value.set(L.outline.rimColor);
  STK.uStkInkPx.value = L.outline.inkPx; STK.uStkRimPx.value = L.outline.rim ? L.outline.rimPx : 0;
  STK.uStkPxScale.value = renderH / 1920; STK.uStkOn.value = L.enabled && L.outline.enabled ? 1 : 0;
};

const STK_DECL = "uniform vec3 uStkInk; uniform vec3 uStkRim; uniform float uStkInkPx; uniform float uStkRimPx; uniform float uStkPxScale; uniform float uStkOn;\n";
const STK_MAP = /* glsl */ `
#ifdef USE_MAP
  vec4 sampledDiffuseColor = texture2D( map, vMapUv );
  if ( uStkOn > 0.5 && sampledDiffuseColor.a < 0.5 ) {
    vec2 sdx = dFdx( vMapUv ), sdy = dFdy( vMapUv );
    float r1 = uStkInkPx * uStkPxScale, r2 = ( uStkInkPx + uStkRimPx ) * uStkPxScale;
    float aIn = 0.0, aOut = 0.0;
    for ( int i = 0; i < 12; i ++ ) {
      float an = float( i ) * 0.5235988;
      vec2 d = cos( an ) * sdx + sin( an ) * sdy;
      aIn = max( aIn, texture2D( map, vMapUv + d * r1 ).a );
      aIn = max( aIn, texture2D( map, vMapUv + d * r1 * 0.5 ).a );
      if ( uStkRimPx > 0.01 ) aOut = max( aOut, texture2D( map, vMapUv + d * r2 ).a );
    }
    if ( aIn > 0.5 ) sampledDiffuseColor = vec4( uStkInk, 1.0 );
    else if ( aOut > 0.5 ) sampledDiffuseColor = vec4( uStkRim, 1.0 );
  }
  diffuseColor *= sampledDiffuseColor;
#endif
`;

/** Chain the sticker outline onto a map/alphaTest material (keeps its own onBeforeCompile). Idempotent. */
export function stickerOutline<T extends THREE.Material>(m: T): T {
  const tag = m as unknown as { _stk?: boolean };
  if (tag._stk) return m;
  tag._stk = true;
  const prev = m.onBeforeCompile.bind(m), prevKey = m.customProgramCacheKey.bind(m);
  m.onBeforeCompile = (sh, r) => {
    prev(sh, r);
    Object.assign(sh.uniforms, STK);
    sh.fragmentShader = STK_DECL + sh.fragmentShader.replace("#include <map_fragment>", STK_MAP);
  };
  m.customProgramCacheKey = () => prevKey() + "|stk1";
  m.needsUpdate = true;
  return m;
}

/** Inverted-hull outline for real meshes: adds a back-face black shell child to every Mesh (skips SkinnedMesh bones
 *  correctly because the shell shares the geometry + skeleton). width in metres. */
export function hullOutline(root: THREE.Object3D, { width = 0.025, color = "#140c12", rim = 0 }: { width?: number; color?: string; rim?: number } = {}) {
  const mk = (w: number, col: string) => {
    const m = new THREE.MeshBasicMaterial({ color: col, side: THREE.BackSide, fog: true });
    m.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>\ntransformed += normalize( normal ) * ${w.toFixed(4)};`);
    };
    m.customProgramCacheKey = () => "hull" + w.toFixed(4);
    return m;
  };
  const ink = mk(width, color), white = rim > 0 ? mk(width + rim, "#fff6ea") : null;
  const meshes: THREE.Mesh[] = [];
  root.traverse((o) => { if ((o as THREE.Mesh).isMesh && !(o as { _hull?: boolean })._hull) meshes.push(o as THREE.Mesh); });
  for (const o of meshes) {
    for (const mat of white ? [ink, white] : [ink]) {
      const src = o as unknown as THREE.SkinnedMesh;
      let s: THREE.Mesh;
      if (src.isSkinnedMesh) { const sk = new THREE.SkinnedMesh(o.geometry, mat); sk.bind(src.skeleton, src.bindMatrix); s = sk; }
      else s = new THREE.Mesh(o.geometry, mat);
      (s as unknown as { _hull: boolean })._hull = true; s.castShadow = false; s.receiveShadow = false; s.renderOrder = o.renderOrder - 0.1;
      o.add(s);
    }
  }
  return root;
}
