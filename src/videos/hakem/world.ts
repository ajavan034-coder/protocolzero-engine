// The HAKEM short's world: three places built once (each its own group, shown only in its shots):
//   city   — a fictional old city: a cobbled square (x/z -20..20) with buildings on four sides, a clock tower behind
//            the north row, the main street running south (z 20..130) with shops (the bakery at x -6, z 34), a ring of
//            background blocks for the aerials (windows light up at night), the stern portrait posters on the walls
//            (old ruler until scene 12, the new one after). THE WALL (scene 12/13/17) = west row, x -19.9, z 6.
//   home   — the narrator's bedroom (x 800) + the living room with the old TV and the radio (x 830)
//   school — the classroom (x 860): blackboard on the z -4 wall, rows of desks
// Characters are TRUE 3D chars3d rigs (Char3DPool). update(id, f, camera) poses everything for shot `id` (pure in id + f).
import * as THREE from "three";
import { staticFile } from "remotion";
import { Batch, boxGeo, V, lam, Kit, quad, tri, prop } from "./build";
import { ctex, rep, grassHD, planksHD, stoneHD, roofHD, cobbleHD } from "./paint";
import { LIGHTS, LOOK } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import { Particles, Glows, stars, type Pt, type Glow } from "./fx3d";
import { Q } from "./quality";
import { Char3DPool } from "../../chars3d";
import { fitShadow, shadowFixEnabled } from "../../look/shadows";
import { stage, type Api, type PropCmd } from "./cast";
import { FPS, SHOTS, camAt, Sky, Loc, WALL, BAKERY, TV, RADIO1, BED, SCH, type V3 } from "./story";

