// The walled world of the short as one three.js scene: sky, fields, three concentric stone walls, the gate district
// (painted houses, market, the boy's street), a far city, a training yard, an ocean far outside, and the cast.
// update(id, f, camera) poses everything for shot `id` at frame f (pure function of id + f).
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { staticFile } from "remotion";
import { Batch, boxGeo, V, lam, Kit, Ray, prop, house, setSight } from "./build";
import { rep, ctex, stoneHD, cobbleHD, grassHD, cloudHD, roofHD } from "./paint";
import { Pen } from "./toon";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage } from "./cast";
import { FPS, SHOTS, camAt, V3, ShotDef, Sky, BREACH, R_OUT, R_MID, R_IN, WALL_H, WALL_T, HOLE_W, HOLE_H, MARKET, YARD, STREET } from "./story";
import { fxCrack } from "./giants";

// ---------------- assets ----------------
const BRIDGE_KIT = ["stall-red", "stall-green", "stall-bench", "banner-red", "banner-green", "lantern", "cart", "windmill"];
const TOWN_KIT = ["fountain-round", "rock-large", "stall", "cart-high", "wheel"];
let kitP: Promise<Kit> | null = null;
export const loadKit = () => {
  if (!kitP) {
    const loader = new GLTFLoader();
    const one = (n: string, path: string) => loader.loadAsync(staticFile(path)).then((g) => [n, g.scene] as const).catch(() => [n, null] as const);
    kitP = Promise.all([...BRIDGE_KIT.map((n) => one(n, `bridge/kenney/${n}.glb`)), ...TOWN_KIT.map((n) => one(n, `kenney/town/${n}.glb`))])
      .then((list) => Object.fromEntries(list.filter((e) => e[1]).map(([n, s]) => [n, s!])) as Kit);
  }
  return kitP;
};

// ---------------- sky palettes (on-screen colours, 5 stops by elevation) ----------------
const SKIES: Record<Sky, { c: string[]; e: number[]; cloud: "day" | "golden"; cloudK: number; lit?: number }> = {
  day: { ...LOOK.day.sky, cloud: "day", cloudK: 1.1 },
  clear: { ...LOOK.golden.sky, cloud: "golden", cloudK: 1.1 },
  storm: { c: ["#d39472", "#a8737a", "#76586f", "#52425e", "#332c46"], e: [0, 4, 10, 20, 40], cloud: "golden", cloudK: 0.55, lit: 0.85 },
  sunset: { c: ["#ffa057", "#f2804c", "#cf5848", "#913c4b", "#4c2a46"], e: [0, 4, 10, 20, 40], cloud: "golden", cloudK: 0.8 },
  mist: { c: ["#cfd9e3", "#c2cfdd", "#afc1d8", "#98b0d2", "#7f9ecb"], e: [0, 4, 10, 20, 40], cloud: "day", cloudK: 1.0, lit: 0.9 },
  smoke: { c: ["#dca67c", "#b98a76", "#8f6e70", "#6c5866", "#4e4458"], e: [0, 4, 10, 20, 40], cloud: "golden", cloudK: 0.6, lit: 0.9 },
};
const discTex = () => ctex("sunDisc", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 58, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
});

/** every lens position looking at its subject (houses in the way are left out) */
const sightLines = (): Ray[] => {
  const out: Ray[] = [];
  for (const s of SHOTS) for (let f = s.a - 4; f < s.b + 4; f += 3) {
    const c = camAt(s.id, Math.max(0, f)), o = V(...c.pos), look = V(...c.look);
    const fw = look.clone().sub(o), len = Math.min(fw.length(), 70);
    fw.normalize();
    const rt = fw.clone().cross(V(0, 1, 0)).normalize(), up = rt.clone().cross(fw);
    const ty = Math.tan((c.fov * Math.PI) / 360), tx = ty * (9 / 16);
    for (const [sx, sy] of [[0, 0], [-0.6, 0], [0.6, 0], [0, 0.5], [0, -0.4]])
      out.push({ o, d: fw.clone().addScaledVector(rt, sx * tx).addScaledVector(up, sy * ty), len, core: sx === 0 && sy === 0 });
  }
  return out;
};
const rng = (seed: number) => { let s = seed % 2147483647 || 1; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; };

