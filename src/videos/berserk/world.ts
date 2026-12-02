// The Berserk short's world: eight places built once (each its own group, shown only in its shots), a sky dome with a
// palette per mood, the red eclipse, a night sky with moon and stars, the cast cards, effect cards, particles and glows.
// update(id, f, camera) poses everything for shot `id` at frame f (pure function of id + f).
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { staticFile } from "remotion";
import { Batch, boxGeo, V, lam, Kit, prop, setSight } from "./build";
import { ctex, stoneHD, cobbleHD, grassHD, rep } from "./paint";
import { Pen } from "./toon";
import { LIGHTS, LOOK } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { CARD_K } from "./cardshade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage, WIDE } from "./cast";
import { Particles, Glows, Glow, Pt, stars } from "./fx3d";
import { fxCrown } from "./chars";
import { Q } from "./quality";
import { FPS, SHOTS, camAt, V3, Sky, Loc, ALTAR, ALTAR_TOP, FIELD, FIELD2, CAMP, BALC, FARC, ROAD, CELL, RUINS, NIGHT } from "./story";

// ---------------- assets (CC0 Kenney kits) ----------------
const TOWN_KIT = ["rock-large", "rock-wide", "rock-small", "fence-broken", "cart", "wall-broken", "pillar-stone", "tree-crooked", "tree-high-crooked", "wheel", "stall"];
let kitP: Promise<Kit> | null = null;
export const loadKit = () => {
  if (!kitP) {
    const loader = new GLTFLoader();
    const one = (n: string, path: string) => loader.loadAsync(staticFile(path)).then((g) => [n, g.scene] as const).catch(() => [n, null] as const);
    kitP = Promise.all(TOWN_KIT.map((n) => one(n, `kenney/town/${n}.glb`)))
      .then((list) => Object.fromEntries(list.filter((e) => e[1]).map(([n, s]) => [n, s!])) as Kit);
  }
  return kitP;
};

// ---------------- sky palettes (on-screen colours, 5 stops by elevation in degrees) ----------------
const SKIES: Record<Sky, { c: string[]; e: number[] }> = {
  eclipse: { c: ["#7a1a1c", "#561216", "#350b12", "#1e070d", "#0d0308"], e: [0, 5, 12, 24, 50] },
  battle: { c: ["#d0b49c", "#b79c8c", "#8f7c7a", "#6a5e66", "#4a4450"], e: [0, 4, 10, 22, 45] },
  dusk: { c: ["#ffab5e", "#f07c45", "#b84a3e", "#6a2c44", "#2c1a34"], e: [0, 4, 10, 22, 45] },
  night: { c: ["#33447a", "#25335f", "#18234a", "#0f1734", "#080d20"], e: [0, 4, 10, 22, 50] },
  night2: { c: ["#2a3a66", "#1c2a52", "#121d3e", "#0b132c", "#05091a"], e: [0, 4, 10, 22, 50] },
  dawn: { c: ["#ffe0a8", "#ffc48e", "#e8a29a", "#9a94bc", "#5a6aa4"], e: [0, 3, 9, 20, 45] },
  ruins: { c: ["#7a4434", "#5a3430", "#3a262c", "#241a22", "#140f16"], e: [0, 4, 10, 22, 45] },
  none: { c: ["#000000", "#000000", "#000000", "#000000", "#000000"], e: [0, 4, 10, 22, 45] },
};
const ECLIPSE_POS = new THREE.Vector3(0, 150, -400);
const MOON_DIR = new THREE.Vector3(-0.35, 0.42, -0.84).normalize();

const rng = (seed: number) => { let s = seed % 2147483647 || 1; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; };
const disc = (cx: number, cz: number, r: number, y: number, tile: number) => {
  const g = new THREE.CircleGeometry(r, 64); g.rotateX(-Math.PI / 2); g.translate(cx, y, cz);
  const p = g.attributes.position as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / tile, p.getZ(i) / tile);
  return g;
};
const rock = (r: () => number, s: number) => {
  const g = new THREE.DodecahedronGeometry(s, 1);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const k = 0.8 + 0.4 * r(); p.setXYZ(i, p.getX(i) * k, p.getY(i) * (0.6 + 0.3 * k), p.getZ(i) * k); }
  g.computeVertexNormals(); return g;
};
/** bare dead tree: trunk + a few crooked branches */
const deadTree = (b: Batch, m: THREE.Material, x: number, z: number, h: number, seed: number) => {
  const r = rng(seed);
  b.add(new THREE.CylinderGeometry(0.08 * h / 4, 0.16 * h / 4, h, 7).translate(x, h / 2, z), m);
  for (let i = 0; i < 4; i++) {
    const y = h * (0.45 + 0.13 * i), a = r() * Math.PI * 2, L = h * (0.25 + 0.2 * r());
    const g = new THREE.CylinderGeometry(0.02 * h / 4, 0.06 * h / 4, L, 5).translate(0, L / 2, 0).rotateZ(0.9 + 0.4 * r()).rotateY(a).translate(x, y, z);
    b.add(g, m);
  }
};
const tent = (b: Batch, m: THREE.Material, mStripe: THREE.Material, x: number, z: number, s: number, yaw: number) => {
  const mm = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, 0, z);
  b.add(new THREE.ConeGeometry(1.6 * s, 2.4 * s, 8, 1, true).translate(0, 1.2 * s, 0), m, mm);
  b.add(new THREE.CylinderGeometry(0.035, 0.035, 0.8 * s, 6).translate(0, 2.7 * s, 0), mStripe, mm);
  b.add(new THREE.ConeGeometry(1.62 * s, 0.5 * s, 8, 1, true).translate(0, 0.25 * s + 1.55 * s, 0), mStripe, mm);
};

