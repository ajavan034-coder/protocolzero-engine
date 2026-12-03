// CLEAN look: world materials (props / ground / walls ONLY, never characters) (Hark, 2026-12-03).
//   detailTexture(kind)        procedural 512^2 detail map generated in code (seeded, deterministic):
//                              R = height (bump), G = albedo variation, B = roughness variation. Kinds: brick, wood,
//                              stone, snow, grass, dirt, plaster, rock, metal, fabric.
//   worldMat(kind, colour, o)  MeshStandardMaterial with the kind's roughness / metalness, the detail map applied
//                              TRIPLANAR in world space (works on Kenney atlas GLBs with no useful UVs, on merged batches
//                              and on big ground planes), subtle bump from the detail height, shadow floor patched in.
//   pbrify(root, o)            convert every world mesh under root to PBR + detail. Skips: toon materials (chars3d),
//                              shader materials, chars3d hulls, the sky, anything with userData.keepMaterial, and every
//                              object under a group with userData.isCharacter / name "chars3d". Kind per material from
//                              its name (Kenney names: grass, wood, stone, snow, dirt, leafs ...) or o.kind.
//   stripWorldOutlines(root)   hide the look/outline.ts hullOutline shells on world geometry (chars3d hulls are kept).
//   emissiveParts(root, re, colour, k)   make matching materials emissive at HDR k (lantern glass, windows, fire).
//   practical(colour, power, o)          a warm practical light: PointLight (no shadow) + HDR bulb mesh.
import * as THREE from "three";
import { withShadowFloor } from "./shadows";

export type DetailKind = "brick" | "wood" | "stone" | "snow" | "grass" | "dirt" | "plaster" | "rock" | "metal" | "fabric" | "leaf";

// ---------------- deterministic noise ----------------
const rngOf = (seed: number) => { let s = (seed >>> 0) % 2147483647 || 1; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; };
const N = 512;
function valueNoise(seed: number, cells: number) {
  const r = rngOf(seed), g = new Float32Array(cells * cells);
  for (let i = 0; i < g.length; i++) g[i] = r();
  return (x: number, y: number) => { // x, y in 0..1 (tiling)
    const fx = x * cells, fy = y * cells, ix = Math.floor(fx), iy = Math.floor(fy), tx = fx - ix, ty = fy - iy;
    const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
    const a = (i: number, j: number) => g[(((j % cells) + cells) % cells) * cells + (((i % cells) + cells) % cells)];
    return (a(ix, iy) * (1 - sx) + a(ix + 1, iy) * sx) * (1 - sy) + (a(ix, iy + 1) * (1 - sx) + a(ix + 1, iy + 1) * sx) * sy;
  };
}
function fbmOf(seed: number, base: number, oct = 4) {
  const ns = Array.from({ length: oct }, (_, i) => valueNoise(seed + i * 101, base << i));
  return (x: number, y: number) => { let s = 0, a = 0.5, n = 0; for (const f of ns) { s += a * f(x, y); n += a; a *= 0.5; } return s / n; };
}
/** tiling Worley F1 / F2 (cells x cells feature points) */
function worleyOf(seed: number, cells: number) {
  const r = rngOf(seed), pts = new Float32Array(cells * cells * 2);
  for (let i = 0; i < pts.length; i++) pts[i] = r();
  return (x: number, y: number) => {
    const fx = x * cells, fy = y * cells, ix = Math.floor(fx), iy = Math.floor(fy);
    let d1 = 9, d2 = 9, id = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const cx = ix + i, cy = iy + j, wx = ((cx % cells) + cells) % cells, wy = ((cy % cells) + cells) % cells, k = (wy * cells + wx) * 2;
      const dx = cx + pts[k] - fx, dy = cy + pts[k + 1] - fy, d = Math.sqrt(dx * dx + dy * dy);
      if (d < d1) { d2 = d1; d1 = d; id = wy * cells + wx; } else if (d < d2) d2 = d;
    }
    return { d1, d2, id };
  };
}
const hash1 = (n: number) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
const sat = (v: number) => Math.min(1, Math.max(0, v));
const sst = (a: number, b: number, x: number) => { const t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t); };

