// The PARASITE short's world: two places built once (each its own group, shown only in its shots):
//   street — a small sunny town (stone / brick / plaster houses on five parallel streets, shop awnings on the main
//            street, lamp posts, picket fences, trees, hills); the hero's stone house (roof ridge for scenes 18/24);
//            the moon (a camera-facing painted disc, tinted blood red .. white)
//   house  — the dining room (table, chairs, dad's empty chair, the shelf with the family photo) and the hero's bedroom
// Characters are TRUE 3D chars3d rigs (Char3DPool), the parasites are Blob meshes, the monster is Giant (parasites.ts).
// update(id, f, camera) poses everything for shot `id` at frame f (pure function of id + f).
import * as THREE from "three";
import { staticFile } from "remotion";
import { Batch, boxGeo, V, lam, Kit, setSight, quad, tri, prop } from "./build";
import { ctex, rep, grassHD, planksHD, stoneHD, roofHD } from "./paint";
import { LIGHTS, LOOK } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import { Particles, Glows, stars, type Pt, type Glow } from "./fx3d";
import { Q } from "./quality";
import { Char3DPool } from "../../chars3d";
import { Blob, Giant, Car, propTex } from "./parasites";
import { stage, type Api, type PropCmd } from "./cast";
import { FPS, SHOTS, camAt, Sky, Loc, W, HERO_X, DIN, TABLE, SHELF, BED_X, BWIN, P as PL, moonAt, smooth, type V3 } from "./story";