const beamBetween = (a: THREE.Vector3, b: THREE.Vector3, th: number) => {
  const g = new THREE.BoxGeometry(th, a.distanceTo(b), th);
  return g.applyMatrix4(new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()), V(1, 1, 1)));
};
const upQuad = (x0: number, x1: number, z0: number, z1: number, y: number, u: number, v: number) => {
  const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0); g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, y, (z0 + z1) / 2);
  const uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * u, uv.getY(i) * v);
  return g;
};
const disc = (cx: number, cz: number, r: number, y: number, tile: number) => {
  const g = new THREE.CircleGeometry(r, 64); g.rotateX(-Math.PI / 2); g.translate(cx, y, cz);
  const p = g.attributes.position as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / tile, p.getZ(i) / tile);
  return g;
};

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#bccbec", 25, 420);
  private sunDisc: THREE.Sprite;
  private sunCache = new Map<number, THREE.Vector3>();
  private cloudMaps: Record<"day" | "golden", THREE.Texture[]>;
  private clouds: THREE.Mesh[] = [];
  private breach: Record<"intact" | "open" | "plugged", THREE.Group>;
  private boulder: THREE.Mesh;
  private crack: THREE.Mesh; private crackTex: THREE.CanvasTexture; private crackK = -1;
  private ropes: THREE.Mesh[] = [];
  private ocean: THREE.Mesh;
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();

  constructor(kit: Kit) {
    const R = this.root;
    // ---- sky + light ----
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() },
        c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el));
          c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el));
          c = mix(c, c4, smoothstep(e.z, e.w, el));
          gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(4000, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK);
    R.add(this.sky);
    this.sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(6.0, 4.4, 2.4), fog: false, depthWrite: false }));
    this.sunDisc.renderOrder = -0.5; this.sunDisc.frustumCulled = false; this.sunDisc.layers.set(NOINK); R.add(this.sunDisc);
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    R.add(this.hemi, this.sun, this.sun.target);
    this.cloudMaps = { day: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.day.cloud)), golden: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.golden.cloud)) };
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + 0.3, d = 1500 + (i % 3) * 200;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      const w = 420 + (i % 4) * 90;
      m.position.set(Math.cos(a) * d, 260 + (i % 4) * 90, Math.sin(a) * d); m.scale.set(w, w / 2, 1);
      m.layers.set(NOINK); m.renderOrder = -0.8;
      this.clouds.push(m); R.add(m);
    }

    // ---- static world ----
    setSight(sightLines());
    const b = new Batch();
    const M = {
      grass: lam("grassHD", () => ({ map: grassHD() })),
      field: lam("fieldA", () => ({ color: "#9cbc52" })),
      field2: lam("fieldB", () => ({ color: "#c9b25a" })),
      cobble: lam("cobbleHD", () => ({ map: cobbleHD() })),
      dirt: lam("dirtYard", () => ({ color: "#c9a774" })),
      wall: lam("wallHD", () => ({ map: stoneHD("wallHD", ["#c9bcaa", "#bfb19f", "#d1c5b4", "#b8aa97"], "#958776") })),
      cope: lam("copeHD", () => ({ map: stoneHD("copeHD", ["#e6dccd", "#ddd3c3", "#ece4d6", "#d6cbba"], "#aea293") })),
      wood: lam("woodPost", () => ({ color: "#9a6a45" })),
      sack: lam("sack", () => ({ color: "#d8c49a" })),
      rubble: lam("rubbleStone", () => ({ color: "#b5a690" })),
      beam: lam("charBeam", () => ({ color: "#5a4034" })),
    };
    // ground: big grass disc, warm fields in rings outside the outer wall, cobbles in the district
    b.add(disc(0, 0, 3200, 0, 4), M.grass);
    const fr = rng(5);
    for (let i = 0; i < 70; i++) {
      const a = fr() * Math.PI * 2, d = R_OUT + 50 + fr() * 450, w = 40 + fr() * 70, h = 30 + fr() * 60;
      const g = upQuad(-w / 2, w / 2, -h / 2, h / 2, 0.03 + fr() * 0.02, 1, 1);
      g.rotateY(fr() * Math.PI); g.translate(Math.cos(a) * d, 0, Math.sin(a) * d);
      if (Math.abs(Math.cos(a) * d) < 80 && Math.sin(a) * d > R_OUT && Math.sin(a) * d < 440) continue; // keep the giants' meadow green
      b.add(g, i % 3 ? M.field : M.field2);
    }
    for (let i = 0; i < 60; i++) { // fields inside the walls too (the aerial)
      const a = fr() * Math.PI * 2, d = R_IN + 15 + fr() * (R_OUT - R_IN - 30), w = 25 + fr() * 30, h = 20 + fr() * 25;
      const x = Math.cos(a) * d, z = Math.sin(a) * d;
      if (z > 180 && Math.abs(x) < 90) continue;
      if (Math.hypot(x - YARD[0], z - YARD[2]) < 40) continue;
      const g = upQuad(-w / 2, w / 2, -h / 2, h / 2, 0.03, 1, 1); g.rotateY(fr() * Math.PI); g.translate(x, 0, z);
      b.add(g, i % 3 ? M.field : M.field2);
    }
    b.add(disc(0, 262, 52, 0.02, 4), M.cobble);
    b.add(disc(YARD[0], YARD[2], 22, 0.02, 4), M.dirt);
    // ---- the walls: stone segments around three rings; the breach section of the outer ring is its own piece ----
    const ring = (Rr: number, segs: number, breach: boolean) => {
      for (let i = 0; i < segs; i++) {
        const a = (i / segs) * Math.PI * 2, x = Math.sin(a) * Rr, z = Math.cos(a) * Rr;
        if (breach && Math.abs(x) < 22 && z > 0) continue;
        const L = (2 * Math.PI * Rr) / segs + 0.4;
        const m = new THREE.Matrix4().compose(V(x, 0, z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), a), V(1, 1, 1));
        b.add(boxGeo(V(-L / 2, 0, -WALL_T / 2), V(L / 2, WALL_H, WALL_T / 2), 14), M.wall, m);
        b.add(boxGeo(V(-L / 2, WALL_H, -WALL_T / 2 - 0.4), V(L / 2, WALL_H + 1.0, WALL_T / 2 + 0.4), 2), M.cope, m);
        if (Rr === R_OUT && Math.abs(x) < 120 && z > 0) // crenels on the outer parapet near the gate district
          for (let k = -1; k <= 1; k += 2) b.add(boxGeo(V(k * L / 4 - 0.9, WALL_H + 1.0, WALL_T / 2 - 0.6), V(k * L / 4 + 0.9, WALL_H + 2.4, WALL_T / 2 + 0.4), 2), M.cope, m);
      }
    };
    ring(R_OUT, 220, true); ring(R_MID, 150, false); ring(R_IN, 90, false);
    // central keep inside the inner wall
    const keepM = lam("keepTower", () => ({ map: stoneHD("towerHD") }));
    for (const [x, z, r, h] of [[0, 0, 9, 60], [-22, 10, 6, 44], [20, -12, 6, 48], [8, 24, 5, 40], [-14, -20, 5, 38]] as const) {
      b.add(new THREE.CylinderGeometry(r, r * 1.05, h, 20).translate(x, h / 2, z), keepM);
      b.add(new THREE.ConeGeometry(r * 1.25, r * 2.2, 20).translate(x, h + r * 1.1, z), lam("keepRoof", () => ({ map: roofHD("#6f7fa8", true) })));
    }
    // ---- breach piece (straight, x -22..22 at the outer ring) ----
    const Zc = BREACH[2], Zi = Zc - WALL_T / 2, Zo = Zc + WALL_T / 2;
    const mk = (fn: (bb: Batch) => void) => { const g = new THREE.Group(), bb = new Batch(); fn(bb); bb.build(g); R.add(g); return g; };
    const top = (bb: Batch) => {
      bb.add(boxGeo(V(-22, WALL_H, Zi - 0.4), V(22, WALL_H + 1, Zo + 0.4), 2), M.cope);
      for (let x = -20; x <= 20; x += 5) bb.add(boxGeo(V(x - 0.9, WALL_H + 1, Zo - 0.6), V(x + 0.9, WALL_H + 2.4, Zo + 0.4), 2), M.cope);
    };
    const holeSides = (bb: Batch) => {
      bb.add(boxGeo(V(-22, 0, Zi), V(-HOLE_W / 2, WALL_H, Zo), 14), M.wall);
      bb.add(boxGeo(V(HOLE_W / 2, 0, Zi), V(22, WALL_H, Zo), 14), M.wall);
      bb.add(boxGeo(V(-HOLE_W / 2, HOLE_H, Zi), V(HOLE_W / 2, WALL_H, Zo), 14), M.wall);
      const r = rng(9);
      for (let i = 0; i < 9; i++) { // jagged teeth around the hole
        const x = -HOLE_W / 2 + (i + 0.5) * (HOLE_W / 9), d = 1 + r() * 3.2;
        bb.add(boxGeo(V(x - 0.9, HOLE_H - d, Zi + r()), V(x + 0.9, HOLE_H + 0.1, Zo - r())), M.wall);
      }
      for (const s of [-1, 1]) for (let i = 0; i < 5; i++) {
        const y = 2 + i * 3.6 + r() * 2, d = 0.8 + r() * 2.2, x = s * HOLE_W / 2;
        bb.add(boxGeo(V(s < 0 ? x - 0.1 : x - d, y, Zi + r()), V(s < 0 ? x + d : x + 0.1, y + 2.2, Zo - r())), M.wall);
      }
      for (let i = 0; i < 26; i++) { // rubble spilled into the town
        const x = (r() - 0.5) * 26, z = Zi - 1.5 - r() * 16, s = 0.35 + r() * 1.1;
        const g = new THREE.DodecahedronGeometry(s, 0); g.rotateY(r() * 3); g.rotateX(r());
        bb.add(g.translate(x, s * 0.5, z), M.rubble);
      }
      top(bb);
    };
    this.breach = {
      intact: mk((bb) => { bb.add(boxGeo(V(-22, 0, Zi), V(22, WALL_H, Zo), 14), M.wall); top(bb); }),
      open: mk(holeSides),
      plugged: mk(holeSides),
    };
    const bg = new THREE.IcosahedronGeometry(1, 3);
    { const p = bg.attributes.position as THREE.BufferAttribute, r = rng(21);
      for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Zq = p.getZ(i), k = 1 + 0.1 * Math.sin(X * 7.1 + Y * 3.3) * Math.cos(Zq * 5.7 - X * 2.1) + 0.07 * Math.sin(Y * 11 + Zq * 9); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); }
      bg.computeVertexNormals(); }
    const boulderM = lam("boulderHD", () => ({ map: rep(stoneHD("copeHD"), 2, 2) }));
    const plugB = new THREE.Mesh(bg, boulderM); plugB.scale.set(HOLE_W * 0.62, HOLE_H * 0.62, 8); plugB.position.set(0, HOLE_H * 0.5, Zc - 1.5);
    plugB.castShadow = true; plugB.receiveShadow = true; this.breach.plugged.add(plugB);
    this.boulder = new THREE.Mesh(bg, boulderM); this.boulder.scale.set(HOLE_W * 0.62, HOLE_H * 0.62, 8) ; this.boulder.castShadow = true; this.boulder.receiveShadow = true;
    R.add(this.boulder);
    // crack decal on the inner face
    const cc = document.createElement("canvas"); cc.width = 512; cc.height = 1024;
    this.crackTex = new THREE.CanvasTexture(cc); this.crackTex.colorSpace = THREE.SRGBColorSpace;
    this.crack = new THREE.Mesh(new THREE.PlaneGeometry(20, 40), new THREE.MeshBasicMaterial({ map: this.crackTex, transparent: true, depthWrite: false, fog: true }));
    this.crack.position.set(0, 24, Zi - 0.08); this.crack.rotation.y = Math.PI; this.crack.layers.set(NOINK); this.crack.renderOrder = 2;
    R.add(this.crack);

    // ---- the gate district: painted houses on streets ----
    const hr = rng(33);
    const freeAt = (x: number, z: number, hw: number) =>
      !(Math.abs(x - MARKET[0]) < 14 + hw && Math.abs(z - MARKET[2]) < 12 + hw) && // market square
      !(Math.abs(x) < 6.5 + hw && z > 264) && // main street to the gate
      !(Math.abs(x - STREET[0]) < 3.2 + hw && z > STREET[2] - 12 && z < STREET[2] + 1) && // the boy's street
      !(z > BREACH[2] - WALL_T / 2 - 4 - hw);
    for (let z = 218; z < 290; z += 10.5) for (let x = -72; x < 72; x += 9.5) {
      const w = [7, 8, 9][Math.floor(hr() * 3)], d = 8, h = [7, 8.4, 9.8][Math.floor(hr() * 3)];
      const cx = x + (hr() - 0.5) * 1.2, cz = z + (hr() - 0.5) * 1.2;
      if (!freeAt(cx, cz, 4.5)) continue;
      if (Math.hypot(cx, cz) > R_OUT - 12) continue;
      house(b, cx, cz, Math.abs(cx) < 20 ? (cx > 0 ? -Math.PI / 2 : Math.PI / 2) : Math.PI, w, d, h, Math.floor(hr() * 8), 0);
    }
    // houses flanking the boy's street (one behind his mother, burning)
    house(b, STREET[0] - 6.5, STREET[2] + 4, Math.PI, 8, 8, 8.4, 2, 0);
    house(b, STREET[0] + 6.5, STREET[2] + 4, Math.PI, 8, 8, 7, 5, 0);
    for (const [x, z, yw] of [[-1.2, 2.2, 0.4], [0.2, 2.6, -0.3], [-2.4, 1.6, 1.1]] as const) // fallen roof beams over the mother
      b.add(new THREE.BoxGeometry(4.2, 0.35, 0.35).rotateY(yw).rotateZ(0.12).translate(STREET[0] + x, 0.5, STREET[2] + z), M.beam);
    for (let i = 0; i < 10; i++) { const s = 0.3 + hr() * 0.5; b.add(new THREE.DodecahedronGeometry(s, 0).translate(STREET[0] - 2 + hr() * 4, s * 0.4, STREET[2] + 1 + hr() * 2.5), M.rubble); }
    // market: fountain, stalls, cart, lanterns, banners
    prop(b, kit, "fountain-round", MARKET[0], 0, MARKET[2] + 4, 0.7);
    for (const [n, x, z, yw] of [["stall-red", -10, 246, 0.3], ["stall-green", 10, 247, -0.4], ["stall-red", 11, 258, -1.6], ["stall-green", -11, 259, 1.5], ["stall", -6, 264, 3.1], ["cart", 13, 262, 2.5]] as const)
      prop(b, kit, n, x, 0, z, n === "cart" ? 1.4 : 2.6, yw);
    for (const [x, z] of [[-13, 252], [13, 253]]) prop(b, kit, "lantern", x, 0, z, 3.2);
    for (const [n, x, z] of [["banner-red", -4, 266], ["banner-green", 4, 266]] as const) prop(b, kit, n, x, 0, z, 4.5, 0);
    // ---- far city: plain painted blocks inside the rings ----
    const cityR = rng(77), cw = ["#e3cfa6", "#d8a95f", "#c47a5c", "#ecdab2", "#cc9a6c"], rc = ["#b8644f", "#d27a62", "#8f97a8", "#c9775a"];
    const cwM = cw.map((c) => lam("cw" + c, () => ({ color: c }))), rcM = rc.map((c) => lam("rc" + c, () => ({ color: c })));
    for (let i = 0; i < 1300; i++) {
      const a = cityR() * Math.PI * 2, d = 18 + cityR() * (R_OUT - 30);
      const x = Math.sin(a) * d, z = Math.cos(a) * d;
      if (z > 190 && Math.abs(x) < 85) continue; // the district has real houses
      if (Math.hypot(x - YARD[0], z - YARD[2]) < 30) continue;
      if (Math.abs(d - R_MID) < 9 || Math.abs(d - R_IN) < 9 || d < 32) continue;
      if (cityR() < 0.35 && d > R_MID) continue; // the outer belt is mostly farmland
      const w = 6 + cityR() * 5, dd = 6 + cityR() * 4, h = 5 + cityR() * 5, yaw = a + (cityR() < 0.5 ? 0 : Math.PI / 2);
      const m = new THREE.Matrix4().compose(V(x, 0, z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), yaw), V(1, 1, 1));
      b.add(new THREE.BoxGeometry(w, h, dd).translate(0, h / 2, 0), cwM[i % 5], m);
      const roof = new THREE.ConeGeometry(Math.hypot(w, dd) * 0.55, 3.5, 4).rotateY(Math.PI / 4).scale(w / Math.hypot(w, dd) * 1.4, 1, dd / Math.hypot(w, dd) * 1.4).translate(0, h + 1.75, 0);
      b.add(roof, rcM[i % 4], m);
    }
    // ---- trees: woods outside the wall (the giants' meadow), groves inside ----
    const tr = rng(51), kinds = ["tree_oak", "tree_default", "tree_fat", "tree_cone", "tree-high-round"];
    for (let i = 0; i < 260; i++) {
      const x = (tr() - 0.5) * 220, z = R_OUT + 14 + tr() * 170;
      if (Math.abs(x) < 46 && z < 352) continue; // meadow in front of the wall
      prop(b, kit, kinds[i % 5], x, 0, z, 7 + tr() * 7, tr() * 6);
    }
    for (let i = 0; i < 160; i++) {
      const a = tr() * Math.PI * 2, d = R_OUT + 30 + tr() * 700;
      prop(b, kit, kinds[i % 5], Math.sin(a) * d, 0, Math.cos(a) * d, 8 + tr() * 8, tr() * 6);
    }
    for (let i = 0; i < 60; i++) {
      const a = tr() * Math.PI * 2, d = R_IN + 20 + tr() * 160, x = Math.sin(a) * d, z = Math.cos(a) * d;
      if (z > 190 && Math.abs(x) < 85) continue;
      prop(b, kit, kinds[i % 5], x, 0, z, 6 + tr() * 5, tr() * 6);
    }
    for (const [x, z] of [[-40, 238], [44, 236], [-58, 276], [52, 280]]) prop(b, kit, "tree_oak", x, 0, z, 7.5, 0.4);
    // ---- training yard: wooden dummies + a rail fence ----
    for (let i = 0; i < 6; i++) {
      const x = YARD[0] - 9 + i * 3.6, z = YARD[2] + 11 + (i % 2) * 1.5;
      b.add(new THREE.CylinderGeometry(0.12, 0.14, 2.2, 8).translate(x, 1.1, z), M.wood);
      b.add(new THREE.BoxGeometry(1.4, 0.14, 0.14).translate(x, 1.5, z), M.wood);
      b.add(new THREE.SphereGeometry(0.34, 12, 10).scale(1, 1.25, 1).translate(x, 2.25, z), M.sack);
    }
    for (let i = 0; i < 14; i++) {
      const a = Math.PI * (0.55 + i / 14), x = YARD[0] + Math.cos(a) * 19, z = YARD[2] + Math.sin(a) * -19;
      b.add(new THREE.BoxGeometry(0.16, 1.2, 0.16).translate(x, 0.6, z), M.wood);
    }
    for (const [x, z] of [[-168, -40], [-130, -36], [-176, -78], [-126, -82]]) prop(b, kit, "tree_fat", x, 0, z, 8, 1);
    b.build(R);
    setSight([]);
    // ---- ocean far outside (the last shot) ----
    const oceanM = new THREE.MeshBasicMaterial({ color: untone("#3f7fb6"), fog: true });
    this.ocean = new THREE.Mesh(upQuad(-6000, 6000, 1150, 8000, 0.2, 1, 1), oceanM);
    R.add(this.ocean);
    // ---- ropes (shot 10) ----
    const ropeM = lam("rope", () => ({ color: "#3a2c26" }));
    for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1, 0.06), ropeM); m.visible = false; m.frustumCulled = false; this.ropes.push(m); R.add(m); }
  }

  private shotSun(id: number, s: ShotDef, L: LightPreset) {
    let v = this.sunCache.get(id);
    if (v) return v;
    let fx = 0, fz = 0;
    for (let f = s.a; f < s.b; f += 3) {
      const c = camAt(id, f), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1;
      fx += x / n; fz += z / n;
    }
    const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
    const az = THREE.MathUtils.degToRad(s.sunAz ?? L.az), el = THREE.MathUtils.degToRad(s.sunEl ?? L.el);
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az);
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    this.sunCache.set(id, v);
    return v;
  }

  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, s = SHOTS[id - 1], L = LIGHTS[s.light], SK = SKIES[s.sky];
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.2; cam.far = 9000; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);
    const sunDir = this.shotSun(id, s, L);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    const Rr = THREE.MathUtils.clamp(dist * 1.2 + 10, 14, 260);
    this.sun.position.copy(focus).addScaledVector(sunDir, 600); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 50; sc.far = 1400; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    const lk = SK.lit ?? 1;
    TONE.uLitCol.value.set(L.lit[0] * lk, L.lit[1] * lk, L.lit[2] * lk); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...LOOK[s.light].bounce); TONE.uSat.value = LOOK[s.light].sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    // sky, fog
    const su = this.skyMat.uniforms;
    SK.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = SK.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(SK.c[0], this.fog.color); this.fog.near = s.fogNear ?? L.fogNear; this.fog.far = s.fogFar ?? L.fogFar;
    scene.fog = this.fog; scene.background = null;
    const showSun = s.light === "golden" && s.sky !== "storm" && s.sky !== "smoke";
    this.sunDisc.visible = showSun;
    if (showSun) { this.sunDisc.position.copy(cam.position).addScaledVector(sunDir, 3000); this.sunDisc.scale.setScalar(2 * 3000 * Math.tan(THREE.MathUtils.degToRad(1.8))); }
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i], mat = m.material as THREE.MeshBasicMaterial;
      m.lookAt(cam.position.x, m.position.y, cam.position.z);
      mat.map = this.cloudMaps[SK.cloud][i % 4]; mat.color.setScalar(SK.cloudK);
    }
    this.ocean.visible = id === 2 || id === 13;
    // ---- cast + state ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const st = stage(id, t, { pos: cam.position, right, fov: c.fov, sun: sunDir });
    for (const k of ["intact", "open", "plugged"] as const) this.breach[k].visible = st.hole === k;
    this.boulder.visible = !!st.boulder;
    if (st.boulder) { this.boulder.position.set(...st.boulder); this.boulder.rotation.set(0.1, t * 0.1, 0.05); }
    // crack grows on "بشکنه" (3.66 s)
    const ck = id === 1 ? Math.round(Math.min(1, Math.max(0, (t - 3.55) / 0.9)) * 12) / 12 : -1;
    this.crack.visible = ck > 0;
    if (ck > 0 && ck !== this.crackK) {
      const g = (this.crackTex.image as HTMLCanvasElement).getContext("2d")!;
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 512, 1024); g.setTransform(0.5, 0, 0, 0.5, 0, 0);
      fxCrack(new Pen(g), ck); this.crackTex.needsUpdate = true; this.crackK = ck;
    }
    st.ropes.forEach(([a, bb], i) => {
      const m = this.ropes[i]; if (!m) return;
      const A = V(...a), B = V(...bb), len = A.distanceTo(B);
      m.visible = true; m.position.copy(A).add(B).multiplyScalar(0.5); m.scale.set(1, len, 1);
      m.quaternion.setFromUnitVectors(V(0, 1, 0), B.clone().sub(A).normalize());
    });
    for (let i = st.ropes.length; i < this.ropes.length; i++) this.ropes[i].visible = false;
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    let ai = 0;
    const used: Actor[] = [];
    for (const p of st.places) {
      const sc2 = p.scale ?? 1;
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y + 1.1 * sc2, p.z), 1.6 * sc2 + 1))) continue;
      const a = this.actor(ai++);
      const [w, h, k] = p.size ?? [300, 500, 0.5];
      a.r = this.pool.req(p.key, w, h, k, p.draw);
      a.mesh.visible = true;
      a.mesh.position.set(p.x, p.y, p.z);
      a.mesh.rotation.set(0, p.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.roll ?? 0);
      a.mesh.scale.set(p.mirror ? -sc2 : sc2, sc2, sc2);
      a.mesh.castShadow = !!p.shadow && L.actorShadow;
      used.push(a);
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;
    let fi = 0;
    const fused: Fx[] = [];
    for (const p of st.fx) {
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y, p.z), Math.max(p.w, p.h)))) continue;
      const ef = this.fx(fi++);
      ef.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw);
      ef.use(!!p.soft);
      ef.mesh.visible = true;
      ef.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) ef.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      else { ef.mesh.quaternion.copy(cam.quaternion); ef.mesh.rotateZ(p.rot ?? 0); }
      ef.mesh.scale.set(p.w, p.h, 1);
      fused.push(ef);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (const a of used) a.bind();
    for (const ef of fused) ef.bind();
    return focus;
  }
}