type Px = (u: number, v: number) => [number, number, number]; // height, albedo, rough (0..1, 0.5 = neutral rough)
const GEN: Record<DetailKind, () => Px> = {
  brick: () => { const n = fbmOf(11, 8), fine = fbmOf(12, 64, 2); return (u, v) => {
    const rows = 14, cols = 4, y = v * rows, row = Math.floor(y), x = u * cols + (row % 2 ? 0.5 : 0), col = Math.floor(x);
    const fy = y - row, fx = x - col, dm = Math.min(Math.min(fy, 1 - fy) / rows, Math.min(fx, 1 - fx) / cols), mortar = 1 - sst(0.002, 0.006, dm);
    const tint = hash1(row * 31 + col * 7 + 3);
    const h = (1 - mortar) * (0.75 + 0.25 * fine(u, v));
    const a = mortar > 0.5 ? 0.62 : sat(0.78 + 0.22 * tint + 0.12 * (n(u, v) - 0.5)) * (1 - mortar * 0.35);
    return [h, a, 0.5 + 0.3 * mortar + 0.15 * (fine(u, v) - 0.5)];
  }; },
  wood: () => { const n = fbmOf(21, 4), g = fbmOf(22, 32, 3); return (u, v) => {
    const planks = 6, p = v * planks, pi = Math.floor(p), fp = p - pi, seam = 1 - sst(0.0, 0.05, Math.min(fp, 1 - fp));
    const off = hash1(pi * 13 + 1), grain = 0.5 + 0.5 * Math.sin((u * 3 + off * 7) * 6.283 * 1.5 + g(u * 0.25 + off, fp * 0.5 + pi * 0.17) * 9);
    const tint = 0.85 + 0.15 * hash1(pi * 7 + 5);
    return [(1 - seam) * (0.7 + 0.3 * grain), sat(tint * (0.86 + 0.14 * grain) * (1 - 0.4 * seam) + 0.08 * (n(u, v) - 0.5)), 0.5 + 0.2 * seam + 0.15 * (grain - 0.5)];
  }; },
  stone: () => { const w = worleyOf(31, 6), n = fbmOf(32, 16, 4); return (u, v) => {
    const c = w(u, v), edge = sst(0.0, 0.09, c.d2 - c.d1), tint = hash1(c.id * 3.1);
    const h = edge * (0.75 + 0.25 * n(u, v));
    return [h, sat((0.72 + 0.28 * tint) * (0.55 + 0.45 * edge) + 0.12 * (n(u, v) - 0.5)), 0.5 + 0.25 * (1 - edge) + 0.15 * (n(u, v) - 0.5)];
  }; },
  rock: () => { const n = fbmOf(41, 6, 5), w = worleyOf(42, 5); return (u, v) => {
    const c = w(u, v), crack = 1 - sst(0.0, 0.035, c.d2 - c.d1), h = n(u, v) * (1 - 0.6 * crack);
    return [h, sat(0.8 + 0.3 * (n(u * 2, v * 2) - 0.5) - 0.3 * crack), 0.5 + 0.2 * (h - 0.5)];
  }; },
  snow: () => { const n = fbmOf(51, 4, 4), f = fbmOf(52, 64, 2); return (u, v) => {
    const h = n(u, v) * 0.8 + 0.2 * f(u, v);
    return [h, sat(0.94 + 0.06 * (h - 0.5)), 0.5 + 0.12 * (f(u, v) - 0.5)];
  }; },
  grass: () => { const n = fbmOf(61, 4), f = fbmOf(62, 128, 2), m = fbmOf(63, 16, 3); return (u, v) => {
    const blades = f(u, v), patches = m(u, v);
    return [blades, sat(0.78 + 0.3 * (patches - 0.5) + 0.22 * (blades - 0.5) + 0.1 * (n(u, v) - 0.5)), 0.5 + 0.1 * (blades - 0.5)];
  }; },
  dirt: () => { const n = fbmOf(71, 8, 5), w = worleyOf(72, 24); return (u, v) => {
    const c = w(u, v), peb = 1 - sst(0.05, 0.22, c.d1), pt = hash1(c.id), pebble = peb * (pt > 0.7 ? 1 : 0);
    const h = n(u, v) * 0.7 + pebble * 0.6;
    return [sat(h), sat(0.78 + 0.3 * (n(u * 3, v * 3) - 0.5) + pebble * (pt - 0.6) * 0.8), 0.5 + 0.15 * (n(u, v) - 0.5) - 0.1 * pebble];
  }; },
  plaster: () => { const n = fbmOf(81, 4, 4), f = fbmOf(82, 64, 2); return (u, v) => [n(u, v) * 0.7 + 0.3 * f(u, v), sat(0.92 + 0.12 * (n(u, v) - 0.5)), 0.5 + 0.1 * (f(u, v) - 0.5)]; },
  metal: () => { const n = fbmOf(91, 8, 4), s = fbmOf(92, 64, 2); return (u, v) => [0.5 + 0.1 * (s(u, v * 0.1) - 0.5), sat(0.9 + 0.12 * (n(u, v) - 0.5)), 0.5 + 0.35 * (n(u, v) - 0.5)]; },
  fabric: () => { const n = fbmOf(101, 4, 3); return (u, v) => { const w = 0.5 + 0.25 * (Math.sin(u * 6.283 * 96) + Math.sin(v * 6.283 * 96)); return [w, sat(0.92 + 0.1 * (n(u, v) - 0.5) + 0.04 * (w - 0.5)), 0.55]; }; },
  leaf: () => { const n = fbmOf(111, 8, 4), f = fbmOf(112, 48, 2); return (u, v) => [n(u, v), sat(0.8 + 0.35 * (n(u, v) - 0.5) + 0.1 * (f(u, v) - 0.5)), 0.5 + 0.1 * (f(u, v) - 0.5)]; },
};
const texCache = new Map<DetailKind, THREE.DataTexture>();
export function detailTexture(kind: DetailKind): THREE.DataTexture {
  const hit = texCache.get(kind); if (hit) return hit;
  const px = GEN[kind](), d = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const [h, a, r] = px(x / N, y / N), o = (y * N + x) * 4;
    d[o] = Math.round(sat(h) * 255); d[o + 1] = Math.round(sat(a) * 255); d[o + 2] = Math.round(sat(r) * 255); d[o + 3] = 255;
  }
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = 4; t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true;
  texCache.set(kind, t);
  return t;
}