// ---------------- painted textures from public/parasite (PIL, make_tex.py) ----------------
export const TEX: Record<string, THREE.Texture> = {};
const TEX_NAMES = ["moon_full"];
let kitP: Promise<Kit> | null = null;
export const loadKit = () => {
  if (!kitP) {
    const ld = new THREE.TextureLoader();
    kitP = Promise.all(TEX_NAMES.map((n) => ld.loadAsync(staticFile(`parasite/${n}.png`)).then((t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; TEX[n] = t; })))
      .then(() => ({} as Kit));
  }
  return kitP;
};
const SKIES: Record<Sky, { c: string[]; e: number[] }> = {
  day: { c: ["#c6d8ee", "#a9c6ea", "#7eaee4", "#5b93d8", "#3e7fd2"], e: [0, 5, 14, 30, 70] },
  golden: { c: ["#ffc47c", "#f7ae78", "#e8967c", "#c4848e", "#8a6f8a"], e: [0, 4, 10, 20, 40] },
  dusk: { c: ["#e8946a", "#b8707a", "#6e5078", "#3e3460", "#22203e"], e: [0, 4, 10, 22, 50] },
  night: { c: ["#1e2c4a", "#16223e", "#101a32", "#0b1226", "#070b18"], e: [0, 5, 14, 30, 70] },
  space: { c: ["#05060a", "#040509", "#030408", "#020306", "#010204"], e: [0, 5, 14, 30, 70] },
  none: { c: ["#000000", "#000000", "#000000", "#000000", "#000000"], e: [0, 5, 14, 30, 70] },
};
const rng = (seed: number) => { let s = seed % 2147483647 || 1; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; };
const basic = (map: THREE.Texture, k = 1, transparent = false) => { const m = new THREE.MeshBasicMaterial({ map, fog: false, transparent, alphaTest: transparent ? 0.02 : 0 }); m.color.setScalar(k); return m; };
const asphalt = () => ctex("moAsphalt", 512, 1024, (g, r) => {
  g.fillStyle = "#5a5a60"; g.fillRect(0, 0, 512, 1024);
  for (let i = 0; i < 2600; i++) { const v = 72 + r() * 40; g.fillStyle = `rgba(${v},${v},${v + 6},0.35)`; g.fillRect(r() * 512, r() * 1024, 2, 2); }
  g.fillStyle = "#d8c878"; for (let y = 0; y < 1024; y += 256) g.fillRect(250, y, 12, 150);
});
const paving = () => ctex("moPaving", 256, 256, (g) => { g.fillStyle = "#c9c2b4"; g.fillRect(0, 0, 256, 256); g.strokeStyle = "rgba(90,80,70,0.35)"; g.lineWidth = 3; for (let k = 0; k <= 256; k += 128) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, 256); g.moveTo(0, k); g.lineTo(256, k); g.stroke(); } });
const checker = (key: string, a: string, b: string, n: number) => ctex(key, 256, 256, (g) => { const s = 256 / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = (i + j) % 2 ? a : b; g.fillRect(i * s, j * s, s, s); } });
const wallpaper = (key: string, a: string, b: string) => ctex(key, 256, 256, (g) => { g.fillStyle = a; g.fillRect(0, 0, 256, 256); g.fillStyle = b; for (let x = 0; x < 256; x += 64) g.fillRect(x, 0, 22, 256); g.fillStyle = "rgba(255,255,255,0.10)"; for (let y = 16; y < 256; y += 64) for (let x = 43; x < 256; x += 64) { g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); } });
const plankTex = (key: string, col: string) => ctex(key, 512, 96, (g, r) => {
  g.fillStyle = col; g.fillRect(0, 0, 512, 96);
  for (let i = 0; i < 14; i++) { g.strokeStyle = `rgba(60,36,20,${0.18 + 0.15 * r()})`; g.lineWidth = 2; g.beginPath(); const y = 8 + r() * 80; g.moveTo(0, y); g.bezierCurveTo(170, y + (r() - 0.5) * 14, 340, y + (r() - 0.5) * 14, 512, y + (r() - 0.5) * 10); g.stroke(); }
  g.strokeStyle = "rgba(30,18,12,0.85)"; g.lineWidth = 5; g.strokeRect(2, 2, 508, 92);
  g.fillStyle = "#2a2a30"; for (const x of [22, 490]) for (const y of [26, 70]) { g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); }
});
const nightSkyWin = () => ctex("moNightWin", 256, 256, (g) => { const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "#26345e"); gr.addColorStop(1, "#4a5c8e"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); });
const silverWin = () => ctex("moSilverWin", 256, 256, (g) => { const gr = g.createRadialGradient(128, 110, 10, 128, 128, 200); gr.addColorStop(0, "#ffffff"); gr.addColorStop(1, "#c8d8f8"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); });
const hillsWin = () => ctex("moHillsWin", 512, 512, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 300); gr.addColorStop(0, "#6aa6e8"); gr.addColorStop(1, "#cfe4f6"); g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  g.fillStyle = "#f4f6fa"; for (const [x, y, r] of [[90, 70, 30], [130, 64, 38], [170, 74, 26], [370, 110, 22], [400, 100, 30]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  g.fillStyle = "#8a9ab8"; g.beginPath(); g.moveTo(0, 300); g.lineTo(90, 170); g.lineTo(170, 250); g.lineTo(270, 140); g.lineTo(380, 240); g.lineTo(450, 190); g.lineTo(512, 240); g.lineTo(512, 512); g.lineTo(0, 512); g.fill();
  g.fillStyle = "#eef2f8"; g.beginPath(); g.moveTo(270, 140); g.lineTo(240, 178); g.lineTo(262, 172); g.lineTo(280, 184); g.lineTo(300, 166); g.fill();
  g.fillStyle = "#7cbf5a"; g.beginPath(); g.moveTo(0, 330); g.bezierCurveTo(120, 260, 220, 300, 300, 320); g.bezierCurveTo(380, 280, 450, 290, 512, 310); g.lineTo(512, 512); g.lineTo(0, 512); g.fill();
  g.fillStyle = "#5aa046"; g.beginPath(); g.moveTo(0, 420); g.bezierCurveTo(150, 360, 300, 400, 512, 380); g.lineTo(512, 512); g.lineTo(0, 512); g.fill();
});
/** a painted facade: wall (stone / brick / plaster), two floors of windows (boarded or plain), a door in the middle */
type FacO = { wall: "stone" | "brick" | "plaster"; col: string; boarded: boolean; door: boolean; nWin: number; floors: number };
const facade = (key: string, wm: number, hm: number, o: FacO) => {
  const PX = 64, Wd = Math.round(wm * PX), Ht = Math.round(hm * PX), m = (v: number) => v * PX;
  return ctex("moFac" + key, Wd, Ht, (g, r) => {
    if (o.wall === "brick") {
      g.fillStyle = "#d9c4a4"; g.fillRect(0, 0, Wd, Ht);
      const bw = m(0.25), bh = m(0.09);
      for (let y = 0, row = 0; y < Ht; y += bh, row++) for (let x = -(row % 2) * bw / 2; x < Wd; x += bw) { const v = r(); g.fillStyle = v < 0.33 ? "#a8503a" : v < 0.66 ? "#b65e42" : "#9a4632"; g.fillRect(x + 1, y + 1, bw - 2, bh - 2); }
    } else if (o.wall === "stone") {
      g.fillStyle = "#8a8070"; g.fillRect(0, 0, Wd, Ht);
      const rh = m(0.32);
      for (let y = 0, row = 0; y < Ht; y += rh, row++) { let x = -r() * m(0.4); while (x < Wd) { const w = m(0.45 + r() * 0.5), v = 0.85 + 0.25 * r(); const c = new THREE.Color(o.col).multiplyScalar(v); g.fillStyle = "#" + c.getHexString(); g.beginPath(); g.roundRect(x + 2, y + 2, w - 4, rh - 4, 5); g.fill(); x += w; } }
    } else { g.fillStyle = o.col; g.fillRect(0, 0, Wd, Ht); for (let i = 0; i < 30; i++) { g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.06)" : "rgba(90,70,50,0.06)"; g.beginPath(); g.arc(r() * Wd, r() * Ht, m(0.3 + r()), 0, 7); g.fill(); } }
    g.fillStyle = "rgba(50,40,35,0.3)"; g.fillRect(0, Ht - m(0.4), Wd, m(0.4));
    for (let fl = 0; fl < o.floors; fl++) for (let i = 0; i < o.nWin; i++) {
      const cx = ((i + 0.5) / o.nWin) * Wd, yb = Ht - m(fl * 2.9 + 0.95);
      if (o.door && fl === 0 && i === Math.floor(o.nWin / 2)) {
        g.fillStyle = "#4a2e22"; g.fillRect(cx - m(0.55), Ht - m(2.25), m(1.1), m(2.25));
        g.strokeStyle = "#2a1a14"; g.lineWidth = 4; g.strokeRect(cx - m(0.55), Ht - m(2.25), m(1.1), m(2.25));
        g.fillStyle = "#d8b860"; g.beginPath(); g.arc(cx + m(0.35), Ht - m(1.1), 4, 0, 7); g.fill();
        continue;
      }
      const ww = m(1.1), wh = m(1.3), x0 = cx - ww / 2, y0 = yb - wh;
      g.fillStyle = "#efe6d4"; g.fillRect(x0 - 5, y0 - 5, ww + 10, wh + 10);
      g.fillStyle = "#1e2232"; g.fillRect(x0, y0, ww, wh);
      g.fillStyle = "#d8ccb4"; g.fillRect(x0 - 8, yb, ww + 16, m(0.1));
      if (o.boarded) for (let k = 0; k < 4; k++) {
        const y = y0 + m(0.06) + k * m(0.31), a = (r() - 0.5) * 0.12;
        g.save(); g.translate(cx, y + m(0.13)); g.rotate(a);
        g.fillStyle = ["#8a6040", "#7a5236", "#94683f"][k % 3]; g.fillRect(-ww / 2 - m(0.12), -m(0.13), ww + m(0.24), m(0.26));
        g.strokeStyle = "rgba(30,18,12,0.9)"; g.lineWidth = 3; g.strokeRect(-ww / 2 - m(0.12), -m(0.13), ww + m(0.24), m(0.26));
        g.fillStyle = "#2a2a30"; for (const s of [-1, 1]) { g.beginPath(); g.arc(s * (ww / 2), 0, 3, 0, 7); g.fill(); }
        g.restore();
      }
    }
  });
};

const AWN: [string, string, string][] = [["#e84a4a", "#f8f0e4", "#2a5a8a"], ["#3a8a5a", "#f4ecd8", "#c8402e"], ["#e8a030", "#fff4e0", "#5a3a8a"], ["#3a6ac8", "#f0f4fa", "#d89a2a"], ["#c84a8a", "#fbe8f0", "#2a7a6a"]];
const awningTex = (i: number) => ctex("paAwnT" + i, 256, 128, (g) => { const [a, b2] = AWN[i]; for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? b2 : a; g.fillRect(k * 32, 0, 32, 128); } g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(0, 112, 256, 16); });
const redNightWin = () => ctex("paRedWin", 512, 512, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, "#2a0a14"); gr.addColorStop(0.7, "#5a1420"); gr.addColorStop(1, "#7a2a24"); g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  const rg = g.createRadialGradient(330, 170, 20, 330, 170, 200); rg.addColorStop(0, "rgba(255,90,70,0.9)"); rg.addColorStop(1, "rgba(255,60,50,0)"); g.fillStyle = rg; g.fillRect(0, 0, 512, 512);
  g.fillStyle = "#ff5a48"; g.beginPath(); g.arc(330, 170, 70, 0, 7); g.fill(); g.fillStyle = "rgba(160,30,30,0.5)"; for (const [x, y, r] of [[310, 150, 18], [350, 190, 12], [340, 140, 9]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  g.fillStyle = "#14060a"; g.beginPath(); g.moveTo(0, 420); for (let x = 0; x <= 512; x += 64) { g.lineTo(x, 400 - (x % 128 ? 30 : 0)); g.lineTo(x + 32, 360 + (x % 192 ? 10 : 40)); } g.lineTo(512, 512); g.lineTo(0, 512); g.fill();
});
const hh2 = (i: number) => { const v = Math.sin(i * 127.1 + 17.3) * 43758.5453; return v - Math.floor(v); };