/** muddy, trampled battlefield ground */
const mudTex = () => ctex("mudHD", 1024, 1024, (g, r) => {
  g.fillStyle = "#7a6a52"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 260; i++) { const x = r() * 1024, y = r() * 1024, rr = 10 + r() * 60; g.fillStyle = ["#6a5a46", "#86765a", "#5e5040", "#7c7a52"][i % 4]; g.globalAlpha = 0.35; g.beginPath(); g.ellipse(x, y, rr, rr * 0.6, r() * 3, 0, Math.PI * 2); g.fill(); }
  g.globalAlpha = 0.7; g.strokeStyle = "#6f7a46"; g.lineWidth = 2;
  for (let i = 0; i < 500; i++) { const x = r() * 1024, y = r() * 1024; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 6, y - 8 - r() * 8); g.stroke(); }
  g.globalAlpha = 1;
});
export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = []; private wides: Actor[] = [];
  private fxs: Fx[] = [];
  private sun: THREE.DirectionalLight; private hemi: THREE.HemisphereLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#000", 25, 420);
  private groups: Record<Loc, THREE.Group>;
  private add2: Particles; private dark2: Particles; private starPts: Particles; private glows: Glows;
  private eclipse: THREE.Group; private moon: THREE.Group; private crown: THREE.Sprite; private castleGlow: THREE.Sprite;
  private gate: THREE.Group; private door: THREE.Group; private shaft: THREE.Mesh;
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();
  private sunCache = new Map<number, THREE.Vector3>();

  constructor(kit: Kit) {
    const R = this.root;
    // ---- sky ----
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() },
        c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el));
          c = mix(c, c2, smoothstep(e.x, e.y, el)); c = mix(c, c3, smoothstep(e.y, e.z, el)); c = mix(c, c4, smoothstep(e.z, e.w, el));
          gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(4000, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK); R.add(this.sky);
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 0.5);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(Q().shadowMap, Q().shadowMap);
    R.add(this.hemi, this.sun, this.sun.target);
    // eclipse: a blazing red corona, a black disc, a thin hot rim
    const spr = (col: THREE.Color, add: boolean, tex: "radial" | "disc" | "ring", order: number) => {
      const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d")!;
      if (tex === "disc") { g.fillStyle = "#fff"; g.beginPath(); g.arc(128, 128, 124, 0, Math.PI * 2); g.fill(); }
      else {
        const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
        if (tex === "ring") { gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.42, "rgba(255,255,255,0)"); gr.addColorStop(0.47, "rgba(255,255,255,1)"); gr.addColorStop(0.56, "rgba(255,255,255,0.25)"); gr.addColorStop(1, "rgba(255,255,255,0)"); }
        else { gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.3, "rgba(255,255,255,0.5)"); gr.addColorStop(0.6, "rgba(255,255,255,0.12)"); gr.addColorStop(1, "rgba(255,255,255,0)"); }
        g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
      }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, color: col, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, transparent: true, depthWrite: false, depthTest: true, fog: false }));
      s.renderOrder = order; s.layers.set(NOINK); s.frustumCulled = false; return s;
    };
    this.eclipse = new THREE.Group();
    const corona = spr(new THREE.Color(5, 0.5, 0.35), true, "radial", -0.7); corona.scale.setScalar(260);
    const corona2 = spr(new THREE.Color(2, 0.15, 0.1), true, "radial", -0.69); corona2.scale.setScalar(520);
    const blackD = spr(new THREE.Color(0, 0, 0), false, "disc", -0.6); blackD.scale.setScalar(78);
    const rim = spr(new THREE.Color(10, 2.2, 1.2), true, "ring", -0.5); rim.scale.setScalar(168);
    this.eclipse.add(corona2, corona, blackD, rim); this.eclipse.position.copy(ECLIPSE_POS); R.add(this.eclipse);
    this.moon = new THREE.Group();
    const mh = spr(new THREE.Color(0.9, 1.0, 1.5), true, "radial", -0.7); mh.scale.setScalar(260);
    const md = spr(new THREE.Color(2.4, 2.5, 2.8), false, "disc", -0.6); md.scale.setScalar(60);
    this.moon.add(mh, md); R.add(this.moon);
    const crownTex = ctex("crownTex", 600, 400, (g) => { fxCrown(new Pen(g)); });
    this.crown = new THREE.Sprite(new THREE.SpriteMaterial({ map: crownTex, color: new THREE.Color(4, 3, 1.6), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false }));
    this.crown.layers.set(NOINK); this.crown.renderOrder = 6; this.crown.frustumCulled = false; this.crown.scale.set(76, 50, 1); this.crown.position.set(FARC[0], 86, FARC[2] - 40); R.add(this.crown);
    this.castleGlow = spr(new THREE.Color(3, 2.2, 1.0), true, "radial", 5); this.castleGlow.scale.setScalar(170); this.castleGlow.position.set(FARC[0], 52, FARC[2] - 60); R.add(this.castleGlow);
    // particles
    const P = Q().particles;
    this.add2 = new Particles(R, Math.round(3000 * Math.max(1, P)), true);
    this.dark2 = new Particles(R, Math.round(2000 * Math.max(1, P)), false);
    this.starPts = new Particles(R, 900, true, 0.8);
    this.glows = new Glows(R);

    // ---- places ----
    const G = (): THREE.Group => { const g = new THREE.Group(); R.add(g); return g; };
    this.groups = { altar: G(), field: G(), camp: G(), balc: G(), road: G(), cell: G(), ruins: G(), night: G() };
    setSight([]);
    const M = {
      rockD: lam("rockDark", () => ({ map: stoneHD("rockDarkHD", ["#5a4a4c", "#52444a", "#62524f", "#4a3e44"], "#3a3036") })),
      mud: lam("mudField", () => ({ map: mudTex() })),
      dusk: lam("duskGrass", () => ({ map: grassHD(), color: "#b49470" })),
      dawn: lam("dawnGrass", () => ({ map: grassHD(), color: "#c8c09a" })),
      nightG: lam("nightGrass", () => ({ map: grassHD(), color: "#6a7a8a" })),
      ash: lam("ash", () => ({ color: "#5a4c48" })),
      dirt: lam("roadDirt", () => ({ color: "#b48f68" })),
      wood: lam("woodDark", () => ({ color: "#6a4a34" })),
      deadwood: lam("deadwood", () => ({ color: "#4a3a34" })),
      tent: lam("tentCanvas", () => ({ color: "#d9c7a0" })),
      tentS: lam("tentStripe", () => ({ color: "#2c3f6e" })),
      stone: lam("castleStone", () => ({ map: stoneHD("castleHD", ["#b8b2aa", "#aca69e", "#c2bcb3", "#a29c94"], "#86807a") })),
      cellW: lam("cellWall", () => ({ map: rep(stoneHD("cellHD", ["#7c8088", "#72767e", "#868a92", "#6a6e76"], "#4a4e56"), 1, 1) })),
      cellF: lam("cellFloor", () => ({ map: cobbleHD(), color: "#8890a0" })),
      iron: lam("iron", () => ({ color: "#3a3c42" })),
      roof: lam("roofSlate", () => ({ color: "#3e4660" })),
    };
    const r = rng(7);
    // -- altar: rocky hill with steps, a slab, broken pillars, spires --
    {
      const b = new Batch(), A = ALTAR;
      b.add(disc(A[0], A[2], 300, 0, 6), M.rockD);
      b.add(new THREE.CylinderGeometry(7, 12, ALTAR_TOP, 20).translate(A[0], ALTAR_TOP / 2, A[2] - 1), M.rockD);
      for (let i = 0; i < 12; i++) b.add(boxGeo(V(A[0] - 1.3, 0, A[2] + 13.2 - i * 0.62), V(A[0] + 1.3, (i + 1) * ALTAR_TOP / 12, A[2] + 13.82 - i * 0.62), 2), M.stone);
      b.add(boxGeo(V(A[0] - 1.4, ALTAR_TOP, A[2] - 0.9), V(A[0] + 1.4, ALTAR_TOP + 0.6, A[2] + 0.9), 2), M.stone);
      for (const [x, z, h] of [[-4.5, -2, 3.2], [4.4, -2.4, 2.2], [-3.6, -5.5, 4], [3.8, -5.2, 1.4]]) b.add(new THREE.CylinderGeometry(0.45, 0.5, h, 10).translate(A[0] + x, ALTAR_TOP + h / 2, A[2] + z), M.stone);
      for (let i = 0; i < 40; i++) { const a = r() * Math.PI * 2, d = 9 + r() * 30; b.add(rock(r, 0.4 + r() * 1.6).translate(A[0] + Math.cos(a) * d, 0.2, A[2] + Math.sin(a) * d - 4), M.rockD); }
      for (let i = 0; i < 26; i++) { const a = Math.PI * (1.1 + r() * 0.8), d = 60 + r() * 140, h = 20 + r() * 50; b.add(new THREE.ConeGeometry(4 + r() * 6, h, 7).translate(A[0] + Math.cos(a) * d, h / 2, A[2] + Math.sin(a) * d), M.rockD); }
      b.build(this.groups.altar);
    }
    // -- field: smoky plain, rocks, broken fences, carts, spears, dead trees, hills --
    {
      const b = new Batch();
      b.add(disc(420, 0, 320, 0, 5), M.mud);
      for (let i = 0; i < 60; i++) {
        const x = 380 + r() * 90, z = -40 + r() * 34;
        if (Math.abs(z) < 7 && x > 390 && x < 450) continue;
        const k = i % 6;
        if (k === 0) prop(b, kit, "rock-large", x, 0, z, 1 + r() * 1.5, r() * 6);
        else if (k === 1) prop(b, kit, "fence-broken", x, 0, z, 1.0, r() * 6);
        else if (k === 2) prop(b, kit, "cart", x, 0, z, 1.4, r() * 6);
        else if (k === 3) deadTree(b, M.deadwood, x, z, 3 + r() * 3, i);
        else { const g = new THREE.CylinderGeometry(0.025, 0.03, 2.2, 5).translate(0, 1.1, 0).rotateZ((r() - 0.5) * 0.9).rotateX((r() - 0.5) * 0.6).translate(x, -0.2, z); b.add(g, M.wood); }
      }
      for (let i = 0; i < 18; i++) { const x = 340 + i * 12 + r() * 6, z = -120 - r() * 60, s = 30 + r() * 30; b.add(new THREE.SphereGeometry(s, 16, 8).scale(1.6, 0.35, 1).translate(x, 0, z), M.mud); }
      b.build(this.groups.field);
    }
    // -- camp: tents, fire rings, logs, trees --
    {
      const b = new Batch(), C0 = CAMP;
      b.add(disc(C0[0], C0[2], 260, 0, 5), M.dusk);
      const ring = (x: number, z: number) => { for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; b.add(rock(r, 0.13).translate(x + Math.cos(a) * 0.5, 0.06, z + Math.sin(a) * 0.5), M.rockD); }
        for (let i = 0; i < 3; i++) b.add(new THREE.CylinderGeometry(0.06, 0.06, 0.8, 6).rotateZ(Math.PI / 2).rotateY(i * 1.05).translate(x, 0.08, z), M.wood); };
      ring(C0[0] + 0.9, C0[2] + 0.6); ring(C0[0] - 5, C0[2] - 6); ring(C0[0] + 5, C0[2] - 7); ring(C0[0], C0[2] - 12);
      b.add(new THREE.CylinderGeometry(0.18, 0.2, 3.4, 10).rotateZ(Math.PI / 2).translate(C0[0], 0.18, C0[2] - 1.3), M.wood);
      for (let i = 0; i < 14; i++) { const a = Math.PI * (1.05 + 0.9 * (i / 13)), d = 9 + (i % 3) * 4 + r() * 2; tent(b, M.tent, M.tentS, C0[0] + Math.cos(a) * d, C0[2] + Math.sin(a) * d * 0.9 - 3, 1 + r() * 0.3, r() * 6); }
      for (let i = 0; i < 40; i++) { const a = r() * Math.PI * 2, d = 26 + r() * 60; prop(b, kit, i % 2 ? "tree_cone" : "tree_oak", C0[0] + Math.cos(a) * d, 0, C0[2] + Math.sin(a) * d - 10, 6 + r() * 6, r() * 6); }
      b.build(this.groups.camp);
    }
    // -- balcony + far castle --
    {
      const b = new Batch(), B0 = BALC;
      b.add(new THREE.CylinderGeometry(5, 5.4, B0[1], 24).translate(B0[0], B0[1] / 2, B0[2] + 3.5), M.stone);
      b.add(boxGeo(V(B0[0] - 3.2, B0[1] - 0.4, B0[2] - 1.4), V(B0[0] + 3.2, B0[1], B0[2] + 6), 2), M.stone);
      for (let i = 0; i <= 12; i++) b.add(new THREE.CylinderGeometry(0.07, 0.09, 0.9, 8).translate(B0[0] - 3 + i * 0.5, B0[1] + 0.45, B0[2] - 1.25), M.stone);
      b.add(boxGeo(V(B0[0] - 3.2, B0[1] + 0.9, B0[2] - 1.42), V(B0[0] + 3.2, B0[1] + 1.05, B0[2] - 1.08), 2), M.stone);
      // the wall + arch behind him
      b.add(boxGeo(V(B0[0] - 4, B0[1], B0[2] + 5.4), V(B0[0] - 0.9, B0[1] + 4.5, B0[2] + 5.8), 3), M.stone);
      b.add(boxGeo(V(B0[0] + 0.9, B0[1], B0[2] + 5.4), V(B0[0] + 4, B0[1] + 4.5, B0[2] + 5.8), 3), M.stone);
      b.add(boxGeo(V(B0[0] - 0.9, B0[1] + 3, B0[2] + 5.4), V(B0[0] + 0.9, B0[1] + 4.5, B0[2] + 5.8), 3), M.stone);
      b.add(disc(B0[0], B0[2] - 100, 900, 0, 6), M.nightG);
      for (let i = 0; i < 70; i++) { const x = (r() - 0.5) * 500, z = B0[2] - 30 - r() * 400; prop(b, kit, "tree_cone", x, 0, z, 8 + r() * 8, r() * 6); }
      // the shining castle: towers, walls, roofs
      const C = FARC;
      const tower = (x: number, z: number, rr: number, h: number) => { b.add(new THREE.CylinderGeometry(rr, rr * 1.05, h, 16).translate(C[0] + x, h / 2, C[2] + z), M.stone); b.add(new THREE.ConeGeometry(rr * 1.3, rr * 2.6, 16).translate(C[0] + x, h + rr * 1.3, C[2] + z), M.roof); };
      tower(0, 0, 9, 70); tower(-30, 10, 6, 46); tower(30, 8, 6, 50); tower(-16, -14, 5, 56); tower(18, -16, 5, 52);
      b.add(boxGeo(V(C[0] - 30, 0, C[2] + 4), V(C[0] + 30, 24, C[2] + 12), 6), M.stone);
      b.build(this.groups.balc);
      const win = new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 3.6, 1.6), fog: false });
      const wb = new THREE.Group();
      for (let i = 0; i < 60; i++) { const tw = [[0, 0, 9, 70], [-30, 10, 6, 46], [30, 8, 6, 50], [-16, -14, 5, 56], [18, -16, 5, 52]][i % 5], y = 10 + r() * (tw[3] - 14), a = Math.PI * (0.25 + 0.5 * r());
        const m = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.8, 0.4), win); m.position.set(C[0] + tw[0] + Math.cos(a) * tw[2], y, C[2] + tw[1] + Math.sin(a) * tw[2]); m.layers.set(NOINK); wb.add(m); }
      this.groups.balc.add(wb);
    }
    // -- dawn road: road strip, fences, trees, the camp behind him --
    {
      const b = new Batch(), R0 = ROAD;
      b.add(disc(R0[0], R0[2] - 100, 500, 0, 5), M.dawn);
      const road = new THREE.PlaneGeometry(3.2, 260); road.rotateX(-Math.PI / 2); road.translate(R0[0], 0.02, R0[2] - 110); b.add(road, M.dirt);
      for (let i = 0; i < 50; i++) { const s = i % 2 ? 1 : -1, z = R0[2] + 6 - i * 5 - r() * 2, x = R0[0] + s * (3 + r() * 6); if (i % 3) prop(b, kit, "tree_oak", x + s * 3, 0, z, 5 + r() * 4, r() * 6); else prop(b, kit, "fence-broken", x - s * 1, 0, z, 0.9, Math.PI / 2); }
      for (let i = 0; i < 10; i++) tent(b, M.tent, M.tentS, R0[0] - 9 + i * 2.2 + r(), R0[2] + 19 + (i % 3) * 2.5, 0.9 + r() * 0.3, r() * 6);
      for (let i = 0; i < 14; i++) { const x = R0[0] - 200 + i * 30, z = R0[2] - 260 - r() * 60, s = 40 + r() * 40; b.add(new THREE.SphereGeometry(s, 16, 8).scale(1.4, 0.4, 1).translate(x, 0, z), M.dawn); }
      b.build(this.groups.road);
    }
    // -- the cell: four walls (a window high in the right wall, a door in the front wall), floor, ceiling --
    {
      const b = new Batch(), C = CELL, x0 = C[0] - 3, x1 = C[0] + 3, z0 = C[2] - 3, z1 = C[2] + 3, H = 5;
      b.add(boxGeo(V(x0 - 0.4, -0.3, z0 - 0.4), V(x1 + 0.4, 0, z1 + 0.4), 2), M.cellF);
      b.add(boxGeo(V(x0 - 0.4, H, z0 - 0.4), V(x1 + 0.4, H + 0.4, z1 + 0.4), 2), M.cellW);
      b.add(boxGeo(V(x0 - 0.4, 0, z0 - 0.4), V(x1 + 0.4, H, z0), 2), M.cellW); // back
      b.add(boxGeo(V(x0 - 0.4, 0, z0), V(x0, H, z1), 2), M.cellW); // left
      // right wall with a window opening (y 3.4..4.2, z -2.6..-1.8)
      const wz0 = C[2] - 2.65, wz1 = C[2] - 1.85, wy0 = 3.4, wy1 = 4.2;
      b.add(boxGeo(V(x1, 0, z0), V(x1 + 0.4, wy0, z1), 2), M.cellW);
      b.add(boxGeo(V(x1, wy1, z0), V(x1 + 0.4, H, z1), 2), M.cellW);
      b.add(boxGeo(V(x1, wy0, z0), V(x1 + 0.4, wy1, wz0), 2), M.cellW);
      b.add(boxGeo(V(x1, wy0, wz1), V(x1 + 0.4, wy1, z1), 2), M.cellW);
      for (let i = 1; i < 4; i++) b.add(new THREE.CylinderGeometry(0.025, 0.025, wy1 - wy0, 6).translate(x1 + 0.2, (wy0 + wy1) / 2, wz0 + i * 0.2), M.iron);
      // front wall with a door opening (x -0.6..0.6, y 0..2.3)
      b.add(boxGeo(V(x0 - 0.4, 0, z1), V(C[0] - 0.6, H, z1 + 0.4), 2), M.cellW);
      b.add(boxGeo(V(C[0] + 0.6, 0, z1), V(x1 + 0.4, H, z1 + 0.4), 2), M.cellW);
      b.add(boxGeo(V(C[0] - 0.6, 2.3, z1), V(C[0] + 0.6, H, z1 + 0.4), 2), M.cellW);
      for (const sx of [-1.2, 1.2]) for (const y of [1.8, 2.9]) b.add(new THREE.TorusGeometry(0.09, 0.025, 6, 12).translate(C[0] + sx, y, z0 + 0.03), M.iron); // wall rings
      b.add(boxGeo(V(C[0] - 1.2, 0.5, z0 + 0.0), V(C[0] + 1.2, 0.56, z0 + 0.4), 1), M.wood);
      b.build(this.groups.cell);
      // the warm corridor beyond the door (self-lit) and the door leaf
      const cor = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 2.4), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 1.5, 0.7), fog: false }));
      cor.position.set(C[0], 1.15, z1 + 0.9); cor.rotation.y = Math.PI; cor.layers.set(NOINK); this.groups.cell.add(cor);
      this.door = new THREE.Group(); this.door.position.set(C[0] - 0.6, 0, z1 + 0.2);
      const leaf = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.3, 0.1).translate(0.6, 1.15, 0), M.wood); leaf.castShadow = true; leaf.receiveShadow = true; this.door.add(leaf);
      for (const y of [0.5, 1.8]) { const s = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.08, 0.12).translate(0.6, y, 0), M.iron); s.castShadow = true; this.door.add(s); }
      this.groups.cell.add(this.door);
      // the barred gate that slams down in front of him
      this.gate = new THREE.Group();
      for (let i = 0; i <= 28; i++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 3.2, 6).translate(x0 + 0.1 + i * 0.207, 1.6, 0), M.iron); m.castShadow = true; this.gate.add(m); }
      for (const y of [0.25, 1.6, 2.95]) { const m = new THREE.Mesh(new THREE.BoxGeometry(6, 0.07, 0.07).translate(C[0], y, 0), M.iron); m.castShadow = true; this.gate.add(m); }
      this.gate.position.set(0, 0, C[2] + 1.6); this.groups.cell.add(this.gate);
      // the shaft of light through the window: a soft additive beam
      const len = 4.6, beam = new THREE.CylinderGeometry(0.42, 0.62, len, 24, 1, true); beam.translate(0, -len / 2, 0);
      this.shaft = new THREE.Mesh(beam, new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
        uniforms: { uCol: { value: new THREE.Color(0.55, 0.7, 1.0) }, uA: { value: 0.32 } },
        vertexShader: "varying vec2 vU; varying vec3 vN; varying vec3 vV; void main(){ vU = uv; vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }",
        fragmentShader: "uniform vec3 uCol; uniform float uA; varying vec2 vU; varying vec3 vN; varying vec3 vV; void main(){ float edge = pow(abs(dot(vN, vV)), 1.5); float k = smoothstep(0.0, 0.25, vU.y) * smoothstep(1.0, 0.7, vU.y) * 0.5 + 0.5 * smoothstep(0.0, 0.2, vU.y); gl_FragColor = vec4(uCol * uA * edge * k, 1.0); }",
      }));
      const top = V(x1 + 0.2, 3.8, C[2] - 2.25), bot = V(C[0] + 0.1, 0.0, C[2] - 2.0);
      this.shaft.position.copy(top); this.shaft.quaternion.setFromUnitVectors(V(0, -1, 0), bot.clone().sub(top).normalize());
      this.shaft.scale.set(1, top.distanceTo(bot) / len, 1); this.shaft.layers.set(NOINK); this.shaft.renderOrder = 7; this.groups.cell.add(this.shaft);
    }
    // -- ruins: broken walls, fallen columns, rubble, dead trees --
    {
      const b = new Batch(), U = RUINS;
      b.add(disc(U[0], U[2], 260, 0, 5), M.ash);
      for (let i = 0; i < 16; i++) {
        const x = U[0] - 18 + r() * 36, z = U[2] - 4 - r() * 22, w = 2 + r() * 4, h = 1.2 + r() * 4;
        if (Math.abs(x - U[0]) < 3 && z > U[2] - 6) continue;
        const yaw = r() * 3, m = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, 0, z);
        b.add(boxGeo(V(-w / 2, 0, -0.35), V(w / 2, h, 0.35), 2), M.stone, m);
        for (let k = 0; k < 4; k++) b.add(boxGeo(V(-w / 2 + k * w / 4, h, -0.35), V(-w / 2 + (k + 1) * w / 4 - 0.1, h + r() * 1.4, 0.35), 2), M.stone, m);
      }
      for (let i = 0; i < 6; i++) b.add(new THREE.CylinderGeometry(0.4, 0.4, 3 + r() * 3, 10).rotateZ(Math.PI / 2).rotateY(r() * 3).translate(U[0] - 10 + r() * 20, 0.4, U[2] - 3 - r() * 12), M.stone);
      for (let i = 0; i < 50; i++) b.add(rock(r, 0.15 + r() * 0.5).translate(U[0] - 12 + r() * 24, 0.05, U[2] + 3 - r() * 18), M.stone);
      for (let i = 0; i < 8; i++) deadTree(b, M.deadwood, U[0] - 25 + r() * 50, U[2] - 15 - r() * 25, 4 + r() * 4, 100 + i);
      b.build(this.groups.ruins);
    }
    // -- night landscape: hills, a path, dead trees, rocks --
    {
      const b = new Batch(), N0 = NIGHT;
      b.add(disc(N0[0], N0[2], 700, 0, 5), M.nightG);
      const path = new THREE.PlaneGeometry(2.4, 300); path.rotateX(-Math.PI / 2); path.rotateY(Math.atan2(0.95, -0.32) + Math.PI); path.translate(N0[0] + 60, 0.02, N0[2] - 20); b.add(path, M.dirt);
      for (let i = 0; i < 16; i++) { const a = Math.PI * (0.15 + 1.1 * r()) - Math.PI * 0.9, s = 30 + r() * 50, d = 160 + s * 1.6 + r() * 200; b.add(new THREE.SphereGeometry(s, 16, 8).scale(1.5, 0.35, 1).translate(N0[0] + Math.cos(a) * d, 0, N0[2] + Math.sin(a) * d), M.nightG); }
      for (let i = 0; i < 24; i++) deadTree(b, M.deadwood, N0[0] - 30 + r() * 80, N0[2] + (r() < 0.5 ? -1 : 1) * (5 + r() * 25), 3 + r() * 4, 200 + i);
      for (let i = 0; i < 40; i++) b.add(rock(r, 0.3 + r() * 1.2).translate(N0[0] - 30 + r() * 90, 0.1, N0[2] - 30 + r() * 60), M.rockD);
      b.build(this.groups.night);
    }
  }

  private shotSun(id: number): THREE.Vector3 {
    let v = this.sunCache.get(id);
    if (v) return v;
    const s = SHOTS[id - 1], L = LIGHTS[s.light];
    if (s.loc === "cell") v = new THREE.Vector3(3.0, 3.0, -0.4).normalize(); // through the window
    else if (s.loc === "altar") v = ECLIPSE_POS.clone().sub(new THREE.Vector3(...ALTAR)).setY(60).normalize();
    else {
      let fx = 0, fz = 0;
      for (let f = s.a; f < s.b; f += 3) { const c = camAt(id, f), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1; fx += x / n; fz += z / n; }
      const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
      const az = THREE.MathUtils.degToRad(s.sunAz ?? L.az), el = THREE.MathUtils.degToRad(s.sunEl ?? L.el);
      const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az);
      v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    }
    this.sunCache.set(id, v);
    return v;
  }

  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private wide(i: number) { while (this.wides.length <= i) this.wides.push(new Actor(this.root, WIDE)); return this.wides[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene, renderH: number, fRef = f) {
    const t = f / FPS, s = SHOTS[id - 1], L = LIGHTS[s.light], SK = SKIES[s.sky];
    const c = camAt(id, f, Q().shake, fRef);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.05; cam.far = 9000; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);
    for (const k of Object.keys(this.groups) as Loc[]) this.groups[k].visible = k === s.loc;
    const sunDir = this.shotSun(id);
    this.hemi.intensity = 0.3;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    const indoor = s.loc === "cell";
    const Rr = indoor ? 6 : THREE.MathUtils.clamp(dist * 1.2 + 10, 14, 220);
    const sc0 = indoor ? V(CELL[0], 2, CELL[2]) : focus;
    this.sun.position.copy(sc0).addScaledVector(sunDir, indoor ? 40 : 600); this.sun.target.position.copy(sc0);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = indoor ? 1 : 50; sc.far = indoor ? 90 : 1400; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...LOOK[s.light].bounce); TONE.uSat.value = LOOK[s.light].sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    CARD_K.uGain.value = 1.03 * (L.charGain ?? 1);
    // sky, fog
    const su = this.skyMat.uniforms;
    SK.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = SK.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position); this.sky.visible = s.sky !== "none";
    untone(s.fog, this.fog.color); this.fog.near = s.fogNear; this.fog.far = s.fogFar;
    scene.fog = this.fog; scene.background = null;
    this.eclipse.visible = s.sky === "eclipse";
    if (s.sky === "eclipse") { const pulse = 1 + 0.06 * Math.sin(t * 3) + (id === 12 ? 0.25 : 0); this.eclipse.children[1].scale.setScalar(260 * pulse); }
    const night = s.sky === "night" || s.sky === "night2";
    this.moon.visible = night;
    if (night) this.moon.position.copy(cam.position).addScaledVector(MOON_DIR.clone().setX(id === 7 ? 0.45 : -0.35).normalize(), 1500);
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0), up = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 1);
    const st = stage(id, t, { pos: cam.position, right, up, fov: c.fov, sun: sunDir, renderH });
    this.crown.visible = id === 7 && st.crown > 0; (this.crown.material as THREE.SpriteMaterial).opacity = st.crown;
    this.castleGlow.visible = id === 7; (this.castleGlow.material as THREE.SpriteMaterial).opacity = 0.35 + 0.65 * st.crown;
    this.gate.visible = st.gate >= 0 && indoor; this.gate.position.y = Math.max(0, st.gate);
    this.door.rotation.y = -1.7 * st.door;
    // particles
    this.add2.set(st.pts, cam, renderH); this.dark2.set(st.dark, cam, renderH);
    const sp: Pt[] = [];
    if (night) stars(sp, cam.position.x, cam.position.z, Math.round(700 * Math.min(1, Q().particles + 0.3)), t);
    this.starPts.set(sp, cam, renderH);
    const gl: Glow[] = [...st.glows];
    this.glows.set(gl);
    // cards
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    let ai = 0, wi = 0;
    const used: Actor[] = [];
    for (const p of st.places) {
      const sc2 = p.scale ?? 1;
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y + 1.1 * sc2, p.z), 1.8 * sc2 + 1))) continue;
      const a = p.wide ? this.wide(wi++) : this.actor(ai++);
      const [w, h, k] = p.size ?? [300, 500, 0.5];
      a.r = this.pool.req(p.key, w, h, k, p.draw);
      a.mesh.visible = true;
      a.mesh.position.set(p.x, p.y, p.z);
      a.mesh.rotation.set(p.pitch ?? 0, p.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.roll ?? 0);
      a.mesh.scale.set(p.mirror ? -sc2 : sc2, sc2, sc2);
      a.mesh.castShadow = !!p.shadow || L.actorShadow;
      used.push(a);
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;
    for (let i = wi; i < this.wides.length; i++) this.wides[i].mesh.visible = false;
    let fi = 0;
    const fused: Fx[] = [];
    const lk = L.charTint, gain = (L.charGain ?? 1) * 0.92;
    for (const p of st.fx) {
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y, p.z), Math.max(p.w, p.h)))) continue;
      const ef = this.fx(fi++);
      const k = p.k ?? 1;
      ef.r = this.pool.req(p.key, Math.round(p.cw * k), Math.round(p.ch * k), k, p.draw);
      ef.use(!!p.soft);
      ef.mesh.visible = true;
      ef.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) ef.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      else if (p.yaw !== undefined) ef.mesh.rotation.set(0, p.yaw, 0);
      else { ef.mesh.quaternion.copy(cam.quaternion); ef.mesh.rotateZ(p.rot ?? 0); }
      ef.mesh.scale.set(p.w, p.h, 1);
      const m = ef.mesh.material as THREE.MeshBasicMaterial;
      if (p.hdr) ef.mat.color.setScalar(p.hdr);
      else if (p.lit) ef.mat.color.setRGB(lk[0] * gain * p.lit, lk[1] * gain * p.lit, lk[2] * gain * p.lit);
      else ef.mat.color.setScalar(1);
      ef.soft.color.copy(p.soft ? new THREE.Color(1, 1, 1).multiplyScalar(Math.min(1, 0.5 + gain * 0.5)) : ef.mat.color);
      void m;
      fused.push(ef);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (const a of used) a.bind();
    for (const ef of fused) ef.bind();
    return focus;
  }
}
export { FIELD2 };