export type KindSpec = { rough: number; metal: number; scale: number; albedo: number; roughVar: number; bump: number };
/** per kind: base roughness / metalness, detail tile size (m), albedo / roughness variation, bump strength */
export const KINDS: Record<DetailKind, KindSpec> = {
  brick: { rough: 0.88, metal: 0, scale: 1.2, albedo: 0.7, roughVar: 0.25, bump: 0.035 },
  wood: { rough: 0.78, metal: 0, scale: 1.0, albedo: 0.55, roughVar: 0.2, bump: 0.02 },
  stone: { rough: 0.9, metal: 0, scale: 2.0, albedo: 0.6, roughVar: 0.2, bump: 0.035 },
  rock: { rough: 0.92, metal: 0, scale: 1.6, albedo: 0.5, roughVar: 0.15, bump: 0.04 },
  snow: { rough: 0.82, metal: 0, scale: 3.0, albedo: 0.6, roughVar: 0.15, bump: 0.03 },
  grass: { rough: 0.95, metal: 0, scale: 1.4, albedo: 0.75, roughVar: 0.1, bump: 0.015 },
  dirt: { rough: 0.95, metal: 0, scale: 1.6, albedo: 0.7, roughVar: 0.15, bump: 0.03 },
  plaster: { rough: 0.9, metal: 0, scale: 2.0, albedo: 0.45, roughVar: 0.12, bump: 0.01 },
  metal: { rough: 0.45, metal: 0.7, scale: 1.0, albedo: 0.35, roughVar: 0.3, bump: 0.005 },
  fabric: { rough: 0.95, metal: 0, scale: 0.6, albedo: 0.4, roughVar: 0.05, bump: 0.008 },
  leaf: { rough: 0.85, metal: 0, scale: 0.8, albedo: 0.6, roughVar: 0.15, bump: 0.01 },
};

/** global strength of the detail (CLEAN preset world.detail) */
export const DETAIL = { uDetGlobal: { value: 1 } };