export const TEX: Record<string, THREE.Texture> = {};
const TEX_NAMES = ["portrait_old", "portrait_new", "newspaper", "tv", "clock", "bakery_sign"];
let kitP: Promise<Kit> | null = null;
export const loadKit = () => {
  if (!kitP) {
    const ld = new THREE.TextureLoader();
    kitP = Promise.all(TEX_NAMES.map((n) => ld.loadAsync(staticFile(`hakem/${n}.png`)).then((t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; TEX[n] = t; })))
      .then(() => ({} as Kit));
  }
  return kitP;
};
const SKIES: Record<Sky, { c: string[]; e: number[] }> = {
  day: { c: ["#c6d8ee", "#a9c6ea", "#7eaee4", "#5b93d8", "#3e7fd2"], e: [0, 5, 14, 30, 70] },
  dawn: { c: ["#ffd6a0", "#f6b890", "#d8a0a8", "#9a98c0", "#5a74b0"], e: [0, 4, 10, 22, 60] },
  golden: { c: ["#ffc47c", "#f7ae78", "#e8967c", "#c4848e", "#8a6f8a"], e: [0, 4, 10, 20, 40] },
  dusk: { c: ["#f0a070", "#c87a7c", "#7e5a80", "#46386a", "#262244"], e: [0, 4, 10, 22, 50] },
  night: { c: ["#24345a", "#1a2848", "#121e3a", "#0c142c", "#070b1c"], e: [0, 5, 14, 30, 70] },
  none: { c: ["#000000", "#000000", "#000000", "#000000", "#000000"], e: [0, 5, 14, 30, 70] },
};
const rng = (seed: number) => { let s = seed % 2147483647 || 1; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; };
const basic = (map: THREE.Texture, k = 1, transparent = false) => { const m = new THREE.MeshBasicMaterial({ map, fog: false, transparent, alphaTest: transparent ? 0.02 : 0 }); m.color.setScalar(k); return m; };
const wallpaper = (key: string, a: string, b: string) => ctex(key, 256, 256, (g) => { g.fillStyle = a; g.fillRect(0, 0, 256, 256); g.fillStyle = b; for (let x = 0; x < 256; x += 64) g.fillRect(x, 0, 22, 256); g.fillStyle = "rgba(255,255,255,0.10)"; for (let y = 16; y < 256; y += 64) for (let x = 43; x < 256; x += 64) { g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); } });
const checker = (key: string, a: string, b: string, n: number) => ctex(key, 256, 256, (g) => { const s = 256 / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = (i + j) % 2 ? a : b; g.fillRect(i * s, j * s, s, s); } });
const asphalt = () => ctex("hkAsphalt", 512, 1024, (g, r) => {
  g.fillStyle = "#6a6460"; g.fillRect(0, 0, 512, 1024);
  for (let i = 0; i < 2600; i++) { const v = 80 + r() * 40; g.fillStyle = `rgba(${v},${v - 4},${v - 8},0.35)`; g.fillRect(r() * 512, r() * 1024, 2, 2); }
});
const skyWin = () => ctex("hkSkyWin", 256, 256, (g) => { const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "#ffe6b8"); gr.addColorStop(0.6, "#ffd29a"); gr.addColorStop(1, "#f0b070"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  g.fillStyle = "#c89070"; for (let x = 0; x < 256; x += 40) g.fillRect(x, 190 - (x % 80 ? 20 : 50), 34, 120); });
const nightWin = () => ctex("hkNightWin", 256, 256, (g) => { const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "#0e1630"); gr.addColorStop(1, "#24305a"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); });
const schoolWin = () => ctex("hkSchWin", 256, 256, (g) => { const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "#9cc4ee"); gr.addColorStop(1, "#e4eef6"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); g.fillStyle = "#7aa860"; g.fillRect(0, 200, 256, 56); });
/** a city facade: wall colour, rows of shuttered windows; `lit` = the emissive window mask (night) */
type FacO = { col: string; floors: number; nWin: number; shop: boolean; brick?: boolean };
const facTex = (key: string, wm: number, hm: number, o: FacO, lit: boolean) => {
  const PX = 48, Wd = Math.round(wm * PX), Ht = Math.round(hm * PX), m = (v: number) => v * PX;
  return ctex((lit ? "hkFacL" : "hkFac") + key, Wd, Ht, (g, r) => {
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
const awningTex = (i: number) => ctex("hkAwn" + i, 256, 128, (g) => { const [a, b2] = AWN[i]; for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? b2 : a; g.fillRect(k * 32, 0, 32, 128); } g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(0, 112, 256, 16); });
const shutterTex = () => ctex("hkShutter", 256, 256, (g) => { g.fillStyle = "#9aa0a6"; g.fillRect(0, 0, 256, 256); for (let y = 0; y < 256; y += 16) { g.fillStyle = "#6e747a"; g.fillRect(0, y, 256, 3); g.fillStyle = "#b8bec4"; g.fillRect(0, y + 3, 256, 2); } });
const shopInTex = (k: number) => ctex("hkShopIn" + k, 256, 256, (g, r) => { g.fillStyle = "#3a2a20"; g.fillRect(0, 0, 256, 256); g.fillStyle = "#e8c890"; g.fillRect(0, 0, 256, 120);
  for (let y = 30; y < 256; y += 60) { g.fillStyle = "#6a4a30"; g.fillRect(10, y + 40, 236, 8); for (let x = 16; x < 240; x += 26) { g.fillStyle = ["#d8a050", "#c87a3a", "#e8c070", "#a86a30"][Math.floor(r() * 4)]; g.beginPath(); g.ellipse(x + 10, y + 30, 11, 9, 0, 0, 7); g.fill(); } } });
const blackboard = () => ctex("hkBoard", 512, 256, (g, r) => { g.fillStyle = "#24402e"; g.fillRect(0, 0, 512, 256); for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(255,255,255,${0.02 + 0.03 * r()})`; g.beginPath(); g.ellipse(r() * 512, r() * 256, 40 + r() * 60, 8 + r() * 10, r(), 0, 7); g.fill(); } });
const hh2 = (i: number) => { const v = Math.sin(i * 127.1 + 17.3) * 43758.5453; return v - Math.floor(v); };

/** one poster slot on a wall: centre, the wall's outward normal yaw (0 = faces +z), size */
export type Slot = { p: V3; yaw: number; w: number };

export class World {
  root = new THREE.Group();
  private sun: THREE.DirectionalLight; private hemi: THREE.HemisphereLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#000", 25, 420);
  private groups: Record<Loc, THREE.Group>;
  private add2: Particles; private dark2: Particles; private glows: Glows;
  private sunCache = new Map<number, THREE.Vector3>();
  private litMats: THREE.MeshLambertMaterial[] = [];
  private posters: { mesh: THREE.Mesh; slot: Slot }[] = [];
  private posterOld!: THREE.MeshLambertMaterial; private posterNew!: THREE.MeshLambertMaterial;
  private wallPoster!: THREE.Mesh;
  private shutters: { mesh: THREE.Mesh; z: number; x: number; dir: number }[] = [];
  private bWin!: THREE.Mesh; private tvScreen!: THREE.MeshBasicMaterial;
  private lampBulbs!: THREE.Group; private bulbMat!: THREE.MeshBasicMaterial;
  private clockHands: THREE.Group[] = [];
  private chars = new Char3DPool(undefined, NOINK);
  private props: { mesh: THREE.Mesh; kind: string }[] = [];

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
    const P = Q().particles;
    this.add2 = new Particles(R, Math.round(3000 * Math.max(1, P)), true);
    this.dark2 = new Particles(R, Math.round(800 * Math.max(1, P)), false);
    this.glows = new Glows(R);
    const G = (): THREE.Group => { const g = new THREE.Group(); R.add(g); return g; };
    this.groups = { city: G(), home: G(), school: G() };
    const r = rng(31);
    const M = {
      grass: lam("hkGrass", () => ({ map: rep(grassHD(), 60, 60), color: "#a8b878" })),
      road: lam("hkRoad", () => ({ map: rep(asphalt(), 1, 30) })),
      cobble: lam("hkCobble", () => ({ map: rep(cobbleHD(), 10, 10), color: "#e8dcc8" })),
      walk: lam("hkWalk", () => ({ map: rep(cobbleHD(), 1, 30), color: "#d8ccb8" })),
      white: lam("hkWhite", () => ({ color: "#f2ede2" })),
      wood: lam("hkWood", () => ({ color: "#a8724a" })),
      woodD: lam("hkWoodD", () => ({ color: "#6e4630" })),
      dark: lam("hkDark", () => ({ color: "#2a2c34" })),
      iron: lam("hkIron", () => ({ color: "#3a3e46" })),
      floor: lam("hkFloor", () => ({ map: rep(planksHD(), 2, 2) })),
      stone: lam("hkStone", () => ({ map: rep(stoneHD("hkStoneHD"), 2, 4) })),
    };
    this.posterOld = lam("hkPosterOld", () => ({ map: TEX.portrait_old }));
    this.posterNew = lam("hkPosterNew", () => ({ map: TEX.portrait_new }));
    const WALLC = ["#e4d2b0", "#d8b48a", "#c9a27e", "#e8dcc0", "#d0b898", "#c8a090", "#dcc4a0"];
    const ROOFS = ["#9a5a40", "#7a4a3a", "#8a6248", "#6a5a58", "#a8684a"];
    const facMats = new Map<string, THREE.MeshLambertMaterial>();
    const facMat = (si: number, w: number, h: number, floors: number, shop: boolean) => {
      const key = `${si}_${w}_${h}_${floors}_${shop ? 1 : 0}`; let m = facMats.get(key);
      if (!m) {
        const o: FacO = { col: WALLC[si % WALLC.length], floors, nWin: Math.max(2, Math.round(w / 2.6)), shop, brick: si % 3 === 2 };
        m = lam("hkF" + key, () => ({ map: facTex(key, w, h, o, false), emissiveMap: facTex(key, w, h, o, true), emissive: new THREE.Color(0, 0, 0) }));
        facMats.set(key, m); this.litMats.push(m);
      }
      return m;
    };
    /** a city building: front centre (fx, fz) on the ground, front faces `yaw` (0 = +z); w wide, d deep, h wall height */
    const bldg = (b: Batch, fx: number, fz: number, yaw: number, w: number, d: number, h: number, si: number, shop: boolean, pitched = true) => {
      const m4 = new THREE.Matrix4().makeRotationY(yaw).setPosition(fx, 0, fz);
      const floors = Math.max(1, Math.round(h / 3.0));
      const fm = facMat(si, w, h, floors, shop), sm = facMat(si, d, h, floors, false);
      const hw = w / 2;
      b.add(quad(V(-hw, 0, 0), V(hw, 0, 0), V(hw, h, 0), V(-hw, h, 0)), fm, m4);
      b.add(quad(V(hw, 0, -d), V(-hw, 0, -d), V(-hw, h, -d), V(hw, h, -d)), sm, m4);
      b.add(quad(V(-hw, 0, -d), V(-hw, 0, 0), V(-hw, h, 0), V(-hw, h, -d)), sm, m4);
      b.add(quad(V(hw, 0, 0), V(hw, 0, -d), V(hw, h, -d), V(hw, h, 0)), sm, m4);
      const cm = lam("hkCornice" + (si % 3), () => ({ color: ["#f0e4cc", "#e0ccb0", "#d8c0a0"][si % 3] }));
      b.add(boxGeo(V(-hw - 0.1, h - 0.35, -0.25), V(hw + 0.1, h, 0.25)), cm, m4);
      if (pitched) {
        const rh = d * 0.38, rm = lam("hkRoof" + (si % 5), () => ({ map: roofHD(ROOFS[si % 5]), side: THREE.DoubleSide }));
        const o = 0.35, zm = -d / 2;
        b.add(quad(V(-hw - o, h, o), V(hw + o, h, o), V(hw + o, h + rh, zm), V(-hw - o, h + rh, zm), 3, 2), rm, m4);
        b.add(quad(V(hw + o, h, -d - o), V(-hw - o, h, -d - o), V(-hw - o, h + rh, zm), V(hw + o, h + rh, zm), 3, 2), rm, m4);
        const gm = lam("hkGable" + (si % WALLC.length), () => ({ color: WALLC[si % WALLC.length] }));
        b.add(tri(V(-hw, h, -d), V(-hw, h, 0), V(-hw, h + rh, zm)), gm, m4); b.add(tri(V(hw, h, 0), V(hw, h, -d), V(hw, h + rh, zm)), gm, m4);
        if (si % 2) b.add(boxGeo(V(hw * 0.4, h + rh * 0.3, zm - 0.9), V(hw * 0.4 + 0.7, h + rh + 0.8, zm - 0.2)), lam("hkChim", () => ({ color: "#8a5a4a" })), m4);
      } else {
        b.add(boxGeo(V(-hw, h - 0.01, -d), V(hw, h + 0.02, 0)), lam("hkFlat", () => ({ color: "#8a7a6a" })), m4);
        b.add(boxGeo(V(-hw, h, -0.25), V(hw, h + 0.6, 0)), cm, m4);
      }
      if (shop) {
        const ai = Math.floor(hh2(fx * 3 + fz) * AWN.length), am = lam("hkAwnM" + ai, () => ({ map: awningTex(ai), side: THREE.DoubleSide }));
        b.add(quad(V(-hw * 0.8, 3.0, 0.03), V(hw * 0.8, 3.0, 0.03), V(hw * 0.8, 2.6, 1.3), V(-hw * 0.8, 2.6, 1.3)), am, m4);
        b.add(quad(V(-hw * 0.7, 0, 0.02), V(hw * 0.7, 0, 0.02), V(hw * 0.7, 2.5, 0.02), V(-hw * 0.7, 2.5, 0.02)), lam("hkShopIn" + (ai % 2), () => ({ map: shopInTex(ai % 2), emissive: new THREE.Color("#3a2410") })), m4);
      }
    };
    const slot = (fx: number, fz: number, yaw: number, dx: number, y: number, w = 1.5): Slot => {
      const c = Math.cos(yaw), s = Math.sin(yaw);
      return { p: [fx + dx * c + 0.06 * s, y, fz - dx * s + 0.06 * c], yaw, w };
    };
    const SLOTS: Slot[] = [];

    // =============== city ===============
    {
      const T = this.groups.city, b = new Batch();
      b.add(new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2), M.grass);
      b.add(new THREE.PlaneGeometry(42, 42).rotateX(-Math.PI / 2).translate(0, 0.02, 0), M.cobble);
      b.add(new THREE.PlaneGeometry(8, 112).rotateX(-Math.PI / 2).translate(0, 0.015, 76), M.road);
      for (const s of [-1, 1]) b.add(boxGeo(V(s > 0 ? 4 : -6.2, 0, 20), V(s > 0 ? 6.2 : -4, 0.14, 132)), M.walk);
      // the square's four rows
      const row = (axis: "x" | "z", c0: number, from: number, to: number, yaw: number, seed: number, skip?: (u: number) => boolean) => {
        let u = from, k = 0;
        while (u < to - 3) {
          const w = 6 + Math.floor(hh2(seed + k) * 3), h = 9 + Math.floor(hh2(seed * 3 + k) * 3) * 3;
          const cu = u + w / 2;
          if (!skip || !skip(cu)) {
            const [fx, fz] = axis === "x" ? [cu, c0] : [c0, cu];
            bldg(b, fx, fz, yaw, w, 10, h, seed + k, true, hh2(seed + k * 7) > 0.35);
            SLOTS.push(slot(fx, fz, yaw, 0, 4.8, axis === "x" && yaw === 0 ? 2.2 : 1.6));
          }
          u += w; k++;
        }
      };
      row("x", -20, -21, 21, 0, 3);                        // north row (faces +z)
      row("z", -20, -20, 21, Math.PI / 2, 11, (u) => Math.abs(u - WALL[2]) < 4); // west row (faces +x) - THE WALL built below
      row("z", 20, -20, 21, -Math.PI / 2, 17);              // east row (faces -x)
      row("x", 20, -21, -4.5, Math.PI, 23); row("x", 20, 4.5, 21, Math.PI, 29); // south row, gap for the main street
      // THE WALL: one plain plaster building, the framed portrait at WALL
      bldg(b, -20, WALL[2], Math.PI / 2, 7.5, 10, 12, 0, false, true);
      // the clock tower behind the north row
      {
        const tx = 0, tz = -30, hw = 3.6, H = 30;
        b.add(boxGeo(V(tx - hw, 0, tz - hw), V(tx + hw, H, tz + hw)), M.stone);
        b.add(boxGeo(V(tx - hw - 0.4, H, tz - hw - 0.4), V(tx + hw + 0.4, H + 0.8, tz + hw + 0.4)), lam("hkTowerC", () => ({ color: "#e8dcc4" })));
        b.add(boxGeo(V(tx - hw + 0.4, H + 0.8, tz - hw + 0.4), V(tx + hw - 0.4, H + 5, tz + hw - 0.4)), M.stone);
        const rm = lam("hkTowerRoof", () => ({ color: "#3a6a6a" }));
        b.add(new THREE.ConeGeometry(hw * 1.15, 9, 4).rotateY(Math.PI / 4).translate(tx, H + 5 + 4.5, tz), rm);
        for (const [cz, ry] of [[tz + hw + 0.05, 0]] as const) {
          const cf = new THREE.Mesh(new THREE.CircleGeometry(2.6, 40), basic(TEX.clock, 1.05, true)); cf.position.set(tx, H - 4, cz); cf.rotation.y = ry; cf.layers.set(NOINK); T.add(cf);
          const hg = new THREE.Group(); hg.position.set(tx, H - 4, cz + 0.08); T.add(hg); this.clockHands.push(hg);
          const hm = new THREE.MeshBasicMaterial({ color: "#2a1e18" });
          const hr = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.5, 0.05).translate(0, 0.7, 0), hm), mn = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.1, 0.05).translate(0, 1.0, 0), hm);
          hr.name = "hour"; mn.name = "min"; hg.add(hr, mn);
        }
        b.add(boxGeo(V(tx - 0.9, H + 1.5, tz + hw - 0.38), V(tx + 0.9, H + 4.2, tz + hw - 0.3)), M.dark);
      }
      // the main street: buildings facing the road from z 21 to 130
      const BK = BAKERY[2];
      for (const s of [-1, 1]) {
        let z = 21, k = 0;
        while (z < 128) {
          const w = 7 + Math.floor(hh2(s * 50 + k) * 3), h = 9 + Math.floor(hh2(s * 70 + k) * 3) * 3, cz = z + w / 2;
          const bakery = s < 0 && Math.abs(cz - BK) < w / 2;
          if (bakery) { z = BK + 4.5; k++; continue; }
          bldg(b, s * 6.2, cz, s < 0 ? Math.PI / 2 : -Math.PI / 2, w, 10, h, 40 + k * 2 + (s > 0 ? 1 : 0), true, hh2(k * 5 + s) > 0.3);
          if (k % 2 === 0) SLOTS.push(slot(s * 6.2, cz, s < 0 ? Math.PI / 2 : -Math.PI / 2, 0, 4.6, 1.4));
          z += w; k++;
        }
      }
      // the bakery (west side, faces +x): its own building with a sign, a shutter that rolls up
      {
        const fx = -6.2, w = 8;
        bldg(b, fx, BK, Math.PI / 2, w, 10, 9, 5, true, true);
        b.add(boxGeo(V(fx - 0.05, 2.75, BK - 3.2), V(fx + 0.14, 3.6, BK + 3.2)), lam("hkSignBk", () => ({ color: "#6a2a1a" })));
        const sg = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 1.4), basic(TEX.bakery_sign, 1.0)); sg.position.set(fx + 0.16, 3.2, BK); sg.rotation.y = Math.PI / 2; sg.layers.set(NOINK); T.add(sg);
        b.add(boxGeo(V(fx - 0.6, 0, BK - 2.7), V(fx + 0.02, 0.15, BK + 2.7)), M.woodD);
        for (const sz of [-1, 1]) b.add(boxGeo(V(fx - 0.6, 0, BK + sz * 2.7 - (sz > 0 ? 0 : 0.25)), V(fx + 0.06, 2.75, BK + sz * 2.7 + (sz > 0 ? 0.25 : 0))), lam("hkBakPost", () => ({ color: "#e8d8b8" })));
        b.add(boxGeo(V(fx - 0.6, 2.6, BK - 2.7), V(fx + 0.06, 2.78, BK + 2.7)), lam("hkBakPost", () => ({ color: "#e8d8b8" })));
        const sh = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.6, 5.3), lam("hkShutterM", () => ({ map: rep(shutterTex(), 1, 3) })));
        sh.position.set(fx + 0.05, 1.3, BK); sh.castShadow = true; T.add(sh); this.shutters.push({ mesh: sh, z: BK, x: fx + 0.05, dir: 1 });
      }
      // rolling shutters on the main-street shops (scene 10 opens them one by one): east side x 6.1 facing -x
      for (let i = 0; i < 9; i++) {
        const z = 24 + i * 8.6, sd = i % 2 ? 1 : -1, x = sd * 6.1;
        if (sd < 0 && Math.abs(z - BK) < 6) continue;
        const sh = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.5, 4.6), lam("hkShutterM", () => ({ map: rep(shutterTex(), 1, 3) })));
        sh.position.set(x, 1.25, z); sh.castShadow = true; T.add(sh); this.shutters.push({ mesh: sh, z, x, dir: sd });
      }
      // lamp posts + a few trees on the square, a fountain in the middle
      for (const [x, z] of [[-14, -14], [14, -14], [-14, 14], [14, 14], [-5, 30], [5, 46], [-5, 62], [5, 78], [-5, 94], [5, 110]] as const) {
        b.add(new THREE.CylinderGeometry(0.08, 0.12, 4.4, 8).translate(x, 2.2, z), M.iron);
        b.add(boxGeo(V(x - 0.25, 4.3, z - 0.25), V(x + 0.25, 4.5, z + 0.25)), M.iron);
      }
      b.add(new THREE.CylinderGeometry(3.2, 3.4, 0.7, 32).translate(0, 0.35, -2), lam("hkFount", () => ({ color: "#d8ccb4" })));
      b.add(new THREE.CylinderGeometry(2.8, 2.8, 0.05, 32).translate(0, 0.66, -2), lam("hkWater", () => ({ color: "#5a9ab8" })));
      b.add(new THREE.CylinderGeometry(0.35, 0.5, 2.0, 12).translate(0, 1.4, -2), lam("hkFount", () => ({ color: "#d8ccb4" })));
      for (const [x, z] of [[-16, -8], [16, -8], [-16, 2], [16, 2]] as const) prop(b, {} as Kit, "tree_oak", x, 0, z, 5.5, x + z);
      // background city blocks (aerials) + distant hills
      for (let gx = -160; gx <= 160; gx += 15) for (let gz = -170; gz <= 170; gz += 15) {
        if (gx > -30 && gx < 30 && gz > -42 && gz < 30) continue;
        if (gx > -15 && gx < 15 && gz >= 30 && gz < 140) continue;
        if (Math.hypot(gx, gz - 20) > 175) continue;
        const si = Math.floor(r() * 7), h = 6 + Math.floor(r() * 3) * 3, w = 9 + r() * 3, yaw = [0, Math.PI / 2, Math.PI, -Math.PI / 2][Math.floor(r() * 4)];
        const bx = gx + (r() - 0.5) * 2, bz = gz + (r() - 0.5) * 2;
        bldg(b, bx, bz, yaw, w, 9 + r() * 2, h, si, false, r() > 0.3);
        if (yaw === 0 && hh2(gx * 7 + gz) > 0.35) SLOTS.push(slot(bx, bz, 0, 0, h * 0.55, 3.0));
        if (r() > 0.75) prop(b, {} as Kit, "tree_oak", gx + 7, 0, gz + 7, 5 + r() * 2, gx);
      }
      for (let i = 0; i < 4; i++) { const x = [-90, 70, -40, 110][i], z = [-60, -90, 90, 60][i]; b.add(boxGeo(V(x - 1.6, 0, z - 1.6), V(x + 1.6, 22, z + 1.6)), M.stone); b.add(new THREE.ConeGeometry(2.4, 6, 4).rotateY(Math.PI / 4).translate(x, 25, z), lam("hkTowerRoof", () => ({ color: "#3a6a6a" }))); }
      const hills = lam("hkHills", () => ({ color: "#8a9a6a" }));
      for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2, d = 330 + 40 * r(), h = 40 + 60 * r(); b.add(new THREE.ConeGeometry(80 + 40 * r(), h, 7).translate(Math.cos(a) * d, h / 2 - 4, Math.sin(a) * d), hills); }
      b.build(T, false); // buildings cast no shadows (they blacked out the cast in the square)
      // big posters for the aerials: on the clock tower under the clock, and on the backs of the south row (they face +z)
      SLOTS.push({ p: [0, 13, -30 + 3.6 + 0.06], yaw: 0, w: 5.2 });
      for (const x of [-14, -8, 9, 15]) SLOTS.push({ p: [x, 6.5, 30.06], yaw: 0, w: 4.2 });
      // posters (one mesh each, the map swaps old -> new from scene 12)
      const fr = lam("hkPFrame", () => ({ color: "#6a4a26" }));
      for (const sl of SLOTS) {
        const ms = new THREE.Mesh(new THREE.PlaneGeometry(sl.w, sl.w * 4 / 3), this.posterOld);
        ms.position.set(...sl.p); ms.rotation.y = sl.yaw; ms.receiveShadow = true; T.add(ms); this.posters.push({ mesh: ms, slot: sl });
      }
      // THE WALL's poster: a framed board, poster plane movable (scene 12 hangs the new one)
      {
        const [wx, wy, wz] = WALL;
        const fb = new THREE.Mesh(new THREE.BoxGeometry(0.1, 3.3, 2.5), fr); fb.position.set(wx + 0.05, wy, wz); fb.castShadow = true; T.add(fb);
        this.wallPoster = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.93), this.posterOld);
        this.wallPoster.position.set(wx + 0.12, wy, wz); this.wallPoster.rotation.y = Math.PI / 2; this.wallPoster.castShadow = true; T.add(this.wallPoster);
      }
      this.lampBulbs = new THREE.Group(); T.add(this.lampBulbs);
      const bm = this.bulbMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.0, 2.3, 1.3) });
      for (const [x, z] of [[-14, -14], [14, -14], [-14, 14], [14, 14], [-5, 30], [5, 46], [-5, 62], [5, 78], [-5, 94], [5, 110]] as const) {
        const m = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), bm); m.position.set(x, 4.2, z); m.layers.set(NOINK); this.lampBulbs.add(m);
      }
    }
    // =============== home: bedroom (x 800) + living room (x 830) ===============
    {
      const T = this.groups.home, b = new Batch();
      const wpB = lam("hkWallB", () => ({ map: rep(wallpaper("hkWPB", "#b8a888", "#ac9c7c"), 3, 1.2) }));
      const wpL = lam("hkWallL", () => ({ map: rep(wallpaper("hkWPL", "#8a9a8a", "#7e8e7e"), 3, 1.2) }));
      const room = (X: number, hw: number, hd: number, H: number, wm: THREE.Material, win: [number, number, number, number] | null) => {
        b.add(new THREE.PlaneGeometry(hw * 2, hd * 2).rotateX(-Math.PI / 2).translate(X, 0, 0), M.floor);
        if (win) {
          const [x0, x1, y0, y1] = win;
          b.add(boxGeo(V(X - hw, 0, -hd - 0.1), V(x0, H, -hd)), wm); b.add(boxGeo(V(x1, 0, -hd - 0.1), V(X + hw, H, -hd)), wm);
          b.add(boxGeo(V(x0, 0, -hd - 0.1), V(x1, y0, -hd)), wm); b.add(boxGeo(V(x0, y1, -hd - 0.1), V(x1, H, -hd)), wm);
          for (const s of [x0, x1]) b.add(boxGeo(V(s - 0.06, y0 - 0.06, -hd), V(s + 0.06, y1 + 0.06, -hd + 0.07)), M.white);
          b.add(boxGeo(V(x0 - 0.15, y0 - 0.07, -hd), V(x1 + 0.15, y0, -hd + 0.16)), M.white); b.add(boxGeo(V(x0 - 0.1, y1, -hd), V(x1 + 0.1, y1 + 0.07, -hd + 0.07)), M.white);
          b.add(boxGeo(V((x0 + x1) / 2 - 0.02, y0, -hd - 0.02), V((x0 + x1) / 2 + 0.02, y1, -hd + 0.02)), M.white);
        } else b.add(boxGeo(V(X - hw, 0, -hd - 0.1), V(X + hw, H, -hd)), wm);
        b.add(boxGeo(V(X - hw - 0.1, 0, -hd - 0.1), V(X - hw, H, hd + 0.1)), wm); b.add(boxGeo(V(X + hw, 0, -hd - 0.1), V(X + hw + 0.1, H, hd + 0.1)), wm);
        b.add(boxGeo(V(X - hw, 0, hd), V(X + hw, H, hd + 0.1)), wm);
        b.add(boxGeo(V(X - hw - 0.1, H, -hd - 0.1), V(X + hw + 0.1, H + 0.1, hd + 0.1)), lam("hkCeil", () => ({ color: "#d8d0c0" })));
      };
      // bedroom: window on z -3 (x 800.9..802.1), the bed along the x 797 wall, nightstand with the radio
      const BX = 800; room(BX, 3, 3, 2.7, wpB, [800.9, 802.1, 0.95, 2.15]);
      this.bWin = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.0), basic(skyWin(), 1.25)); this.bWin.position.set(801.5, 1.5, -3.6); this.bWin.layers.set(NOINK); T.add(this.bWin);
      const [bx, , bz] = BED; // bed centre: head at z -2.95, foot toward +z
      b.add(boxGeo(V(bx - 0.55, 0, bz - 1.05), V(bx + 0.55, 0.38, bz + 1.05)), M.woodD); b.add(boxGeo(V(bx - 0.56, 0, bz - 1.1), V(bx + 0.56, 1.05, bz - 1.02)), M.woodD);
      b.add(boxGeo(V(bx - 0.5, 0.38, bz - 1.0), V(bx + 0.5, 0.52, bz + 1.0)), M.white);
      b.add(boxGeo(V(bx - 0.53, 0.52, bz - 0.25), V(bx + 0.53, 0.6, bz + 1.02)), lam("hkQuilt", () => ({ map: rep(checker("hkQuiltT", "#7a5a9a", "#9a7ab8", 6), 1, 1) })));
      b.add(boxGeo(V(bx - 0.38, 0.52, bz - 0.98), V(bx + 0.38, 0.68, bz - 0.66)), lam("hkPillow", () => ({ color: "#f4f0e6" })));
      const [rx, , rz] = RADIO1;
      b.add(boxGeo(V(rx - 0.25, 0, rz - 0.22), V(rx + 0.25, 0.55, rz + 0.22)), M.wood);
      b.add(boxGeo(V(rx - 0.2, 0.55, rz - 0.08), V(rx + 0.2, 0.8, rz + 0.08)), lam("hkRadio", () => ({ color: "#8a3a2a" })));
      b.add(boxGeo(V(rx - 0.17, 0.59, rz + 0.08), V(rx + 0.05, 0.76, rz + 0.09)), lam("hkGrill", () => ({ color: "#d8c8a0" })));
      b.add(new THREE.CylinderGeometry(0.035, 0.035, 0.03, 12).rotateX(Math.PI / 2).translate(rx + 0.12, 0.68, rz + 0.095), M.dark);
      b.add(new THREE.CylinderGeometry(0.006, 0.006, 0.35, 6).rotateZ(0.5).translate(rx + 0.25, 0.95, rz), M.iron);
      b.add(boxGeo(V(BX + 1.8, 0, -2.9), V(BX + 2.9, 1.6, -2.3)), M.woodD); // wardrobe
      b.add(boxGeo(V(BX + 2.94, 1.2, 0.2), V(BX + 3.0, 1.9, 1.2)), lam("hkPosterR", () => ({ color: "#4a6a8a" })));
      b.add(new THREE.CylinderGeometry(0.8, 0.8, 0.01, 30).translate(BX + 0.6, 0.006, 0.6), lam("hkRug", () => ({ color: "#8a4a3a" })));
      // living room: dark; sofa facing -z, the TV on a cabinet against the z -3 wall, the radio beside it
      const LX = 830; room(LX, 3.5, 3, 2.7, wpL, null);
      const [tx, ty, tz] = TV;
      b.add(boxGeo(V(tx - 0.8, 0, tz - 0.3), V(tx + 0.8, 0.6, tz + 0.25)), M.woodD);
      b.add(boxGeo(V(tx - 0.42, 0.6, tz - 0.3), V(tx + 0.42, 1.25, tz + 0.12)), lam("hkTVBox", () => ({ color: "#5a4030" })));
      b.add(boxGeo(V(tx - 0.12, 1.25, tz - 0.1), V(tx + 0.12, 1.28, tz)), M.dark);
      b.add(new THREE.CylinderGeometry(0.006, 0.006, 0.45, 6).rotateZ(0.6).translate(tx - 0.12, 1.45, tz - 0.05), M.iron); b.add(new THREE.CylinderGeometry(0.006, 0.006, 0.45, 6).rotateZ(-0.6).translate(tx + 0.12, 1.45, tz - 0.05), M.iron);
      this.tvScreen = new THREE.MeshBasicMaterial({ map: TEX.tv, fog: false }); this.tvScreen.color.setScalar(1.3);
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.465), this.tvScreen); scr.position.set(tx - 0.06, ty, tz + 0.125); scr.layers.set(NOINK); T.add(scr);
      for (const k of [0.25, 0.55]) b.add(new THREE.CylinderGeometry(0.025, 0.025, 0.02, 10).rotateX(Math.PI / 2).translate(tx + 0.32, 0.6 + k, tz + 0.125), M.iron);
      const rx2 = tx + 0.62;
      b.add(boxGeo(V(rx2 - 0.16, 0.6, tz - 0.06), V(rx2 + 0.16, 0.82, tz + 0.08)), lam("hkRadio", () => ({ color: "#8a3a2a" })));
      b.add(boxGeo(V(rx2 - 0.13, 0.63, tz + 0.08), V(rx2 + 0.03, 0.79, tz + 0.09)), lam("hkGrill", () => ({ color: "#d8c8a0" })));
      b.add(boxGeo(V(tx - 1.0, 0.3, 1.6), V(tx + 1.0, 0.55, 2.4)), lam("hkSofa", () => ({ color: "#6a4a5a" }))); b.add(boxGeo(V(tx - 1.0, 0.3, 2.2), V(tx + 1.0, 1.0, 2.45)), lam("hkSofa", () => ({ color: "#6a4a5a" })));
      b.add(boxGeo(V(tx - 0.5, 0, 0.4), V(tx + 0.5, 0.42, 0.9)), M.wood);
      b.add(new THREE.CylinderGeometry(1.4, 1.4, 0.01, 30).translate(tx, 0.006, 0.9), lam("hkRugL", () => ({ map: rep(checker("hkRugT", "#5a3a3a", "#6a4a44", 8), 1, 1) })));
      b.build(T, false);
    }
    // =============== school: classroom (x 860) ===============
    {
      const T = this.groups.school, b = new Batch(), X = SCH[0];
      const wpS = lam("hkWallS", () => ({ color: "#d8d4b8" })), H = 3.2;
      b.add(new THREE.PlaneGeometry(10, 9).rotateX(-Math.PI / 2).translate(X, 0, 0.5), M.floor);
      b.add(boxGeo(V(X - 5, 0, -4.1), V(X + 5, H, -4.0)), wpS); b.add(boxGeo(V(X - 5, 0, 5.0), V(X + 5, H, 5.1)), wpS);
      b.add(boxGeo(V(X - 5.1, 0, -4.1), V(X - 5, H, 5.1)), wpS);
      // window wall x +5: three windows
      const wx = X + 5;
      for (const [z0, z1] of [[-4.1, -3.2], [-1.8, -0.8], [0.6, 1.6], [3.0, 5.1]] as const) b.add(boxGeo(V(wx, 0, z0), V(wx + 0.1, H, z1)), wpS);
      for (const [z0, z1] of [[-3.2, -1.8], [-0.8, 0.6], [1.6, 3.0]] as const) { b.add(boxGeo(V(wx, 0, z0), V(wx + 0.1, 1.0, z1)), wpS); b.add(boxGeo(V(wx, 2.6, z0), V(wx + 0.1, H, z1)), wpS); }
      const sw = new THREE.Mesh(new THREE.PlaneGeometry(9, 3), basic(schoolWin(), 1.15)); sw.position.set(wx + 0.6, 1.8, 0); sw.rotation.y = -Math.PI / 2; sw.layers.set(NOINK); T.add(sw);
      b.add(boxGeo(V(X - 5.1, H, -4.1), V(X + 5.1, H + 0.1, 5.1)), lam("hkCeilS", () => ({ color: "#ece8dc" })));
      b.add(boxGeo(V(X - 5, 0, -4.0), V(X + 5, 0.9, -3.97)), lam("hkDado", () => ({ color: "#8a9a7a" })));
      // blackboard
      b.add(boxGeo(V(X - 2.3, 1.0, -4.0), V(X + 2.3, 2.5, -3.94)), lam("hkBoardF", () => ({ color: "#7a5a3a" })));
      const bb = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 1.36), lam("hkBoardM", () => ({ map: blackboard() }))); bb.position.set(X, 1.75, -3.93); bb.receiveShadow = true; T.add(bb);
      b.add(boxGeo(V(X - 2.3, 0.98, -3.94), V(X + 2.3, 1.03, -3.84)), lam("hkBoardF", () => ({ color: "#7a5a3a" })));
      // teacher desk
      b.add(boxGeo(V(X + 1.6, 0.72, -3.2), V(X + 3.0, 0.78, -2.5)), M.wood); b.add(boxGeo(V(X + 1.65, 0, -3.15), V(X + 2.95, 0.72, -3.05)), M.woodD);
      // students' desks: 3 rows x 3 (desk + chair), students sit facing -z
      for (let rr = 0; rr < 3; rr++) for (let c = 0; c < 3; c++) {
        const dx = X - 2.4 + c * 2.4, dz = -0.9 + rr * 1.6;
        b.add(boxGeo(V(dx - 0.5, 0.62, dz - 0.3), V(dx + 0.5, 0.67, dz + 0.1)), M.wood);
        for (const [a, cc] of [[-0.46, -0.26], [0.42, -0.26], [-0.46, 0.06], [0.42, 0.06]]) b.add(boxGeo(V(dx + a, 0, dz + cc), V(dx + a + 0.04, 0.62, dz + cc + 0.04)), M.iron);
        b.add(boxGeo(V(dx - 0.22, 0.4, dz + 0.3), V(dx + 0.22, 0.44, dz + 0.72)), M.wood); b.add(boxGeo(V(dx - 0.22, 0.44, dz + 0.7), V(dx + 0.22, 0.85, dz + 0.74)), M.wood);
        for (const [a, cc] of [[-0.2, 0.32], [0.16, 0.32], [-0.2, 0.66], [0.16, 0.66]]) b.add(boxGeo(V(dx + a, 0, dz + cc), V(dx + a + 0.04, 0.4, dz + cc + 0.04)), M.iron);
      }
      b.add(boxGeo(V(X - 4.96, 1.4, 0.0), V(X - 5.0, 2.2, 1.4)), lam("hkMap", () => ({ color: "#5a8aa8" })));
      // an empty frame on the wall where a portrait used to hang (not the ruler)
      b.add(boxGeo(V(X - 0.45, 2.62, -3.98), V(X + 0.45, 3.08, -3.94)), lam("hkClockS", () => ({ color: "#e8e0d0" })));
      b.build(T, false);
    }
    this.root.add(this.chars.root);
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

  private pose(id: number, t: number, api: Api) {
    const s = SHOTS[id - 1], sc = s.scene;
    if (s.loc === "city") {
      const night = s.light === "night", eve = s.light === "dusk" || night;
      this.lampBulbs.visible = eve;
      for (const m of this.litMats) m.emissive.setRGB(night ? 2.2 : eve ? 0.8 : 0, night ? 1.7 : eve ? 0.62 : 0, night ? 1.0 : eve ? 0.38 : 0);
      const isNew = sc >= 12;
      for (const p of this.posters) p.mesh.material = isNew ? this.posterNew : this.posterOld;
      this.wallPoster.material = isNew ? this.posterNew : this.posterOld;
      const wp = api.flags.wallPoster;
      const [wx, wy, wz] = WALL;
      if (wp) { this.wallPoster.position.set(wx + 0.12 + wp.out, wy + wp.dy, wz); this.wallPoster.rotation.set(0, Math.PI / 2, wp.tilt ?? 0); }
      else { this.wallPoster.position.set(wx + 0.12, wy, wz); this.wallPoster.rotation.set(0, Math.PI / 2, 0); }
      // shutters: 0 = closed .. 1 = rolled up
      this.shutters.forEach((sh, i) => {
        const u = api.flags.shutters ? api.flags.shutters(i) : sc <= 4 ? 0 : 1;
        sh.mesh.scale.y = Math.max(0.04, 1 - u); sh.mesh.position.y = (i === 0 ? 2.6 : 2.5) - (i === 0 ? 2.6 : 2.5) * (1 - u) / 2;
      });
      const clockT = 6 + 50 / 60 + t / 3600 * 60; // the clock reads ~6:50 at the start, a tick per second of film
      for (const hg of this.clockHands) { const h = hg.getObjectByName("hour")!, mn = hg.getObjectByName("min")!; h.rotation.z = -((clockT % 12) / 12) * Math.PI * 2; mn.rotation.z = -((clockT % 1)) * Math.PI * 2; }
    }
    if (s.loc === "home") this.tvScreen.color.setScalar(1.25 + 0.08 * Math.sin(t * 31) * Math.sin(t * 7));
  }

  private propMesh(kind: PropCmd["kind"]) {
    let p = this.props.find((x) => x.kind === kind && !x.mesh.visible);
    if (!p) {
      let mesh: THREE.Mesh;
      if (kind === "loaf") mesh = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 10).scale(1, 0.45, 0.55), lam("hkLoaf", () => ({ color: "#d8964a" })));
      else if (kind === "papers") mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), [0, 0, 0, 0, 1, 0].map((k) => k ? new THREE.MeshLambertMaterial({ map: TEX.newspaper }) : lam("hkPaperS", () => ({ color: "#e4dcc8" }))));
      else if (kind === "chalk") mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 1, 8), lam("hkChalk", () => ({ color: "#f8f8f2" })));
      else if (kind === "poster") mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.posterNew);
      else if (kind === "ladder") {
        const g = new THREE.BufferGeometry(), b = new Batch(), wm = lam("hkLadder", () => ({ color: "#b88a50" }));
        for (const s of [-1, 1]) b.add(boxGeo(V(s * 0.25 - 0.03, 0, -0.03), V(s * 0.25 + 0.03, 1, 0.03)), wm);
        for (let k = 1; k < 10; k++) b.add(boxGeo(V(-0.25, k / 10 - 0.012, -0.02), V(0.25, k / 10 + 0.012, 0.02)), wm);
        const tmp = new THREE.Group(); b.build(tmp); const mm = tmp.children[0] as THREE.Mesh; mesh = mm; void g;
      } else mesh = new THREE.Mesh(new THREE.SphereGeometry(0.5, 14, 10).scale(1, 0.55, 0.8), lam("hkBread2", () => ({ color: "#c88440" })));
      mesh.castShadow = true; mesh.matrixAutoUpdate = true; this.root.add(mesh);
      p = { mesh, kind }; this.props.push(p);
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
    const indoor = s.loc !== "city";
    cam.fov = c.fov; cam.near = indoor ? 0.02 : 0.05; cam.far = 9000; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const dist0 = cam.position.distanceTo(V(...c.look));
    const focus = V(...c.look).sub(cam.position).normalize().multiplyScalar(Math.min(dist0, 7)).add(cam.position), dist = dist0;
    cam.layers.enable(NOINK);
    for (const k of Object.keys(this.groups) as Loc[]) this.groups[k].visible = k === s.loc;
    this.curLoc = s.loc;
    const sunDir = this.shotSun(id);
    this.hemi.intensity = s.light === "night" ? 0.85 : s.light === "dark" ? 0.75 : indoor ? 0.95 : 1.1;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    const Rr = indoor ? 9 : THREE.MathUtils.clamp(dist * 1.2 + 10, 14, 90);
    const sc0 = indoor ? V(cam.position.x * 0.5 + c.look[0] * 0.5, 1.0, cam.position.z * 0.5 + c.look[2] * 0.5) : focus.clone().setY(Math.min(focus.y, 4));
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
    // ---- the cast ----
    this.chars.begin();
    for (const p of this.props) p.mesh.visible = false;
    const glows: Glow[] = [], pts: Pt[] = [];
    const api: Api = {
      char: (key, spec, st) => this.chars.get(key, spec).apply(st),
      prop: (p: PropCmd) => { const m = this.propMesh(p.kind).mesh; m.visible = true; m.position.set(...p.pos); m.rotation.set(...(p.rot ?? [0, 0, 0] as V3), "YXZ"); m.scale.set(...(p.scale ?? [1, 1, 1] as V3)); },
      glows, pts, flags: {},
    };
    stage(id, t, api, cam.position);
    this.chars.end();
    this.pose(id, t, api);
    if (s.sky === "night" || s.sky === "dusk") stars(pts, cam.position.x, cam.position.z, Math.round((s.sky === "night" ? 300 : 90) * Math.max(0.5, Q().particles)), t, 21);
    this.add2.set(pts, cam, renderH); this.dark2.set([], cam, renderH);
    this.glows.set(glows);
    void hh2; void this.bWin; void nightWin;
    return focus;
  }
}
