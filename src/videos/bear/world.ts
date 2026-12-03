// The BEAR short's world: six places built once (each its own group, shown only in its shots):
//   street — a long city street along z (road x -4..4, sidewalks to x +-6.2, shops on both sides), stone steps at the
//            west side z 52 (the homeless man), palm trees from z 110 on (the sunny stretch), shop shutters (closed in
//            the golden scenes 8-10).
//   park   — (x 400) a green park with a path along z, trees, benches (the rain bench at x 403.2 z 10), and the tall old
//            apartment building with the green awning at the north end (front z -40).
//   sea    — (x -400) a seaside promenade: tiled deck, railing at x -394, the sea beyond.
//   market — (x 800) a crowded market street: stalls on both sides, a crate by a stall for the hungry boy.
//   school — (x 1200) the classroom.
//   stair  — (x 1600) the concrete stairwell (three flights, black railings) up to the grey door at y 9, and the warm
//            apartment hallway behind it, walls covered with MISSING posters.
// Characters are TRUE 3D chars3d rigs (Char3DPool). update(id, f, camera) poses everything for shot `id` (pure in id + f).
import * as THREE from "three";
import { staticFile } from "remotion";
import { Batch, boxGeo as boxGeo0, V, lam, Kit, quad, tri, prop } from "./build";
/** boxes with their bottom face too (ceilings, landings and the stair undersides are seen from below) */
const boxGeo = (a: THREE.Vector3, b: THREE.Vector3, tile = 0) => boxGeo0(a, b, tile, true);
import { ctex, rep, grassHD, planksHD, stoneHD, roofHD, cobbleHD } from "./paint";
import { LIGHTS, LOOK } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import { Particles, Glows, type Pt, type Glow } from "./fx3d";
import { Q } from "./quality";
import { Char3DPool } from "../../chars3d";
import { fitShadow, shadowFixEnabled } from "../../look/shadows";
import { stage, type Api, type PropCmd } from "./cast";
import { FPS, SHOTS, camAt, Sky, Loc, SW, PK, SEA, MK, SCH, STR, STEPS, BENCH, APT, DOOR, KID, type V3 } from "./story";