const VERT_DECL = "varying vec3 vDetW; varying vec3 vDetN;\n";
const VERT_BODY = /* glsl */ `
	{
		mat4 hkM = modelMatrix;
#ifdef USE_INSTANCING
		hkM = modelMatrix * instanceMatrix;
#endif
		vDetW = ( hkM * vec4( transformed, 1.0 ) ).xyz;
		vDetN = normalize( mat3( hkM ) * objectNormal );
	}
`;
const FRAG_DECL = /* glsl */ `
varying vec3 vDetW; varying vec3 vDetN;
uniform sampler2D uDetTex; uniform float uDetScale; uniform float uDetAlb; uniform float uDetRough; uniform float uDetBump; uniform float uDetGlobal;
vec4 hkTri( vec3 p, vec3 n ) {
	vec3 w = pow( abs( n ), vec3( 4.0 ) ); w /= ( w.x + w.y + w.z + 1e-5 );
	vec4 a = texture2D( uDetTex, p.zy ), b = texture2D( uDetTex, p.xz ), c = texture2D( uDetTex, p.xy );
	return a * w.x + b * w.y + c * w.z;
}
vec3 hkBump( vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDirection ) {
	vec3 vSigmaX = normalize( dFdx( surf_pos.xyz ) ); vec3 vSigmaY = normalize( dFdy( surf_pos.xyz ) );
	vec3 vN = surf_norm;
	vec3 R1 = cross( vSigmaY, vN ); vec3 R2 = cross( vN, vSigmaX );
	float fDet = dot( vSigmaX, R1 ) * faceDirection;
	vec3 vGrad = sign( fDet ) * ( dHdxy.x * R1 + dHdxy.y * R2 );
	return normalize( abs( fDet ) * surf_norm - vGrad );
}
`;
type Patchable = THREE.Material & { onBeforeCompile: (sh: THREE.WebGLProgramParametersWithUniforms, r: THREE.WebGLRenderer) => void };
const TAG = "_hkDetail";
/** add triplanar procedural detail (albedo / roughness / bump) to a MeshStandard/Physical material */
export function withDetail<T extends THREE.MeshStandardMaterial>(m: T, kind: DetailKind, o: Partial<KindSpec> = {}): T {
  const k = { ...KINDS[kind], ...o };
  const mm = m as unknown as Patchable & Record<string, unknown>;
  if (mm[TAG]) return m;
  const uni = {
    uDetTex: { value: detailTexture(kind) }, uDetScale: { value: 1 / k.scale }, uDetAlb: { value: k.albedo },
    uDetRough: { value: k.roughVar }, uDetBump: { value: k.bump }, uDetGlobal: DETAIL.uDetGlobal,
  };
  const prev = mm.onBeforeCompile;
  mm.onBeforeCompile = (sh, r) => {
    prev?.call(m, sh, r);
    Object.assign(sh.uniforms, uni);
    sh.vertexShader = VERT_DECL + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n" + VERT_BODY);
    sh.fragmentShader = FRAG_DECL + sh.fragmentShader
      .replace("#include <map_fragment>", `#include <map_fragment>
	vec4 hkDet = hkTri( vDetW * uDetScale, normalize( vDetN ) );
	diffuseColor.rgb *= mix( 1.0, 0.55 + 0.9 * hkDet.g, uDetAlb * uDetGlobal );`)
      .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
	roughnessFactor = clamp( roughnessFactor + ( hkDet.b - 0.5 ) * 2.0 * uDetRough * uDetGlobal, 0.04, 1.0 );`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
	{ float hkH = hkDet.r * uDetBump * uDetGlobal;
	  normal = hkBump( - vViewPosition, normal, vec2( dFdx( hkH ), dFdy( hkH ) ), faceDirection ); }`);
  };
  mm[TAG] = true;
  const pk = m.customProgramCacheKey;
  m.customProgramCacheKey = () => pk.call(m) + "|hkdet";
  return m;
}

/** a PBR world material: kind defaults + colour, triplanar detail, shadow floor */
export function worldMat(kind: DetailKind, color: THREE.ColorRepresentation = "#ffffff", o: { rough?: number; metal?: number; map?: THREE.Texture | null; detail?: Partial<KindSpec>; side?: THREE.Side; vertexColors?: boolean } = {}) {
  const k = KINDS[kind];
  const m = new THREE.MeshStandardMaterial({ color, roughness: o.rough ?? k.rough, metalness: o.metal ?? k.metal, map: o.map ?? null, side: o.side ?? THREE.FrontSide, vertexColors: !!o.vertexColors });
  m.name = "clean_" + kind;
  withDetail(m, kind, o.detail);
  return withShadowFloor(m);
}

// ---------------- convert a world ----------------
const NAME_KIND: [RegExp, DetailKind][] = [
  [/snow|ice/i, "snow"], [/grass|leaf|leafs|foliage|bush|hedge|moss/i, "leaf"], [/brick/i, "brick"],
  [/wood|bark|plank|log|trunk|beam/i, "wood"], [/stone|rock|cliff|cobble|statue/i, "stone"], [/dirt|sand|path|ground|soil/i, "dirt"],
  [/metal|iron|steel|chain|rail/i, "metal"], [/cloth|fabric|banner|tent|canvas/i, "fabric"], [/roof|tile/i, "brick"],
];
export const kindFromName = (n: string, fallback: DetailKind = "plaster"): DetailKind => { for (const [re, k] of NAME_KIND) if (re.test(n)) return k; return fallback; };

