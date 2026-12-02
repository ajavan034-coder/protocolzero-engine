// The BLINK short's world (16:9). Places, each its own group, shown only in its shots:
//   town     — a small town street (road along z, x -4..4, sidewalks to +-6.2, houses at +-10.5), a paved square at
//              the north end (z -12..6), a garden wall + gate at z -12, a grassy hill beyond (summit ~z -58), a puddle
//              at the hill foot. East side z 12..48: four "window houses" with real window holes + lit rooms (scene 27).
//   house    — the boy's house (x 800): ground hall y 0 (x 794..806, z 0..9, front door at z 9), upper floor y 3
//              (bedroom x 794..800 z -5..0 with bed, wardrobe, clock, window; hallway x 800..806 with the wall mirror and a
//              second wardrobe), stairs x 802..804 from z 0 (top) down to z 5, cupboard under the stairs (door on the
//              x 802 side), fridge in the kitchen corner of the hall.
//   cutaway  — three open-front doll's-house rooms at dusk (x -300): wardrobe / under-stairs / fridge (scene 3)
//   class    — classroom (x 860)      shop — the corner shop (x 880)      gran — grandmother's living room (x 920)
//   parents  — the parents' bedroom (x 940)
// Mirrors are real render-to-texture reflections (three Reflector), max 3 live per frame (nearest the lens).
import * as THREE from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { Batch, boxGeo, V, lam, Kit, quad, tri, prop } from "./build";
import { ctex, rep, grassHD, planksHD, stoneHD, roofHD, cobbleHD } from "./paint";
import { LIGHTS, LOOK } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import { Particles, Glows, type Pt, type Glow } from "./fx3d";
import { Q } from "./quality";
import { Char3DPool, toonMat, hullMats, type Char3DRig } from "../../chars3d";
import { addHull } from "../../chars3d/mat";
import { stage, type Api, type MirrorCmd } from "./cast";
import { FPS, SHOTS, camAt, type Sky, type Loc, HX, CLX, SHX, GRX, PRX, CUX, HILL, PUDDLE, hillY, type V3 } from "./story";

let kitP: Promise<Kit> | null = null;
export const loadKit = () => { if (!kitP) kitP = Promise.resolve({} as Kit); return kitP; };

const SKIES: Record<Sky, { c: string[]; e: number[] }> = {
  day: { c: ["#d2e2f0", "#b4cfee", "#86b4e6", "#609ada", "#4384d2"], e: [0, 5, 14, 30, 70] },
  dusk: { c: ["#ffb070", "#e88a74", "#a8708e", "#5a5a8e", "#2e3a6e"], e: [0, 4, 11, 24, 60] },
  dawn: { c: ["#ffd49a", "#ffb88a", "#e8a8a0", "#9aa8d0", "#5a7ab8"], e: [0, 4, 11, 26, 64] },
  night: { c: ["#2c3c66", "#22305a", "#18244a", "#101a3a", "#0a1028"], e: [0, 5, 14, 30, 70] },
  none: { c: ["#000000", "#000000", "#000000", "#000000", "#000000"], e: [0, 5, 14, 30, 70] },
};
const rng = (seed: number) => { let s = seed % 2147483647 || 1; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; };
const hh2 = (i: number) => { const v = Math.sin(i * 127.1 + 17.3) * 43758.5453; return v - Math.floor(v); };
const basic = (map: THREE.Texture, k = 1, transparent = false) => { const m = new THREE.MeshBasicMaterial({ map, fog: false, transparent, alphaTest: transparent ? 0.02 : 0 }); m.color.setScalar(k); return m; };
const wallpaper = (key: string, a: string, b: string) => ctex(key, 256, 256, (g) => { g.fillStyle = a; g.fillRect(0, 0, 256, 256); g.fillStyle = b; for (let x = 0; x < 256; x += 64) g.fillRect(x, 0, 22, 256); g.fillStyle = "rgba(255,255,255,0.10)"; for (let y = 16; y < 256; y += 64) for (let x = 43; x < 256; x += 64) { g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); } });
const checker = (key: string, a: string, b: string, n: number) => ctex(key, 256, 256, (g) => { const s = 256 / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = (i + j) % 2 ? a : b; g.fillRect(i * s, j * s, s, s); } });
const asphalt = () => ctex("bkAsphalt", 512, 1024, (g, r) => {
  g.fillStyle = "#6e6a68"; g.fillRect(0, 0, 512, 1024);
  for (let i = 0; i < 2600; i++) { const v = 84 + r() * 40; g.fillStyle = `rgba(${v},${v - 3},${v - 6},0.35)`; g.fillRect(r() * 512, r() * 1024, 2, 2); }
  g.fillStyle = "rgba(245,240,225,0.85)"; for (let y = 0; y < 1024; y += 128) g.fillRect(250, y, 12, 64);
});
const sky2 = (key: string, top: string, bot: string, ground?: string) => ctex(key, 256, 256, (g) => { const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, top); gr.addColorStop(1, bot); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); if (ground) { g.fillStyle = ground; for (let x = 0; x < 256; x += 36) g.fillRect(x, 170 - (x % 72 ? 14 : 40), 30, 120); } });
const nightWin = () => ctex("bkNightWin", 256, 256, (g, r) => { const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "#1a2650"); gr.addColorStop(1, "#34467e"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(255,255,230,${0.3 + 0.6 * r()})`; g.fillRect(r() * 256, r() * 150, 2, 2); } g.fillStyle = "#fff4c8"; g.beginPath(); g.arc(190, 60, 20, 0, 7); g.fill(); g.fillStyle = "#1c2648"; for (let x = 0; x < 256; x += 40) g.fillRect(x, 200 - (x % 80 ? 10 : 34), 34, 80); });
const blackboard = () => ctex("bkBoard", 512, 256, (g, r) => { g.fillStyle = "#24402e"; g.fillRect(0, 0, 512, 256); for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(255,255,255,${0.02 + 0.03 * r()})`; g.beginPath(); g.ellipse(r() * 512, r() * 256, 40 + r() * 60, 8 + r() * 10, r(), 0, 7); g.fill(); } g.strokeStyle = "rgba(240,240,230,0.7)"; g.lineWidth = 3; g.beginPath(); g.moveTo(60, 80); g.bezierCurveTo(120, 40, 160, 120, 220, 70); g.stroke(); g.beginPath(); g.arc(360, 120, 40, 0, 7); g.stroke(); g.beginPath(); g.moveTo(300, 190); g.lineTo(440, 190); g.stroke(); });
const shelfTex = () => ctex("bkShelf", 512, 256, (g, r) => {
  g.fillStyle = "#e8e0d0"; g.fillRect(0, 0, 512, 256);
  for (let row = 0; row < 3; row++) { const y = 20 + row * 80; g.fillStyle = "#8a6a4a"; g.fillRect(0, y + 60, 512, 8);
    for (let x = 6; x < 506;) { const w = 18 + r() * 26, h = 30 + r() * 28; g.fillStyle = ["#d84a3a", "#3a8ad8", "#e8c03a", "#4aa860", "#e87a3a", "#f0f0f0", "#8a4ac8"][Math.floor(r() * 7)]; g.fillRect(x, y + 60 - h, w - 3, h); g.fillStyle = "rgba(255,255,255,0.5)"; g.fillRect(x + 3, y + 60 - h * 0.7, w - 9, h * 0.25); x += w; } }
});
const clockTex = () => ctex("bkClock", 256, 256, (g) => { g.fillStyle = "#f6f0e0"; g.beginPath(); g.arc(128, 128, 120, 0, 7); g.fill(); g.strokeStyle = "#2a2420"; g.lineWidth = 10; g.stroke(); for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; g.lineWidth = i % 3 ? 4 : 9; g.beginPath(); g.moveTo(128 + Math.sin(a) * 96, 128 - Math.cos(a) * 96); g.lineTo(128 + Math.sin(a) * 110, 128 - Math.cos(a) * 110); g.stroke(); } });
const fridgeTex = () => ctex("bkFridge", 128, 256, (g) => { g.fillStyle = "#eef2f2"; g.fillRect(0, 0, 128, 256); g.fillStyle = "#c8d0d4"; g.fillRect(0, 88, 128, 4); g.fillStyle = "#9aa4aa"; g.fillRect(104, 30, 8, 44); g.fillRect(104, 110, 8, 70); g.fillStyle = "#e84a4a"; g.fillRect(20, 30, 14, 14); g.fillStyle = "#4a8ae8"; g.fillRect(40, 40, 18, 12); });
const cabinetTex = (key: string, col: string) => ctex(key, 256, 256, (g) => { g.fillStyle = col; g.fillRect(0, 0, 256, 256); g.strokeStyle = "rgba(40,24,16,0.55)"; g.lineWidth = 6; g.strokeRect(16, 16, 104, 224); g.strokeRect(136, 16, 104, 224); g.fillStyle = "#e8c860"; g.beginPath(); g.arc(112, 128, 6, 0, 7); g.fill(); g.beginPath(); g.arc(144, 128, 6, 0, 7); g.fill(); });
/** a residential facade; lit = night with warm windows */
type FacO = { col: string; floors: number; nWin: number; door: boolean; brick?: boolean; lit?: number };
const facTex = (key: string, wm: number, hm: number, o: FacO) => {
  const PX = 40, Wd = Math.round(wm * PX), Ht = Math.round(hm * PX), m = (v: number) => v * PX;
  return ctex("bkFac" + key + (o.lit ? "L" + o.lit : ""), Wd, Ht, (g, r) => {
    g.fillStyle = o.col; g.fillRect(0, 0, Wd, Ht);
    if (o.brick) { const bw = m(0.3), bh = m(0.1); for (let y = 0, row = 0; y < Ht; y += bh, row++) for (let x = -(row % 2) * bw / 2; x < Wd; x += bw) { g.fillStyle = `rgba(80,30,20,${0.1 + 0.15 * r()})`; g.fillRect(x + 1, y + 1, bw - 2, bh - 2); } }
    else for (let i = 0; i < 40; i++) { g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.07)" : "rgba(80,60,40,0.08)"; g.beginPath(); g.arc(r() * Wd, r() * Ht, m(0.3 + r()), 0, 7); g.fill(); }
    g.fillStyle = "rgba(40,30,25,0.25)"; g.fillRect(0, Ht - m(0.45), Wd, m(0.45));
    for (let fl = 1; fl < o.floors; fl++) { g.fillStyle = "rgba(255,250,235,0.5)"; g.fillRect(0, Ht - m(fl * 3.0 + 0.05), Wd, m(0.14)); }
    for (let fl = 0; fl < o.floors; fl++) for (let i = 0; i < o.nWin; i++) {
      const cx = ((i + 0.5) / o.nWin) * Wd, yb = Ht - m(fl * 3.0 + 0.9);
      if (fl === 0 && o.door && i === Math.floor(o.nWin / 2)) {
        const dw = m(1.1), dh = m(2.1); g.fillStyle = "#f2e8d4"; g.fillRect(cx - dw / 2 - 5, Ht - dh - 5, dw + 10, dh + 5);
        g.fillStyle = ["#6a3a2a", "#2a4a6a", "#3a5a3a"][(key.length + i) % 3]; g.fillRect(cx - dw / 2, Ht - dh, dw, dh);
        g.fillStyle = "#e8c860"; g.beginPath(); g.arc(cx + dw * 0.32, Ht - dh * 0.48, 4, 0, 7); g.fill(); continue;
      }
      const ww = m(0.95), wh = m(1.35), x0 = cx - ww / 2, y0 = yb - wh;
      g.fillStyle = "#f2e8d4"; g.fillRect(x0 - 5, y0 - 5, ww + 10, wh + 10);
      const on = o.lit ? r() < o.lit : false;
      g.fillStyle = on ? "#ffd27a" : "#2c3442"; g.fillRect(x0, y0, ww, wh);
      if (on) { g.fillStyle = "rgba(255,240,200,0.8)"; g.fillRect(x0 + 4, y0 + 4, ww - 8, wh * 0.5); }
      else { g.fillStyle = "rgba(190,210,235,0.3)"; g.fillRect(x0 + 4, y0 + 4, ww * 0.35, wh - 8); }
      g.fillStyle = "rgba(240,230,210,0.8)"; g.fillRect(x0 + 3, y0 + 3, ww - 6, wh * 0.18);
      g.strokeStyle = "#f2e8d4"; g.lineWidth = 3; g.beginPath(); g.moveTo(cx, y0); g.lineTo(cx, y0 + wh); g.stroke();
      const sc = ["#3a6a5a", "#7a3a2a", "#3a4a7a", "#8a6a2a"][(i + fl) % 4];
      g.fillStyle = sc; g.fillRect(x0 - m(0.34), y0 - 2, m(0.3), wh + 4); g.fillRect(x0 + ww + m(0.04), y0 - 2, m(0.3), wh + 4);
      g.fillStyle = "#e8dcc4"; g.fillRect(x0 - 10, yb, ww + 20, m(0.1));
    }
  });
};
const WALLC = ["#e8d6b4", "#d8b48a", "#cfa886", "#ecdcc0", "#d4bc9c", "#c8a494", "#dcc8a4", "#b8c4b0"];
const ROOFS = ["#9a5a40", "#7a4a3a", "#8a6248", "#6a5a58", "#a8684a"];