export class World {
  root = new THREE.Group();
  private sun: THREE.DirectionalLight; private hemi: THREE.HemisphereLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#000", 25, 420);
  private groups: Record<Loc, THREE.Group>;
  private add2: Particles; private dark2: Particles; private glows: Glows;
  private sunCache = new Map<number, THREE.Vector3>();
  private moon!: THREE.Mesh; private moonMat!: THREE.MeshBasicMaterial; private moonGlow: Glow[] = [];
  private heroBoards: THREE.Group[] = []; private heroGlass: THREE.MeshBasicMaterial[] = [];
  private lampBulbs!: THREE.Group; private dayHills!: THREE.Group;
  private dWin!: THREE.Mesh; private dWinMats!: { day: THREE.MeshBasicMaterial; night: THREE.MeshBasicMaterial };
  private chair11!: THREE.Group; private pendant!: THREE.Mesh;
  // the cast
  private chars = new Char3DPool(undefined, NOINK);
  private blobs = new Map<string, Blob>(); private usedBlobs = new Set<string>();
  private giant = new Giant(NOINK);
  private cars = new Map<string, Car>(); private usedCars = new Set<string>();
  private props: { mesh: THREE.Mesh; kind: string }[] = []; private propN = 0;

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
    this.dark2 = new Particles(R, Math.round(1500 * Math.max(1, P)), false);
    this.glows = new Glows(R);
    const G = (): THREE.Group => { const g = new THREE.Group(); R.add(g); return g; };
    this.groups = { street: G(), house: G() };
    setSight([]);
    const r = rng(31);
    const M = {
      grass: lam("moGrass", () => ({ map: rep(grassHD(), 60, 60), color: "#9fc27a" })),
      road: lam("moRoad", () => ({ map: rep(asphalt(), 1, 40) })),
      walk: lam("moWalk", () => ({ map: rep(paving(), 2, 80) })),
      curb: lam("moCurb", () => ({ color: "#b8b2a6" })),
      white: lam("moWhite", () => ({ color: "#f2ede2" })),
      wood: lam("moWood", () => ({ color: "#a8724a" })),
      woodD: lam("moWoodD", () => ({ color: "#6e4630" })),
      fence: lam("moFence", () => ({ color: "#ece4d4" })),
      dark: lam("moDark", () => ({ color: "#2a2c34" })),
      iron: lam("moIron", () => ({ color: "#3a3e46" })),
      floor: lam("moFloor", () => ({ map: rep(planksHD(), 2, 2) })),
      board: lam("moBoard", () => ({ map: plankTex("moPlank", "#9a6a44") })),
      board2: lam("moBoard2", () => ({ map: plankTex("moPlank2", "#86593a") })),
    };