const isCharacter = (o: THREE.Object3D) => { for (let p: THREE.Object3D | null = o; p; p = p.parent) if (p.userData.isCharacter || p.name === "chars3d") return true; return false; };
type AnyMat = THREE.MeshStandardMaterial & THREE.MeshPhongMaterial & THREE.MeshLambertMaterial;
const conv = new WeakMap<THREE.Material, Map<string, THREE.Material>>();

/** world props -> PBR (MeshStandard) + procedural detail. Characters / toon / shader / hull / sky materials untouched. */
export function pbrify(root: THREE.Object3D, o: { kind?: DetailKind; byName?: Partial<Record<string, DetailKind>>; rough?: number; detail?: Partial<KindSpec>; keepMetal?: boolean } = {}) {
  const one = (src: THREE.Material): THREE.Material => {
    const s = src as AnyMat;
    if ((src as THREE.MeshToonMaterial).isMeshToonMaterial || (src as THREE.ShaderMaterial).isShaderMaterial || (src as THREE.MeshBasicMaterial).isMeshBasicMaterial
      || (src as THREE.PointsMaterial).isPointsMaterial || (src as THREE.SpriteMaterial).isSpriteMaterial || src.userData.keepMaterial) return src;
    const kind = o.byName?.[src.name] ?? o.kind ?? kindFromName(src.name);
    const key = kind + (o.rough ?? "") + JSON.stringify(o.detail ?? {});
    let per = conv.get(src); if (!per) { per = new Map(); conv.set(src, per); }
    const hit = per.get(key); if (hit) return hit;
    const k = KINDS[kind];
    const m = new THREE.MeshStandardMaterial({
      color: s.color ? s.color.clone() : new THREE.Color(1, 1, 1), map: s.map ?? null, vertexColors: s.vertexColors,
      transparent: s.transparent, opacity: s.opacity, alphaTest: s.alphaTest, side: s.side,
      emissive: s.emissive ? s.emissive.clone() : new THREE.Color(0), emissiveMap: s.emissiveMap ?? null, emissiveIntensity: s.emissiveIntensity ?? 1,
      roughness: o.rough ?? k.rough, metalness: o.keepMetal && s.metalness !== undefined ? s.metalness : k.metal,
      normalMap: s.normalMap ?? null,
    });
    m.name = src.name + "_clean";
    withDetail(m, kind, o.detail); withShadowFloor(m);
    per.set(key, m);
    return m;
  };
  root.traverse((ob) => {
    const me = ob as THREE.Mesh;
    if (!me.isMesh || (me as unknown as { _hull?: boolean })._hull || (me as unknown as { _c3hull?: string })._c3hull || (me as unknown as { _sky?: boolean })._sky) return;
    if (isCharacter(me)) return;
    me.material = Array.isArray(me.material) ? me.material.map(one) : one(me.material);
  });
  return root;
}

/** hide hullOutline (look/outline.ts) shells on world geometry; chars3d outline hulls (_c3hull) stay */
export function stripWorldOutlines(root: THREE.Object3D) {
  root.traverse((ob) => { if ((ob as unknown as { _hull?: boolean })._hull && !isCharacter(ob)) ob.visible = false; });
  return root;
}

/** materials whose name matches `re` become emissive at HDR k (bloom threshold is ~1.3-1.7: k >= 3 blooms) */
export function emissiveParts(root: THREE.Object3D, re: RegExp, color: THREE.ColorRepresentation, k = 4) {
  const done = new Set<THREE.Material>();
  root.traverse((ob) => {
    const me = ob as THREE.Mesh; if (!me.isMesh) return;
    for (const m of Array.isArray(me.material) ? me.material : [me.material]) {
      if (done.has(m) || !re.test(m.name)) continue; done.add(m);
      const s = m as THREE.MeshStandardMaterial;
      if (s.emissive) { s.emissive.set(color); s.emissiveIntensity = k; }
    }
  });
  return root;
}

/** a practical light (lantern, headlight, window): PointLight without shadow + small HDR bulb (blooms) */
export function practical(color: THREE.ColorRepresentation, power = 6, o: { distance?: number; bulb?: number; bulbK?: number } = {}) {
  const g = new THREE.Group(); g.name = "practical";
  const l = new THREE.PointLight(color, power, o.distance ?? 6, 2); l.castShadow = false; g.add(l);
  if ((o.bulb ?? 0.05) > 0) {
    const bm = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(o.bulbK ?? 6) });
    bm.userData.keepMaterial = true;
    const b = new THREE.Mesh(new THREE.SphereGeometry(o.bulb ?? 0.05, 12, 8), bm); b.castShadow = false; b.receiveShadow = false; g.add(b);
  }
  return g;
}
