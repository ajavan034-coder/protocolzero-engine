// Cel shading for real 3D meshes (Kenney GLB props, GLB characters): replace Standard/Physical/Phong/Lambert with
// MeshToonMaterial on a hard N-step gradient map. Keeps colour, map, vertex colours, alpha, side; kills specular,
// roughness/metalness shine and env reflections (the "plastic" look). Worlds that already use a custom two-tone
// shader (dragon/shade.ts twoTone) don't need this: they are matte and banded already.
import * as THREE from "three";
import { withShadowFloor } from "./shadows";

const maps = new Map<number, THREE.DataTexture>();
/** N-step gradient (e.g. 3 = shadow / mid / lit) with nearest filtering = hard cel bands */
export function gradientMap(steps = 3): THREE.DataTexture {
  let t = maps.get(steps);
  if (t) return t;
  const data = new Uint8Array(steps * 4);
  for (let i = 0; i < steps; i++) {
    const v = Math.round(255 * (0.32 + 0.68 * (i / Math.max(1, steps - 1)))); // shadows never pure black: fill does the colour
    data.set([v, v, v, 255], i * 4);
  }
  t = new THREE.DataTexture(data, steps, 1, THREE.RGBAFormat);
  t.minFilter = THREE.NearestFilter; t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true;
  maps.set(steps, t);
  return t;
}

const cache = new WeakMap<THREE.Material, THREE.Material>();
type AnyStd = THREE.MeshStandardMaterial & THREE.MeshPhongMaterial;
/** convert every lit material under root to toon (shared materials are converted once) */
export function toonify(root: THREE.Object3D, { steps = 3 }: { steps?: number } = {}) {
  const g = gradientMap(steps);
  const conv = (m: THREE.Material): THREE.Material => {
    if ((m as THREE.MeshToonMaterial).isMeshToonMaterial || (m as THREE.MeshBasicMaterial).isMeshBasicMaterial || (m as THREE.ShaderMaterial).isShaderMaterial) return m;
    const hit = cache.get(m); if (hit) return hit;
    const s = m as AnyStd;
    const t = new THREE.MeshToonMaterial({
      color: s.color ? s.color.clone() : new THREE.Color(1, 1, 1), map: s.map ?? null, gradientMap: g,
      vertexColors: s.vertexColors, transparent: s.transparent, opacity: s.opacity, alphaTest: s.alphaTest, side: s.side,
      emissive: s.emissive ? s.emissive.clone() : new THREE.Color(0), emissiveMap: s.emissiveMap ?? null, emissiveIntensity: s.emissiveIntensity ?? 1,
    });
    t.name = m.name + "_toon"; withShadowFloor(t);
    cache.set(m, t);
    return t;
  };
  root.traverse((o) => {
    const me = o as THREE.Mesh;
    if (!me.isMesh || (me as unknown as { _hull?: boolean })._hull) return;
    me.material = Array.isArray(me.material) ? me.material.map(conv) : conv(me.material);
  });
  return root;
}