    // =============== street: the town ===============
    {
      const T = this.groups.street, b = new Batch();
      b.add(new THREE.PlaneGeometry(700, 700).rotateX(-Math.PI / 2), M.grass);
      const STREETS = [-92, -46, 0, 46, 92];
      const STY: FacO[] = [
        { wall: "stone", col: "#b8ae9c", boarded: false, door: true, nWin: 3, floors: 2 },
        { wall: "brick", col: "#a8503a", boarded: false, door: true, nWin: 3, floors: 2 },
        { wall: "plaster", col: "#d8c49c", boarded: false, door: true, nWin: 3, floors: 2 },
        { wall: "plaster", col: "#c49a7a", boarded: false, door: true, nWin: 3, floors: 2 },
        { wall: "stone", col: "#a8a090", boarded: false, door: true, nWin: 3, floors: 2 },
      ];
      const ROOFS = ["#7a5a5a", "#5a6478", "#8a5a46", "#6a6a70", "#94604a"];
      /** a gabled house, facade facing `dir` (+1 = +x, -1 = -x) at x = fx, centred on z; width w along z, depth d, wall height h */
      const home = (fx: number, z: number, dir: number, w: number, d: number, h: number, si: number, facKey: string | null) => {
        const st = STY[si % STY.length];
        const front = facKey ? lam("moHF" + facKey, () => ({ map: facade(facKey, w, h, { ...st }) })) : lam(`moHF${si}_${w}`, () => ({ map: facade(`${si}_${w}`, w, h, st) }));
        const side = lam(`moHS${si}`, () => ({ map: facade(`s${si}`, d, h, { ...st, door: false, nWin: 2 }) }));
        const x0 = fx, x1 = fx - dir * d, hw = w / 2;
        // front (faces dir), back, two sides; quads wound to face outward
        const P = (x: number, y: number, zz: number) => V(x, y, z + zz);
        if (dir > 0) {
          b.add(quad(P(x0, 0, hw), P(x0, 0, -hw), P(x0, h, -hw), P(x0, h, hw)), front);
          b.add(quad(P(x1, 0, -hw), P(x1, 0, hw), P(x1, h, hw), P(x1, h, -hw)), side);
          b.add(quad(P(x1, 0, hw), P(x0, 0, hw), P(x0, h, hw), P(x1, h, hw)), side);
          b.add(quad(P(x0, 0, -hw), P(x1, 0, -hw), P(x1, h, -hw), P(x0, h, -hw)), side);
        } else {
          b.add(quad(P(x0, 0, -hw), P(x0, 0, hw), P(x0, h, hw), P(x0, h, -hw)), front);
          b.add(quad(P(x1, 0, hw), P(x1, 0, -hw), P(x1, h, -hw), P(x1, h, hw)), side);
          b.add(quad(P(x0, 0, hw), P(x1, 0, hw), P(x1, h, hw), P(x0, h, hw)), side);
          b.add(quad(P(x1, 0, -hw), P(x0, 0, -hw), P(x0, h, -hw), P(x1, h, -hw)), side);
        }
        // gable roof, ridge along z
        const rh = d * 0.42, xm = (x0 + x1) / 2, o = 0.35, xa = Math.min(x0, x1) - o, xb = Math.max(x0, x1) + o;
        const wallM = lam("moGable" + si, () => ({ color: st.wall === "brick" ? "#a8503a" : st.col }));
        b.add(tri(P(Math.min(x0, x1), h, hw), P(Math.max(x0, x1), h, hw), P(xm, h + rh, hw)), wallM);
        b.add(tri(P(Math.max(x0, x1), h, -hw), P(Math.min(x0, x1), h, -hw), P(xm, h + rh, -hw)), wallM);
        const rm = lam("moRoof" + si, () => ({ map: roofHD(ROOFS[si % ROOFS.length]), side: THREE.DoubleSide }));
        b.add(quad(P(xb, h - 0.25, hw + o), P(xb, h - 0.25, -hw - o), P(xm, h + rh, -hw - o), P(xm, h + rh, hw + o), 3, 2), rm);
        b.add(quad(P(xa, h - 0.25, -hw - o), P(xa, h - 0.25, hw + o), P(xm, h + rh, hw + o), P(xm, h + rh, -hw - o), 3, 2), rm);
        b.add(boxGeo(V(xm - 0.4 + dir * 1.2, h + rh * 0.4, z + hw * 0.5 - 0.4), V(xm + 0.4 + dir * 1.2, h + rh + 1.0, z + hw * 0.5 + 0.4)), lam("moChim", () => ({ color: "#8a5a4a" })));
        b.add(boxGeo(V(x0 + dir * 0.0 - 0.12, 0, z - hw - 0.1), V(x0 + 0.12, 0.4, z + hw + 0.1)), lam("moPlinth", () => ({ map: stoneHD("copeHD") })));
      };
      for (const sx of STREETS) {
        b.add(new THREE.PlaneGeometry(8, 400).rotateX(-Math.PI / 2).translate(sx, 0.01, 0), M.road);
        for (const s of [-1, 1]) {
          b.add(boxGeo(V(sx + (s > 0 ? 4 : -5.8), 0, -200), V(sx + (s > 0 ? 5.8 : -4), 0.14, 200)), M.walk);
          for (let z = -84; z <= 84; z += 14) {
            const hero = sx === 0 && Math.abs(z) < 1, leo = sx === 0 && s > 0 && Math.abs(z) < 1;
            if (hero && s < 0) continue; // the hero's house is built separately
            const si = Math.floor(r() * 5), w = 9 + Math.floor(r() * 3), h = 5.8 + (r() > 0.5 ? 0.4 : 0);
            const hz = z + (r() - 0.5) * 1.5 * (leo ? 0 : 1);
            home(sx + s * 13, hz, -s, leo ? 10 : w, 8, leo ? 6.2 : h, leo ? 1 : si, leo ? "leo" : null);
            if (sx === 0 || sx === 46) { // main street: shop awnings + sign boards on the ground floor
              const fx = sx + s * 13, dir = -s, ai = Math.floor(r() * AWN.length), hw = (leo ? 10 : w) * 0.42;
              const am = lam("paAwn" + ai, () => ({ map: awningTex(ai), side: THREE.DoubleSide }));
              b.add(quad(V(fx + dir * 0.05, 2.75, hz + hw * dir), V(fx + dir * 0.05, 2.75, hz - hw * dir), V(fx + dir * 1.5, 2.25, hz - hw * dir), V(fx + dir * 1.5, 2.25, hz + hw * dir)), am);
              b.add(boxGeo(V(Math.min(fx, fx + dir * 0.12), 2.9, hz - hw * 0.7), V(Math.max(fx, fx + dir * 0.12), 3.45, hz + hw * 0.7)), lam("paSign" + ai, () => ({ color: AWN[ai][2] })));
            }
            // picket fence along the sidewalk side of the yard, gap for the path
            for (let k = -5; k <= 5; k += 0.32) if (Math.abs(k) > 0.8) b.add(boxGeo(V(sx + s * 6.3 - 0.04, 0, z + k - 0.05), V(sx + s * 6.3 + 0.04, 0.85 + 0.05 * Math.sin(k * 7), z + k + 0.05)), M.fence);
            b.add(boxGeo(V(sx + s * 6.3 - 0.03, 0.55, z - 5), V(sx + s * 6.3 + 0.03, 0.62, z - 0.8)), M.fence);
            b.add(boxGeo(V(sx + s * 6.3 - 0.03, 0.55, z + 0.8), V(sx + s * 6.3 + 0.03, 0.62, z + 5)), M.fence);
            b.add(boxGeo(V(Math.min(sx + s * 5.8, sx + s * 13), 0.005, z - 0.6), V(Math.max(sx + s * 5.8, sx + s * 13), 0.03, z + 0.6)), lam("moPath", () => ({ color: "#b8ab94" })));
            if (r() > 0.35) prop(b, {} as Kit, "tree_oak", sx + s * (8.5 + r() * 2), 0, z + 5.5, 4.5 + r() * 2.5, z + sx);
          }
          for (let z = -90; z <= 90; z += 18) { // lamp posts on the sidewalk
            b.add(new THREE.CylinderGeometry(0.07, 0.1, 4.2, 8).translate(sx + s * 5.3, 2.1, z + 5.2 * (s < 0 ? 1 : -1)), M.iron);
            b.add(boxGeo(V(sx + s * 5.3 - 0.25, 4.15, z + 5.2 * (s < 0 ? 1 : -1) - 0.25), V(sx + s * 5.3 + 0.25, 4.25, z + 5.2 * (s < 0 ? 1 : -1) + 0.25)), M.iron);
          }
        }
      }
      // distant hills ring (green by day, blue-black by night)
      const hills = lam("moHills", () => ({ color: "#5e9a4c" }));
      for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2, d = 330 + 40 * r(), h = 30 + 50 * r(); b.add(new THREE.ConeGeometry(70 + 40 * r(), h, 7).translate(Math.cos(a) * d, h / 2 - 4, Math.sin(a) * d), hills); }
      b.build(T);
      // ---- the hero's stone house: facade x = HERO_X faces +x, 10 m along z, real windows + movable boards ----
      {
        const hb = new Batch(), fx = HERO_X, w = 10, d = 8, h = 6.2, x1 = fx - d;
        const stoneM = lam("moHeroStone", () => ({ map: rep(stoneHD("stoneHD"), 2.5, 1.6) }));
        const sideM = lam("moHeroSide", () => ({ map: facade("heroSide", d, h, { wall: "stone", col: "#b8ae9c", boarded: false, door: false, nWin: 2, floors: 2 }) }));
        // facade with window holes: 3 columns (z -3.33, 0, +3.33) x 2 floors, door at the bottom middle
        const cols = [-10 / 3, 0, 10 / 3], hole = (fl: number, i: number) => ({ z0: cols[i] - 0.55, z1: cols[i] + 0.55, y0: fl * 2.9 + 0.95, y1: fl * 2.9 + 2.25 });
        const ys = [0, 0.95, 2.25, 3.85, 5.15, h];
        for (let k = 0; k < ys.length - 1; k++) {
          const y0 = ys[k], y1 = ys[k + 1], winRow = k === 1 || k === 3;
          if (!winRow) { hb.add(boxGeo(V(fx - 0.3, y0, -w / 2), V(fx, y1, w / 2)), stoneM); continue; }
          let zc = -w / 2;
          for (const cz of cols) {
            const isDoor = k === 1 && cz === 0;
            const zh0 = cz - (isDoor ? 0.6 : 0.55), zh1 = cz + (isDoor ? 0.6 : 0.55);
            hb.add(boxGeo(V(fx - 0.3, y0, zc), V(fx, y1, zh0)), stoneM); zc = zh1;
          }
          hb.add(boxGeo(V(fx - 0.3, y0, zc), V(fx, y1, w / 2)), stoneM);
        }
        // door: fill the lower middle hole up to 2.25 and a wooden door
        hb.add(boxGeo(V(fx - 0.25, 0, -0.6), V(fx - 0.15, 2.25, 0.6)), lam("moHeroDoor", () => ({ color: "#5a3424" })));
        hb.add(boxGeo(V(fx - 0.3, 0.0, -0.75), V(fx + 0.35, 0.18, 0.75)), lam("moStep", () => ({ color: "#9a9284" })));
        for (const s of [-1, 1]) hb.add(boxGeo(V(fx, 0, s * 0.62 - 0.06), V(fx + 0.06, 2.3, s * 0.62 + 0.06)), M.white);
        hb.add(boxGeo(V(fx, 2.25, -0.68), V(fx + 0.08, 2.35, 0.68)), M.white);
        // sills + frames
        for (let fl = 0; fl < 2; fl++) for (let i = 0; i < 3; i++) {
          if (fl === 0 && i === 1) continue;
          const H2 = hole(fl, i);
          hb.add(boxGeo(V(fx - 0.05, H2.y0 - 0.12, H2.z0 - 0.12), V(fx + 0.14, H2.y0, H2.z1 + 0.12)), M.white);
          const gm = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.05, 0.06, 0.1), fog: false }); this.heroGlass.push(gm);
          const gl = new THREE.Mesh(new THREE.PlaneGeometry(H2.z1 - H2.z0, H2.y1 - H2.y0), gm); gl.position.set(fx - 0.22, (H2.y0 + H2.y1) / 2, (H2.z0 + H2.z1) / 2); gl.rotation.y = Math.PI / 2; gl.layers.set(NOINK); T.add(gl);
          const bg = new THREE.Group(); T.add(bg); this.heroBoards.push(bg);
          for (let k = 0; k < 4; k++) {
            const pl = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.27, 1.42), k % 2 ? M.board2 : M.board);
            pl.position.set(fx + 0.04, H2.y0 + 0.17 + k * 0.32, (H2.z0 + H2.z1) / 2); pl.rotation.x = (hh2(fl * 7 + i * 3 + k) - 0.5) * 0.12; pl.castShadow = true; pl.receiveShadow = true; bg.add(pl);
          }
        }
        hb.add(quad(V(x1, 0, -w / 2), V(x1, 0, w / 2), V(x1, h, w / 2), V(x1, h, -w / 2)), sideM);
        hb.add(quad(V(x1, 0, w / 2), V(fx, 0, w / 2), V(fx, h, w / 2), V(x1, h, w / 2)), sideM);
        hb.add(quad(V(fx, 0, -w / 2), V(x1, 0, -w / 2), V(x1, h, -w / 2), V(fx, h, -w / 2)), sideM);
        const rh = d * 0.42, xm = (fx + x1) / 2, o = 0.4;
        const gm2 = lam("moHeroGable", () => ({ color: "#a89e8c" }));
        hb.add(tri(V(x1, h, w / 2), V(fx, h, w / 2), V(xm, h + rh, w / 2)), gm2); hb.add(tri(V(fx, h, -w / 2), V(x1, h, -w / 2), V(xm, h + rh, -w / 2)), gm2);
        const rm = lam("moHeroRoof", () => ({ map: roofHD("#5a5a64", true), side: THREE.DoubleSide }));
        hb.add(quad(V(fx + o, h - 0.25, w / 2 + o), V(fx + o, h - 0.25, -w / 2 - o), V(xm, h + rh, -w / 2 - o), V(xm, h + rh, w / 2 + o), 3, 2), rm);
        hb.add(quad(V(x1 - o, h - 0.25, -w / 2 - o), V(x1 - o, h - 0.25, w / 2 + o), V(xm, h + rh, w / 2 + o), V(xm, h + rh, -w / 2 - o), 3, 2), rm);
        hb.add(boxGeo(V(xm - 0.45, h + rh * 0.4, 2.6), V(xm + 0.45, h + rh + 1.2, 3.5)), lam("moChimS", () => ({ map: rep(stoneHD("copeHD"), 1, 2) })));
        hb.add(boxGeo(V(fx - 0.1, h - 0.45, -w / 2 - 0.1), V(fx + 0.16, h - 0.25, w / 2 + 0.1)), M.white);
        hb.add(boxGeo(V(fx - 0.12, 0, -w / 2 - 0.1), V(fx + 0.12, 0.42, w / 2 + 0.1)), lam("moPlinth", () => ({ map: stoneHD("copeHD") })));
        hb.build(T);
        // hero yard: fence + path (front yard x -13..-6.3)
        const yb = new Batch();
        for (let k = -5; k <= 5; k += 0.32) if (Math.abs(k) > 0.8) yb.add(boxGeo(V(-6.3 - 0.04, 0, k - 0.05), V(-6.3 + 0.04, 0.85 + 0.05 * Math.sin(k * 7), k + 0.05)), M.fence);
        yb.add(boxGeo(V(-6.33, 0.55, -5), V(-6.27, 0.62, -0.8)), M.fence); yb.add(boxGeo(V(-6.33, 0.55, 0.8), V(-6.27, 0.62, 5)), M.fence);
        yb.add(boxGeo(V(-13, 0.005, -0.6), V(-5.8, 0.03, 0.6)), lam("moPath", () => ({ color: "#b8ab94" })));
        prop(yb, {} as Kit, "plant_bushLarge", -12.2, 0, -3.6, 1.2, 1); prop(yb, {} as Kit, "plant_bushLarge", -12.2, 0, 3.8, 1.1, 2);
        prop(yb, {} as Kit, "tree_oak", -8.2, 0, -6.4, 6.5, 5);
        yb.build(T);
      }
      // lamp-post bulbs (night), the lamp near the hero's yard is LAMP
      this.lampBulbs = new THREE.Group(); T.add(this.lampBulbs);
      const bm = this.bulbMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.0, 2.3, 1.3) });
      for (const sx of [-92, -46, 0, 46, 92]) for (const s of [-1, 1]) for (let z = -90; z <= 90; z += 18) {
        const m = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), bm); m.position.set(sx + s * 5.3, 3.98, z + 5.2 * (s < 0 ? 1 : -1)); m.layers.set(NOINK); this.lampBulbs.add(m);
      }
      this.dayHills = new THREE.Group(); T.add(this.dayHills);
      // the moon: one camera-facing disc (painted full moon, tinted blood red .. white per shot)
      this.moonMat = new THREE.MeshBasicMaterial({ map: TEX.moon_full, transparent: true, alphaTest: 0.02, fog: false, depthWrite: false });
      this.moon = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.moonMat); this.moon.layers.set(NOINK); this.moon.renderOrder = 0; this.moon.frustumCulled = false; R.add(this.moon);
    }
    // =============== the house: dining room (x 800) + bedroom (x 830) ===============
    {
      const T = this.groups.house, b = new Batch(), X = DIN;
      const wpD = lam("paWallD", () => ({ map: rep(wallpaper("paWPD", "#c8b08a", "#bca47e"), 3, 1.2) }));
      const wpB = lam("paWallB", () => ({ map: rep(wallpaper("paWPB", "#6a7a9a", "#5e6e8e"), 3, 1.2) }));
      const ceil = lam("paCeil", () => ({ color: "#e8e0d0" })), skirt = lam("paSkirt", () => ({ color: "#f2ece0" }));
      // ---- dining room x 796..804, z -4..4, window on the back wall z -4 ----
      b.add(new THREE.PlaneGeometry(8, 8).rotateX(-Math.PI / 2).translate(X, 0, 0), M.floor);
      const [lx0, lx1, ly0, ly1] = [X - 1.0, X + 1.0, 0.85, 2.15];
      b.add(boxGeo(V(X - 4, 0, -4.1), V(lx0, 2.8, -4.0)), wpD); b.add(boxGeo(V(lx1, 0, -4.1), V(X + 4, 2.8, -4.0)), wpD);
      b.add(boxGeo(V(lx0, 0, -4.1), V(lx1, ly0, -4.0)), wpD); b.add(boxGeo(V(lx0, ly1, -4.1), V(lx1, 2.8, -4.0)), wpD);
      b.add(boxGeo(V(X - 4.1, 0, -4.1), V(X - 4.0, 2.8, 4.1)), wpD); b.add(boxGeo(V(X + 4.0, 0, -4.1), V(X + 4.1, 2.8, 4.1)), wpD); b.add(boxGeo(V(X - 4.1, 0, 4.0), V(X + 4.1, 2.8, 4.1)), wpD);
      b.add(boxGeo(V(X - 4.1, 2.8, -4.1), V(X + 4.1, 2.9, 4.1)), ceil);
      for (const [a, c2] of [[[X - 4, -4.0], [X + 4, -3.96]], [[X - 4, 3.96], [X + 4, 4.0]], [[X - 4.0, -4], [X - 3.96, 4]], [[X + 3.96, -4], [X + 4.0, 4]]] as const) b.add(boxGeo(V(a[0], 0, a[1]), V(c2[0], 0.12, c2[1])), skirt);
      for (const s of [-1, 1]) b.add(boxGeo(V(X + s * 1.05 - 0.06, ly0 - 0.06, -4.0), V(X + s * 1.05 + 0.06, ly1 + 0.06, -3.93)), M.white);
      b.add(boxGeo(V(lx0 - 0.15, ly0 - 0.07, -4.0), V(lx1 + 0.15, ly0, -3.84)), M.white); b.add(boxGeo(V(lx0 - 0.1, ly1, -4.0), V(lx1 + 0.1, ly1 + 0.07, -3.93)), M.white);
      b.add(boxGeo(V(X - 0.02, ly0, -4.02), V(X + 0.02, ly1, -3.98)), M.white);
      this.dWinMats = { day: basic(hillsWin(), 1.1), night: basic(redNightWin(), 1.0) };
      this.dWin = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.8), this.dWinMats.day); this.dWin.position.set(X, 1.5, -4.5); this.dWin.layers.set(NOINK); T.add(this.dWin);
      // table + plates
      const [tx, , tz] = TABLE;
      b.add(boxGeo(V(tx - 1.0, 0.74, tz - 0.55), V(tx + 1.0, 0.79, tz + 0.55)), M.wood);
      for (const [a, c2] of [[-0.92, -0.48], [0.86, -0.48], [-0.92, 0.42], [0.86, 0.42]]) b.add(boxGeo(V(tx + a, 0, tz + c2), V(tx + a + 0.06, 0.74, tz + c2 + 0.06)), M.woodD);
      b.add(boxGeo(V(tx - 0.95, 0.79, tz - 0.22), V(tx + 0.95, 0.795, tz + 0.22)), lam("paRunner", () => ({ color: "#c84a3a" })));
      for (const [px, pz] of [[-0.45, -0.32], [0.45, -0.32], [-0.45, 0.32], [0.45, 0.32], [0.82, 0], [-0.82, 0]]) b.add(new THREE.CylinderGeometry(0.13, 0.11, 0.02, 20).translate(tx + px, 0.805, tz + pz), M.white);
      b.add(new THREE.CylinderGeometry(0.06, 0.08, 0.22, 12).translate(tx, 0.9, tz), lam("paVase", () => ({ color: "#3a7ab0" })));
      // chairs: [x, z, yaw] (yaw 0 = the sitter faces +z)
      const chairAt = (bb: Batch, x: number, z: number, yaw: number) => {
        const m = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, 0, z), cm = lam("paChair", () => ({ color: "#9a6238" })), cm2 = lam("paChairD", () => ({ color: "#7a4a2a" }));
        bb.add(boxGeo(V(-0.22, 0.44, -0.22), V(0.22, 0.49, 0.22)), cm, m);
        for (const [a, c2] of [[-0.2, -0.2], [0.16, -0.2], [-0.2, 0.16], [0.16, 0.16]]) bb.add(boxGeo(V(a, 0, c2), V(a + 0.04, 0.44, c2 + 0.04)), cm2, m);
        for (const a of [-0.2, 0.16]) bb.add(boxGeo(V(a, 0.49, -0.22), V(a + 0.04, 1.0, -0.18)), cm2, m);
        bb.add(boxGeo(V(-0.2, 0.78, -0.22), V(0.2, 0.96, -0.19)), cm, m);
      };
      chairAt(b, tx - 0.45, tz - 0.95, 0); chairAt(b, tx + 0.45, tz - 0.95, 0); chairAt(b, tx - 0.45, tz + 0.95, Math.PI); chairAt(b, tx + 0.45, tz + 0.95, Math.PI);
      chairAt(b, tx - 1.35, tz, Math.PI / 2);
      chairAt(b, tx + 1.35, tz, -Math.PI / 2); // dad's chair at the head of the table
      { const cb = new Batch(); chairAt(cb, PL.chair11[0], PL.chair11[2], -Math.PI / 2 + 0.3); this.chair11 = new THREE.Group(); T.add(this.chair11); cb.build(this.chair11); }
      // shelf with the family photo (on the x 796 wall) + books
      const [sx0, sy0, sz0] = SHELF;
      b.add(boxGeo(V(sx0, sy0 - 0.04, sz0 - 1.0), V(sx0 + 0.3, sy0, sz0 + 1.0)), M.wood);
      b.add(boxGeo(V(sx0 + 0.06, sy0, sz0 - 0.2), V(sx0 + 0.1, sy0 + 0.34, sz0 + 0.24)), lam("paFrame", () => ({ color: "#c8a060" })));
      const phm = new THREE.MeshBasicMaterial({ map: propTex().photo }); phm.color.setRGB(0.85, 0.72, 0.6); const ph = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.3), phm); ph.position.set(sx0 + 0.105, sy0 + 0.17, sz0 + 0.02); ph.rotation.y = Math.PI / 2; ph.layers.set(NOINK); T.add(ph);
      for (let k = 0; k < 6; k++) b.add(boxGeo(V(sx0 + 0.03, sy0, sz0 + 0.45 + k * 0.08), V(sx0 + 0.25, sy0 + 0.24 + 0.05 * hh2(k), sz0 + 0.52 + k * 0.08)), lam("paBook" + (k % 3), () => ({ color: ["#3a5a9a", "#9a3a3a", "#3a7a4a"][k % 3] })));
      b.add(new THREE.CylinderGeometry(0.07, 0.09, 0.2, 12).translate(sx0 + 0.15, sy0 + 0.1, sz0 - 0.65), lam("paPot", () => ({ color: "#c86a3a" })));
      b.add(new THREE.SphereGeometry(0.14, 10, 8).translate(sx0 + 0.15, sy0 + 0.3, sz0 - 0.65), lam("paPlant", () => ({ color: "#4a9a4a" })));
      // pendant lamp over the table, sideboard, rug, a framed picture
      b.add(new THREE.CylinderGeometry(0.01, 0.01, 0.9, 6).translate(tx, 2.35, tz), M.dark);
      b.add(new THREE.ConeGeometry(0.3, 0.24, 16, 1, true).translate(tx, 1.82, tz), lam("paPend", () => ({ color: "#e8b05a", side: THREE.DoubleSide })));
      this.pendant = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.2, 1.2) })); this.pendant.position.set(tx, 1.74, tz); this.pendant.layers.set(NOINK); T.add(this.pendant);
      b.add(boxGeo(V(X + 2.2, 0, -3.95), V(X + 3.8, 0.85, -3.5)), M.woodD);
      b.add(new THREE.PlaneGeometry(3.2, 2.4).rotateX(-Math.PI / 2).translate(tx, 0.006, tz), lam("paRug", () => ({ map: rep(checker("paRugT", "#8a4a3a", "#9a5a44", 6), 1, 1) })));
      b.add(boxGeo(V(X + 3.95, 1.3, 0.6), V(X + 4.0, 1.9, 1.4)), lam("paPic", () => ({ color: "#4a7aa8" })));
      // ---- the bedroom x 827..833, z -3..3, window on the back wall ----
      const BX = BED_X, [wx, wy] = [BWIN[0], BWIN[1]];
      b.add(new THREE.PlaneGeometry(6, 6).rotateX(-Math.PI / 2).translate(BX, 0, 0), M.floor);
      const [bx0, bx1, by0, by1] = [wx - 0.55, wx + 0.55, wy - 0.55, wy + 0.55];
      b.add(boxGeo(V(BX - 3, 0, -3.1), V(bx0, 2.7, -3.0)), wpB); b.add(boxGeo(V(bx1, 0, -3.1), V(BX + 3, 2.7, -3.0)), wpB);
      b.add(boxGeo(V(bx0, 0, -3.1), V(bx1, by0, -3.0)), wpB); b.add(boxGeo(V(bx0, by1, -3.1), V(bx1, 2.7, -3.0)), wpB);
      b.add(boxGeo(V(BX - 3.1, 0, -3.1), V(BX - 3.0, 2.7, 3.1)), wpB); b.add(boxGeo(V(BX + 3.0, 0, -3.1), V(BX + 3.1, 2.7, 3.1)), wpB); b.add(boxGeo(V(BX - 3, 0, 3.0), V(BX + 3, 2.7, 3.1)), wpB);
      b.add(boxGeo(V(BX - 3.1, 2.7, -3.1), V(BX + 3.1, 2.8, 3.1)), lam("paCeilB", () => ({ color: "#4a4a5a" })));
      for (const s of [-1, 1]) b.add(boxGeo(V(wx + s * 0.6 - 0.05, by0 - 0.05, -3.0), V(wx + s * 0.6 + 0.05, by1 + 0.05, -2.93)), M.white);
      b.add(boxGeo(V(bx0 - 0.1, by1, -3.0), V(bx1 + 0.1, by1 + 0.08, -2.93)), M.white); b.add(boxGeo(V(bx0 - 0.12, by0 - 0.06, -3.0), V(bx1 + 0.12, by0, -2.86)), M.white);
      b.add(boxGeo(V(wx - 0.02, by0, -3.06), V(wx + 0.02, by1, -3.03)), M.white);
      const bwo = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), basic(redNightWin(), 1.3)); bwo.position.set(wx, wy, -3.6); bwo.layers.set(NOINK); T.add(bwo);
      const bx = 828.25;
      b.add(boxGeo(V(bx - 0.54, 0, -3.0), V(bx + 0.54, 0.4, -0.9)), M.woodD); b.add(boxGeo(V(bx - 0.55, 0, -3.0), V(bx + 0.55, 1.05, -2.94)), M.woodD);
      b.add(boxGeo(V(bx - 0.5, 0.4, -2.95), V(bx + 0.5, 0.55, -0.95)), M.white);
      b.add(boxGeo(V(bx - 0.53, 0.55, -2.3), V(bx + 0.53, 0.64, -0.92)), lam("paQuilt", () => ({ map: rep(checker("paQuiltT", "#3a5a9a", "#5a7ac0", 6), 1, 1) })));
      b.add(boxGeo(V(bx - 0.4, 0.55, -2.92), V(bx + 0.4, 0.7, -2.6)), lam("paPillow", () => ({ color: "#f4f0e6" })));
      b.add(boxGeo(V(BX + 1.6, 0.72, -2.95), V(BX + 2.8, 0.76, -2.2)), M.wood);
      for (const [a, c2] of [[1.62, -2.9], [2.72, -2.9], [1.62, -2.3], [2.72, -2.3]]) b.add(boxGeo(V(BX + a, 0, c2), V(BX + a + 0.05, 0.72, c2 + 0.05)), M.woodD);
      b.add(boxGeo(V(BX + 2.94, 1.2, -1.2), V(BX + 3.0, 1.9, -0.2)), lam("paPoster", () => ({ color: "#3a8a6a" })));
      b.add(new THREE.CylinderGeometry(0.9, 0.9, 0.01, 30).translate(BX + 0.6, 0.006, 0.3), lam("paRugB", () => ({ color: "#8a4a5a" })));
      b.build(T);
    }
    this.root.add(this.chars.root, this.giant.group);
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

  /** per-shot state of the movable parts */

  /** per-shot state of the movable parts */
  private pose(id: number, t: number, cam: THREE.PerspectiveCamera) {
    const s = SHOTS[id - 1], sc = s.scene;
    const mp = moonAt(id, t);
    this.moon.visible = !!mp && s.loc === "street";
    this.moonGlow = [];
    if (mp) {
      this.moon.position.set(...mp.pos); this.moon.scale.setScalar(mp.r); this.moon.quaternion.copy(cam.quaternion);
      const red = mp.red; this.moonMat.color.setRGB(1.35 + 0.75 * red, 1.35 - 1.05 * red, 1.4 - 1.1 * red);
      if (this.moon.visible) this.moonGlow.push({ x: mp.pos[0], y: mp.pos[1], z: mp.pos[2], w: mp.r * 5.2, r: 0.9 + 0.5 * red, g: 0.9 - 0.75 * red, b: 1.0 - 0.8 * red, a: 0.55, order: 0 });
    }
    if (s.loc === "street") {
      const night = s.light === "night";
      this.lampBulbs.visible = night;
      if (night) { const fl = sc === 12 ? 0.55 + 0.45 * Math.max(0, Math.sin(t * 23) * Math.sin(t * 7.1 + 1)) + (Math.sin(t * 3.3) > 0.85 ? -0.6 : 0) : 1; this.bulbMat.color.setRGB(3.0 * fl, 2.3 * fl, 1.3 * fl); }
      this.heroBoards.forEach((g) => { g.visible = false; });
      this.heroGlass.forEach((m) => { m.color.setRGB(night ? 0.03 : 0.08, night ? 0.03 : 0.09, night ? 0.05 : 0.12); });
    }
    if (s.loc === "house") {
      this.dWin.material = s.light === "kitchen" || s.light === "morning" ? this.dWinMats.day : this.dWinMats.night;
      this.chair11.visible = sc === 11;
      this.pendant.visible = s.light === "homeN";
    }
  }
  private bulbMat!: THREE.MeshBasicMaterial;

  private propMesh(kind: string) {
    let p = this.props.slice(this.propN).find((x) => x.kind === kind && !x.mesh.visible);
    if (!p) {
      const tx = propTex();
      let mesh: THREE.Mesh;
      if (kind === "bar") mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: "#ffffff", fog: false }));
      else if (kind === "phone") mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 0.1), [0, 0, 0, 0, 1, 0].map((k) => k ? new THREE.MeshBasicMaterial({ map: tx.phone }) : new THREE.MeshLambertMaterial({ color: "#14161c" })));
      else if (kind === "photo") { mesh = new THREE.Mesh(new THREE.BoxGeometry(1.08, 1.1, 0.04), [0, 0, 0, 0, 1, 0].map((k) => k ? new THREE.MeshBasicMaterial({ map: tx.photo, color: new THREE.Color(0.8, 0.8, 0.8) }) : new THREE.MeshLambertMaterial({ color: "#c8a060" }))); }
      else { const pm = new THREE.MeshBasicMaterial({ map: tx[kind], side: THREE.DoubleSide }); pm.color.setRGB(0.95, 0.62, 0.6); mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(0, -0.5, 0), pm); }
      mesh.layers.set(NOINK); mesh.castShadow = kind !== "bar"; this.root.add(mesh);
      p = { mesh, kind }; this.props.push(p);
    }
    return p;
  }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene, renderH: number) {
    const t = f / FPS, s = SHOTS[id - 1], L = LIGHTS[s.light], SK = SKIES[s.sky];
    const c = camAt(id, f, Q().shake);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    const indoor = s.loc === "house";
    cam.fov = c.fov; cam.near = indoor ? 0.02 : 0.05; cam.far = 9000; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const dist0 = cam.position.distanceTo(V(...c.look));
    // focus (DOF + cineDrift push target): the look point, but never further than 7 m (the push is a % of this distance)
    const focus = V(...c.look).sub(cam.position).normalize().multiplyScalar(Math.min(dist0, 7)).add(cam.position), dist = dist0;
    cam.layers.enable(NOINK);
    for (const k of Object.keys(this.groups) as Loc[]) this.groups[k].visible = k === s.loc;
    const sunDir = this.shotSun(id);
    this.hemi.intensity = s.light === "day" || s.light === "morning" ? 1.1 : indoor ? 0.9 : 0.85;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    const Rr = indoor ? 8 : THREE.MathUtils.clamp(dist * 1.2 + 10, 14, 60);
    const sc0 = indoor ? V(cam.position.x * 0.5 + c.look[0] * 0.5, 1.0, cam.position.z * 0.5 + c.look[2] * 0.5) : focus.clone().setY(Math.min(focus.y, 4));
    this.sun.position.copy(sc0).addScaledVector(sunDir, indoor ? 40 : 200); this.sun.target.position.copy(sc0);
    const shc = this.sun.shadow.camera;
    shc.left = -Rr; shc.right = Rr; shc.top = Rr; shc.bottom = -Rr; shc.near = indoor ? 1 : 20; shc.far = indoor ? 90 : 500; shc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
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
    this.pose(id, t, cam);
    // ---- the cast ----
    this.chars.begin(); this.usedBlobs.clear(); this.usedCars.clear(); this.propN = 0;
    for (const p of this.props) p.mesh.visible = false;
    let giantUsed = false;
    const glows: Glow[] = [...this.moonGlow], pts: Pt[] = [];
    const api: Api = {
      char: (key, spec, st) => this.chars.get(key, spec).apply(st),
      blob: (key, color, st) => { let b = this.blobs.get(key); if (!b) { b = new Blob(color, this.blobs.size + 1, NOINK); this.blobs.set(key, b); this.root.add(b.group); } this.usedBlobs.add(key); b.apply({ color, yaw: Math.atan2(cam.position.x - (Array.isArray(st.pos) ? st.pos[0] : st.pos.x), cam.position.z - (Array.isArray(st.pos) ? st.pos[2] : st.pos.z)), ...st }); },
      giant: (st) => { giantUsed = true; this.giant.apply({ key: sunDir, keyCol: [this.sun.color.r, this.sun.color.g, this.sun.color.b], ...st }); },
      car: (key, color, st) => { let k = this.cars.get(key); if (!k) { k = new Car(color, NOINK); this.cars.set(key, k); this.root.add(k.group); } this.usedCars.add(key); k.apply(st); },
      prop: (p: PropCmd) => { const pm = this.propMesh(p.kind); const m = pm.mesh; m.visible = true; m.position.set(...p.pos); m.rotation.set(...(p.rot ?? [0, 0, 0] as V3), "YXZ"); m.scale.set(...(p.scale ?? [1, 1, 1] as V3)); if (p.color) ((m.material as THREE.MeshBasicMaterial).color).setRGB(...p.color); },
      glows, pts, flags: {},
    };
    stage(id, t, api, cam.position);
    this.chars.end();
    for (const [k, b] of this.blobs) if (!this.usedBlobs.has(k)) b.group.visible = false;
    for (const [k, c2] of this.cars) if (!this.usedCars.has(k)) c2.group.visible = false;
    this.giant.group.visible = giantUsed;
    if (s.sky === "night") stars(pts, cam.position.x, cam.position.z, Math.round(300 * Math.max(0.5, Q().particles)), t, 21);
    this.add2.set(pts, cam, renderH); this.dark2.set([], cam, renderH);
    this.glows.set(glows);
    void W; void HERO_X; void tri; void this.dayHills; void smooth; void setSight;
    return focus;
  }
}