/** one mirror: a frame + a real Reflector + a cheap stand-in when the reflector budget is used up */
class Mirror {
  g = new THREE.Group(); face = new THREE.Group(); stand: THREE.Group; refl: Reflector; fake: THREE.Mesh; frame: THREE.Mesh; tag = -1; w = 0; h = 0; round = false;
  constructor(w: number, h: number, round: boolean, getCam: () => THREE.Camera | null, getTag: () => number) {
    this.w = w; this.h = h; this.round = round;
    const geo = round ? new THREE.CircleGeometry(0.5, 40) : new THREE.PlaneGeometry(1, 1);
    this.refl = new Reflector(geo, { textureWidth: 768, textureHeight: 768, color: round ? 0x8a96a4 : 0xb4bac2, clipBias: 0.003 });
    this.refl.camera.layers.enable(NOINK);
    const ob = this.refl.onBeforeRender.bind(this.refl);
    this.refl.onBeforeRender = (r, s, c, ...rest) => {
      const tg = getTag();
      if (c !== getCam() || this.tag === tg) return;
      this.tag = tg; (ob as unknown as (...a: unknown[]) => void)(r, s, c, ...rest);
    };
    this.refl.layers.set(NOINK);
    this.fake = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: sky2("bkMirFake", "#e8eef4", "#8a96a8"), fog: false }));
    this.fake.layers.set(NOINK);
    const fg = round ? new THREE.RingGeometry(0.5, 0.56, 40) : new THREE.PlaneGeometry(1.12, 1.12);
    this.frame = new THREE.Mesh(fg, toonMat(round ? "#2a3440" : "#b8864a")); this.frame.position.z = -0.012; this.frame.layers.set(NOINK);
    if (!round) { const back = new THREE.Mesh(new THREE.BoxGeometry(1.12, 1.12, 0.04), toonMat("#8a5a32")); back.position.z = -0.035; back.layers.set(NOINK); this.face.add(back); }
    this.face.add(this.refl, this.fake, this.frame); this.g.add(this.face);
    this.stand = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1, 8).translate(0, -0.5, 0), toonMat("#5a4a3a")); pole.name = "pole";
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.05, 18), toonMat("#4a3a2c")); base.name = "base";
    this.stand.add(pole, base); this.stand.traverse((o) => o.layers.set(NOINK)); this.g.add(this.stand);
  }
}

