// The Sleeping Dragon's world: two places built once (each its own group, shown only in its shots):
//   town — a small stone town inside the coil of a mountain-sized dragon: the square with the mayor's stage, the glass
//          mansion, glass houses of the rich, a school with a flag pole, a party courtyard, the poor houses by the ear
//          with laundry lines, Theo's little house (real window + door openings), stone houses against the tail wall,
//          trees, lamp posts, a pushed car; the dragon (dragon3d.ts) around it all; hills and sky beyond.
//   room — Theo's room: bed, stools, a table with a water jug, a door, a window onto the dragon's scales.
// update(id, f, camera) poses everything for shot `id` at frame f (pure function of id + f).
import * as THREE from "three";
import { Batch, boxGeo, V, lam, Kit, setSight, house, quad, tri, prop, Ray } from "./build";
import { ctex, rep, grassHD, planksHD, cobbleHD, stoneHD, facadeHD, roofHD } from "./paint";
import { LIGHTS, LOOK } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { CARD_K } from "./cardshade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage, WIDE } from "./cast";
import { Particles, Glows, Glow } from "./fx3d";
import { Q } from "./quality";
import { Dragon, innerAt } from "./dragon3d";
import {
  FPS, SHOTS, camAt, camKeysOf, V3, Sky, Loc, W, headPose, MANSION, STAGE, THEO_HOUSE, PARTY, GLASSH, SCHOOL, POLE, ROOM, BED, DOOR, CAR0, CARZ, SQ_R,
  clamp01, smooth,
} from "./story";

let kitP: Promise<Kit> | null = null;
export const loadKit = () => { if (!kitP) kitP = Promise.resolve({} as Kit); return kitP; };

// ---------------- sky palettes (on-screen colours, 5 stops by elevation in degrees) ----------------
const SKIES: Record<Sky, { c: string[]; e: number[] }> = {
  day: { c: ["#c6d8ee", "#a9c6ea", "#7eaee4", "#5b93d8", "#3e7fd2"], e: [0, 5, 14, 30, 70] },
  dust: { c: ["#d2c4ae", "#bcb4a8", "#9ea6b0", "#7f90a8", "#6a7f9e"], e: [0, 5, 14, 30, 70] },
  none: { c: ["#000000", "#000000", "#000000", "#000000", "#000000"], e: [0, 4, 10, 22, 45] },
};
const rng = (seed: number) => { let s = seed % 2147483647 || 1; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; };

// ---------------- painted textures ----------------
const groundTex = () => ctex("dgGround", 1024, 1024, (g, r) => {
  g.fillStyle = "#c9b48e"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 900; i++) { const x = r() * 1024, y = r() * 1024, s = 10 + r() * 26; g.fillStyle = ["#c2ab84", "#d1bd98", "#bba57e", "#cdb894"][Math.floor(r() * 4)]; g.beginPath(); g.ellipse(x, y, s, s * 0.7, r() * 3, 0, 7); g.fill(); }
  for (let i = 0; i < 400; i++) { g.strokeStyle = "rgba(90,70,50,0.22)"; g.lineWidth = 2; const x = r() * 1024, y = r() * 1024, s = 10 + r() * 20; g.beginPath(); g.ellipse(x, y, s, s * 0.7, r() * 3, 0, 7); g.stroke(); }
});
const glassStreak = () => ctex("dgGlassStreak", 256, 256, (g) => {
  g.clearRect(0, 0, 256, 256);
  g.fillStyle = "rgba(255,255,255,0.55)"; g.beginPath(); g.moveTo(40, 0); g.lineTo(90, 0); g.lineTo(20, 256); g.lineTo(-30, 256); g.fill();
  g.fillStyle = "rgba(255,255,255,0.3)"; g.beginPath(); g.moveTo(120, 0); g.lineTo(136, 0); g.lineTo(66, 256); g.lineTo(50, 256); g.fill();
});
const scalesBackdrop = () => ctex("dgWinView", 1024, 1024, (g, r) => {
  const sky = g.createLinearGradient(0, 0, 0, 1024); sky.addColorStop(0, "#8ab8e8"); sky.addColorStop(1, "#d2e2f2"); g.fillStyle = sky; g.fillRect(0, 0, 1024, 1024);
  g.fillStyle = "#4f9a78"; g.beginPath(); g.moveTo(0, 1024); g.lineTo(0, 300); g.quadraticCurveTo(512, 120, 1024, 340); g.lineTo(1024, 1024); g.fill();
  for (let row = 0; row < 22; row++) for (let k = -1; k < 16; k++) {
    const x = k * 70 + (row % 2) * 35, y = 260 + row * 40 + 40 * Math.sin(x / 300); if (y < 230 + 0.0003 * (x - 512) ** 2) continue;
    g.strokeStyle = "rgba(18,46,38,0.6)"; g.lineWidth = 5; g.beginPath(); g.ellipse(x, y, 34, 34, 0, 0.1, Math.PI - 0.1); g.stroke();
  }
  g.fillStyle = "#e9aa3e"; for (let k = 0; k < 6; k++) { const x = 80 + k * 170; g.beginPath(); g.moveTo(x - 40, 250 - 50 * Math.sin(k)); g.lineTo(x, 150 - 50 * Math.sin(k)); g.lineTo(x + 40, 250 - 50 * Math.sin(k)); g.fill(); }
  void r;
});
const wallTex = (key: string, col: string) => ctex(key, 256, 256, (g, r) => {
  g.fillStyle = col; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 40; i++) { g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)"; g.beginPath(); g.ellipse(r() * 256, r() * 256, 10 + r() * 40, 6 + r() * 20, 0, 0, 7); g.fill(); }
});
const schoolTex = () => ctex("dgSchool", 512, 256, (g) => {
  g.fillStyle = "#e6c88e"; g.fillRect(0, 0, 512, 256); g.fillStyle = "#c9a874"; g.fillRect(0, 230, 512, 26);
  for (const x of [40, 200, 360]) { g.fillStyle = "#3a4050"; g.fillRect(x, 50, 110, 120); g.fillStyle = "#86a8c8"; g.fillRect(x + 6, 56, 98, 108); g.fillStyle = "#3a4050"; g.fillRect(x + 52, 56, 6, 108); g.fillRect(x + 6, 106, 98, 5); }
});
const quiltTex = () => ctex("dgQuilt", 256, 256, (g) => { g.fillStyle = "#e8a04a"; g.fillRect(0, 0, 256, 256); g.strokeStyle = "#c9802e"; g.lineWidth = 6; for (let k = 0; k <= 256; k += 64) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, 256); g.moveTo(0, k); g.lineTo(256, k); g.stroke(); } });
const clothTex = (col: string, stripe: string) => ctex("dgCloth" + col, 256, 128, (g) => { g.fillStyle = col; g.fillRect(0, 0, 256, 128); g.fillStyle = stripe; for (let x = 0; x < 256; x += 64) g.fillRect(x, 0, 28, 128); });