export const TEX: Record<string, THREE.Texture> = {};
const TEX_NAMES = ["bill", "poster0", "poster1", "poster2", "poster3"];
let kitP: Promise<Kit> | null = null;
export const loadKit = () => {
  if (!kitP) {
    const ld = new THREE.TextureLoader();
    kitP = Promise.all(TEX_NAMES.map((n) => ld.loadAsync(staticFile(`bear/${n}.png`)).then((t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; TEX[n] = t; })))
      .then(() => ({} as Kit));
  }
  return kitP;
};
const SKIES: Record<Sky, { c: string[]; e: number[] }> = {
  day: { c: ["#c6d8ee", "#a9c6ea", "#7eaee4", "#5b93d8", "#3e7fd2"], e: [0, 5, 14, 30, 70] },
  sunny: { c: ["#d8ecf8", "#b0d8f4", "#80bcec", "#5aa0e4", "#3a86dc"], e: [0, 5, 14, 30, 70] },
  rain: { c: ["#9aa4b0", "#8c96a4", "#7c8696", "#6c7686", "#5a6474"], e: [0, 5, 14, 30, 70] },
  golden: { c: ["#ffc47c", "#f7ae78", "#e8967c", "#c4848e", "#8a6f8a"], e: [0, 4, 10, 20, 40] },
  none: { c: ["#000000", "#000000", "#000000", "#000000", "#000000"], e: [0, 5, 14, 30, 70] },
};
const rng = (seed: number) => { let s = seed % 2147483647 || 1; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; };
const basic = (map: THREE.Texture, k = 1, transparent = false) => { const m = new THREE.MeshBasicMaterial({ map, fog: false, transparent, alphaTest: transparent ? 0.02 : 0 }); m.color.setScalar(k); return m; };
const wallpaper = (key: string, a: string, b: string) => ctex(key, 256, 256, (g) => { g.fillStyle = a; g.fillRect(0, 0, 256, 256); g.fillStyle = b; for (let x = 0; x < 256; x += 64) g.fillRect(x, 0, 22, 256); g.fillStyle = "rgba(255,255,255,0.10)"; for (let y = 16; y < 256; y += 64) for (let x = 43; x < 256; x += 64) { g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); } });
const asphalt = () => ctex("bkAsphalt", 512, 1024, (g, r) => {
  g.fillStyle = "#6a6460"; g.fillRect(0, 0, 512, 1024);
  for (let i = 0; i < 2600; i++) { const v = 80 + r() * 40; g.fillStyle = `rgba(${v},${v - 4},${v - 8},0.35)`; g.fillRect(r() * 512, r() * 1024, 2, 2); }
  g.fillStyle = "#e8e0c8"; for (let y = 0; y < 1024; y += 128) g.fillRect(250, y, 12, 64);
});
const tiles = (key: string, a: string, b: string) => ctex(key, 256, 256, (g, r) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? a : b; g.fillRect(i * 64, j * 64, 64, 64); g.fillStyle = `rgba(0,0,0,${0.03 + 0.04 * r()})`; g.fillRect(i * 64 + 4, j * 64 + 4, 56, 56); } g.strokeStyle = "rgba(60,50,40,0.35)"; g.lineWidth = 3; for (let k = 0; k <= 256; k += 64) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, 256); g.moveTo(0, k); g.lineTo(256, k); g.stroke(); } });
const seaTex = () => ctex("bkSea", 512, 512, (g, r) => { g.fillStyle = "#2f7fb8"; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 260; i++) { g.strokeStyle = r() > 0.5 ? "rgba(255,255,255,0.35)" : "rgba(20,60,110,0.35)"; g.lineWidth = 3; const x = r() * 512, y = r() * 512, w = 18 + r() * 30; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + w / 2, y - 5, x + w, y); g.stroke(); } });
const schoolWin = () => ctex("bkSchWin", 256, 256, (g) => { const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "#9cc4ee"); gr.addColorStop(1, "#e4eef6"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); g.fillStyle = "#7aa860"; g.fillRect(0, 200, 256, 56); });
const blackboard = () => ctex("bkBoard", 512, 256, (g, r) => { g.fillStyle = "#24402e"; g.fillRect(0, 0, 512, 256); for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(255,255,255,${0.02 + 0.03 * r()})`; g.beginPath(); g.ellipse(r() * 512, r() * 256, 40 + r() * 60, 8 + r() * 10, r(), 0, 7); g.fill(); } g.strokeStyle = "rgba(255,255,255,0.7)"; g.lineWidth = 5; g.beginPath(); g.moveTo(60, 80); g.lineTo(160, 80); g.moveTo(110, 40); g.lineTo(110, 120); g.moveTo(220, 80); g.lineTo(300, 80); g.moveTo(360, 60); g.lineTo(440, 60); g.moveTo(360, 100); g.lineTo(440, 100); g.stroke(); });
const concrete = (key: string, base: string) => ctex(key, 256, 256, (g, r) => { g.fillStyle = base; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 500; i++) { const v = r() > 0.5 ? 255 : 0; g.fillStyle = `rgba(${v},${v},${v},${0.03 + 0.04 * r()})`; g.fillRect(r() * 256, r() * 256, 3, 3); } });
/** a city facade: wall colour, rows of shuttered windows; `lit` = the emissive window mask */
type FacO = { col: string; floors: number; nWin: number; shop: boolean; brick?: boolean };
const facTex = (key: string, wm: number, hm: number, o: FacO, lit: boolean) => {
  const PX = 48, Wd = Math.round(wm * PX), Ht = Math.round(hm * PX), m = (v: number) => v * PX;
  return ctex((lit ? "bkFacL" : "bkFac") + key, Wd, Ht, (g, r) => {
    const r2 = rng(key.length * 97 + Wd * 13 + Ht);
    if (lit) { g.fillStyle = "#000"; g.fillRect(0, 0, Wd, Ht); }
    else {
      g.fillStyle = o.col; g.fillRect(0, 0, Wd, Ht);
      if (o.brick) { const bw = m(0.3), bh = m(0.1); for (let y = 0, row = 0; y < Ht; y += bh, row++) for (let x = -(row % 2) * bw / 2; x < Wd; x += bw) { g.fillStyle = `rgba(80,30,20,${0.1 + 0.15 * r()})`; g.fillRect(x + 1, y + 1, bw - 2, bh - 2); } }
      else for (let i = 0; i < 40; i++) { g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.07)" : "rgba(80,60,40,0.08)"; g.beginPath(); g.arc(r() * Wd, r() * Ht, m(0.3 + r()), 0, 7); g.fill(); }
      g.fillStyle = "rgba(40,30,25,0.25)"; g.fillRect(0, Ht - m(0.5), Wd, m(0.5));
      for (let fl = 1; fl < o.floors; fl++) { g.fillStyle = "rgba(255,250,235,0.5)"; g.fillRect(0, Ht - m(fl * 3.0 + 0.05), Wd, m(0.14)); }
      g.fillStyle = "rgba(40,30,25,0.5)"; g.fillRect(0, 0, Wd, m(0.25));
    }
    for (let fl = 0; fl < o.floors; fl++) for (let i = 0; i < o.nWin; i++) {
      const cx = ((i + 0.5) / o.nWin) * Wd, yb = Ht - m(fl * 3.0 + 0.9);
      const on = r2() < 0.62;
      if (fl === 0 && o.shop) continue;
      const ww = m(0.95), wh = m(1.45), x0 = cx - ww / 2, y0 = yb - wh;
      if (lit) { if (on) { g.fillStyle = r2() > 0.3 ? "#ffcf86" : "#ffe6b0"; g.fillRect(x0, y0, ww, wh); } continue; }
      g.fillStyle = "#f2e8d4"; g.fillRect(x0 - 5, y0 - 5, ww + 10, wh + 10);
      g.fillStyle = "#28303e"; g.fillRect(x0, y0, ww, wh);
      g.fillStyle = "rgba(180,200,230,0.25)"; g.fillRect(x0 + 4, y0 + 4, ww * 0.35, wh - 8);
      g.strokeStyle = "#f2e8d4"; g.lineWidth = 3; g.beginPath(); g.moveTo(cx, y0); g.lineTo(cx, y0 + wh); g.moveTo(x0, y0 + wh * 0.45); g.lineTo(x0 + ww, y0 + wh * 0.45); g.stroke();
      const sc = ["#3a6a5a", "#7a3a2a", "#3a4a7a", "#8a6a2a"][(i + fl) % 4];
      g.fillStyle = sc; g.fillRect(x0 - m(0.38), y0 - 2, m(0.34), wh + 4); g.fillRect(x0 + ww + m(0.04), y0 - 2, m(0.34), wh + 4);
      g.fillStyle = "#e8dcc4"; g.fillRect(x0 - 10, yb, ww + 20, m(0.12));
    }
  });
};
const AWN: [string, string][] = [["#c84a3a", "#f4ead8"], ["#3a7a5a", "#f0e6d0"], ["#d89a3a", "#fff0d8"], ["#3a5a9a", "#eef2f8"], ["#8a3a6a", "#f8e4ec"]];
const awningTex = (i: number) => ctex("bkAwn" + i, 256, 128, (g) => { const [a, b2] = AWN[i]; for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? b2 : a; g.fillRect(k * 32, 0, 32, 128); } g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(0, 112, 256, 16); });
const shutterTex = () => ctex("bkShutter", 256, 256, (g) => { g.fillStyle = "#9aa0a6"; g.fillRect(0, 0, 256, 256); for (let y = 0; y < 256; y += 16) { g.fillStyle = "#6e747a"; g.fillRect(0, y, 256, 3); g.fillStyle = "#b8bec4"; g.fillRect(0, y + 3, 256, 2); } });
const shopInTex = (k: number) => ctex("bkShopIn" + k, 256, 256, (g, r) => { g.fillStyle = "#3a2a20"; g.fillRect(0, 0, 256, 256); g.fillStyle = "#e8c890"; g.fillRect(0, 0, 256, 120);
  for (let y = 30; y < 256; y += 60) { g.fillStyle = "#6a4a30"; g.fillRect(10, y + 40, 236, 8); for (let x = 16; x < 240; x += 26) { g.fillStyle = ["#d8a050", "#c87a3a", "#e8c070", "#a86a30", "#5a9a5a", "#c84a4a"][Math.floor(r() * 6)]; g.beginPath(); g.ellipse(x + 10, y + 30, 11, 9, 0, 0, 7); g.fill(); } } });
const hh2 = (i: number) => { const v = Math.sin(i * 127.1 + 17.3) * 43758.5453; return v - Math.floor(v); };

export class World {
  root = new THREE.Group();
  private sun: THREE.DirectionalLight; private hemi: THREE.HemisphereLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#000", 25, 420);
  private groups: Record<Loc, THREE.Group>;
  private add2: Particles; private glows: Glows;
  private sunCache = new Map<number, THREE.Vector3>();
  private shutters: THREE.Mesh[] = [];
  private shopFronts: THREE.Mesh[] = [];
  private doorLeaf!: THREE.Group;
  private rain!: THREE.InstancedMesh;
  private chars = new Char3DPool(undefined, NOINK);
  private props: { obj: THREE.Object3D; kind: string }[] = [];

  constructor(_kit: Kit) {
    const R = this.root;
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() }, c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el)); c = mix(c, c2, smoothstep(e.x, e.y, el)); c = mix(c, c3, smoothstep(e.y, e.z, el)); c = mix(c, c4, smoothstep(e.z, e.w, el));
          gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(4000, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK); R.add(this.sky);
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 0.3);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(Q().shadowMap, Q().shadowMap);
    R.add(this.hemi, this.sun, this.sun.target);
    this.add2 = new Particles(R, Math.round(1200 * Math.max(1, Q().particles)), true);
    this.glows = new Glows(R);
    const G = (): THREE.Group => { const g = new THREE.Group(); R.add(g); return g; };
    this.groups = { street: G(), park: G(), sea: G(), market: G(), school: G(), stair: G() };
    const r = rng(31);
    const M = {
      grass: lam("bkGrass", () => ({ map: rep(grassHD(), 60, 60), color: "#a8b878" })),
      grassP: lam("bkGrassP", () => ({ map: rep(grassHD(), 30, 30), color: "#a0ac78" })),
      road: lam("bkRoad", () => ({ map: rep(asphalt(), 1, 40) })),
      walk: lam("bkWalk", () => ({ map: rep(cobbleHD(), 1, 40), color: "#d8ccb8" })),
      path: lam("bkPath", () => ({ map: rep(cobbleHD(), 1, 20), color: "#e0cca8" })),
      white: lam("bkWhite", () => ({ color: "#f2ede2" })),
      wood: lam("bkWood", () => ({ color: "#a8724a" })),
      woodD: lam("bkWoodD", () => ({ color: "#6e4630" })),
      dark: lam("bkDark", () => ({ color: "#2a2c34" })),
      iron: lam("bkIron", () => ({ color: "#2e3238" })),
      floor: lam("bkFloor", () => ({ map: rep(planksHD(), 2, 2) })),
      stone: lam("bkStone", () => ({ map: rep(stoneHD("bkStoneHD"), 1, 1), color: "#e8e0d4" })),
      deck: lam("bkDeck", () => ({ map: rep(tiles("bkDeckT", "#e8d8b8", "#d8c4a0"), 6, 60) })),
      conc: lam("bkConc", () => ({ map: rep(concrete("bkConcT", "#b8b4ac"), 2, 2) })),
      concD: lam("bkConcD", () => ({ map: rep(concrete("bkConcDT", "#9a968e"), 2, 2) })),
      leaf: lam("bkPalmLeaf", () => ({ color: "#4a9a3a", side: THREE.DoubleSide })),
      trunk: lam("bkPalmTrunk", () => ({ color: "#a8845a" })),
    };
    const WALLC = ["#e4d2b0", "#d8b48a", "#c9a27e", "#e8dcc0", "#d0b898", "#c8a090", "#dcc4a0", "#e8c8b8", "#c8d0b8"];
    const ROOFS = ["#9a5a40", "#7a4a3a", "#8a6248", "#6a5a58", "#a8684a"];
    const facMats = new Map<string, THREE.MeshLambertMaterial>();
    const facMat = (si: number, w: number, h: number, floors: number, shop: boolean) => {
      const key = `${si}_${w}_${h}_${floors}_${shop ? 1 : 0}`; let m = facMats.get(key);
      if (!m) {
        const o: FacO = { col: WALLC[si % WALLC.length], floors, nWin: Math.max(2, Math.round(w / 2.6)), shop, brick: si % 3 === 2 };
        m = lam("bkF" + key, () => ({ map: facTex(key, w, h, o, false) }));
        facMats.set(key, m);
      }
      return m;
    };
    /** a city building: front centre (fx, fz) on the ground, front faces `yaw` (0 = +z); w wide, d deep, h wall height */
    const bldg = (b: Batch, T: THREE.Group, fx: number, fz: number, yaw: number, w: number, d: number, h: number, si: number, shop: boolean, pitched = true, shutter = false) => {
      const m4 = new THREE.Matrix4().makeRotationY(yaw).setPosition(fx, 0, fz);
      const floors = Math.max(1, Math.round(h / 3.0));
      const fm = facMat(si, w, h, floors, shop), sm = facMat(si, d, h, floors, false);
      const hw = w / 2;
      b.add(quad(V(-hw, 0, 0), V(hw, 0, 0), V(hw, h, 0), V(-hw, h, 0)), fm, m4);
      b.add(quad(V(hw, 0, -d), V(-hw, 0, -d), V(-hw, h, -d), V(hw, h, -d)), sm, m4);
      b.add(quad(V(-hw, 0, -d), V(-hw, 0, 0), V(-hw, h, 0), V(-hw, h, -d)), sm, m4);
      b.add(quad(V(hw, 0, 0), V(hw, 0, -d), V(hw, h, -d), V(hw, h, 0)), sm, m4);
      const cm = lam("bkCornice" + (si % 3), () => ({ color: ["#f0e4cc", "#e0ccb0", "#d8c0a0"][si % 3] }));
      b.add(boxGeo(V(-hw - 0.1, h - 0.35, -0.25), V(hw + 0.1, h, 0.25)), cm, m4);
      if (pitched) {
        const rh = d * 0.38, rm = lam("bkRoof" + (si % 5), () => ({ map: roofHD(ROOFS[si % 5]), side: THREE.DoubleSide }));
        const o = 0.35, zm = -d / 2;
        b.add(quad(V(-hw - o, h, o), V(hw + o, h, o), V(hw + o, h + rh, zm), V(-hw - o, h + rh, zm), 3, 2), rm, m4);
        b.add(quad(V(hw + o, h, -d - o), V(-hw - o, h, -d - o), V(-hw - o, h + rh, zm), V(hw + o, h + rh, zm), 3, 2), rm, m4);
        const gm = lam("bkGable" + (si % WALLC.length), () => ({ color: WALLC[si % WALLC.length] }));
        b.add(tri(V(-hw, h, -d), V(-hw, h, 0), V(-hw, h + rh, zm)), gm, m4); b.add(tri(V(hw, h, 0), V(hw, h, -d), V(hw, h + rh, zm)), gm, m4);
      } else {
        b.add(boxGeo(V(-hw, h - 0.01, -d), V(hw, h + 0.02, 0)), lam("bkFlat", () => ({ color: "#8a7a6a" })), m4);
        b.add(boxGeo(V(-hw, h, -0.25), V(hw, h + 0.6, 0)), cm, m4);
      }
      if (shop) {
        const ai = Math.floor(hh2(fx * 3 + fz) * AWN.length), am = lam("bkAwnM" + ai, () => ({ map: awningTex(ai), side: THREE.DoubleSide }));
        b.add(quad(V(-hw * 0.8, 3.0, 0.03), V(hw * 0.8, 3.0, 0.03), V(hw * 0.8, 2.6, 1.3), V(-hw * 0.8, 2.6, 1.3)), am, m4);
        const sf = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.7, 2.5), lam("bkShopIn" + (ai % 2), () => ({ map: shopInTex(ai % 2), emissive: new THREE.Color("#3a2410") })));
        sf.geometry.translate(0, 1.25, 0.02); sf.applyMatrix4(m4); T.add(sf); this.shopFronts.push(sf);
        sf.scale.x = 1; void sf;
        if (shutter) {
          const sh = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.72, 2.55), lam("bkShutterM", () => ({ map: rep(shutterTex(), 1, 3) })));
          sh.geometry.translate(0, 1.25, 0.05); sh.applyMatrix4(m4); sh.receiveShadow = true; T.add(sh); this.shutters.push(sh);
        }
      }
    };
    const palm = (b: Batch, x: number, z: number, h: number, seed: number) => {
      const lean = (hh2(seed) - 0.5) * 0.5, lx = Math.sin(lean) * h * 0.25;
      const n = 6;
      for (let i = 0; i < n; i++) {
        const u0 = i / n, u1 = (i + 1) / n;
        b.add(new THREE.CylinderGeometry(0.16 - 0.05 * u1, 0.2 - 0.05 * u0, h / n, 8).translate(x + lx * (u0 + u1) / 2 * (u0 + u1) / 2, h * (u0 + u1) / 2, z), M.trunk);
      }
      const tx = x + lx, ty = h;
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2 + seed, L = 2.4 + 0.5 * hh2(seed + k);
        const g = new THREE.PlaneGeometry(L, 0.55, 6, 1);
        const p = g.attributes.position;
        for (let i = 0; i < p.count; i++) { const xx = p.getX(i) + L / 2, yy = p.getY(i); p.setXYZ(i, xx, -0.16 * xx * xx / L * 2.2, yy * (1 - (xx / L) * 0.8)); }
        g.rotateY(-a).translate(tx, ty, z); b.add(g, M.leaf);
      }
      b.add(new THREE.SphereGeometry(0.32, 10, 8).translate(tx, ty - 0.1, z), lam("bkCoco", () => ({ color: "#6a4a2a" })));
    };
    const lampPost = (b: Batch, x: number, z: number, h = 4.4) => {
      b.add(new THREE.CylinderGeometry(0.07, 0.11, h, 8).translate(x, h / 2, z), M.iron);
      b.add(boxGeo(V(x - 0.22, h - 0.1, z - 0.22), V(x + 0.22, h + 0.25, z + 0.22)), lam("bkLampG", () => ({ color: "#f4ecd0" })));
      b.add(boxGeo(V(x - 0.27, h + 0.25, z - 0.27), V(x + 0.27, h + 0.33, z + 0.27)), M.iron);
    };
    const bench = (b: Batch, x: number, z: number, yaw: number) => {
      const m4 = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, 0, z);
      b.add(boxGeo(V(-0.9, 0.42, -0.22), V(0.9, 0.47, 0.22)), M.wood, m4);
      b.add(boxGeo(V(-0.9, 0.55, -0.26), V(0.9, 0.85, -0.21)), M.wood, m4);
      for (const sx of [-0.8, 0.8]) { b.add(boxGeo(V(sx - 0.04, 0, -0.2), V(sx + 0.04, 0.42, 0.2)), M.iron, m4); b.add(boxGeo(V(sx - 0.03, 0.42, -0.26), V(sx + 0.03, 0.85, -0.21)), M.iron, m4); }
    };

    // =============== street (origin) ===============
    {
      const T = this.groups.street, b = new Batch();
      b.add(new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2), M.grass);
      b.add(new THREE.PlaneGeometry(8, 260).rotateX(-Math.PI / 2).translate(0, 0.015, 100), M.road);
      for (const s of [-1, 1]) b.add(boxGeo(V(s > 0 ? 4 : -6.2, 0, -30), V(s > 0 ? 6.2 : -4, SW, 230)), M.walk);
      for (const s of [-1, 1]) b.add(boxGeo(V(s > 0 ? 3.95 : -4.05, 0, -30), V(s > 0 ? 4.05 : -3.95, SW + 0.02, 230)), lam("bkCurb", () => ({ color: "#c8c0b0" })));
      for (const s of [-1, 1]) {
        let z = -30, k = 0;
        while (z < 226) {
          const w = 7 + Math.floor(hh2(s * 50 + k) * 3), h = 9 + Math.floor(hh2(s * 70 + k) * 3) * 3, cz = z + w / 2;
          const nearSteps = s < 0 && Math.abs(cz - STEPS[2]) < w / 2 + 1.8;
          bldg(b, T, s * 6.2, cz, s < 0 ? Math.PI / 2 : -Math.PI / 2, w, 10, h, 40 + k * 2 + (s > 0 ? 1 : 0), !nearSteps, hh2(k * 5 + s) > 0.3, true);
          z += w; k++;
        }
      }
      // the stone steps (west side, z STEPS[2]): three steps up to a dark doorway
      {
        const [, , sz] = STEPS, st = M.stone;
        b.add(boxGeo(V(-6.2, 0, sz - 1.7), V(-4.9, SW + 0.18, sz + 1.7)), st);
        b.add(boxGeo(V(-6.2, 0, sz - 1.5), V(-5.35, SW + 0.36, sz + 1.5)), st);
        b.add(boxGeo(V(-6.2, 0, sz - 1.3), V(-5.8, SW + 0.54, sz + 1.3)), st);
        b.add(boxGeo(V(-6.23, SW + 0.54, sz - 0.8), V(-6.18, SW + 2.9, sz + 0.8)), lam("bkDoorD", () => ({ color: "#4a3428" })));
        b.add(boxGeo(V(-6.2, SW + 2.9, sz - 1.0), V(-6.0, SW + 3.1, sz + 1.0)), lam("bkCornice0", () => ({ color: "#f0e4cc" })));
      }
      // lamp posts, palms on the sunny stretch, a few trees, a trash can
      for (let z = 0; z < 220; z += 16) { lampPost(b, z % 32 ? 4.4 : -4.4, z); }
      for (let z = 112; z < 224; z += 9) { palm(b, 4.6, z + 2, 6.5 + hh2(z) * 1.5, z); palm(b, -4.6, z + 6, 6.0 + hh2(z + 3) * 1.5, z + 7); }
      for (const z of [8, 30, 74, 96]) prop(b, {} as Kit, "tree_oak", 5.2, SW, z, 4.5, z);
      // background blocks
      for (let gx = -150; gx <= 150; gx += 15) for (let gz = -60; gz <= 260; gz += 15) {
        if (Math.abs(gx) < 22) continue;
        const si = Math.floor(r() * 9), h = 6 + Math.floor(r() * 4) * 3, w = 9 + r() * 3;
        bldg(b, T, gx + (r() - 0.5) * 2, gz + (r() - 0.5) * 2, [0, Math.PI / 2, Math.PI, -Math.PI / 2][Math.floor(r() * 4)], w, 9 + r() * 2, h, si, false, r() > 0.3);
      }
      const hills = lam("bkHills", () => ({ color: "#8a9a6a" }));
      for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2, d = 330 + 40 * r(), h = 40 + 60 * r(); b.add(new THREE.ConeGeometry(80 + 40 * r(), h, 7).translate(Math.cos(a) * d, h / 2 - 4, 100 + Math.sin(a) * d), hills); }
      b.build(T, false);
    }
    // =============== park (x 400) + the apartment building ===============
    {
      const T = this.groups.park, b = new Batch(), X = PK[0];
      b.add(new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2).translate(X, 0, 0), M.grassP);
      b.add(new THREE.PlaneGeometry(4, 140).rotateX(-Math.PI / 2).translate(X, 0.02, 20), M.path);
      for (let z = -30; z < 90; z += 7) { prop(b, {} as Kit, "tree_oak", X - 7 - 3 * hh2(z), 0, z, 5 + 2 * hh2(z + 1), z); prop(b, {} as Kit, "tree_oak", X + 7.5 + 3 * hh2(z + 5), 0, z + 3, 5 + 2 * hh2(z + 2), z + 9); }
      // (chars3d collision fix) east bushes never grow through the east benches (z 0, 38, 56): moved 1.5 m clear along the path
      const clearB = (z: number) => { for (const bz of [0, 38, 56]) if (Math.abs(z - bz) < 1.4) return bz + (z >= bz ? 1.5 : -1.5); return z; };
      for (let z = -20; z < 90; z += 11) { prop(b, {} as Kit, "plant_bushLarge", X - 3.4, 0, z + 4, 1.1, z); prop(b, {} as Kit, "plant_bushLarge", X + 3.6, 0, clearB(z + 9), 1.0, z + 1); }
      for (let z = -24; z < 90; z += 14) lampPost(b, X + 2.6, z + 5, 3.8);
      const [bx, , bz] = BENCH; bench(b, bx, bz, -Math.PI / 2);
      for (const z of [-12, 28, 46, 64]) bench(b, X - 3.0, z, Math.PI / 2);
      for (const z of [0, 38, 56]) bench(b, X + 3.2, z, -Math.PI / 2);
      // a small pond
      b.add(new THREE.CircleGeometry(6, 32).rotateX(-Math.PI / 2).translate(X - 16, 0.03, 30), lam("bkPond", () => ({ color: "#4a8ab0" })));
      // the apartment building (front at z APT[2], faces +z): 6 floors, green awning over the entrance at x X
      {
        const [ax, , az] = APT, w = 16, h = 19;
        bldg(b, T, ax, az, 0, w, 12, h, 7, false, false);
        b.add(boxGeo(V(ax - 1.1, 0, az - 0.05), V(ax + 1.1, 2.7, az + 0.02)), lam("bkAptDoor", () => ({ color: "#1e1a18" })));
        b.add(boxGeo(V(ax - 1.4, 2.7, az - 0.05), V(ax + 1.4, 2.95, az + 0.12)), lam("bkCornice0", () => ({ color: "#f0e4cc" })));
        const gm = lam("bkGreenAwn", () => ({ color: "#2e7a4a", side: THREE.DoubleSide }));
        b.add(quad(V(ax - 1.8, 3.4, az + 0.02), V(ax + 1.8, 3.4, az + 0.02), V(ax + 1.8, 2.9, az + 1.9), V(ax - 1.8, 2.9, az + 1.9)), gm);
        b.add(boxGeo(V(ax - 1.8, 2.6, az + 1.86), V(ax + 1.8, 2.9, az + 1.94)), gm);
        for (const s of [-1, 1]) b.add(new THREE.CylinderGeometry(0.03, 0.03, 2.9, 6).translate(ax + s * 1.75, 1.45, az + 1.88), M.iron);
        b.add(boxGeo(V(ax - 1.6, 0, az), V(ax + 1.6, 0.16, az + 1.2)), M.stone);
        b.add(boxGeo(V(X - 2, 0, az), V(X + 2, 0.02, az + 14)), M.path);
        for (const [sx, w2, h2] of [[-15, 12, 15], [15, 12, 13]] as const) bldg(b, T, ax + sx, az - 2, 0, w2, 12, h2, sx > 0 ? 3 : 5, false, true);
      }
      for (let gx = X - 120; gx <= X + 120; gx += 18) for (const gz of [-75, -95]) { const h = 9 + Math.floor(r() * 4) * 3; bldg(b, T, gx + (r() - 0.5) * 3, gz, 0, 12, 10, h, Math.floor(r() * 9), false, r() > 0.4); }
      b.build(T, false);
      // rain streaks (scene 4)
      const rg = new THREE.BoxGeometry(0.012, 0.45, 0.012), rm = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.8, 0.86, 0.95), transparent: true, opacity: 0.55, depthWrite: false, fog: false });
      this.rain = new THREE.InstancedMesh(rg, rm, 900); this.rain.frustumCulled = false; this.rain.layers.set(NOINK); this.rain.visible = false; T.add(this.rain);
    }
    // =============== sea promenade (x -400) ===============
    {
      const T = this.groups.sea, b = new Batch(), X = SEA[0];
      b.add(new THREE.PlaneGeometry(14, 200).rotateX(-Math.PI / 2).translate(X - 1, 0, 0), M.deck);
      b.add(boxGeo(V(X + 6, -2.2, -100), V(X + 6.05, 0, 100)), M.stone);
      b.add(new THREE.PlaneGeometry(1600, 1600).rotateX(-Math.PI / 2).translate(X + 806, -1.6, 0), lam("bkSeaM", () => ({ map: rep(seaTex(), 80, 80), color: "#ffffff" })));
      b.add(new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2).translate(X - 460, -0.01, 0), M.grass);
      // railing along x X+5.8
      const rx = X + 5.8, wm = lam("bkRailW", () => ({ color: "#f4f0e8" }));
      for (let z = -100; z <= 100; z += 2) b.add(boxGeo(V(rx - 0.04, 0, z - 0.04), V(rx + 0.04, 1.05, z + 0.04)), wm);
      b.add(boxGeo(V(rx - 0.06, 1.0, -100), V(rx + 0.06, 1.1, 100)), wm);
      b.add(boxGeo(V(rx - 0.03, 0.55, -100), V(rx + 0.03, 0.6, 100)), wm);
      for (let z = -96; z < 100; z += 14) { lampPost(b, X + 5.2, z, 4.2); palm(b, X - 6.5, z + 6, 7 + hh2(z) * 1.5, z + 3); }
      for (const z of [-20, 8, 30]) bench(b, X + 4.6, z + 5, -Math.PI / 2);
      for (let z = -100; z < 100; z += 10) bldg(b, T, X - 12, z + 5, Math.PI / 2, 10, 10, 9 + Math.floor(hh2(z) * 3) * 3, Math.floor(hh2(z + 2) * 9), z % 20 === 0, true);
      // a far headland + sailboat silhouettes
      b.add(new THREE.ConeGeometry(70, 30, 8).translate(X + 260, 0, -260), lam("bkHead", () => ({ color: "#8aa07a" })));
      for (const [sx, sz] of [[X + 90, -40], [X + 160, 50]] as const) { b.add(boxGeo(V(sx - 2, -1.6, sz - 0.6), V(sx + 2, -0.9, sz + 0.6)), M.white); b.add(tri(V(sx, -0.9, sz), V(sx, 4.5, sz), V(sx + 2.6, -0.8, sz)), M.white); }
      b.build(T, false);
    }
    // =============== market (x 800) ===============
    {
      const T = this.groups.market, b = new Batch(), X = MK[0];
      b.add(new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2).translate(X, 0, 0), M.grass);
      b.add(new THREE.PlaneGeometry(16, 120).rotateX(-Math.PI / 2).translate(X, 0.02, 0), lam("bkMkFloor", () => ({ map: rep(cobbleHD(), 3, 24), color: "#e4d4bc" })));
      const prodC = ["#d84a3a", "#e8a030", "#6aa83a", "#e8d040", "#8a4a9a", "#f07a40"];
      for (const s of [-1, 1]) for (let i = 0; i < 9; i++) {
        const z = -40 + i * 9, x = X + s * 4.6, ai = (i + (s > 0 ? 2 : 0)) % AWN.length, am = lam("bkAwnM" + ai, () => ({ map: awningTex(ai), side: THREE.DoubleSide }));
        const m4 = new THREE.Matrix4().makeRotationY(s > 0 ? -Math.PI / 2 : Math.PI / 2).setPosition(x, 0, z);
        b.add(boxGeo(V(-3.6, 0.85, -0.5), V(3.6, 0.95, 0.5)), M.wood, m4);
        b.add(boxGeo(V(-3.5, 0, -0.45), V(3.5, 0.85, 0.4)), M.woodD, m4);
        for (let k = 0; k < 10; k++) b.add(new THREE.SphereGeometry(0.16, 8, 6).scale(1, 0.8, 1).translate(-3.1 + k * 0.68, 1.05, -0.05 + 0.2 * Math.sin(k)), lam("bkProd" + ((k + i) % 6), () => ({ color: prodC[(k + i) % 6] })), m4);
        for (const px of [-3.6, 3.6]) b.add(new THREE.CylinderGeometry(0.04, 0.04, 2.7, 6).translate(px, 1.35, 0.5), M.iron, m4);
        b.add(quad(V(-3.8, 2.9, -1.1), V(3.8, 2.9, -1.1), V(3.8, 2.6, 0.9), V(-3.8, 2.6, 0.9)), am, m4);
        bldg(b, T, X + s * 9.5, z, s > 0 ? -Math.PI / 2 : Math.PI / 2, 9, 10, 9 + Math.floor(hh2(i + s * 9) * 3) * 3, i + (s > 0 ? 4 : 0), false, true);
      }
      // the crate by a stall (the hungry boy sits on it)
      b.add(boxGeo(V(MK[0] + 2.75, 0, MK[2] - 0.3), V(MK[0] + 3.35, 0.45, MK[2] + 0.3)), lam("bkCrate", () => ({ color: "#b88a50" })));
      // garlands of lights across the street
      b.build(T, false);
    }
    // =============== school (x 1200): the classroom ===============
    {
      const T = this.groups.school, b = new Batch(), X = SCH[0];
      const wpS = lam("bkWallS", () => ({ color: "#d8d4b8" })), H = 3.2;
      b.add(new THREE.PlaneGeometry(10, 9).rotateX(-Math.PI / 2).translate(X, 0, 0.5), M.floor);
      b.add(boxGeo(V(X - 5, 0, -4.1), V(X + 5, H, -4.0)), wpS); b.add(boxGeo(V(X - 5, 0, 5.0), V(X + 5, H, 5.1)), wpS);
      b.add(boxGeo(V(X - 5.1, 0, -4.1), V(X - 5, H, 5.1)), wpS);
      const wx = X + 5;
      for (const [z0, z1] of [[-4.1, -3.2], [-1.8, -0.8], [0.6, 1.6], [3.0, 5.1]] as const) b.add(boxGeo(V(wx, 0, z0), V(wx + 0.1, H, z1)), wpS);
      for (const [z0, z1] of [[-3.2, -1.8], [-0.8, 0.6], [1.6, 3.0]] as const) { b.add(boxGeo(V(wx, 0, z0), V(wx + 0.1, 1.0, z1)), wpS); b.add(boxGeo(V(wx, 2.6, z0), V(wx + 0.1, H, z1)), wpS); }
      const sw = new THREE.Mesh(new THREE.PlaneGeometry(9, 3), basic(schoolWin(), 1.15)); sw.position.set(wx + 0.6, 1.8, 0); sw.rotation.y = -Math.PI / 2; sw.layers.set(NOINK); T.add(sw);
      b.add(boxGeo(V(X - 5.1, H, -4.1), V(X + 5.1, H + 0.1, 5.1)), lam("bkCeilS", () => ({ color: "#ece8dc" })));
      b.add(boxGeo(V(X - 5, 0, -4.0), V(X + 5, 0.9, -3.97)), lam("bkDado", () => ({ color: "#8a9a7a" })));
      b.add(boxGeo(V(X - 2.3, 1.0, -4.0), V(X + 2.3, 2.5, -3.94)), lam("bkBoardF", () => ({ color: "#7a5a3a" })));
      const bb = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 1.36), lam("bkBoardM", () => ({ map: blackboard() }))); bb.position.set(X, 1.75, -3.93); bb.receiveShadow = true; T.add(bb);
      b.add(boxGeo(V(X + 1.6, 0.72, -3.2), V(X + 3.0, 0.78, -2.5)), M.wood); b.add(boxGeo(V(X + 1.65, 0, -3.15), V(X + 2.95, 0.72, -3.05)), M.woodD);
      for (let rr = 0; rr < 3; rr++) for (let c = 0; c < 3; c++) {
        const dx = rr === 1 && c < 2 ? X - 1.75 + c * 1.2 : X - 2.4 + c * 2.4, dz = -0.9 + rr * 1.6;
        b.add(boxGeo(V(dx - 0.5, 0.62, dz - 0.3), V(dx + 0.5, 0.67, dz + 0.1)), M.wood);
        for (const [a, cc] of [[-0.46, -0.26], [0.42, -0.26], [-0.46, 0.06], [0.42, 0.06]]) b.add(boxGeo(V(dx + a, 0, dz + cc), V(dx + a + 0.04, 0.62, dz + cc + 0.04)), M.iron);
        b.add(boxGeo(V(dx - 0.22, 0.4, dz + 0.3), V(dx + 0.22, 0.44, dz + 0.72)), M.wood); b.add(boxGeo(V(dx - 0.22, 0.44, dz + 0.7), V(dx + 0.22, 0.85, dz + 0.74)), M.wood);
        for (const [a, cc] of [[-0.2, 0.32], [0.16, 0.32], [-0.2, 0.66], [0.16, 0.66]]) b.add(boxGeo(V(dx + a, 0, dz + cc), V(dx + a + 0.04, 0.4, dz + cc + 0.04)), M.iron);
      }
      b.add(boxGeo(V(X - 4.96, 1.4, 0.0), V(X - 5.0, 2.2, 1.4)), lam("bkMap", () => ({ color: "#5a8aa8" })));
      b.build(T, false);
    }
    // =============== stairwell + hallway (x 1600) ===============
    {
      const T = this.groups.stair, b = new Batch(), X = STR[0];
      const wall = lam("bkStairWall", () => ({ map: rep(concrete("bkStairWT", "#c8c0b0"), 3, 3) })), wallB = lam("bkStairWB", () => ({ color: "#8a9aa8" }));
      // floor slab at y 0, outer walls x X-0.1 / X+3.0, z -6.4 / +1.6, 12 m tall
      b.add(boxGeo(V(X - 0.1, -0.1, -6.4), V(X + 3.0, 0, 1.6)), M.concD);
      b.add(boxGeo(V(X - 0.2, 0, -6.5), V(X - 0.1, 12, 1.7)), wall); b.add(boxGeo(V(X + 3.0, 0, -6.5), V(X + 3.1, 12, 1.7)), wall);
      b.add(boxGeo(V(X - 0.2, 0, 1.6), V(X + 3.1, 12, 1.7)), wall);
      b.add(boxGeo(V(X - 0.2, 0, -6.5), V(X + 3.1, 9, -6.4)), wall);
      b.add(boxGeo(V(X - 0.2, 11.8, -6.5), V(X + 3.1, 12, -6.4)), wall);
      b.add(boxGeo(V(X - 0.2, 9, -6.5), V(X + 0.9, 11.8, -6.4)), wall); b.add(boxGeo(V(X + 1.9, 9, -6.5), V(X + 3.1, 11.8, -6.4)), wall);
      b.add(boxGeo(V(X - 0.2, 11.0, -6.5), V(X + 3.1, 11.8, -6.4)), wall);
      for (let fl = 0; fl < 4; fl++) b.add(boxGeo(V(X - 0.1, fl * 3, -6.38), V(X + 3.0, fl * 3 + 1.0, -6.35)), wallB);
      // three flights: k even = lane A (x X..X+1.3) going -z; k odd = lane B (x X+1.5..X+2.9) going +z. Rise 3 m in 15 steps.
      const N = 15, run = 4.8 / N, rise = 3 / N;
      for (let k = 0; k < 3; k++) {
        const x0 = k % 2 ? X + 1.5 : X, x1 = k % 2 ? X + 2.9 : X + 1.3, y0 = k * 3;
        b.tag = "stairs"; // chars3d: steps below the hips are terrain for a climber
        for (let i = 0; i < N; i++) {
          const za = k % 2 ? -4.8 + i * run : -i * run, zb = k % 2 ? za + run : za - run;
          b.add(boxGeo(V(x0, y0 + i * rise, Math.min(za, zb)), V(x1, y0 + (i + 1) * rise, Math.max(za, zb))), M.conc);
        }
        b.tag = null;
        // the underside: a sloped slab
        const zt = k % 2 ? 0 : -4.8, zbm = k % 2 ? -4.8 : 0;
        b.add(quad(V(x1, y0 - 0.25, zbm), V(x0, y0 - 0.25, zbm), V(x0, y0 + 3 - 0.25, zt), V(x1, y0 + 3 - 0.25, zt)), M.concD);
        // black railing on the inner edge (x X+1.4)
        const rxx = X + 1.4, ry0 = y0 + 0.95, ry1 = y0 + 3.95;
        const zA = k % 2 ? -4.8 : 0, zB = k % 2 ? 0 : -4.8;
        const dir = new THREE.Vector3(0, ry1 - ry0, zB - zA), len = dir.length();
        b.add(new THREE.CylinderGeometry(0.03, 0.03, len, 6).applyMatrix4(new THREE.Matrix4().makeRotationX(Math.atan2(zB - zA, ry1 - ry0) * (1))).translate(rxx, (ry0 + ry1) / 2, (zA + zB) / 2), M.iron);
        for (let i = 0; i <= 8; i++) { const u = i / 8, z = zA + (zB - zA) * u, y = y0 + 3 * u; b.add(boxGeo(V(rxx - 0.015, y, z - 0.015), V(rxx + 0.015, y + 0.95, z + 0.015)), M.iron); }
      }
      // landings: y 3 and 9 at the far end (z -6.4..-4.8), y 6 at the near end (z 0..1.6)
      for (const [y, z0, z1] of [[3, -6.4, -4.8], [9, -6.4, -4.8], [6, 0, 1.6]] as const) b.add(boxGeo(V(X - 0.1, y - 0.25, z0), V(X + 3.0, y, z1)), M.conc);
      b.add(boxGeo(V(X - 0.1, -0.05, 0), V(X + 3.0, 0, 1.6)), M.conc);
      // neighbours' doors on the lower landings
      for (const [y, z] of [[3, -6.38], [6, 1.58]] as const) b.add(boxGeo(V(X + 0.9, y, z - 0.03), V(X + 1.9, y + 2.1, z + 0.03)), lam("bkNDoor", () => ({ color: "#7a5a40" })));
      // ceiling + lamp
      b.add(boxGeo(V(X - 0.1, 12, -6.4), V(X + 3.0, 12.1, 1.6)), lam("bkStairCeil", () => ({ color: "#c8c4bc", emissive: new THREE.Color("#4a4a4e") })));
      // THE grey door at y 9 (hinge at x X+0.9, z -6.4), the hallway behind it (z -12.4..-6.5, warm)
      const [dx, dy, dz] = DOOR;
      this.doorLeaf = new THREE.Group(); this.doorLeaf.position.set(dx - 0.5, dy, dz); T.add(this.doorLeaf);
      const leaf = new THREE.Mesh(new THREE.BoxGeometry(1.0, 2.05, 0.06).translate(0.5, 1.025, 0), lam("bkGreyDoor", () => ({ color: "#8a8e94" }))); leaf.castShadow = true; this.doorLeaf.add(leaf);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), lam("bkKnob", () => ({ color: "#d8c070" }))); knob.position.set(0.86, 1.0, 0.06); this.doorLeaf.add(knob);
      const num = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, 0.01), lam("bkDoorNum", () => ({ color: "#e8dcc0" }))); num.position.set(0.5, 1.6, 0.04); this.doorLeaf.add(num);
      b.add(boxGeo(V(dx - 0.6, dy, dz - 0.05), V(dx - 0.5, dy + 2.15, dz + 0.06)), M.white); b.add(boxGeo(V(dx + 0.5, dy, dz - 0.05), V(dx + 0.6, dy + 2.15, dz + 0.06)), M.white);
      b.add(boxGeo(V(dx - 0.6, dy + 2.05, dz - 0.05), V(dx + 0.6, dy + 2.15, dz + 0.06)), M.white);
      const hw = lam("bkHallW", () => ({ map: rep(wallpaper("bkHallWP", "#d8b888", "#cca878"), 3, 1.2) }));
      const hy = dy, hz0 = dz - 6, hz1 = dz - 0.1;
      b.add(new THREE.PlaneGeometry(3.4, 6).rotateX(-Math.PI / 2).translate(dx, hy + 0.005, (hz0 + hz1) / 2), M.floor);
      b.add(boxGeo(V(dx - 1.8, hy, hz0), V(dx - 1.7, hy + 2.8, hz1)), hw); b.add(boxGeo(V(dx + 1.7, hy, hz0), V(dx + 1.8, hy + 2.8, hz1)), hw);
      // the end wall, with the open doorway into the little girl's bedroom (x KID.doorX0..doorX1, 2.1 m tall)
      b.add(boxGeo(V(dx - 1.8, hy, hz0 - 0.1), V(KID.doorX0, hy + 2.8, hz0)), hw); b.add(boxGeo(V(KID.doorX1, hy, hz0 - 0.1), V(dx + 1.8, hy + 2.8, hz0)), hw);
      b.add(boxGeo(V(KID.doorX0, hy + 2.1, hz0 - 0.1), V(KID.doorX1, hy + 2.8, hz0)), hw);
      b.add(boxGeo(V(dx - 1.8, hy + 2.8, hz0 - 0.1), V(dx + 1.8, hy + 2.9, hz1)), lam("bkHallC", () => ({ color: "#e8dcc4", emissive: new THREE.Color("#6a5236") })));
      b.add(boxGeo(V(dx - 1.7, hy, hz0), V(dx - 1.65, hy + 0.12, hz1)), M.woodD); b.add(boxGeo(V(dx + 1.65, hy, hz0), V(dx + 1.7, hy + 0.12, hz1)), M.woodD);
      b.add(boxGeo(V(dx - 0.7, hy, hz0 + 0.3), V(dx + 0.7, hy + 0.01, hz0 + 3.5)), lam("bkRunner", () => ({ color: "#8a3a3a" })));
      b.add(boxGeo(V(dx + 1.2, hy, hz0 + 0.3), V(dx + 1.65, hy + 0.85, hz0 + 1.3)), M.woodD);
      b.build(T, false);
      // MISSING posters all over the hallway walls (both sides + the end wall)
      const pm = [0, 1, 2, 3].map((i) => new THREE.MeshLambertMaterial({ map: TEX["poster" + i] }));
      let k = 0;
      for (const side of [-1, 1]) for (let zi = 0; zi < 7; zi++) for (let yi = 0; yi < 3; yi++) {
        const z = hz1 - 0.55 - zi * 0.78 + (yi % 2) * 0.12, y = hy + 0.75 + yi * 0.68;
        const p = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.64), pm[(k++) % 4]);
        p.position.set(dx + side * 1.69, y, z); p.rotation.set(0, -side * Math.PI / 2, (hh2(k) - 0.5) * 0.12); p.receiveShadow = true; T.add(p);
      }
      for (let xi = 0; xi < 5; xi++) for (let yi = 0; yi < 3; yi++) {
        if (xi === 2) { k++; continue; } // the bedroom doorway
        const p = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.64), pm[(k++) % 4]);
        p.position.set(dx - 1.3 + xi * 0.65, hy + 0.75 + yi * 0.68, hz0 + 0.01); p.rotation.z = (hh2(k) - 0.5) * 0.12; T.add(p);
      }
      // a warm ceiling lamp in the hallway (visible glow)
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.3, 1.4) })); bulb.position.set(dx, hy + 2.6, hz0 + 2.8); bulb.layers.set(NOINK); T.add(bulb);
      const pl = new THREE.PointLight("#ffc07a", 6, 8, 1.6); pl.position.set(dx, hy + 2.4, hz0 + 2.5); T.add(pl);
      const sl = new THREE.PointLight("#e8eef8", 3.5, 7, 1.5); sl.position.set(X + 1.4, 11.6, -2.8); T.add(sl);
      this.buildKidRoom(T, hy, hz0);
    }
    this.root.add(this.chars.root);
    // chars3d world collision (default ON): static colliders from the built places, once, here (deterministic).
    // The stairwell door leaf swings (scene flags) and the rain is instanced: they opt out.
    for (const o of [this.doorLeaf, this.rain, this.sky]) o.userData.noCollide = true;
    this.chars.collideWith(this.root);
  }

  /** the little girl's bedroom behind the hallway's end wall: pink walls, small bed with a pink blanket (empty), toys, a moon night light */
  private buildKidRoom(T: THREE.Group, hy: number, wz: number) {
    const b = new Batch(), { doorX0, doorX1, x0, x1, z1 } = KID, z0 = wz - 0.1; // bedroom side of the end wall
    const pinkW = lam("bkKidW", () => ({ map: rep(wallpaper("bkKidWP", "#f2cfd8", "#f6dbe2"), 3, 1.2) }));
    const white = lam("bkKidWhite", () => ({ color: "#f6f0e8" })), blanket = lam("bkKidBlk", () => ({ color: "#f08aaa" })), blanketL = lam("bkKidBlkL", () => ({ color: "#f8bccd" }));
    const sheet = lam("bkKidSheet", () => ({ color: "#fbf6ef" }));
    // floor, ceiling, walls (the end wall's back gets a pink skin with the same doorway)
    b.add(new THREE.PlaneGeometry(x1 - x0, z0 - z1).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, hy + 0.004, (z0 + z1) / 2), lam("bkKidFloor", () => ({ map: rep(planksHD(), 2, 2), color: "#e8d4c0" })));
    b.add(boxGeo(V(x0, hy + 2.8, z1), V(x1, hy + 2.9, z0)), lam("bkKidCeil", () => ({ color: "#f4e6ea", emissive: new THREE.Color("#3a2a34") })), undefined);
    b.add(boxGeo(V(x0 - 0.1, hy, z1), V(x0, hy + 2.8, z0)), pinkW); b.add(boxGeo(V(x1, hy, z1), V(x1 + 0.1, hy + 2.8, z0)), pinkW);
    b.add(boxGeo(V(x0, hy, z1 - 0.1), V(x1, hy + 2.8, z1)), pinkW);
    b.add(boxGeo(V(x0, hy, z0 - 0.02), V(doorX0, hy + 2.8, z0)), pinkW); b.add(boxGeo(V(doorX1, hy, z0 - 0.02), V(x1, hy + 2.8, z0)), pinkW);
    b.add(boxGeo(V(doorX0, hy + 2.1, z0 - 0.02), V(doorX1, hy + 2.8, z0)), pinkW);
    // white door frame (both faces of the opening)
    b.add(boxGeo(V(doorX0 - 0.07, hy, z0 - 0.05), V(doorX0, hy + 2.17, wz + 0.06)), white); b.add(boxGeo(V(doorX1, hy, z0 - 0.05), V(doorX1 + 0.07, hy + 2.17, wz + 0.06)), white);
    b.add(boxGeo(V(doorX0 - 0.07, hy + 2.1, z0 - 0.05), V(doorX1 + 0.07, hy + 2.17, wz + 0.06)), white);
    // skirting
    b.add(boxGeo(V(x0, hy, z1), V(x0 + 0.04, hy + 0.1, z0)), white); b.add(boxGeo(V(x1 - 0.04, hy, z1), V(x1, hy + 0.1, z0)), white);
    // the small bed: head against this wall, right of the door (x 1602.2..1603.2, z z0..-14.45)
    const bx0 = 1602.2, bx1 = 1603.2, bz0 = z0 - 0.05, bz1 = -14.45;
    b.add(boxGeo(V(bx0, hy + 0.08, bz1), V(bx1, hy + 0.28, bz0)), white);
    for (const [lx, lz] of [[bx0, bz0], [bx1 - 0.06, bz0], [bx0, bz1], [bx1 - 0.06, bz1]] as const) b.add(boxGeo(V(lx, hy, Math.min(lz, lz - 0.06)), V(lx + 0.06, hy + 0.1, Math.max(lz, lz - 0.06) + 0.06)), white);
    b.add(boxGeo(V(bx0 - 0.04, hy, bz0 - 0.06), V(bx1 + 0.04, hy + 0.95, bz0)), white);                  // headboard
    b.add(boxGeo(V(bx0 + 0.12, hy + 0.55, bz0 - 0.065), V(bx1 - 0.12, hy + 0.85, bz0 - 0.06)), blanketL); // its pink panel
    b.add(boxGeo(V(bx0 - 0.04, hy, bz1 - 0.06), V(bx1 + 0.04, hy + 0.6, bz1)), white);                   // footboard
    b.add(boxGeo(V(bx0 + 0.04, hy + 0.28, bz1 + 0.03), V(bx1 - 0.04, hy + 0.45, bz0 - 0.08)), sheet);   // mattress
    // the pink blanket, smooth and flat (nobody in the bed), folded back below the pillow
    b.add(boxGeo(V(bx0 - 0.01, hy + 0.45, bz1 + 0.02), V(bx1 + 0.01, hy + 0.49, -13.2)), blanket);
    b.add(boxGeo(V(bx0 - 0.02, hy + 0.49, -13.42), V(bx1 + 0.02, hy + 0.53, -13.2)), blanketL);
    for (const sx of [bx0 - 0.03, bx1 - 0.01]) b.add(boxGeo(V(sx, hy + 0.2, bz1 + 0.02), V(sx + 0.04, hy + 0.49, -13.2)), blanket);
    b.add(new THREE.SphereGeometry(1, 20, 12).scale(0.37, 0.075, 0.22).translate(1602.7, hy + 0.51, -12.86), sheet);   // the pillow
    // a round pink rug, a toy shelf left of the door, building blocks and a ball on the floor
    b.add(new THREE.CircleGeometry(0.75, 32).rotateX(-Math.PI / 2).translate(1601.35, hy + 0.008, -13.9), lam("bkKidRug", () => ({ color: "#f6a8c0" })));
    b.add(boxGeo(V(x0 + 0.05, hy + 1.15, z0 - 0.28), V(doorX0 - 0.15, hy + 1.18, z0)), white);
    const toyCols = ["#e85a5a", "#f0c040", "#5aa8e0", "#7ac05a", "#b07ae0"];
    for (let i = 0; i < 5; i++) b.add(boxGeo(V(x0 + 0.15 + i * 0.12, hy + 1.18, z0 - 0.22), V(x0 + 0.24 + i * 0.12, hy + 1.42 + 0.05 * (i % 2), z0 - 0.04)), lam("bkKidBook" + i, () => ({ color: toyCols[i] })));
    const blocks: [number, number, number][] = [[1600.35, 0, -13.05], [1600.52, 0, -13.12], [1600.43, 0.16, -13.08], [1600.7, 0, -13.35]];
    blocks.forEach(([bx, by, bz], i) => b.add(boxGeo(V(bx - 0.08, hy + by, bz - 0.08), V(bx + 0.08, hy + by + 0.16, bz + 0.08)), lam("bkKidBlk" + i, () => ({ color: toyCols[(i + 1) % 5] }))));
    b.add(new THREE.SphereGeometry(0.12, 16, 12).translate(1601.95, hy + 0.12, -13.75), lam("bkKidBall", () => ({ color: "#f6c84a" })));
    // a little stool + a toy rabbit at the bed's foot
    b.add(boxGeo(V(1602.35, hy, -14.95), V(1602.75, hy + 0.32, -14.6)), lam("bkKidStool", () => ({ color: "#9ad0c8" })));
    const rab = lam("bkKidRab", () => ({ color: "#f4eee6" }));
    b.add(new THREE.SphereGeometry(0.1, 14, 10).scale(1, 1.15, 0.9).translate(1602.55, hy + 0.42, -14.78), rab);
    b.add(new THREE.SphereGeometry(0.075, 14, 10).translate(1602.55, hy + 0.58, -14.76), rab);
    for (const s of [-1, 1]) b.add(new THREE.SphereGeometry(0.025, 8, 8).scale(1, 4, 0.6).translate(1602.55 + s * 0.035, hy + 0.7, -14.77), rab);
    b.build(T, false);
    // the moon night light above the bed head + its soft warm-pink glow
    const moon = new THREE.Mesh(new THREE.CircleGeometry(0.13, 28).rotateY(Math.PI), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.85, 1.15), fog: false }));
    moon.position.set(1602.7, hy + 1.38, z0 - 0.03); moon.layers.set(NOINK); T.add(moon);
    const nl = new THREE.PointLight("#ffc8a0", 3.2, 5, 1.6); nl.position.set(1602.7, hy + 1.25, z0 - 0.35); T.add(nl);
    const fill = new THREE.PointLight("#ffb6cc", 1.6, 6, 1.6); fill.position.set(1603.6, hy + 2.2, -14.2); T.add(fill);
  }

  private shotSun(id: number): THREE.Vector3 {
    let v = this.sunCache.get(id);
    if (v) return v;
    const s = SHOTS[id - 1], L = LIGHTS[s.light];
    let fx = 0, fz = 0;
    for (let f = s.a; f < s.b; f += 3) { const c = camAt(id, f), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1; fx += x / n; fz += z / n; }
    const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
    const az = THREE.MathUtils.degToRad(L.az), el = THREE.MathUtils.degToRad(L.el);
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az);
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    this.sunCache.set(id, v);
    return v;
  }

  private propObj(kind: PropCmd["kind"]) {
    let p = this.props.find((x) => x.kind === kind && !x.obj.visible);
    if (!p) {
      const g = new THREE.Group();
      const add = (geo: THREE.BufferGeometry, col: string, pos: V3 = [0, 0, 0], side: THREE.Side = THREE.FrontSide) => { const m = new THREE.Mesh(geo, lam("bkP" + col + side, () => ({ color: col, side }))); m.position.set(...pos); m.castShadow = true; g.add(m); return m; };
      if (kind === "bill") { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.46, 4, 1), new THREE.MeshLambertMaterial({ map: TEX.bill, side: THREE.DoubleSide, emissiveMap: TEX.bill, emissive: new THREE.Color(0.55, 0.55, 0.55) })); m.castShadow = true; g.add(m); }
      else if (kind === "umbC") { // folded black umbrella along +y, tip at top, hook handle at the bottom
        add(new THREE.CylinderGeometry(0.035, 0.06, 0.62, 10), "#1e1e24", [0, 0.36, 0]); add(new THREE.ConeGeometry(0.035, 0.12, 8), "#1e1e24", [0, 0.73, 0]);
        add(new THREE.CylinderGeometry(0.012, 0.012, 0.18, 6), "#8a8a90", [0, -0.03, 0]);
        add(new THREE.TorusGeometry(0.05, 0.016, 6, 12, Math.PI), "#6a4030", [0.05, -0.12, 0]).rotation.z = Math.PI;
      } else if (kind === "umbO") { // open umbrella, canopy up
        add(new THREE.ConeGeometry(0.62, 0.26, 16, 1, true), "#1e1e24", [0, 0.82, 0], THREE.DoubleSide);
        add(new THREE.CylinderGeometry(0.011, 0.011, 0.95, 6), "#8a8a90", [0, 0.42, 0]);
        add(new THREE.TorusGeometry(0.05, 0.016, 6, 12, Math.PI), "#6a4030", [0.05, -0.04, 0]).rotation.z = Math.PI;
      } else if (kind === "burger") {
        add(new THREE.CylinderGeometry(0.5, 0.48, 0.22, 16), "#d8964a", [0, 0.11, 0]);
        add(new THREE.CylinderGeometry(0.54, 0.54, 0.16, 16), "#5a3020", [0, 0.3, 0]);
        add(new THREE.BoxGeometry(0.85, 0.05, 0.85).rotateY(0.4), "#f0c030", [0, 0.4, 0]);
        add(new THREE.CylinderGeometry(0.56, 0.56, 0.05, 12), "#5aa83a", [0, 0.44, 0]);
        add(new THREE.SphereGeometry(0.5, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.6, 1), "#e0a050", [0, 0.46, 0]);
      } else if (kind === "pencil") { // along +y, 1 m long (scale it)
        add(new THREE.CylinderGeometry(0.05, 0.05, 0.8, 6), "#d8302a", [0, 0.4, 0]);
        add(new THREE.ConeGeometry(0.05, 0.16, 6), "#e8c890", [0, 0.88, 0]); add(new THREE.ConeGeometry(0.015, 0.05, 6), "#2a2a2a", [0, 0.945, 0]);
        add(new THREE.CylinderGeometry(0.052, 0.052, 0.08, 6), "#c8c8c8", [0, -0.02, 0]); add(new THREE.CylinderGeometry(0.05, 0.05, 0.06, 6), "#f08aa0", [0, -0.08, 0]);
      } else if (kind === "pcase") { // an open, empty pencil case (1 x 0.3 x 0.3)
        add(new THREE.BoxGeometry(1, 0.06, 0.32), "#3a6ab0", [0, 0.03, 0]);
        for (const s of [-1, 1]) add(new THREE.BoxGeometry(1, 0.26, 0.04), "#3a6ab0", [0, 0.13, s * 0.15]);
        for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.04, 0.26, 0.32), "#3a6ab0", [s * 0.5, 0.13, 0]);
        add(new THREE.BoxGeometry(1, 0.04, 0.32), "#5a8ad0", [0, 0.3, -0.3]).rotation.x = -0.4;
      } else { // the teddy bear: ~1 unit tall sitting, faces +z (scale ~0.32)
        const fur = "#9a6234", lt = "#e0b888";
        add(new THREE.SphereGeometry(0.3, 18, 14).scale(1, 1.15, 0.9), fur, [0, 0.33, 0]);
        add(new THREE.SphereGeometry(0.18, 14, 10).scale(1, 1.1, 0.5), lt, [0, 0.3, 0.2]);
        add(new THREE.SphereGeometry(0.27, 18, 14), fur, [0, 0.78, 0.02]);
        add(new THREE.SphereGeometry(0.12, 12, 10).scale(1, 0.8, 0.8), lt, [0, 0.72, 0.24]);
        add(new THREE.SphereGeometry(0.045, 10, 8), "#1a1210", [0, 0.76, 0.33]);
        for (const s of [-1, 1]) {
          add(new THREE.SphereGeometry(0.1, 12, 10).scale(1, 1, 0.6), fur, [s * 0.2, 1.0, 0]); add(new THREE.SphereGeometry(0.055, 10, 8).scale(1, 1, 0.5), lt, [s * 0.2, 1.0, 0.04]);
          add(new THREE.SphereGeometry(0.035, 8, 8), "#120c0a", [s * 0.1, 0.84, 0.24]);
          add(new THREE.SphereGeometry(0.11, 12, 10).scale(0.8, 1.5, 0.8), fur, [s * 0.3, 0.42, 0.08]).rotation.z = s * 0.5;
          add(new THREE.SphereGeometry(0.13, 12, 10).scale(0.9, 0.8, 1.4), fur, [s * 0.16, 0.1, 0.2]);
          add(new THREE.SphereGeometry(0.07, 10, 8).scale(1, 1, 0.3), lt, [s * 0.16, 0.1, 0.38]);
        }
        add(new THREE.TorusGeometry(0.17, 0.035, 8, 20).rotateX(Math.PI / 2), "#d02a2a", [0, 0.56, 0.02]);
        for (const s of [-1, 1]) add(new THREE.SphereGeometry(0.07, 10, 8).scale(1.3, 0.8, 0.5), "#d02a2a", [s * 0.08, 0.56, 0.2]);
      }
      g.traverse((o) => { o.castShadow = true; });
      this.root.add(g);
      p = { obj: g, kind }; this.props.push(p);
    }
    return p;
  }

  private curLoc: Loc | null = null;
  /** camera-guard inputs (look/camguard.ts): the characters posed this frame, and the visible location's geometry */
  camSubjects() { return this.chars.camSubjects(); }
  occluders(): THREE.Object3D[] { return this.curLoc ? [this.groups[this.curLoc]] : []; }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene, renderH: number) {
    const t = f / FPS, s = SHOTS[id - 1], L = LIGHTS[s.light], SK = SKIES[s.sky];
    const c = camAt(id, f, Q().shake);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    const indoor = s.loc === "school" || s.loc === "stair";
    cam.fov = c.fov; cam.near = indoor ? 0.02 : 0.05; cam.far = 9000; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    cam.layers.enable(NOINK);
    for (const k of Object.keys(this.groups) as Loc[]) this.groups[k].visible = k === s.loc;
    this.curLoc = s.loc;
    const sunDir = this.shotSun(id);
    this.hemi.intensity = indoor ? 1.0 : s.sky === "rain" ? 1.25 : 1.1;
    this.sun.color.set(L.sunCol); this.sun.intensity = s.sky === "rain" ? L.sunI * 0.45 : L.sunI;
    const dist = cam.position.distanceTo(V(...c.look));
    const focus0 = V(...c.look);
    const Rr = indoor ? 9 : THREE.MathUtils.clamp(dist * 1.2 + 10, 14, 90);
    const sc0 = indoor ? V(cam.position.x * 0.5 + c.look[0] * 0.5, cam.position.y * 0.5 + c.look[1] * 0.5, cam.position.z * 0.5 + c.look[2] * 0.5) : focus0.clone().setY(Math.min(focus0.y, 4));
    // shadow camera fitted to the action area, texel-snapped, bias in texels (look/shadows.ts); --props shadowFix:false = old
    if (shadowFixEnabled()) fitShadow(this.sun, { center: sc0, radius: Rr, dir: sunDir, depth: indoor ? 30 : 250, normalTexels: 2, depthTexels: 1.5 });
    else {
      this.sun.position.copy(sc0).addScaledVector(sunDir, indoor ? 40 : 250); this.sun.target.position.copy(sc0);
      const shc = this.sun.shadow.camera;
      shc.left = -Rr; shc.right = Rr; shc.top = Rr; shc.bottom = -Rr; shc.near = indoor ? 1 : 20; shc.far = indoor ? 90 : 600; shc.updateProjectionMatrix();
      this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    }
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...LOOK[s.light].bounce); TONE.uSat.value = LOOK[s.light].sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    const su = this.skyMat.uniforms;
    SK.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = SK.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position); this.sky.visible = s.sky !== "none";
    untone(s.fog, this.fog.color); this.fog.near = s.fogNear; this.fog.far = s.fogFar;
    scene.fog = this.fog; scene.background = null;
    // shutters closed in the golden street scenes, shop fronts otherwise
    const closed = s.loc === "street" && s.light === "golden";
    for (const m of this.shutters) m.visible = closed;
    // the cast
    this.chars.begin();
    for (const p of this.props) p.obj.visible = false;
    const glows: Glow[] = [], pts: Pt[] = [];
    let focusW: THREE.Vector3 | null = null;
    const api: Api = {
      char: (key, spec, st) => this.chars.get(key, spec).apply(st),
      rig: (key, spec) => this.chars.get(key, spec),
      prop: (p: PropCmd) => { const o = this.propObj(p.kind).obj; o.visible = true; o.position.set(...p.pos); o.rotation.set(...(p.rot ?? [0, 0, 0] as V3), "YXZ"); o.scale.set(...(p.scale ?? [1, 1, 1] as V3)); return o; },
      focus: (v) => { focusW = v.clone(); },
      glows, pts, flags: {},
    };
    stage(id, t, api, cam.position);
    this.chars.end();
    // the door (scene 14+): 0 shut .. 1 open (swings into the hallway)
    this.doorLeaf.rotation.y = (api.flags.door ?? 0) * 1.75;
    // rain
    this.rain.visible = !!api.flags.rain;
    if (this.rain.visible) {
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), 0.12), sc = V(1, 1, 1);
      for (let i = 0; i < this.rain.count; i++) {
        const hx = hh2(i * 3.1), hz = hh2(i * 7.3 + 1), hy = hh2(i * 1.7 + 2);
        const x = cam.position.x + (hx - 0.5) * 14, z = cam.position.z + (hz - 0.5) * 14;
        const y = ((hy * 9 - t * 9 * (0.9 + 0.2 * hx)) % 9 + 9) % 9;
        m4.compose(V(x, y - 0.5, z), q, sc); this.rain.setMatrixAt(i, m4);
      }
      this.rain.instanceMatrix.needsUpdate = true;
    }
    this.add2.set(pts, cam, renderH);
    this.glows.set(glows);
    return focusW ?? V(...c.look).sub(cam.position).normalize().multiplyScalar(Math.min(dist, 7)).add(cam.position);
  }
}