export class World {
  root = new THREE.Group();
  private sun: THREE.DirectionalLight; private hemi: THREE.HemisphereLight; private lamp: THREE.PointLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#000", 25, 420);
  private groups: Record<Loc, THREE.Group>;
  private add2: Particles; private glows: Glows;
  private sunCache = new Map<number, THREE.Vector3>();
  private chars = new Char3DPool(undefined, NOINK);
  private litMats: { m: THREE.MeshLambertMaterial; day: THREE.Texture; lit: THREE.Texture }[] = [];
  private winRooms: THREE.MeshBasicMaterial;
  private wardDoor!: THREE.Group; private wardDoor2!: THREE.Group; private cupDoor!: THREE.Group; private frontDoor!: THREE.Group; private bedDoor!: THREE.Group;
  private clockHands: THREE.Mesh[] = [];
  private flies: THREE.Group[] = [];
  private mirrors = new Map<string, Mirror>();
  private mainCam: THREE.Camera | null = null; private frameTag = 0;
  private van!: THREE.Group; private sunDisc: THREE.Mesh;
  private flyMat = { body: toonMat("#1a1a20"), wing: new THREE.MeshBasicMaterial({ color: "#d8e4f0", transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }) };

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
    this.sunDisc = new THREE.Mesh(new THREE.CircleGeometry(1, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 3.6, 2.0), fog: false }));
    this.sunDisc.layers.set(NOINK); this.sunDisc.visible = false; R.add(this.sunDisc);
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 0.3);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(Q().shadowMap, Q().shadowMap);
    this.lamp = new THREE.PointLight("#ffb46a", 0, 9, 1.6);
    R.add(this.hemi, this.sun, this.sun.target, this.lamp);
    this.add2 = new Particles(R, Math.round(1500 * Math.max(1, Q().particles)), true);
    this.glows = new Glows(R);
    const G = (): THREE.Group => { const g = new THREE.Group(); R.add(g); return g; };
    this.groups = { town: G(), house: G(), cutaway: G(), class: G(), shop: G(), gran: G(), parents: G() };
    const r = rng(31);
    const M = {
      grass: lam("bkGrass", () => ({ map: rep(grassHD(), 60, 60), color: "#a8b878" })),
      grassS: lam("bkGrassS", () => ({ map: rep(grassHD(), 10, 10), color: "#a8bc7c" })),
      road: lam("bkRoad", () => ({ map: asphalt() })),
      walk: lam("bkWalk", () => ({ map: rep(cobbleHD(), 1, 30), color: "#d8ccb8" })),
      plaza: lam("bkPlaza", () => ({ map: cobbleHD(), color: "#e0d4c0" })),
      white: lam("bkWhite", () => ({ color: "#f2ede2" })),
      wood: lam("bkWood", () => ({ color: "#a8724a" })),
      woodD: lam("bkWoodD", () => ({ color: "#6e4630" })),
      dark: lam("bkDark", () => ({ color: "#2a2c34" })),
      black: lam("bkBlack", () => ({ color: "#0c0c10" })),
      iron: lam("bkIron", () => ({ color: "#3a3e46" })),
      floor: lam("bkFloor", () => ({ map: rep(planksHD(), 2, 2) })),
      stone: lam("bkStoneM", () => ({ map: rep(stoneHD("bkStoneHD"), 2, 2) })),
      hedge: lam("bkHedge", () => ({ color: "#4e8a3e" })),
      hill: lam("bkHill", () => ({ map: rep(grassHD(), 14, 14), color: "#9ab86a" })),
      ward: lam("bkWard", () => ({ map: cabinetTex("bkWardT", "#8a5a3a") })),
      fridge: lam("bkFridgeM", () => ({ map: fridgeTex() })),
      bedQ: lam("bkQuilt", () => ({ map: rep(checker("bkQuiltT", "#3a5a8a", "#4a6a9a", 6), 1, 1) })),
      pillow: lam("bkPillow", () => ({ color: "#f4f0e6" })),
      rug: lam("bkRug", () => ({ color: "#8a4a3a" })),
    };
    const facMats = new Map<string, THREE.MeshLambertMaterial>();
    const facMat = (si: number, w: number, h: number, floors: number, door: boolean) => {
      const key = `${si}_${w}_${h}_${floors}_${door ? 1 : 0}`; let m = facMats.get(key);
      if (!m) {
        const o: FacO = { col: WALLC[si % WALLC.length], floors, nWin: Math.max(2, Math.round(w / 2.4)), door, brick: si % 4 === 2 };
        const day = facTex(key, w, h, o), lit = facTex(key, w, h, { ...o, lit: 0.85 });
        m = lam("bkF" + key, () => ({ map: day })); facMats.set(key, m); this.litMats.push({ m, day, lit });
      }
      return m;
    };
    const house = (b: Batch, fx: number, fz: number, yaw: number, w: number, d: number, h: number, si: number, door = true) => {
      const m4 = new THREE.Matrix4().makeRotationY(yaw).setPosition(fx, 0, fz);
      const floors = Math.max(1, Math.round(h / 3.0));
      const fm = facMat(si, w, h, floors, door), sm = facMat(si, d, h, floors, false), hw = w / 2;
      b.add(quad(V(-hw, 0, 0), V(hw, 0, 0), V(hw, h, 0), V(-hw, h, 0)), fm, m4);
      b.add(quad(V(hw, 0, -d), V(-hw, 0, -d), V(-hw, h, -d), V(hw, h, -d)), sm, m4);
      b.add(quad(V(-hw, 0, -d), V(-hw, 0, 0), V(-hw, h, 0), V(-hw, h, -d)), sm, m4);
      b.add(quad(V(hw, 0, 0), V(hw, 0, -d), V(hw, h, -d), V(hw, h, 0)), sm, m4);
      const cm = lam("bkCornice" + (si % 3), () => ({ color: ["#f0e4cc", "#e0ccb0", "#d8c0a0"][si % 3] }));
      b.add(boxGeo(V(-hw - 0.1, h - 0.3, -0.2), V(hw + 0.1, h, 0.2)), cm, m4);
      const rh = d * 0.4, rm = lam("bkRoof" + (si % 5), () => ({ map: roofHD(ROOFS[si % 5]), side: THREE.DoubleSide }));
      const o = 0.4, zm = -d / 2;
      b.add(quad(V(-hw - o, h, o), V(hw + o, h, o), V(hw + o, h + rh, zm), V(-hw - o, h + rh, zm), 3, 2), rm, m4);
      b.add(quad(V(hw + o, h, -d - o), V(-hw - o, h, -d - o), V(-hw - o, h + rh, zm), V(hw + o, h + rh, zm), 3, 2), rm, m4);
      const gm = lam("bkGable" + (si % WALLC.length), () => ({ color: WALLC[si % WALLC.length] }));
      b.add(tri(V(-hw, h, -d), V(-hw, h, 0), V(-hw, h + rh, zm)), gm, m4); b.add(tri(V(hw, h, 0), V(hw, h, -d), V(hw, h + rh, zm)), gm, m4);
      if (si % 2) b.add(boxGeo(V(hw * 0.4, h + rh * 0.3, zm - 0.9), V(hw * 0.4 + 0.6, h + rh + 0.7, zm - 0.3)), lam("bkChim", () => ({ color: "#8a5a4a" })), m4);
      if (door) { b.add(boxGeo(V(-1.3, 0, 0), V(1.3, 0.18, 1.2)), M.stone, m4); }
    };
    /** a box room: floor + walls (no wall on the side listed in `open`), ceiling */
    const room = (b: Batch, X: number, Z: number, hw: number, hd: number, H: number, wm: THREE.Material, open: ("n" | "s" | "e" | "w")[] = [], ceil = true, floorM: THREE.Material = M.floor) => {
      b.add(new THREE.PlaneGeometry(hw * 2, hd * 2).rotateX(-Math.PI / 2).translate(X, 0, Z), floorM);
      if (!open.includes("n")) b.add(boxGeo(V(X - hw, 0, Z - hd - 0.1), V(X + hw, H, Z - hd)), wm);
      if (!open.includes("s")) b.add(boxGeo(V(X - hw, 0, Z + hd), V(X + hw, H, Z + hd + 0.1)), wm);
      if (!open.includes("w")) b.add(boxGeo(V(X - hw - 0.1, 0, Z - hd - 0.1), V(X - hw, H, Z + hd + 0.1)), wm);
      if (!open.includes("e")) b.add(boxGeo(V(X + hw, 0, Z - hd - 0.1), V(X + hw + 0.1, H, Z + hd + 0.1)), wm);
      if (ceil) b.add(boxGeo(V(X - hw - 0.1, H, Z - hd - 0.1), V(X + hw + 0.1, H + 0.1, Z + hd + 0.1)), lam("bkCeil", () => ({ color: "#d8d0c0" })));
      b.add(boxGeo(V(X - hw, 0, Z - hd), V(X + hw, 0.1, Z - hd + 0.02)), M.woodD);
    };
    /** a wardrobe: back against a wall, front faces `yaw`; returns the (hinged) left door group */
    const wardrobe = (T: THREE.Group, b: Batch, x: number, y: number, z: number, yaw: number, w = 1.4, h = 2.15, d = 0.62) => {
      const m4 = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z);
      b.add(boxGeo(V(-w / 2, 0, -d), V(w / 2, h, -d + 0.05)), M.woodD, m4);
      b.add(boxGeo(V(-w / 2, 0, -d), V(-w / 2 + 0.05, h, 0)), M.woodD, m4); b.add(boxGeo(V(w / 2 - 0.05, 0, -d), V(w / 2, h, 0)), M.woodD, m4);
      b.add(boxGeo(V(-w / 2, h - 0.05, -d), V(w / 2, h + 0.08, 0.03)), M.woodD, m4); b.add(boxGeo(V(-w / 2, 0, -d), V(w / 2, 0.08, 0)), M.woodD, m4);
      b.add(boxGeo(V(-w / 2 + 0.05, 0.08, -d + 0.05), V(w / 2 - 0.05, h - 0.05, -d + 0.06)), M.black, m4); // dark inside
      b.add(boxGeo(V(0, 0.08, -0.03), V(w / 2 - 0.05, h - 0.05, 0.0)), M.ward, m4); // right door (fixed shut)
      const dg = new THREE.Group(); dg.position.set(-w / 2 + 0.05, 0.08, 0).applyMatrix4(new THREE.Matrix4().makeRotationY(yaw)); dg.position.add(V(x, y, z)); dg.rotation.y = yaw;
      const dm = new THREE.Mesh(boxGeo(V(0, 0, -0.03), V(w / 2 - 0.05, h - 0.13, 0)), M.ward); dm.castShadow = false; dm.receiveShadow = true; dg.add(dm);
      T.add(dg); return dg;
    };
    const hinged = (T: THREE.Group, mat: THREE.Material, x: number, y: number, z: number, yaw: number, w: number, h: number, t = 0.05) => {
      const dg = new THREE.Group(); dg.position.set(x, y, z); dg.rotation.y = yaw;
      const dm = new THREE.Mesh(boxGeo(V(0, 0, -t / 2), V(w, h, t / 2)), mat); dm.receiveShadow = true; dg.add(dm);
      const kn = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), lam("bkKnob", () => ({ color: "#e8c860" }))); kn.position.set(w - 0.1, 1.0, t / 2 + 0.03); dg.add(kn);
      T.add(dg); return dg;
    };

    // =============== town ===============
    {
      const T = this.groups.town, b = new Batch();
      b.add(new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2), M.grass);
      b.add(boxGeo(V(-4, 0, 6), V(4, 0.03, 200), 8), M.road);
      b.add(boxGeo(V(-13, 0, -12), V(13, 0.035, 6), 3.2), M.plaza);
      for (const s of [-1, 1]) b.add(boxGeo(V(s > 0 ? 4 : -6.2, 0, 6), V(s > 0 ? 6.2 : -4, 0.14, 200)), M.walk);
      for (const s of [-1, 1]) b.add(boxGeo(V(s > 0 ? 3.92 : -4.08, 0, 6), V(s > 0 ? 4.08 : -3.92, 0.16, 200)), lam("bkCurb", () => ({ color: "#e4ded2" })));
      // houses both sides (east z 12..48 are window houses, built below)
      for (const s of [-1, 1]) {
        let z = 7, k = 0;
        while (z < 196) {
          const w = 8 + Math.floor(hh2(s * 50 + k) * 3), h = 6, cz = z + w / 2;
          if (!(s > 0 && cz > 11 && cz < 50)) house(b, s * 10.5, cz, s < 0 ? Math.PI / 2 : -Math.PI / 2, w, 10, h, 3 + k * 2 + (s > 0 ? 1 : 0));
          b.add(boxGeo(V(s * 6.45 - 0.3, 0, z + 0.3), V(s * 6.45 + 0.3, 0.85, cz - 1.2)), M.hedge); b.add(boxGeo(V(s * 6.45 - 0.3, 0, cz + 1.2), V(s * 6.45 + 0.3, 0.85, z + w - 0.3)), M.hedge);
          b.add(boxGeo(V(Math.min(s * 6.75, s * 10.5), 0, cz - 0.8), V(Math.max(s * 6.75, s * 10.5), 0.05, cz + 0.8)), M.stone);
          z += w + 0.6; k++;
        }
      }
      // the square's side houses (facing the square) + lamp posts
      for (const s of [-1, 1]) for (const [z, si] of [[-9, 2], [0, 5]] as const) house(b, s * 13.5, z, s < 0 ? Math.PI / 2 : -Math.PI / 2, 8, 9, 6, si + (s > 0 ? 1 : 0));
      for (let z = 12, k = 0; z < 190; z += 13, k++) {
        prop(b, {} as Kit, "tree_oak", -7.7, 0, z + 4 + (k % 2) * 5, 5.2 + hh2(k) * 1.4, k);
        if (k % 2 === 0) { b.add(new THREE.CylinderGeometry(0.07, 0.1, 4.0, 8).translate(4.35, 2.1, z + 7), M.iron); b.add(boxGeo(V(3.75, 3.95, z + 6.95), V(4.4, 4.05, z + 7.05)), M.iron); }
      }
      // garden wall + gate at z -12, then the hill
      for (const s of [-1, 1]) b.add(boxGeo(V(s > 0 ? 1.6 : -40, 0, -12.3), V(s > 0 ? 40 : -1.6, 1.0, -11.9)), M.stone);
      for (const s of [-1, 1]) b.add(boxGeo(V(s * 1.6 - 0.25, 0, -12.4), V(s * 1.6 + 0.25, 1.6, -11.8)), M.stone);
      for (let k = 0; k < 7; k++) b.add(boxGeo(V(-1.35 + k * 0.42, 0, -12.15), V(-1.27 + k * 0.42, 1.2, -12.05)), M.iron); // the gate bars (open gate drawn as bars swung aside below)
      {
        const hg = new THREE.PlaneGeometry(HILL.r * 2, HILL.r * 2, 72, 72).rotateX(-Math.PI / 2).translate(HILL.x, 0, HILL.z);
        const hp = hg.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < hp.count; i++) hp.setY(i, hillY(hp.getX(i), hp.getZ(i)) - 0.02);
        hg.computeVertexNormals();
        b.add(hg, M.hill);
        // the path up the hill
        const pm = lam("bkPath", () => ({ color: "#c8b48a" }));
        { const pg = new THREE.PlaneGeometry(1.7, 44, 1, 88).rotateX(-Math.PI / 2).translate(0, 0, -12.4 - 22); const pp = pg.attributes.position as THREE.BufferAttribute;
          for (let i = 0; i < pp.count; i++) pp.setY(i, hillY(pp.getX(i), pp.getZ(i)) + 0.035); pg.computeVertexNormals(); b.add(pg, pm); }
        for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2, d = 260 + 40 * r(), h = 30 + 50 * r(); b.add(new THREE.ConeGeometry(70 + 40 * r(), h, 7).translate(Math.cos(a) * d, h / 2 - 4, Math.sin(a) * d - 60), lam("bkHills", () => ({ color: "#7a9a64" }))); }
      }
      // background roofs
      for (let gx = -150; gx <= 150; gx += 16) for (let gz = -10; gz <= 230; gz += 16) {
        if (Math.abs(gx) < 28 && gz < 205) continue;
        if (Math.hypot(gx, gz - 90) > 170) continue;
        const si = Math.floor(r() * 7);
        house(b, gx + (r() - 0.5) * 3, gz + (r() - 0.5) * 3, [0, Math.PI / 2, Math.PI, -Math.PI / 2][Math.floor(r() * 4)], 8 + r() * 3, 9, 6, si, false);
        if (r() > 0.55) prop(b, {} as Kit, "tree_oak", gx + 7, 0, gz + 7, 5 + r() * 2, gx + gz);
      }
      // window houses (east side, front at x 9.0 facing -x): wall pieces around 3 window holes per floor, lit rooms behind
      this.winRooms = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.25, 0.95, 0.55), fog: false });
      for (let k = 0; k < 4; k++) {
        const z0 = 12 + k * 9.4, z1 = z0 + 9, X = 9.0, H = 6, si = 2 + k;
        const wm = lam("bkWinH" + k, () => ({ color: WALLC[si % WALLC.length] }));
        const wins = [z0 + 1.6, z0 + 4.5, z0 + 7.4]; // window centres (z), 1.3 wide
        const ys: [number, number][] = [[1.0, 2.5], [4.0, 5.5]];
        // vertical strips
        let zc = z0;
        for (const wz of wins) { b.add(boxGeo(V(X, 0, zc), V(X + 0.25, H, wz - 0.65)), wm); zc = wz + 0.65; }
        b.add(boxGeo(V(X, 0, zc), V(X + 0.25, H, z1)), wm);
        for (const wz of wins) { let y = 0; for (const [y0, y1] of ys) { b.add(boxGeo(V(X, y, wz - 0.65), V(X + 0.25, y0, wz + 0.65)), wm); y = y1; } b.add(boxGeo(V(X, y, wz - 0.65), V(X + 0.25, H, wz + 0.65)), wm);
          for (const [y0, y1] of ys) { b.add(boxGeo(V(X - 0.08, y0 - 0.08, wz - 0.75), V(X + 0.02, y0, wz + 0.75)), M.white); b.add(boxGeo(V(X - 0.05, y1, wz - 0.72), V(X + 0.02, y1 + 0.07, wz + 0.72)), M.white);
            b.add(boxGeo(V(X - 0.04, y0, wz - 0.72), V(X + 0.02, y1, wz - 0.65)), M.white); b.add(boxGeo(V(X - 0.04, y0, wz + 0.65), V(X + 0.02, y1, wz + 0.72)), M.white); } }
        // the room behind (glowing walls) + floor slab between floors
        const rm = new THREE.Mesh(boxGeo(V(X + 0.25, 0, z0 + 0.1), V(X + 4.0, H, z1 - 0.1)), this.winRooms); rm.geometry.scale(1, 1, 1);
        (rm.material as THREE.Material).side = THREE.BackSide; rm.layers.set(NOINK); T.add(rm);
        b.add(boxGeo(V(X + 0.25, 2.95, z0 + 0.1), V(X + 4.0, 3.05, z1 - 0.1)), M.woodD);
        // roof
        const rh = 3, rmat = lam("bkRoof" + (si % 5), () => ({ map: roofHD(ROOFS[si % 5]), side: THREE.DoubleSide }));
        b.add(quad(V(X - 0.4, H, z1 + 0.3), V(X - 0.4, H, z0 - 0.3), V(X + 5, H + rh, z0 - 0.3), V(X + 5, H + rh, z1 + 0.3), 3, 2), rmat);
        b.add(boxGeo(V(X - 0.1, H - 0.3, z0), V(X + 0.2, H, z1)), lam("bkCornice0", () => ({ color: "#f0e4cc" })));
        b.add(boxGeo(V(X + 4.0, 0, z0), V(X + 10, H, z1)), wm);
      }
      // the milk van (scene 29), built once; open back
      const vg = this.van = new THREE.Group(), vb = new Batch();
      const vw = lam("bkVanW", () => ({ color: "#f0f0ea" })), vc = lam("bkVanC", () => ({ color: "#4a8ac8" }));
      vb.add(boxGeo(V(-1.0, 0.5, 0), V(-0.94, 2.4, 3.2)), vw); vb.add(boxGeo(V(0.94, 0.5, 0), V(1.0, 2.4, 3.2)), vw); vb.add(boxGeo(V(-1.0, 2.34, 0), V(1.0, 2.4, 3.2)), vw);
      vb.add(boxGeo(V(-1.0, 0.5, 0), V(1.0, 0.62, 3.2)), lam("bkVanIn", () => ({ color: "#8a8478" }))); vb.add(boxGeo(V(-1.0, 0.5, -1.6), V(1.0, 1.9, 0)), vc);
      vb.add(boxGeo(V(-0.9, 1.2, -1.62), V(0.9, 1.75, -1.58)), lam("bkVanG", () => ({ color: "#2a3444" })));
      vb.add(boxGeo(V(-1.02, 0.9, 0.4), V(-0.98, 1.3, 2.8)), vc); vb.add(boxGeo(V(0.98, 0.9, 0.4), V(1.02, 1.3, 2.8)), vc);
      for (const [x, z] of [[-1.0, -0.9], [1.0, -0.9], [-1.0, 2.4], [1.0, 2.4]] as const) vb.add(new THREE.CylinderGeometry(0.4, 0.4, 0.3, 16).rotateZ(Math.PI / 2).translate(x, 0.4, z), M.dark);
      vb.build(vg, true);
      // crates of milk bottles inside
      const cb = new Batch(); for (let k = 0; k < 4; k++) { cb.add(boxGeo(V(-0.85 + (k % 2) * 0.5, 0.62, 0.2 + Math.floor(k / 2) * 0.5), V(-0.45 + (k % 2) * 0.5, 0.95, 0.6 + Math.floor(k / 2) * 0.5)), lam("bkCrate", () => ({ color: "#d84a3a" }))); for (let j = 0; j < 4; j++) cb.add(new THREE.CylinderGeometry(0.05, 0.05, 0.24, 8).translate(-0.75 + (k % 2) * 0.5 + (j % 2) * 0.2, 1.07, 0.3 + Math.floor(k / 2) * 0.5 + Math.floor(j / 2) * 0.2), M.white); } cb.build(vg, true);
      vg.visible = false; T.add(vg);
      b.build(T, false);
    }
    // =============== the boy's house (x 800) ===============
    {
      const T = this.groups.house, b = new Batch(), X = HX;
      const wpB = lam("bkWallB", () => ({ map: rep(wallpaper("bkWPB", "#8a9cc0", "#7e90b4"), 3, 1.2) }));
      const wpH = lam("bkWallH", () => ({ map: rep(wallpaper("bkWPH", "#c8b48e", "#bca882"), 4, 1.5) }));
      const ceil = lam("bkCeil", () => ({ color: "#d8d0c0" }));
      // ground floor
      b.add(new THREE.PlaneGeometry(12, 14).rotateX(-Math.PI / 2).translate(X, 0, 2), M.floor);
      b.add(boxGeo(V(X - 6.1, 0, -5.1), V(X - 6, 5.8, 9.1)), wpH); b.add(boxGeo(V(X + 6, 0, -5.1), V(X + 6.1, 5.8, 9.1)), wpH);
      b.add(boxGeo(V(X - 6, 0, -5.1), V(X + 6, 5.8, -5)), wpB);
      // front wall z 9 with the front door hole (x 799.2..800.4, h 2.2)
      b.add(boxGeo(V(X - 6, 0, 9), V(X - 0.8, 5.8, 9.1)), wpH); b.add(boxGeo(V(X + 0.4, 0, 9), V(X + 6, 5.8, 9.1)), wpH); b.add(boxGeo(V(X - 0.8, 2.2, 9), V(X + 0.4, 5.8, 9.1)), wpH);
      for (const [a, c] of [[-0.88, -0.8], [0.4, 0.48]]) b.add(boxGeo(V(X + a, 0, 8.95), V(X + c, 2.28, 9.15)), M.white);
      b.add(boxGeo(V(X - 0.88, 2.2, 8.95), V(X + 0.48, 2.28, 9.15)), M.white);
      this.frontDoor = hinged(T, lam("bkFrontD", () => ({ color: "#2a4a6a" })), X - 0.8, 0, 9.05, 0, 1.2, 2.2);
      const outside = new THREE.Mesh(new THREE.PlaneGeometry(6, 4), basic(nightWin(), 1.0)); outside.position.set(X - 0.2, 1.6, 10.5); outside.rotation.y = Math.PI; outside.layers.set(NOINK); T.add(outside);
      // the ground-floor wall under the upper floor (z 0) west of the stairs, the upper slab
      b.add(boxGeo(V(X - 6, 0, -0.1), V(X + 2, 2.8, 0)), wpH);
      b.add(boxGeo(V(X - 6, 2.8, -5), V(X + 6, 3.0, 0)), M.woodD);
      b.add(boxGeo(V(X - 6.1, 5.7, -5.1), V(X + 6.1, 5.8, 9.1)), ceil);
      // stairs: 15 steps from z 0 (top, y 3) down to z 5 (y 0), x 802..804; side walls under them
      for (let i = 0; i < 15; i++) { const y = 3 - (i + 1) * 0.2, z = i * (5 / 15); b.add(boxGeo(V(X + 2, 0, z), V(X + 4, y + 0.2, z + 5 / 15 + 0.02)), i % 2 ? M.wood : lam("bkStep2", () => ({ color: "#9a6844" }))); }
      // stair rail posts
      for (let i = 0; i <= 5; i++) { const z = i, y = 3 - (z / 5) * 3; b.add(boxGeo(V(X + 3.96, y, z - 0.04), V(X + 4.04, y + 0.95, z + 0.04)), M.woodD); }
      // cupboard under the stairs: door hole in the x 802 side face at z 0.35..1.35 (h 2.0) — the side face is the steps' own box
      b.add(boxGeo(V(X + 1.96, 0.02, 0.35), V(X + 2.02, 2.0, 1.35)), M.black);
      this.cupDoor = hinged(T, lam("bkCupD", () => ({ color: "#7a5236" })), X + 1.94, 0, 1.35, Math.PI / 2, 1.0, 2.0);
      // the kitchen corner: fridge, counter
      b.add(boxGeo(V(X - 5.9, 0, 0.2), V(X - 5.1, 1.9, 0.95)), M.fridge);
      b.add(boxGeo(V(X - 5.9, 0, 1.05), V(X - 5.2, 0.9, 3.4)), lam("bkCounter", () => ({ color: "#c8a87a" }))); b.add(boxGeo(V(X - 5.95, 0.9, 1.0), V(X - 5.15, 0.95, 3.45)), M.white);
      b.add(new THREE.CylinderGeometry(1.1, 1.1, 0.01, 30).translate(X, 0.006, 5.5), M.rug);
      b.add(boxGeo(V(X - 6, 1.2, 5.6), V(X - 5.96, 2.0, 6.6)), lam("bkPicH", () => ({ color: "#d8743a" })));
      // ---- upper floor: bedroom x 794..800 (z -5..0), hallway x 800..806 ----
      const Y = 3.0;
      b.add(boxGeo(V(X - 6, Y, -0.1), V(X + 2, 5.7, 0)), wpB); // south wall of bedroom+hall (west of the stairs)
      b.add(new THREE.PlaneGeometry(6, 5).rotateX(-Math.PI / 2).translate(X - 3, Y + 0.001, -2.5), M.floor);
      b.add(new THREE.PlaneGeometry(6, 5).rotateX(-Math.PI / 2).translate(X + 3, Y + 0.001, -2.5), lam("bkFloorH", () => ({ map: rep(planksHD(), 2, 2), color: "#d8c8b0" })));
      // wall x 800 between bedroom and hallway, door hole z -2.4..-1.4 (h 2.1)
      b.add(boxGeo(V(X - 0.05, Y, -5), V(X + 0.05, 5.7, -2.4)), wpB); b.add(boxGeo(V(X - 0.05, Y, -1.4), V(X + 0.05, 5.7, 0)), wpB); b.add(boxGeo(V(X - 0.05, Y + 2.1, -2.4), V(X + 0.05, 5.7, -1.4)), wpB);
      for (const z of [-2.44, -1.4]) b.add(boxGeo(V(X - 0.08, Y, z), V(X + 0.08, Y + 2.15, z + 0.04)), M.white);
      this.bedDoor = hinged(T, lam("bkBedD", () => ({ color: "#e8e0cc" })), X + 0.02, Y, -1.4, Math.PI / 2, 1.0, 2.1);
      // hallway rail along z 0 east of the stairs + the hallway wardrobe at the north end
      b.add(boxGeo(V(X + 4, Y, -0.06), V(X + 6, Y + 0.95, 0.04)), M.woodD); b.add(boxGeo(V(X + 2, Y + 0.9, -0.06), V(X + 2.06, Y + 0.95, 0.04)), M.woodD);
      this.wardDoor2 = wardrobe(T, b, X + 3.0, Y, -4.38, 0);
      // bedroom: window (north wall, x 796.5..798.3, y 4.0..5.2): the north wall is the full z -5 wall; a night sky plane just inside
      const win = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.2), basic(nightWin(), 1.1)); win.position.set(X - 2.6, Y + 1.6, -4.98); win.layers.set(NOINK); T.add(win);
      for (const [x0, x1, y0, y1] of [[-3.55, -1.65, 0.95, 1.0], [-3.55, -1.65, 2.2, 2.25], [-3.55, -3.5, 1.0, 2.2], [-1.7, -1.65, 1.0, 2.2], [-2.63, -2.57, 1.0, 2.2]] as const) b.add(boxGeo(V(X + x0, Y + y0, -4.99), V(X + x1, Y + y1, -4.93)), M.white);
      // bed along the x 794 wall, head at z -4.9
      const bx = X - 5.25;
      b.add(boxGeo(V(bx - 0.65, Y, -4.9), V(bx + 0.65, Y + 0.36, -2.5)), M.woodD); b.add(boxGeo(V(bx - 0.66, Y, -4.98), V(bx + 0.66, Y + 1.05, -4.88)), M.woodD);
      b.add(boxGeo(V(bx - 0.66, Y, -2.52), V(bx + 0.66, Y + 0.62, -2.44)), M.woodD);
      b.add(boxGeo(V(bx - 0.6, Y + 0.36, -4.88), V(bx + 0.6, Y + 0.5, -2.55)), M.white);
      b.add(boxGeo(V(bx - 0.63, Y + 0.5, -3.9), V(bx + 0.63, Y + 0.6, -2.53)), M.bedQ);
      b.add(boxGeo(V(bx - 0.42, Y + 0.5, -4.86), V(bx + 0.42, Y + 0.72, -4.45)), M.pillow);
      // nightstand + lamp, wall clock above it, rug, poster
      b.add(boxGeo(V(bx + 0.75, Y, -4.95), V(bx + 1.3, Y + 0.55, -4.4)), M.wood);
      b.add(new THREE.CylinderGeometry(0.1, 0.12, 0.3, 14).translate(bx + 1.02, Y + 0.7, -4.68), lam("bkLampB", () => ({ color: "#e8c870" })));
      const ck = new THREE.Mesh(new THREE.CircleGeometry(0.28, 32), lam("bkClockM", () => ({ map: clockTex() }))); ck.position.set(X - 4.0, Y + 1.9, -4.97); T.add(ck);
      for (const [len, w] of [[0.15, 0.035], [0.22, 0.02], [0.24, 0.008]] as const) { const hm = new THREE.Mesh(new THREE.PlaneGeometry(w, len).translate(0, len / 2 - 0.03, 0), new THREE.MeshBasicMaterial({ color: len > 0.23 ? "#c82a2a" : "#1a1410" })); hm.position.set(X - 4.0, Y + 1.9, -4.955); T.add(hm); this.clockHands.push(hm); }
      b.add(new THREE.CylinderGeometry(1.0, 1.0, 0.01, 30).translate(X - 3.0, Y + 0.006, -2.2), M.rug);
      b.add(boxGeo(V(X - 5.98, Y + 1.3, -1.6), V(X - 5.95, Y + 2.1, -0.9)), lam("bkPoster", () => ({ color: "#3a8a7a" })));
      b.add(boxGeo(V(X - 2.2, Y, -0.55), V(X - 1.4, Y + 0.75, -0.1)), lam("bkToy", () => ({ color: "#c84a3a" }))); // toy chest
      // the wardrobe (south wall, x 796.6..798.0, doors facing -z)
      this.wardDoor = wardrobe(T, b, X - 2.9, Y, -0.72, Math.PI);
      b.build(T, false);
    }
    // =============== cutaway: three open-front rooms at dusk (x -300) ===============
    {
      const T = this.groups.cutaway, b = new Batch(), X = CUX;
      b.add(new THREE.PlaneGeometry(200, 200).rotateX(-Math.PI / 2).translate(X, -0.01, 0), M.grassS);
      b.add(boxGeo(V(X - 14, 0, 0.5), V(X + 14, 0.14, 3.0)), M.walk);
      for (let k = 0; k < 3; k++) {
        const cx = X - 8 + k * 8, H = 3.0, wm = lam("bkCutW" + k, () => ({ map: rep(wallpaper("bkCutWP" + k, ["#c8a8a0", "#a8b8a0", "#b0a8c8"][k], ["#bc9c94", "#9cac94", "#a49cbc"][k]), 3, 1.2) }));
        room(b, cx, -2.5, 3.6, 3.0, H, wm, ["s"], false);
        // facade frame (front edge) + upper floor block + roof
        const fm = lam("bkCutF" + k, () => ({ color: WALLC[(k * 3) % WALLC.length] }));
        b.add(boxGeo(V(cx - 3.9, 0, 0.5), V(cx - 3.6, 6.5, 0.6)), fm); b.add(boxGeo(V(cx + 3.6, 0, 0.5), V(cx + 3.9, 6.5, 0.6)), fm);
        b.add(boxGeo(V(cx - 3.9, H, -5.6), V(cx + 3.9, 6.5, 0.6)), fm);
        for (const s of [-1.8, 1.8]) { b.add(boxGeo(V(cx + s - 0.55, 4.0, 0.6), V(cx + s + 0.55, 5.5, 0.64)), lam("bkCutWin", () => ({ color: "#ffd27a" }))); }
        const rm = lam("bkRoof" + (k % 5), () => ({ map: roofHD(ROOFS[k % 5]), side: THREE.DoubleSide }));
        b.add(quad(V(cx - 4.2, 6.5, 0.9), V(cx + 4.2, 6.5, 0.9), V(cx + 4.2, 8.8, -2.5), V(cx - 4.2, 8.8, -2.5), 3, 2), rm);
        b.add(quad(V(cx + 4.2, 6.5, -5.9), V(cx - 4.2, 6.5, -5.9), V(cx - 4.2, 8.8, -2.5), V(cx + 4.2, 8.8, -2.5), 3, 2), rm);
        b.add(tri(V(cx - 3.9, 6.5, -5.6), V(cx - 3.9, 6.5, 0.6), V(cx - 3.9, 8.8, -2.5)), fm); b.add(tri(V(cx + 3.9, 6.5, 0.6), V(cx + 3.9, 6.5, -5.6), V(cx + 3.9, 8.8, -2.5)), fm);
        b.add(boxGeo(V(cx - 3.6, H - 0.05, -5.5), V(cx + 3.6, H, 0.5)), ceilOf());
        if (k === 0) { wardrobe(T, b, cx + 0.2, 0, -4.88, 0).rotation.y = -1.2; b.add(boxGeo(V(cx - 3.4, 0, -5.3), V(cx - 1.8, 0.5, -3.2)), M.woodD); b.add(boxGeo(V(cx - 3.3, 0.5, -5.2), V(cx - 1.9, 0.62, -3.3)), M.bedQ); }
        if (k === 1) { for (let i = 0; i < 10; i++) { const y = (i + 1) * 0.3; b.add(boxGeo(V(cx - 1.0 + i * 0.4, 0, -5.4), V(cx - 0.6 + i * 0.4, y, -3.8)), i % 2 ? M.wood : lam("bkStep2", () => ({ color: "#9a6844" }))); } b.add(boxGeo(V(cx - 0.4, 0.02, -3.78), V(cx + 0.6, 1.3, -3.76)), M.black); }
        if (k === 2) { b.add(boxGeo(V(cx + 1.2, 0, -5.4), V(cx + 2.1, 2.0, -4.6)), M.fridge); b.add(boxGeo(V(cx - 3.0, 0, -5.4), V(cx + 0.9, 0.9, -4.7)), lam("bkCounter", () => ({ color: "#c8a87a" }))); b.add(boxGeo(V(cx - 3.0, 0.9, -5.45), V(cx + 0.95, 0.95, -4.65)), M.white); }
      }
      for (let i = 0; i < 8; i++) prop(b, {} as Kit, "tree_oak", X - 30 + i * 8.5, 0, -14 - (i % 3) * 3, 6 + (i % 2), i);
      b.build(T, false);
      function ceilOf() { return lam("bkCeil", () => ({ color: "#d8d0c0" })); }
    }
    // =============== classroom (x 860) ===============
    {
      const T = this.groups.class, b = new Batch(), X = CLX;
      const wpS = lam("bkWallS", () => ({ color: "#dcd8bc" })), H = 3.2;
      b.add(new THREE.PlaneGeometry(12, 10).rotateX(-Math.PI / 2).translate(X, 0, 0.5), M.floor);
      b.add(boxGeo(V(X - 6, 0, -4.1), V(X + 6, H, -4.0)), wpS); b.add(boxGeo(V(X - 6, 0, 5.4), V(X + 6, H, 5.5)), wpS);
      b.add(boxGeo(V(X - 6.1, 0, -4.1), V(X - 6, H, 5.5)), wpS);
      const wx = X + 6;
      for (const [z0, z1] of [[-4.1, -3.2], [-1.8, -0.8], [0.6, 1.6], [3.0, 5.5]] as const) b.add(boxGeo(V(wx, 0, z0), V(wx + 0.1, H, z1)), wpS);
      for (const [z0, z1] of [[-3.2, -1.8], [-0.8, 0.6], [1.6, 3.0]] as const) { b.add(boxGeo(V(wx, 0, z0), V(wx + 0.1, 1.0, z1)), wpS); b.add(boxGeo(V(wx, 2.6, z0), V(wx + 0.1, H, z1)), wpS); }
      const sw = new THREE.Mesh(new THREE.PlaneGeometry(10, 3), basic(sky2("bkSchWin", "#9cc4ee", "#e4eef6", "#7aa860"), 1.15)); sw.position.set(wx + 0.6, 1.8, 0.5); sw.rotation.y = -Math.PI / 2; sw.layers.set(NOINK); T.add(sw);
      b.add(boxGeo(V(X - 6.1, H, -4.1), V(X + 6.1, H + 0.1, 5.5)), lam("bkCeilS", () => ({ color: "#ece8dc" })));
      b.add(boxGeo(V(X - 6, 0, -4.0), V(X + 6, 0.9, -3.97)), lam("bkDado", () => ({ color: "#8aa08a" })));
      b.add(boxGeo(V(X - 2.3, 1.0, -4.0), V(X + 2.3, 2.5, -3.94)), lam("bkBoardF", () => ({ color: "#7a5a3a" })));
      const bb = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 1.36), lam("bkBoardM", () => ({ map: blackboard() }))); bb.position.set(X, 1.75, -3.93); bb.receiveShadow = true; T.add(bb);
      b.add(boxGeo(V(X - 3.6, 0.72, -3.3), V(X - 2.2, 0.78, -2.6)), M.wood); b.add(boxGeo(V(X - 3.55, 0, -3.25), V(X - 2.25, 0.72, -3.15)), M.woodD);
      for (let rr = 0; rr < 3; rr++) for (let c = 0; c < 4; c++) {
        const dx = X - 3.3 + c * 2.2, dz = -0.6 + rr * 1.7;
        b.add(boxGeo(V(dx - 0.5, 0.62, dz - 0.3), V(dx + 0.5, 0.67, dz + 0.1)), M.wood);
        for (const [a, cc] of [[-0.46, -0.26], [0.42, -0.26], [-0.46, 0.06], [0.42, 0.06]]) b.add(boxGeo(V(dx + a, 0, dz + cc), V(dx + a + 0.04, 0.62, dz + cc + 0.04)), M.iron);
        b.add(boxGeo(V(dx - 0.22, 0.4, dz + 0.3), V(dx + 0.22, 0.44, dz + 0.72)), M.woodD); b.add(boxGeo(V(dx - 0.22, 0.44, dz + 0.7), V(dx + 0.22, 0.85, dz + 0.74)), M.woodD);
        for (const [a, cc] of [[-0.2, 0.32], [0.17, 0.32], [-0.2, 0.68], [0.17, 0.68]]) b.add(boxGeo(V(dx + a, 0, dz + cc), V(dx + a + 0.03, 0.4, dz + cc + 0.03)), M.iron);
      }
      // the monster's desk: front right, turned toward the class
      { const m4 = new THREE.Matrix4().makeRotationY(2.74).setPosition(X + 3.2, 0, -2.6);
        b.add(boxGeo(V(-0.5, 0.62, -0.3), V(0.5, 0.67, 0.1)), M.wood, m4); for (const [a, cc] of [[-0.46, -0.26], [0.42, -0.26], [-0.46, 0.06], [0.42, 0.06]]) b.add(boxGeo(V(a, 0, cc), V(a + 0.04, 0.62, cc + 0.04)), M.iron, m4); }
      b.add(boxGeo(V(X - 5.0, 1.2, 5.36), V(X - 2.6, 2.4, 5.4)), lam("bkCork", () => ({ color: "#b8885a" })));
      b.add(boxGeo(V(X - 5.96, 1.4, 0.0), V(X - 6.0, 2.2, 1.4)), lam("bkMap", () => ({ color: "#5a8aa8" })));
      b.build(T, false);
    }
    // =============== shop (x 880) ===============
    {
      const T = this.groups.shop, b = new Batch(), X = SHX;
      const wm = lam("bkShopW", () => ({ color: "#e8e0c8" }));
      room(b, X, 0, 5, 4, 3.0, wm, [], true, lam("bkShopFloor", () => ({ map: rep(checker("bkShopFl", "#d8d2c4", "#b8b0a0", 8), 4, 4) })));
      // shelves on the back wall + side
      for (const x of [X - 3.4, X, X + 3.4]) { b.add(boxGeo(V(x - 1.6, 0, -3.95), V(x + 1.6, 2.4, -3.5)), M.wood); const sh = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 2.2), lam("bkShelfM", () => ({ map: shelfTex() }))); sh.position.set(x, 1.25, -3.49); T.add(sh); }
      // the counter (customer side = +z), till, conveyor
      b.add(boxGeo(V(X - 2.2, 0, -0.6), V(X + 1.6, 0.95, 0.2)), lam("bkCounterS", () => ({ color: "#c84a3a" })));
      b.add(boxGeo(V(X - 2.25, 0.95, -0.65), V(X + 1.65, 1.0, 0.25)), lam("bkCounterT", () => ({ color: "#3a3a40" })));
      b.add(boxGeo(V(X + 0.6, 1.0, -0.55), V(X + 1.2, 1.3, -0.1)), lam("bkTill", () => ({ color: "#d8d8d0" }))); b.add(boxGeo(V(X + 0.65, 1.3, -0.5), V(X + 1.15, 1.55, -0.42)), lam("bkTillS", () => ({ color: "#2a3a4a" })));
      // groceries on the counter
      const gc = ["#e8c03a", "#d84a3a", "#4aa860", "#3a8ad8", "#f0f0f0", "#e87a3a"];
      for (let k = 0; k < 7; k++) { const x = X - 1.9 + k * 0.32, h = 0.12 + 0.14 * hh2(k + 3); b.add(boxGeo(V(x, 1.0, -0.15 + 0.1 * hh2(k)), V(x + 0.22, 1.0 + h, 0.05 + 0.1 * hh2(k))), lam("bkGroc" + (k % 6), () => ({ color: gc[k % 6] }))); }
      b.add(new THREE.PlaneGeometry(3, 1.6).translate(X + 4.95, 1.6, 0).rotateY(0), wm);
      const sw = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.8), basic(sky2("bkShopWin", "#9cc4ee", "#e4eef6", "#c8a888"), 1.1)); sw.position.set(X + 4.94, 1.55, 1.2); sw.rotation.y = -Math.PI / 2; sw.layers.set(NOINK); T.add(sw);
      b.build(T, false);
    }
    // =============== grandmother's living room (x 920) ===============
    {
      const T = this.groups.gran, b = new Batch(), X = GRX;
      const wp = lam("bkWallG", () => ({ map: rep(wallpaper("bkWPG", "#c8a8b0", "#bc9ca4"), 3, 1.2) }));
      room(b, X, 0, 4, 3.5, 2.8, wp, ["s"]);
      const sofa = lam("bkSofa", () => ({ color: "#7a5a9a" })), sofaD = lam("bkSofaD", () => ({ color: "#5e4480" }));
      b.add(boxGeo(V(X - 1.6, 0, -3.3), V(X + 1.6, 0.45, -2.4)), sofa); b.add(boxGeo(V(X - 1.6, 0.45, -3.4), V(X + 1.6, 1.05, -3.05)), sofaD);
      for (const s of [-1, 1]) b.add(boxGeo(V(X + s * 1.6 - 0.22, 0, -3.4), V(X + s * 1.6 + 0.22, 0.7, -2.4)), sofaD);
      b.add(boxGeo(V(X - 1.0, 0, -1.4), V(X + 1.0, 0.42, -0.9)), M.wood); // coffee table
      b.add(new THREE.CylinderGeometry(1.5, 1.5, 0.01, 30).translate(X, 0.006, -1.4), lam("bkRugG", () => ({ color: "#a84a3a" })));
      b.add(new THREE.CylinderGeometry(0.02, 0.02, 1.5, 8).translate(X - 2.4, 0.75, -3.0), M.iron); b.add(new THREE.ConeGeometry(0.28, 0.32, 18, 1, true).translate(X - 2.4, 1.6, -3.0), lam("bkShadeG", () => ({ color: "#f0d8a0", side: THREE.DoubleSide })));
      for (const [x, c] of [[-1.0, "#d8a85a"], [0.0, "#7a9ac8"], [1.0, "#c87a7a"]] as const) { b.add(boxGeo(V(X + x - 0.3, 1.5, -3.48), V(X + x + 0.3, 2.0, -3.44)), lam("bkFrame" + x, () => ({ color: "#8a6a3a" }))); b.add(boxGeo(V(X + x - 0.24, 1.56, -3.44), V(X + x + 0.24, 1.94, -3.43)), lam("bkPic" + x, () => ({ color: c }))); }
      const win = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.3), basic(sky2("bkGranWin", "#a8c8ee", "#f0e8d8", "#7aa860"), 1.15)); win.position.set(X + 3.95, 1.6, -1.2); win.rotation.y = -Math.PI / 2; win.layers.set(NOINK); T.add(win);
      b.build(T, false);
    }
    // =============== parents' bedroom (x 940) ===============
    {
      const T = this.groups.parents, b = new Batch(), X = PRX;
      const wp = lam("bkWallP", () => ({ map: rep(wallpaper("bkWPP", "#8aa0a8", "#7e949c"), 3, 1.2) }));
      room(b, X, 0, 4, 3.5, 2.7, wp, ["s"]);
      b.add(boxGeo(V(X - 3.9, 0, -3.4), V(X - 1.7, 0.45, -0.9)), M.woodD); b.add(boxGeo(V(X - 3.85, 0.45, -3.35), V(X - 1.75, 0.58, -0.95)), M.white);
      b.add(boxGeo(V(X - 3.9, 0.58, -2.4), V(X - 1.7, 0.66, -0.9)), lam("bkQuiltP", () => ({ map: rep(checker("bkQuiltPT", "#8a6a4a", "#9a7a5a", 6), 1, 1) })));
      b.add(boxGeo(V(X - 3.6, 0.58, -3.3), V(X - 2.9, 0.75, -2.95)), M.pillow);
      b.add(boxGeo(V(X - 3.95, 0, -3.48), V(X - 1.65, 1.1, -3.4)), M.woodD);
      wardrobe(T, b, X + 2.6, 0, -3.45, 0);
      b.add(boxGeo(V(X - 0.6, 0.45, -0.2), V(X - 0.1, 0.5, 0.3)), M.wood); b.add(boxGeo(V(X - 0.62, 0.5, 0.25), V(X - 0.08, 1.0, 0.3)), M.wood);
      for (const [a, c] of [[-0.58, -0.18], [-0.16, -0.18], [-0.58, 0.24], [-0.16, 0.24]]) b.add(boxGeo(V(X + a, 0, c), V(X + a + 0.04, 0.45, c + 0.04)), M.iron);
      const win = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.2), basic(nightWin(), 1.0)); win.position.set(X - 0.4, 1.6, -3.48); win.layers.set(NOINK); T.add(win);
      b.build(T, false);
    }
    this.root.add(this.chars.root);
  }

  private caps = new WeakSet<Char3DRig>();
  private crownCap(rig: Char3DRig) {
    if (this.caps.has(rig)) return;
    this.caps.add(rig);
    const h = rig.spec.hair; if (!h || h.style === "bald") return;
    const d = rig.dims, m = new THREE.Mesh(new THREE.SphereGeometry(d.hw * 0.17, 14, 10), toonMat(h.color ?? "#1a1410"));
    m.position.set(0, d.hh * 0.9, -d.hd * 0.06); m.scale.set(1, 0.55, 1); m.layers.set(NOINK); rig.head.add(m);
  }
  private fly(i: number) {
    while (this.flies.length <= i) {
      const g = new THREE.Group(), body = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), this.flyMat.body); body.scale.set(0.012, 0.009, 0.02); g.add(body);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.008, 10, 8), this.flyMat.body); head.position.z = 0.02; g.add(head);
      for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.CircleGeometry(0.016, 12), this.flyMat.wing); w.name = "w" + s; w.position.set(s * 0.012, 0.008, -0.004); w.scale.set(0.6, 1, 1); g.add(w); }
      g.traverse((o) => o.layers.set(NOINK)); this.root.add(g); this.flies.push(g);
    }
    return this.flies[i];
  }
  private mirror(key: string, w: number, h: number, round: boolean) {
    let m = this.mirrors.get(key);
    if (!m) { m = new Mirror(w, h, round, () => this.mainCam, () => this.frameTag); this.mirrors.set(key, m); this.root.add(m.g); }
    return m;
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

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene, renderH: number) {
    const t = f / FPS, s = SHOTS[id - 1], L = LIGHTS[s.light], SK = SKIES[s.sky];
    const c = camAt(id, f);
    this.mainCam = cam; this.frameTag = f + id * 100000;
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    const indoor = s.loc !== "town";
    cam.fov = c.fov; cam.near = indoor ? 0.02 : 0.04; cam.far = 9000; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const dist0 = cam.position.distanceTo(V(...c.look));
    cam.layers.enable(NOINK);
    for (const k of Object.keys(this.groups) as Loc[]) this.groups[k].visible = k === s.loc;
    const sunDir = this.shotSun(id);
    const night = s.light === "night" || s.light === "dark" || s.light === "homeN";
    this.hemi.intensity = night ? 1.0 : indoor ? 0.95 : 1.1;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    const lookV = V(...c.look);
    const sc0 = indoor ? V(cam.position.x * 0.5 + c.look[0] * 0.5, cam.position.y * 0.5 + c.look[1] * 0.5, cam.position.z * 0.5 + c.look[2] * 0.5) : lookV.clone().setY(Math.min(lookV.y, 4));
    const Rr = indoor ? 10 : THREE.MathUtils.clamp(dist0 * 1.2 + 10, 14, 90);
    this.sun.position.copy(sc0).addScaledVector(sunDir, indoor ? 40 : 250); this.sun.target.position.copy(sc0);
    const shc = this.sun.shadow.camera;
    shc.left = -Rr; shc.right = Rr; shc.top = Rr; shc.bottom = -Rr; shc.near = indoor ? 1 : 20; shc.far = indoor ? 90 : 600; shc.updateProjectionMatrix();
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
    // night town windows lit (s.lit) or dark
    for (const lm of this.litMats) { const want = s.lit ? lm.lit : lm.day; if (lm.m.map !== want) lm.m.map = want; }
    const wr: [number, number, number] = s.lit ? [1.25, 0.95, 0.55] : s.sky === "night" ? [0.06, 0.07, 0.12] : [0.5, 0.48, 0.44]; this.winRooms.color.setRGB(wr[0], wr[1], wr[2]);
    // a warm practical light in night rooms (lamp / hallway) so faces stay readable
    this.lamp.intensity = 0;
    // ---- the cast ----
    this.chars.begin();
    for (const m of this.mirrors.values()) m.g.visible = false;
    for (const fl of this.flies) fl.visible = false;
    const glows: Glow[] = [], pts: Pt[] = [];
    let focus: THREE.Vector3 | null = null;
    let nFly = 0;
    const api: Api = {
      char: (key, spec, st) => { const rig = this.chars.get(key, spec); this.crownCap(rig); return rig.apply(st); },
      mirror: (m: MirrorCmd) => {
        const mm = this.mirror(m.key, m.w, m.h, !!m.round); mm.g.visible = true; mm.g.position.set(...m.pos); mm.face.rotation.set(...m.rot, "YXZ"); mm.face.scale.set(m.w, m.h, 1);
        mm.stand.visible = !!m.stand;
        if (m.stand) { const pole = mm.stand.getObjectByName("pole")!, base = mm.stand.getObjectByName("base")!; pole.position.y = -m.h * 0.4; pole.scale.y = Math.max(0.05, m.stand - m.h * 0.4); base.position.y = -m.stand + 0.025; }
      },
      fly: (pos, yaw, flap) => { const g = this.fly(nFly++); g.visible = true; g.position.set(...pos); g.rotation.set(0, yaw, 0); for (const s2 of [-1, 1]) { const w = g.getObjectByName("w" + s2)!; w.rotation.set(-Math.PI / 2 + (flap ? Math.sin(t * 160 + s2) * 0.9 : 0.2), 0, s2 * (flap ? 0.6 : 0.15)); } },
      focus: (p) => { focus = p.clone(); },
      lamp: (p, k) => { this.lamp.position.set(...p); this.lamp.intensity = k; },
      glows, pts, flags: {},
    };
    stage(id, t, api, cam.position);
    if (api.faceCam) { // face-relative close-up: always in front of the real head, whatever the pose
      const fc = api.faceCam, r = fc.rig; r.head.updateWorldMatrix(true, false);
      const h = fc.aim ?? r.headWorld(), fw = V(0, 0, 1).transformDirection(r.head.matrixWorld), hu = V(0, 1, 0).transformDirection(r.head.matrixWorld);
      const rt = fw.clone().cross(hu).normalize();
      cam.position.copy(h).addScaledVector(fw, fc.d).addScaledVector(hu, (fc.up ?? 0.12) * fc.d).addScaledVector(rt, (fc.side ?? 0) * fc.d);
      const wu = fc.worldUp ?? 0.5; cam.up.copy(hu).multiplyScalar(1 - wu).add(V(0, wu, 0)).normalize();
      cam.lookAt(h); if (fc.fov) { cam.fov = fc.fov; cam.updateProjectionMatrix(); } cam.updateMatrixWorld();
      if (!focus) focus = h.clone();
    }
    this.chars.end();
    // reflector budget: the 3 nearest visible mirrors reflect for real, the rest show the stand-in
    const vis = [...this.mirrors.values()].filter((m) => m.g.visible).sort((a, b) => a.g.position.distanceTo(cam.position) - b.g.position.distanceTo(cam.position));
    vis.forEach((m, i) => { m.refl.visible = i < 3; m.fake.visible = i >= 3; });
    // ---- per-place animated bits ----
    const fl = api.flags;
    this.wardDoor.rotation.y = Math.PI - (fl.ward ?? 0) * 1.7;
    this.wardDoor2.rotation.y = 0 - (fl.ward2 ?? 0) * 1.7;
    this.cupDoor.rotation.y = Math.PI / 2 + (fl.cup ?? 0) * 1.6;
    this.frontDoor.rotation.y = -(fl.front ?? 0) * 1.5;
    this.bedDoor.rotation.y = Math.PI / 2 - (fl.bedDoor ?? 0.9) * 1.4;
    const sec = Math.floor(t), [hH, hM, hS] = this.clockHands;
    hH.rotation.z = -((2 + (t + 600) / 3600) / 12) * Math.PI * 2; hM.rotation.z = -0.9 - t * 0.0017; hS.rotation.z = -(sec % 60) / 60 * Math.PI * 2;
    this.van.visible = fl.vanZ !== undefined;
    if (fl.vanZ !== undefined) { this.van.position.set(2.0, 0, fl.vanZ); this.van.rotation.y = Math.PI; }
    // the rising sun (town dawn shots): a disc far behind the hill + glow
    this.sunDisc.visible = fl.sun !== undefined;
    if (fl.sun !== undefined) {
      const p = V(HILL.x + 40, 582 * Math.tan((fl.sun * Math.PI) / 180), HILL.z - 520); this.sunDisc.position.copy(p); this.sunDisc.lookAt(cam.position); this.sunDisc.scale.setScalar(22);
      glows.push({ x: p.x, y: p.y, z: p.z + 10, w: 260, r: 1.6, g: 1.0, b: 0.5, a: 0.55 });
    }
    if (fl.beam !== undefined && fl.beam > 0) {
      const k = fl.beam; // a sunbeam sweeping onto the puddle
      for (let i = 0; i < 6; i++) { const u = i / 5; glows.push({ x: PUDDLE[0] - 6 * (1 - k) + (u - 0.5) * 0.6, y: PUDDLE[1] + 0.2 + u * 5, z: PUDDLE[2] - 3 * u, w: 1.6 + u * 1.5, r: 1.8, g: 1.4, b: 0.8, a: 0.35 * k }); }
      glows.push({ x: PUDDLE[0], y: PUDDLE[1] + 0.1, z: PUDDLE[2], w: 2.6 * k, r: 2.2, g: 1.8, b: 1.1, a: 0.6 * k });
    }
    this.add2.set(pts, cam, renderH);
    this.glows.set(glows);
    return focus ?? lookV.clone().sub(cam.position).normalize().multiplyScalar(Math.min(dist0, 7)).add(cam.position);
  }
}