// ---------------- helpers ----------------
type Pane = { m: THREE.Mesh; c: THREE.Vector3 };
const glassMat = () => { const m = new THREE.MeshBasicMaterial({ color: new THREE.Color("#cfeaff"), transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide, fog: true }); return m; };
const streakMat = () => new THREE.MeshBasicMaterial({ map: glassStreak(), transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide, fog: true });

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = []; private wides: Actor[] = [];
  private fxs: Fx[] = [];
  private sun: THREE.DirectionalLight; private hemi: THREE.HemisphereLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#000", 25, 420);
  private groups: Record<Loc, THREE.Group>;
  private add2: Particles; private dark2: Particles; private glows: Glows;
  private dragon: Dragon;
  private mansionPanes: Pane[] = []; private mansionFrames!: THREE.Group; private mansionRuin!: THREE.Group;
  private flagCloth!: THREE.Mesh; private flagPos!: Float32Array; private flagBase!: Float32Array;
  private car!: THREE.Group; private wheels: THREE.Mesh[] = [];
  private rings: THREE.Mesh[] = [];
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();
  private sunCache = new Map<number, THREE.Vector3>();
  private houseJitter: THREE.Group;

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
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 0.3);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(Q().shadowMap, Q().shadowMap);
    R.add(this.hemi, this.sun, this.sun.target);
    const P = Q().particles;
    this.add2 = new Particles(R, Math.round(4000 * Math.max(1, P)), true);
    this.dark2 = new Particles(R, Math.round(2500 * Math.max(1, P)), false);
    this.glows = new Glows(R);
    const G = (): THREE.Group => { const g = new THREE.Group(); R.add(g); return g; };
    this.groups = { town: G(), room: G() };
    this.houseJitter = new THREE.Group(); this.groups.town.add(this.houseJitter);
    // ---- sight lines (houses / props never stand in front of a ground-level lens) ----
    const rays: Ray[] = [];
    for (const s of SHOTS) {
      if (s.loc !== "town") continue;
      for (let f = s.a; f < s.b; f += 5) {
        const c = camAt(s.id, f, 0);
        if (c.pos[1] > 24) continue;
        const o = V(...c.pos), d = V(c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]), L = d.length();
        rays.push({ o, d: d.normalize(), len: Math.min(L * 0.8, 60), core: true });
      }
    }
    void camKeysOf;
    setSight(rays);
    this.dragon = new Dragon(this.groups.town);
    const r = rng(17);
    const M = {
      grass: lam("dgGrass", () => ({ map: rep(grassHD(), 60, 60), color: "#9fc27a" })),
      ground: lam("dgGroundM", () => ({ map: rep(groundTex(), 14, 14) })),
      cobble: lam("dgCobble", () => ({ map: rep(cobbleHD(), 5, 5) })),
      stone: lam("dgStone", () => ({ map: rep(stoneHD("dgStoneHD"), 2, 2) })),
      iron: lam("dgIron", () => ({ color: "#3a3e46" })),
      white: lam("dgWhite", () => ({ color: "#eeece6" })),
      wood: lam("dgWood", () => ({ color: "#8a6444" })),
      woodL: lam("dgWoodL", () => ({ color: "#c49a6a" })),
      floorW: lam("dgFloor", () => ({ map: rep(planksHD(), 2, 2) })),
      dark: lam("dgDarkM", () => ({ color: "#2a2c34" })),
      gold: lam("dgGold", () => ({ color: "#e8c45a" })),
      red: lam("dgRed", () => ({ color: "#c8323a" })),
      cloth: lam("dgTableCloth", () => ({ map: clothTex("#f4f0e6", "#f2b8c8") })),
    };
    // =============== the town ===============
    const T = this.groups.town;
    {
      const b = new Batch(), sb = new Batch();
      b.add(new THREE.PlaneGeometry(2400, 2400).rotateX(-Math.PI / 2).translate(0, -0.12, 0), M.grass);
      b.add(new THREE.CircleGeometry(68, 72).rotateX(-Math.PI / 2).translate(0, -0.02, 0), M.ground);
      b.add(new THREE.CircleGeometry(SQ_R, 64).rotateX(-Math.PI / 2).translate(0, 0.02, 0), M.cobble);
      for (const [x0, x1, z0, z1] of [[SQ_R - 2, 62, -4, 4], [-4, 4, SQ_R - 2, 62], [-4, 4, -62, -SQ_R + 2]] as const) b.add(boxGeo(V(x0, 0, z0), V(x1, 0.025, z1)), M.cobble);
      // the stage + steps + a gold rail + bunting posts
      b.add(boxGeo(V(STAGE[0] - 3, 0, -5), V(STAGE[0] + 3, STAGE[1], 5)), M.wood);
      b.add(boxGeo(V(STAGE[0] + 3, 0, -1.2), V(STAGE[0] + 3.8, 0.6, 1.2)), M.woodL);
      b.add(boxGeo(V(STAGE[0] - 3.05, STAGE[1], -5.05), V(STAGE[0] + 3.05, STAGE[1] + 0.12, 5.05)), lam("dgStageTop", () => ({ color: "#b8323a" })));
      b.add(boxGeo(V(STAGE[0] + 1.2, STAGE[1], -0.35), V(STAGE[0] + 1.9, STAGE[1] + 1.15, 0.35)), M.wood); // lectern
      for (const z of [-5, 5]) b.add(new THREE.CylinderGeometry(0.1, 0.12, 5, 8).translate(STAGE[0] + 2.8, 2.5, z), M.gold);
      // the glass mansion: steel frames (inked) + glass panes (unlit, NOINK) + a gold roof
      const { x0, x1, z0, z1, h } = MANSION, mf = new THREE.Group(); this.mansionFrames = mf; T.add(mf);
      const fb = new Batch(), fm = lam("dgMansionFrame", () => ({ color: "#e9e4d8" }));
      fb.add(boxGeo(V(x0 - 0.5, 0, z0 - 0.5), V(x1 + 0.5, 0.5, z1 + 0.5)), M.stone);
      fb.add(boxGeo(V(x0 - 0.6, h, z0 - 0.6), V(x1 + 0.6, h + 0.5, z1 + 0.6)), fm);
      fb.add(boxGeo(V(x0, h / 2 - 0.15, z0), V(x1, h / 2 + 0.15, z1)), fm);
      for (let x = x0; x <= x1 + 0.01; x += 3) for (const z of [z0, z1]) fb.add(boxGeo(V(x - 0.15, 0.5, z - 0.15), V(x + 0.15, h, z + 0.15)), fm);
      for (let z = z0; z <= z1 + 0.01; z += (z1 - z0) / 6) for (const x of [x0, x1]) if (!(x === x1 && Math.abs(z) < 2)) fb.add(boxGeo(V(x - 0.15, 0.5, z - 0.15), V(x + 0.15, h, z + 0.15)), fm);
      fb.add(boxGeo(V(x1 - 0.1, 0.5, -1.25), V(x1 + 0.2, 2.6, -1.05)), M.gold); fb.add(boxGeo(V(x1 - 0.1, 0.5, 1.05), V(x1 + 0.2, 2.6, 1.25)), M.gold); fb.add(boxGeo(V(x1 - 0.1, 2.5, -1.25), V(x1 + 0.2, 2.7, 1.25)), M.gold);
      fb.add(new THREE.SphereGeometry(4, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2).translate((x0 + x1) / 2, h + 0.5, 0), M.gold);
      fb.add(new THREE.CylinderGeometry(0.12, 0.12, 3, 8).translate((x0 + x1) / 2, h + 5.8, 0), M.gold);
      // furniture inside (seen through the glass): sofa, table, chandelier, a big portrait easel
      fb.add(boxGeo(V(x0 + 3, 0.5, -6), V(x0 + 5, 1.4, 6)), lam("dgSofa", () => ({ color: "#8a3a6a" })));
      fb.add(boxGeo(V(x0 + 8, 0.5, -2), V(x0 + 11, 1.3, 2)), M.woodL);
      fb.add(boxGeo(V(x0 + 1, 6, -3), V(x0 + 1.3, 9.5, 3)), lam("dgPortrait", () => ({ color: "#e8c45a" })));
      fb.build(mf);
      const gm = glassMat(), stm = streakMat();
      const pane = (a: THREE.Vector3, bb: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3) => {
        const m = new THREE.Mesh(quad(a, bb, c, d), gm); m.layers.set(NOINK); m.renderOrder = 8; T.add(m);
        const s = new THREE.Mesh(quad(a, bb, c, d), stm); s.layers.set(NOINK); s.renderOrder = 9; T.add(s);
        const cc = new THREE.Vector3().add(a).add(bb).add(c).add(d).multiplyScalar(0.25); this.mansionPanes.push({ m, c: cc }, { m: s, c: cc });
      };
      for (let x = x0; x < x1 - 0.01; x += 3) for (const [yy0, yy1] of [[0.5, h / 2], [h / 2, h]]) { pane(V(x, yy0, z1), V(x + 3, yy0, z1), V(x + 3, yy1, z1), V(x, yy1, z1)); pane(V(x + 3, yy0, z0), V(x, yy0, z0), V(x, yy1, z0), V(x + 3, yy1, z0)); }
      const dz = (z1 - z0) / 6;
      for (let z = z0; z < z1 - 0.01; z += dz) for (const [yy0, yy1] of [[0.5, h / 2], [h / 2, h]]) { pane(V(x1, yy0, z + dz), V(x1, yy0, z), V(x1, yy1, z), V(x1, yy1, z + dz)); pane(V(x0, yy0, z), V(x0, yy0, z + dz), V(x0, yy1, z + dz), V(x0, yy1, z)); }
      // the ruin after the blast: scorched floor + bent frame stubs
      const rg = new THREE.Group(); this.mansionRuin = rg; T.add(rg); const rb = new Batch();
      rb.add(boxGeo(V(x0 - 0.5, 0, z0 - 0.5), V(x1 + 0.5, 0.52, z1 + 0.5)), lam("dgScorch", () => ({ color: "#4a3a34" })));
      for (let x = x0; x <= x1 + 0.01; x += 3) for (const z of [z0, z1]) rb.add(boxGeo(V(x - 0.15, 0.5, z - 0.15), V(x + 0.15, 0.6 + 2.2 * r(), z + 0.15)), lam("dgScorchF", () => ({ color: "#6a5a52" })));
      rb.add(boxGeo(V(x0 + 3, 0.5, -6), V(x0 + 5, 1.0, 6)), lam("dgSofaB", () => ({ color: "#3a2a2a" })));
      rb.build(rg); rg.visible = false;
      // rich glass houses (south-west): frames + panes (static)
      const glassHouse = (gx0: number, gx1: number, gz0: number, gz1: number, gh: number, col: string) => {
        const g2 = new Batch(), fr = lam("dgGHF" + col, () => ({ color: col }));
        g2.add(boxGeo(V(gx0 - 0.3, 0, gz0 - 0.3), V(gx1 + 0.3, 0.3, gz1 + 0.3)), M.stone);
        g2.add(boxGeo(V(gx0 - 0.4, gh, gz0 - 0.4), V(gx1 + 0.4, gh + 0.35, gz1 + 0.4)), fr);
        for (let x = gx0; x <= gx1 + 0.01; x += (gx1 - gx0) / 4) for (const z of [gz0, gz1]) g2.add(boxGeo(V(x - 0.1, 0.3, z - 0.1), V(x + 0.1, gh, z + 0.1)), fr);
        for (const x of [gx0, gx1]) g2.add(boxGeo(V(x - 0.1, 0.3, gz0), V(x + 0.1, gh, gz0 + 0.2)), fr), g2.add(boxGeo(V(x - 0.1, 0.3, (gz0 + gz1) / 2 - 0.1), V(x + 0.1, gh, (gz0 + gz1) / 2 + 0.1)), fr);
        g2.add(boxGeo(V(gx0 + 1, 0.3, gz0 + 1), V(gx0 + 3, 1.0, gz0 + 2)), lam("dgPiano", () => ({ color: "#1e1a22" })));
        g2.build(T);
        for (const [a, bb, c, d] of [[V(gx0, 0.3, gz1), V(gx1, 0.3, gz1), V(gx1, gh, gz1), V(gx0, gh, gz1)], [V(gx1, 0.3, gz0), V(gx0, 0.3, gz0), V(gx0, gh, gz0), V(gx1, gh, gz0)],
          [V(gx0, 0.3, gz0), V(gx0, 0.3, gz1), V(gx0, gh, gz1), V(gx0, gh, gz0)], [V(gx1, 0.3, gz1), V(gx1, 0.3, gz0), V(gx1, gh, gz0), V(gx1, gh, gz1)]] as const) {
          const m = new THREE.Mesh(quad(a, bb, c, d), gm); m.layers.set(NOINK); m.renderOrder = 8; T.add(m);
          const s = new THREE.Mesh(quad(a, bb, c, d), stm); s.layers.set(NOINK); s.renderOrder = 9; T.add(s);
        }
      };
      glassHouse(GLASSH.x0, GLASSH.x1, GLASSH.z0, GLASSH.z1, GLASSH.h, "#e8e2d4");
      glassHouse(-50, -40, -46, -36, 5.2, "#d8c890"); glassHouse(-18, -8, -50, -42, 5.0, "#e8e2d4");
      // school + bell tower (with a flag where the bell was) + flag pole
      sb.add(boxGeo(V(SCHOOL.x0, 0, SCHOOL.z0), V(SCHOOL.x1, SCHOOL.h, SCHOOL.z1), 4), lam("dgSchoolM", () => ({ map: schoolTex() })));
      sb.add(boxGeo(V(SCHOOL.x0 - 0.4, SCHOOL.h, SCHOOL.z0 - 0.4), V(SCHOOL.x1 + 0.4, SCHOOL.h + 0.6, SCHOOL.z1 + 0.4)), lam("dgRoofTop", () => ({ color: "#b8644f" })));
      const tx = SCHOOL.x1 - 3, tz = (SCHOOL.z0 + SCHOOL.z1) / 2;
      sb.add(boxGeo(V(tx - 1.2, SCHOOL.h, tz - 1.2), V(tx + 1.2, SCHOOL.h + 3.5, tz + 1.2)), lam("dgSchoolT", () => ({ color: "#e6c88e" })));
      sb.add(new THREE.ConeGeometry(2.0, 2.6, 4).rotateY(Math.PI / 4).translate(tx, SCHOOL.h + 4.8, tz), lam("dgRoofTop", () => ({ color: "#b8644f" })));
      b.add(new THREE.CylinderGeometry(0.08, 0.11, 9.5, 8).translate(POLE[0], 4.75, POLE[2]), M.white);
      b.add(new THREE.SphereGeometry(0.2, 10, 8).translate(POLE[0], 9.6, POLE[2]), M.gold);
      // the party courtyard: long table with a cloth, a cake with candles, benches, bunting poles
      const [px, , pz] = PARTY;
      b.add(boxGeo(V(px - 3.2, 0.7, pz - 0.75), V(px + 3.2, 0.76, pz + 0.75)), M.cloth);
      for (const [dx, dzz] of [[-3, -0.6], [3, -0.6], [-3, 0.6], [3, 0.6]]) b.add(boxGeo(V(px + dx - 0.05, 0, pz + dzz - 0.05), V(px + dx + 0.05, 0.7, pz + dzz + 0.05)), M.wood);
      b.add(new THREE.CylinderGeometry(0.34, 0.36, 0.22, 24).translate(px, 0.87, pz), lam("dgCakeA", () => ({ color: "#f6d0dc" })));
      b.add(new THREE.CylinderGeometry(0.24, 0.26, 0.17, 24).translate(px, 1.06, pz), lam("dgCakeB", () => ({ color: "#fff4f0" })));
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; b.add(new THREE.CylinderGeometry(0.012, 0.012, 0.09, 6).translate(px + 0.14 * Math.cos(a), 1.19, pz + 0.14 * Math.sin(a)), lam("dgCandle" + (i % 3), () => ({ color: ["#7ab8f0", "#f0e070", "#f08ab0"][i % 3] }))); }
      for (const [dx, dzz] of [[-1.8, 0.1], [1.7, -0.2], [-0.9, -0.3], [1.0, 0.3], [2.6, 0.2], [-2.6, -0.2]]) { b.add(new THREE.CylinderGeometry(0.12, 0.1, 0.03, 16).translate(px + dx, 0.775, pz + dzz), M.white); b.add(new THREE.CylinderGeometry(0.04, 0.035, 0.09, 10).translate(px + dx + 0.18, 0.81, pz + dzz), lam("dgCup" + (dx > 0 ? 1 : 0), () => ({ color: dx > 0 ? "#5aa0e0" : "#e05a5a" }))); }
      for (const s of [-1, 1]) b.add(boxGeo(V(px - 3, 0.42, pz + s * 1.15 - 0.18), V(px + 3, 0.47, pz + s * 1.15 + 0.18)), M.woodL);
      for (const x of [px - 5, px + 5]) b.add(new THREE.CylinderGeometry(0.06, 0.08, 3.6, 8).translate(x, 1.8, pz - 2), M.wood);
      b.add(boxGeo(V(px - 7, 0, pz - 7), V(px + 7, 0.03, pz + 7)), M.stone);
      // the pushed car (moves per frame)
      this.car = new THREE.Group(); T.add(this.car);
      const cb = new Batch(), cm = lam("dgCarRed", () => ({ color: "#d9453c" }));
      cb.add(boxGeo(V(-0.85, 0.35, -2.0), V(0.85, 1.0, 2.0)), cm); cb.add(boxGeo(V(-0.75, 1.0, -1.0), V(0.75, 1.55, 0.9)), cm);
      cb.add(boxGeo(V(-0.77, 1.05, -0.92), V(0.77, 1.48, 0.82)), lam("dgCarGlass", () => ({ color: "#3a4a5e" })));
      cb.add(boxGeo(V(-0.9, 0.5, 1.98), V(0.9, 0.62, 2.08)), M.white); cb.add(boxGeo(V(-0.9, 0.5, -2.08), V(0.9, 0.62, -1.98)), M.white);
      cb.add(new THREE.SphereGeometry(0.14, 10, 8).translate(-0.6, 0.78, 2.0), lam("dgLampC", () => ({ color: "#fff4c0" }))); cb.add(new THREE.SphereGeometry(0.14, 10, 8).translate(0.6, 0.78, 2.0), lam("dgLampC", () => ({ color: "#fff4c0" })));
      cb.build(this.car);
      for (const [dx, dzz] of [[-0.86, -1.3], [0.86, -1.3], [-0.86, 1.3], [0.86, 1.3]]) {
        const w = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.22, 16).rotateZ(Math.PI / 2), lam("dgTyre", () => ({ color: "#1e1e24" }))); w.position.set(dx, 0.36, dzz); w.castShadow = true; this.car.add(w); this.wheels.push(w);
        const hub = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.5, 0.1), M.white); hub.position.set(dx * 1.02, 0.36, dzz); this.car.add(hub); this.wheels.push(hub);
      }
      // ---- houses ----
      const inZone = (x: number, z: number, pad = 0) => {
        const d = Math.hypot(x, z);
        if (d < SQ_R + 4 + pad) return true;
        if (Math.abs(z) < 7 + pad && x > 0) return true;               // east street
        if (Math.abs(x) < 7 + pad && Math.abs(z) > 0) return true;     // north / south streets
        if (x < MANSION.x1 + 7 && x > MANSION.x0 - 8 && Math.abs(z) < MANSION.z1 + 6) return true;
        if (Math.hypot(x - PARTY[0], z - PARTY[2]) < 9 + pad) return true;
        if (x > -54 && x < -4 && z > -54 && z < -30) return true;      // glass houses
        if (x > SCHOOL.x0 - 3 && x < SCHOOL.x1 + 2 && z > SCHOOL.z0 - 3 && z < SCHOOL.z1 + 3) return true;
        if (x > 26 && x < 58 && Math.abs(z) < 30) return true;           // poor district (own houses)
        return false;
      };
      for (let gx = -60; gx <= 60; gx += 10) for (let gz = -60; gz <= 60; gz += 10) {
        const x = gx + (r() - 0.5) * 3, z = gz + (r() - 0.5) * 3, d = Math.hypot(x, z);
        if (d > 58 || inZone(x, z)) continue;
        let yaw = Math.atan2(-x, -z);
        if (Math.abs(x) < 16 && Math.abs(z) > SQ_R) yaw = x > 0 ? -Math.PI / 2 : Math.PI / 2;
        const w = [7, 9][Math.floor(r() * 2)], hh = [7, 8.4][Math.floor(r() * 2)];
        house(b, x, z, yaw, w, 7, hh, Math.floor(r() * 8));
      }
      // street fronts along the north / south streets
      for (const sz of [-1, 1]) for (let k = 0; k < 4; k++) for (const sx of [-1, 1]) {
        const z = sz * (32 + k * 8.5), x = sx * 11.5;
        if (inZone(x, z, -100) && !(Math.abs(x) < 16)) continue;
        if (x > SCHOOL.x0 - 3 && x < SCHOOL.x1 + 2 && z > SCHOOL.z0 - 3 && z < SCHOOL.z1 + 3) continue;
        if (x > -54 && x < -4 && z > -54 && z < -30) continue;
        house(b, x, z, sx > 0 ? -Math.PI / 2 : Math.PI / 2, 8, 7, [7, 8.4][k % 2], (k * 3 + (sx > 0 ? 1 : 4) + (sz > 0 ? 2 : 0)) % 8);
      }
      // poor district: small crowded houses by the ear (x 28..56), fronts to the east street or west
      for (const [x, z, w, hh] of [[30, 9, 5, 4.6], [35.5, 9.5, 5, 5.2], [41, 9, 5, 4.6], [46.5, 9.5, 5, 4.8], [52, 10, 5, 4.6], [31, 16, 5, 4.8], [37, 16.5, 5, 4.6], [43, 16, 5, 5.0], [49, 17, 5, 4.6], [55, 17.5, 5, 4.4],
        [33, 23, 5, 4.6], [40, 23.5, 5, 4.8], [47, 24, 5, 4.6], [30, -9, 5, 4.8], [35.5, -9.5, 5, 4.6], [41, -9, 5, 5.0], [31, -16, 5, 4.6], [37, -16.5, 5, 4.8], [43, -16, 5, 4.6], [33, -23, 5, 4.6], [40, -23.5, 5, 4.8]] as const)
        house(b, x, z, z > 0 ? Math.PI : 0, w, 5, hh, Math.floor(r() * 8));
      // laundry lines (poles + rope); the cloth is fx (cast.ts)
      for (const [xa, xb, z] of [[30, 41, 12.8], [37, 49, 20.2], [33, 46, 26.6], [31, 43, -12.6]] as const) {
        for (const x of [xa, xb]) b.add(new THREE.CylinderGeometry(0.05, 0.06, 3.4, 6).translate(x, 1.7, z), M.wood);
        b.add(new THREE.CylinderGeometry(0.018, 0.018, xb - xa, 4).rotateZ(Math.PI / 2).translate((xa + xb) / 2, 3.2, z), M.dark);
      }
      // Theo's house: plaster walls with a real window (front, -x) and a door, gabled roof
      {
        const { x, z, w, d, h: hh } = THEO_HOUSE, fx0 = x - d / 2, fx1 = x + d / 2, zA = z - w / 2, zB = z + w / 2;
        const wall = lam("dgTheoWall", () => ({ map: rep(wallTex("dgTheoWallT", "#e8d2ae"), 2, 1) })), inner = lam("dgTheoIn", () => ({ color: "#8a5a3a" }));
        // front wall x = fx0 with a window z -15.7..-14.3, y 1.0..2.3 and a door z -13.6..-12.6, y 0..2.1
        const wz0 = z - 0.7, wz1 = z + 0.7, dz0 = z + 1.6, dz1 = z + 2.6;
        sb.add(boxGeo(V(fx0 - 0.2, 0, zA), V(fx0, hh, wz0)), wall); sb.add(boxGeo(V(fx0 - 0.2, 0, wz1), V(fx0, hh, dz0)), wall); sb.add(boxGeo(V(fx0 - 0.2, 0, dz1), V(fx0, hh, zB)), wall);
        sb.add(boxGeo(V(fx0 - 0.2, 0, wz0), V(fx0, 1.0, wz1)), wall); sb.add(boxGeo(V(fx0 - 0.2, 2.3, wz0), V(fx0, hh, wz1)), wall); sb.add(boxGeo(V(fx0 - 0.2, 2.1, dz0), V(fx0, hh, dz1)), wall);
        sb.add(boxGeo(V(fx1, 0, zA), V(fx1 + 0.2, hh, zB)), wall); sb.add(boxGeo(V(fx0, 0, zA - 0.2), V(fx1, hh, zA)), wall); sb.add(boxGeo(V(fx0, 0, zB), V(fx1, hh, zB + 0.2)), wall);
        sb.add(boxGeo(V(fx0 + 0.05, 0, zA + 0.05), V(fx1 - 0.05, 0.02, zB - 0.05)), M.floorW);
        b.add(boxGeo(V(fx1 - 0.25, 0, zA), V(fx1, hh, zB)), inner);
        b.add(boxGeo(V(fx0 - 0.32, 0.92, wz0 - 0.12), V(fx0 + 0.05, 1.0, wz1 + 0.12)), M.white); // sill
        
        b.add(boxGeo(V(fx0 - 0.35, 0.95, wz0 - 0.55), V(fx0 - 0.25, 2.35, wz0 - 0.1)), lam("dgShutter", () => ({ color: "#3f6fb5" }))); b.add(boxGeo(V(fx0 - 0.35, 0.95, wz1 + 0.1), V(fx0 - 0.25, 2.35, wz1 + 0.55)), lam("dgShutter", () => ({ color: "#3f6fb5" })));
        b.add(boxGeo(V(fx0 - 0.5, 0, dz0), V(fx0 - 0.2, 0.15, dz1)), M.stone);
        const rm = lam("dgTheoRoof", () => ({ map: roofHD("#b8644f"), side: THREE.DoubleSide })), o = 0.4, rh = 2.4;
        b.add(quad(V(fx0 - o, hh - 0.2, zA - o), V(fx0 - o, hh - 0.2, zB + o), V(x, hh + rh, zB + o), V(x, hh + rh, zA - o), 2, 1), rm);
        b.add(quad(V(fx1 + o, hh - 0.2, zB + o), V(fx1 + o, hh - 0.2, zA - o), V(x, hh + rh, zA - o), V(x, hh + rh, zB + o), 2, 1), rm);
        b.add(tri(V(fx0, hh, zA), V(fx1, hh, zA), V(x, hh + rh, zA)), wall); b.add(tri(V(fx1, hh, zB), V(fx0, hh, zB), V(x, hh + rh, zB)), wall);
        b.add(boxGeo(V(x + 1, hh, z + 1.5), V(x + 1.7, hh + 2.4, z + 2.2)), lam("dgChim", () => ({ color: "#b86a4a" })));
        void facadeHD;
      }
      // stone houses built against the tail wall (south / south-west)
      for (let deg = 222; deg <= 292; deg += 6.5) {
        const [x, , z] = innerAt(deg, 4.2), a = Math.atan2(-x, -z);
        house(b, x, z, a, 6.5, 6, deg % 13 < 6 ? 5.6 : 7, 7);
      }
      // trees + lamp posts
      const trees = ["tree_oak", "tree_default", "tree_fat", "tree-high-round"];
      for (let i = 0; i < 70; i++) {
        const a = r() * Math.PI * 2, d = 30 + r() * 30, x = Math.cos(a) * d, z = Math.sin(a) * d;
        if (inZone(x, z, -2) && !(x > 26 && x < 58 && Math.abs(z) < 30 && Math.abs(z) > 27)) continue;
        prop(b, kit, trees[i % 4], x, 0, z, 5 + r() * 3, r() * 6);
      }
      for (const [x, z] of [[-4.5, 12], [4.5, -12], [12, 4.5], [-12, -4.5], [16, -16], [-16, 16], [17, 17], [-17, -17]]) prop(b, kit, "tree_oak", x * 1.55, 0, z * 1.55, 6, x);
      for (let k = 0; k < 14; k++) {
        const a = (k / 14) * Math.PI * 2 + 0.11, x = Math.cos(a) * (SQ_R - 0.6), z = Math.sin(a) * (SQ_R - 0.6);
        if (Math.abs(z) < 4 && x > 0) continue;
        b.add(new THREE.CylinderGeometry(0.07, 0.1, 3.6, 8).translate(x, 1.8, z), M.iron);
        b.add(new THREE.CylinderGeometry(0.22, 0.12, 0.42, 8).translate(x, 3.75, z), lam("dgLantern", () => ({ color: "#f2e0a8" })));
      }
      // far hills (beyond the coil)
      const hill = new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2);
      const hm = [lam("dgHillA", () => ({ color: "#86b866" })), lam("dgHillB", () => ({ color: "#78ac5c" })), lam("dgHillC", () => ({ color: "#94c272" }))];
      for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 + 0.3, d = 330 + 120 * r(); b.add(hill, hm[i % 3], new THREE.Matrix4().compose(V(Math.cos(a) * d, -2, Math.sin(a) * d), new THREE.Quaternion(), V(160 + 80 * r(), 40 + 40 * r(), 140 + 60 * r()))); }
      for (let i = 0; i < 60; i++) { const a = r() * Math.PI * 2, d = 120 + r() * 160; prop(b, kit, trees[i % 4], Math.cos(a) * d, 0, Math.sin(a) * d, 9 + r() * 5, r() * 6); }
      b.build(T); sb.build(this.houseJitter);
      // the school flag (cloth plane, waved per frame)
      const fg = new THREE.PlaneGeometry(2.4, 1.5, 16, 6).translate(1.2, 0, 0);
      this.flagCloth = new THREE.Mesh(fg, lam("dgFlagCloth", () => ({ color: "#e2302e", side: THREE.DoubleSide })));
      this.flagCloth.position.set(POLE[0] + 0.08, 8.6, POLE[2]); this.flagCloth.rotation.y = -Math.PI / 2; this.flagCloth.castShadow = true; T.add(this.flagCloth);
      this.flagBase = (fg.attributes.position.array as Float32Array).slice(); this.flagPos = fg.attributes.position.array as Float32Array;
      // hiccup rings (flat, additive)
      for (let i = 0; i < 6; i++) {
        const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.012, 6, 128).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.7, 2.0), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
        m.layers.set(NOINK); m.renderOrder = 7; m.frustumCulled = false; T.add(m); this.rings.push(m);
      }
    }
    setSight([]);
    // =============== Theo's room ===============
    {
      const RM = this.groups.room, b = new Batch(), f = new Batch(), [rx, , rz] = ROOM;
      const wallM = lam("rmWall", () => ({ map: rep(wallTex("rmWallT", "#e9d6b4"), 2, 1) })), lowM = lam("rmLow", () => ({ color: "#b8825a" }));
      b.add(boxGeo(V(rx - 3, -0.1, rz - 3), V(rx + 3, 0, rz + 3.5)), M.floorW);
      b.add(boxGeo(V(rx - 3, 3.0, rz - 3), V(rx + 3, 3.1, rz + 3.5), 0, true), lam("rmCeil", () => ({ color: "#d8c8a8" })));
      for (const [a, c] of [[V(rx - 3, 0, rz - 3.2), V(rx + 3, 3, rz - 3)], [V(rx - 3, 0, rz + 3.5), V(rx + 3, 3, rz + 3.7)]] as const) b.add(boxGeo(a, c), wallM);
      b.add(boxGeo(V(rx - 3, 0, rz - 3), V(rx + 3, 0.8, rz - 2.97)), lowM);
      // +x wall with a window (z -0.6..0.9, y 1.0..2.3) onto the dragon's scales
      const xw = rx + 3;
      b.add(boxGeo(V(xw, 0, rz - 3), V(xw + 0.2, 3, rz - 0.6)), wallM); b.add(boxGeo(V(xw, 0, rz + 0.9), V(xw + 0.2, 3, rz + 3.5)), wallM);
      b.add(boxGeo(V(xw, 0, rz - 0.6), V(xw + 0.2, 1.0, rz + 0.9)), wallM); b.add(boxGeo(V(xw, 2.3, rz - 0.6), V(xw + 0.2, 3, rz + 0.9)), wallM);
      b.add(boxGeo(V(xw - 0.05, 1.62, rz - 0.6), V(xw + 0.05, 1.68, rz + 0.9)), M.white); b.add(boxGeo(V(xw - 0.05, 1.0, rz + 0.12), V(xw + 0.05, 2.3, rz + 0.18)), M.white);
      b.add(boxGeo(V(xw - 0.22, 0.95, rz - 0.7), V(xw + 0.02, 1.0, rz + 1.0)), M.white);
      const pv = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), new THREE.MeshBasicMaterial({ map: scalesBackdrop(), fog: false })); pv.position.set(xw + 5, 2.5, rz + 0.2); pv.rotation.y = -Math.PI / 2; pv.layers.set(NOINK); RM.add(pv);
      // -x wall with the door opening (z 0.7..1.7, y 0..2.1); the door leaf stands open into the room
      const xd = rx - 3, dz0 = DOOR[2] - 0.5, dz1 = DOOR[2] + 0.5;
      b.add(boxGeo(V(xd - 0.2, 0, rz - 3), V(xd, 3, dz0)), wallM); b.add(boxGeo(V(xd - 0.2, 0, dz1), V(xd, 3, rz + 3.5)), wallM); b.add(boxGeo(V(xd - 0.2, 2.1, dz0), V(xd, 3, dz1)), wallM);
      b.add(boxGeo(V(xd - 1.6, -0.1, dz0 - 1), V(xd - 0.2, 3, dz1 + 1)), lam("rmHall", () => ({ color: "#6a4a36" })));
      for (const zz of [dz0 - 0.08, dz1]) b.add(boxGeo(V(xd - 0.05, 0, zz), V(xd + 0.06, 2.18, zz + 0.08)), M.woodL);
      b.add(boxGeo(V(xd - 0.05, 2.1, dz0 - 0.08), V(xd + 0.06, 2.18, dz1 + 0.08)), M.woodL);
      const leaf = new THREE.Matrix4().makeRotationY(-1.15).setPosition(xd + 0.03, 0, dz0);
      f.add(boxGeo(V(0, 0, -0.04), V(1.0, 2.06, 0.0)).applyMatrix4(new THREE.Matrix4().makeTranslation(0, 0, 0)), lam("rmDoor", () => ({ color: "#3f6fb5" })), leaf);
      f.add(new THREE.SphereGeometry(0.04, 8, 6).translate(0.88, 1.0, 0.03), M.gold, leaf);
      // bed (along z against the -z wall), quilt, pillow; stools; a table with a jug + glass; a shelf with toys
      const [bx, , bz] = BED;
      f.add(boxGeo(V(bx - 0.65, 0, bz - 1.15), V(bx + 0.65, 0.42, bz + 1.0)), M.wood);
      f.add(boxGeo(V(bx - 0.6, 0.42, bz - 1.1), V(bx + 0.6, 0.55, bz + 0.95)), M.white);
      f.add(boxGeo(V(bx - 0.62, 0.55, bz - 0.35), V(bx + 0.62, 0.62, bz + 0.97)), lam("rmQuilt", () => ({ map: quiltTex() })));
      f.add(boxGeo(V(bx - 0.65, 0, bz - 1.22), V(bx + 0.65, 1.1, bz - 1.12)), M.wood);
      f.add(boxGeo(V(bx - 0.4, 0.55, bz - 1.08), V(bx + 0.4, 0.72, bz - 0.7)), lam("rmPillow", () => ({ color: "#f4f0e6" })));
      for (const [sx, sz] of [[rx - 0.55, rz + 0.6], [rx + 0.75, rz + 0.6]]) { f.add(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 16).translate(sx, 0.43, sz), M.woodL); for (const a of [0, 2.1, 4.2]) f.add(new THREE.CylinderGeometry(0.02, 0.02, 0.42, 6).translate(sx + 0.13 * Math.cos(a), 0.21, sz + 0.13 * Math.sin(a)), M.wood); }
      f.add(boxGeo(V(rx - 1.0, 0.74, rz - 0.4), V(rx + 0.2, 0.78, rz + 0.1)), M.woodL);
      for (const [dx, dzz] of [[-0.95, -0.35], [0.15, -0.35], [-0.95, 0.05], [0.15, 0.05]]) f.add(boxGeo(V(rx + dx - 0.02, 0, rz + dzz - 0.02), V(rx + dx + 0.02, 0.74, rz + dzz + 0.02)), M.wood);
      f.add(new THREE.CylinderGeometry(0.07, 0.09, 0.24, 14).translate(rx - 0.6, 0.9, rz - 0.15), lam("rmJug", () => ({ color: "#5a8ac8" })));
      f.add(boxGeo(V(rx - 2.9, 1.5, rz - 2.9), V(rx - 1.5, 1.53, rz - 2.6)), M.wood);
      for (let i = 0; i < 5; i++) f.add(boxGeo(V(rx - 2.85 + i * 0.26, 1.53, rz - 2.85), V(rx - 2.68 + i * 0.26, 1.7 + 0.05 * (i % 2), rz - 2.7)), lam("rmToy" + (i % 3), () => ({ color: ["#e2453c", "#3f8fd2", "#f2c53a"][i % 3] })));
      b.add(boxGeo(V(rx + 0.6, 1.2, rz - 2.98), V(rx + 1.6, 2.0, rz - 2.95)), lam("rmDrawing", () => ({ map: scalesBackdrop() })));
      b.build(RM, false); f.build(RM);
    }
  }

  private shotSun(id: number): THREE.Vector3 {
    let v = this.sunCache.get(id);
    if (v) return v;
    const s = SHOTS[id - 1], L = LIGHTS[s.light];
    let fx = 0, fz = 0;
    for (let f = s.a; f < s.b; f += 3) { const c = camAt(id, f), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1; fx += x / n; fz += z / n; }
    const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
    const AZ: Record<number, [number, number]> = { 9: [60, 30], 10: [70, 30], 12: [60, 35], 13: [80, 35], 1: [60, 48], 18: [70, 45], 8: [155, 38], 11: [150, 40], 7: [120, 40] };
    const [az0, el0] = AZ[id] ?? [s.sunAz ?? L.az, s.sunEl ?? L.el];
    const az = THREE.MathUtils.degToRad(az0), el = THREE.MathUtils.degToRad(el0);
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az);
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    this.sunCache.set(id, v);
    return v;
  }

  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private wide(i: number) { while (this.wides.length <= i) this.wides.push(new Actor(this.root, WIDE)); return this.wides[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene, renderH: number) {
    const t = f / FPS, s = SHOTS[id - 1], L = LIGHTS[s.light], SK = SKIES[s.sky];
    const c = camAt(id, f, Q().shake);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = s.loc === "room" ? 0.02 : 0.08; cam.far = 9000; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);
    for (const k of Object.keys(this.groups) as Loc[]) this.groups[k].visible = k === s.loc;
    const sunDir = this.shotSun(id);
    this.hemi.intensity = 0.3;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    const indoor = s.loc !== "town";
    const Rr = indoor ? 8 : THREE.MathUtils.clamp(dist * 1.2 + 10, 14, 260);
    const sc0 = indoor ? V(cam.position.x * 0.5 + c.look[0] * 0.5, 1.0, cam.position.z * 0.5 + c.look[2] * 0.5) : focus;
    this.sun.position.copy(sc0).addScaledVector(sunDir, indoor ? 40 : 600); this.sun.target.position.copy(sc0);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = indoor ? 1 : 50; sc.far = indoor ? 90 : 1400; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...LOOK[s.light].bounce); TONE.uSat.value = LOOK[s.light].sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    CARD_K.uGain.value = 1.03 * (L.charGain ?? 1);
    const su = this.skyMat.uniforms;
    SK.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = SK.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position); this.sky.visible = s.sky !== "none";
    untone(s.fog, this.fog.color); this.fog.near = s.fogNear; this.fog.far = s.fogFar;
    scene.fog = this.fog; scene.background = null;
    const glows: Glow[] = [];
    if (s.loc === "town") {
      const hp = headPose(t);
      this.dragon.update(hp, t);
      // the school flag waves
      const fl = this.flagPos, fb = this.flagBase;
      for (let i = 0; i < fl.length; i += 3) { const x = fb[i], k = x / 2.4; fl[i + 2] = fb[i + 2] + Math.sin(x * 2.6 - t * 9) * 0.22 * k; fl[i + 1] = fb[i + 1] + Math.sin(x * 1.8 - t * 7) * 0.06 * k; }
      (this.flagCloth.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true; this.flagCloth.geometry.computeVertexNormals();
      // the car
      const cz = id === 4 ? CARZ(t) : CAR0[2] + 30; this.car.position.set(CAR0[0], 0, cz); this.car.visible = id === 4;
      for (const w of this.wheels) w.rotation.x = -(cz - CAR0[2]) / 0.36;
      // windows rattle: house batch jitters on the hiccup ring (18) and the quake (19)
      const rattle = id === 18 ? Math.max(0, Math.sin((t - W.bounce) * 40)) * 0.05 * clamp01((t - W.bounce + 0.4) / 0.4) * (1 - clamp01((t - W.noBreath) / 0.8)) : id === 19 ? 0.07 * Math.sin(t * 57) * (1 - smooth((t - W.opened) / 1.5)) : 0;
      this.houseJitter.position.set(rattle * Math.sin(t * 91), Math.abs(rattle) * 0.3, rattle * Math.cos(t * 77));
      // the mansion: whole until the blast, then a ruin
      const broken = id === 28 && t >= W.mansion;
      for (const p of this.mansionPanes) p.m.visible = !broken;
      this.mansionFrames.visible = !broken; this.mansionRuin.visible = broken;
      // hiccup rings: expand from Theo's mouth over the rooftops (18), small pops elsewhere
      this.rings.forEach((m, i) => {
        const mat = m.material as THREE.MeshBasicMaterial; m.visible = false;
        if (id === 18) {
          const t0 = W.hicBig + 0.05 + i * 0.32, u = (t - t0) / 3.2;
          if (u > 0 && u < 1) { m.visible = true; const rr = 2 + 75 * u; m.position.set(11, 1.2 + 6 * u, 0); m.scale.set(rr, 1 + 30 * u, rr); mat.opacity = (i === 0 ? 1 : 0.55) * (1 - u) * 0.9; (m.geometry as THREE.BufferGeometry); }
        }
      });
    }
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0), up = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 1);
    const st = stage(id, t, { pos: cam.position, right, up, fov: c.fov, sun: sunDir, renderH });
    this.add2.set(st.pts, cam, renderH); this.dark2.set(st.dark, cam, renderH);
    this.glows.set([...glows, ...st.glows]);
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
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y, p.z), Math.max(Math.abs(p.w), p.h)))) continue;
      const ef = this.fx(fi++);
      const k = p.k ?? 1;
      ef.r = this.pool.req(p.key, Math.round(p.cw * k), Math.round(p.ch * k), k, p.draw);
      ef.use(!!p.soft);
      ef.mesh.visible = true;
      ef.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) ef.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      else if (p.yaw !== undefined) ef.mesh.rotation.set(0, p.yaw, p.rot ?? 0);
      else { ef.mesh.quaternion.copy(cam.quaternion); ef.mesh.rotateZ(p.rot ?? 0); }
      ef.mesh.scale.set(p.w, p.h, 1);
      if (p.hdr) ef.mat.color.setScalar(p.hdr);
      else if (p.lit) ef.mat.color.setRGB(lk[0] * gain * p.lit, lk[1] * gain * p.lit, lk[2] * gain * p.lit);
      else ef.mat.color.setScalar(1);
      ef.soft.color.copy(p.soft ? (p.hdr ? new THREE.Color(p.hdr, p.hdr, p.hdr) : new THREE.Color(1, 1, 1).multiplyScalar(Math.min(1, 0.5 + gain * 0.5) * (p.lit ?? 1))) : ef.mat.color);
      ef.soft.opacity = p.alpha ?? 1;
      ef.soft.blending = p.add ? THREE.AdditiveBlending : THREE.NormalBlending;
      fused.push(ef);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (const a of used) a.bind();
    for (const ef of fused) ef.bind();
    void MANSION; void STAGE; void DOOR;
    return focus;
  }
}
