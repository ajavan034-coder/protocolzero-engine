// The MOON short's world: five places built once (each its own group, shown only in its shots):
//   street — a small town of boarded stone / brick / plaster houses on five parallel streets (hero house + Leo's house on
//            the middle one), lamp posts, picket fences, trees, hills; the giant moon face (a camera-facing disc)
//   house  — the hero's bedroom (boarded window with movable boards, scratched door, bed, lamp, chair, desk + notebook),
//            the living room (big boarded window, small side window onto green hills) and the upstairs hallway
//   bakery — Leo's mother's table in the bakery;  tower — the church bell;  lunar — the moon's surface
// update(id, f, camera) poses everything for shot `id` at frame f (pure function of id + f).
import * as THREE from "three";
import { staticFile } from "remotion";
import { Batch, boxGeo, V, lam, Kit, setSight, quad, tri, prop } from "./build";
import { ctex, rep, grassHD, planksHD, stoneHD, roofHD, cloudHD, CLOUD_GOLD } from "./paint";
import { LIGHTS, LOOK } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { CARD_K } from "./cardshade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage, WIDE } from "./cast";
import { Particles, Glows, stars } from "./fx3d";
import { Q } from "./quality";
import { FPS, SHOTS, camAt, Sky, Loc, W, HERO_X, LEO_X, LAMP, BED, WIN, DOOR, NIGHTSTAND, CHAIR, DESK, LIV, LWIN, SWIN, HALL, HDOOR, BAKERY, BTABLE, TOWER, LUNAR, moonAt, smooth, clamp01, SH, MoonFace } from "./story";

// ---------------- painted textures from public/moon (PIL, make_tex.py) ----------------
export const TEX: Record<string, THREE.Texture> = {};
const TEX_NAMES = ["moon_grin", "moon_angry", "moon_sad", "moon_eye", "scratches", "page_crayon", "page_note"];
let kitP: Promise<Kit> | null = null;
export const loadKit = () => {
  if (!kitP) {
    const ld = new THREE.TextureLoader();
    kitP = Promise.all(TEX_NAMES.map((n) => ld.loadAsync(staticFile(`moon/${n}.png`)).then((t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; TEX[n] = t; })))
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

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = []; private wides: Actor[] = []; private fxs: Fx[] = [];
  private sun: THREE.DirectionalLight; private hemi: THREE.HemisphereLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#000", 25, 420);
  private groups: Record<Loc, THREE.Group>;
  private add2: Particles; private dark2: Particles; private glows: Glows;
  private frustum = new THREE.Frustum(); private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();
  private sunCache = new Map<number, THREE.Vector3>();
  // movable / per-shot parts
  private moon!: THREE.Mesh; private moonMats!: Record<MoonFace, THREE.MeshBasicMaterial>;
  private heroBoards: THREE.Group[] = []; private heroGlass: THREE.MeshBasicMaterial[] = [];
  private leoBoards!: THREE.Group; private leoLawn!: THREE.Group; private leoOpen!: THREE.Mesh;
  private lampBulbs!: THREE.Group; private dayHills!: THREE.Group;
  private boards: THREE.Mesh[] = []; private winOut!: THREE.Mesh; private winMats!: { night: THREE.MeshBasicMaterial; silver: THREE.MeshBasicMaterial };
  private eye!: THREE.Mesh; private door!: THREE.Group; private page!: THREE.Mesh; private lampBulb!: THREE.Mesh;
  private swin!: THREE.Mesh; private swinMats!: { day: THREE.MeshBasicMaterial; night: THREE.MeshBasicMaterial };
  private hallLine!: THREE.Mesh; private bellG!: THREE.Group; private chair!: THREE.Group;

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
    this.groups = { street: G(), house: G(), bakery: G(), tower: G(), lunar: G() };
    setSight([]);
    const r = rng(29);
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
        { wall: "stone", col: "#b8ae9c", boarded: true, door: true, nWin: 3, floors: 2 },
        { wall: "brick", col: "#a8503a", boarded: true, door: true, nWin: 3, floors: 2 },
        { wall: "plaster", col: "#d8c49c", boarded: true, door: true, nWin: 3, floors: 2 },
        { wall: "plaster", col: "#c49a7a", boarded: true, door: true, nWin: 3, floors: 2 },
        { wall: "stone", col: "#a8a090", boarded: true, door: true, nWin: 3, floors: 2 },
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
            home(sx + s * 13, z + (r() - 0.5) * 1.5 * (leo ? 0 : 1), -s, leo ? 10 : w, 8, leo ? 6.2 : h, leo ? 1 : si, leo ? "leo" : null);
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
        const sideM = lam("moHeroSide", () => ({ map: facade("heroSide", d, h, { wall: "stone", col: "#b8ae9c", boarded: true, door: false, nWin: 2, floors: 2 }) }));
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
      // ---- Leo's brick house extras: real boards on its upstairs windows (shot 10) + boards on the lawn (10b) ----
      this.leoBoards = new THREE.Group(); T.add(this.leoBoards); this.leoLawn = new THREE.Group(); T.add(this.leoLawn);
      for (const cz of [-10 / 3, 0, 10 / 3]) for (let k = 0; k < 4; k++) {
        if (cz === 0) continue;
        const pl = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.27, 1.42), M.board); pl.position.set(LEO_X - 0.05, 2.9 + 0.95 + 0.17 + k * 0.32, cz); this.leoBoards.add(pl);
      }
      for (let k = 0; k < 4; k++) { const pl = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.05, 0.27), k % 2 ? M.board2 : M.board); pl.position.set(LEO_X - 2.2 - 0.5 * k, 0.03, 0.6 + 0.45 * k - 0.2 * (k % 2)); pl.rotation.y = 0.5 + k * 0.7; pl.rotation.z = 0.04; this.leoLawn.add(pl); pl.castShadow = true; }
      this.leoOpen = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.3), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.02, 0.02, 0.04), fog: false }));
      this.leoOpen.position.set(LEO_X - 0.02, 2.9 + 0.95 + 0.65, 0); this.leoOpen.rotation.y = -Math.PI / 2; this.leoOpen.layers.set(NOINK); T.add(this.leoOpen);
      // lamp-post bulbs (night), the lamp near the hero's yard is LAMP
      this.lampBulbs = new THREE.Group(); T.add(this.lampBulbs);
      const bm = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.0, 2.3, 1.3) });
      for (const sx of [-92, -46, 0, 46, 92]) for (const s of [-1, 1]) for (let z = -90; z <= 90; z += 18) {
        const m = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), bm); m.position.set(sx + s * 5.3, 3.98, z + 5.2 * (s < 0 ? 1 : -1)); m.layers.set(NOINK); this.lampBulbs.add(m);
      }
      this.dayHills = new THREE.Group(); T.add(this.dayHills);
      // the moon: one camera-facing disc, its face swapped per shot
      this.moonMats = {
        grin: new THREE.MeshBasicMaterial({ map: TEX.moon_grin, transparent: true, alphaTest: 0.02, fog: false, depthWrite: false }),
        angry: new THREE.MeshBasicMaterial({ map: TEX.moon_angry, transparent: true, alphaTest: 0.02, fog: false, depthWrite: false }),
        sad: new THREE.MeshBasicMaterial({ map: TEX.moon_sad, transparent: true, alphaTest: 0.02, fog: false, depthWrite: false }),
      };
      for (const m of Object.values(this.moonMats)) m.color.setScalar(1.25);
      this.moon = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.moonMats.grin); this.moon.layers.set(NOINK); this.moon.renderOrder = 0; this.moon.frustumCulled = false; R.add(this.moon);
    }
    // =============== the house interior ===============
    {
      const T = this.groups.house, b = new Batch(), X = 800;
      const wp = lam("moWallpaper", () => ({ map: rep(wallpaper("moWP", "#6a7898", "#5e6a8a"), 3, 1.2) }));
      const wp2 = lam("moWallpaper2", () => ({ map: rep(wallpaper("moWP2", "#8a7a66", "#7e6e5a"), 3, 1.2) }));
      const ceil = lam("moCeil", () => ({ color: "#4a4a5a" })), skirt = lam("moSkirt", () => ({ color: "#e8e0d0" }));
      // ---- bedroom x 797..803, z -3..3 ----
      b.add(new THREE.PlaneGeometry(6, 6).rotateX(-Math.PI / 2).translate(X, 0, 0), M.floor);
      const [wx0, wx1, wy0, wy1] = [WIN[0] - 0.55, WIN[0] + 0.55, WIN[1] - 0.55, WIN[1] + 0.55];
      b.add(boxGeo(V(X - 3, 0, -3.1), V(wx0, 2.7, -3.0)), wp); b.add(boxGeo(V(wx1, 0, -3.1), V(X + 3, 2.7, -3.0)), wp);
      b.add(boxGeo(V(wx0, 0, -3.1), V(wx1, wy0, -3.0)), wp); b.add(boxGeo(V(wx0, wy1, -3.1), V(wx1, 2.7, -3.0)), wp);
      b.add(boxGeo(V(X - 3.1, 0, -3.1), V(X - 3.0, 2.7, 3.1)), wp);
      b.add(boxGeo(V(X - 3, 0, 3.0), V(X + 3, 2.7, 3.1)), wp);
      const [, , dz] = DOOR;
      b.add(boxGeo(V(X + 3.0, 0, -3.1), V(X + 3.1, 2.7, dz - 0.47)), wp); b.add(boxGeo(V(X + 3.0, 0, dz + 0.47), V(X + 3.1, 2.7, 3.1)), wp);
      b.add(boxGeo(V(X + 3.0, 2.07, dz - 0.47), V(X + 3.1, 2.7, dz + 0.47)), wp);
      b.add(boxGeo(V(X - 3.1, 2.7, -3.1), V(X + 3.1, 2.8, 3.1)), ceil);
      for (const [a, c2] of [[[X - 3, -3.0], [X + 3, -2.96]], [[X - 3, 2.96], [X + 3, 3.0]], [[X - 3.0, -3], [X - 2.96, 3]]] as const) b.add(boxGeo(V(a[0], 0, a[1]), V(c2[0], 0.12, c2[1])), skirt);
      // window frame + sill
      for (const s of [-1, 1]) b.add(boxGeo(V(WIN[0] + s * 0.6 - 0.05, wy0 - 0.05, -3.0), V(WIN[0] + s * 0.6 + 0.05, wy1 + 0.05, -2.93)), M.white);
      b.add(boxGeo(V(wx0 - 0.1, wy1, -3.0), V(wx1 + 0.1, wy1 + 0.08, -2.93)), M.white);
      b.add(boxGeo(V(wx0 - 0.12, wy0 - 0.06, -3.0), V(wx1 + 0.12, wy0, -2.86)), M.white);
      b.add(boxGeo(V(WIN[0] - 0.02, wy0, -3.06), V(WIN[0] + 0.02, wy1, -3.03)), M.white);
      this.winMats = { night: basic(nightSkyWin(), 1.0), silver: basic(silverWin(), 3.0) };
      this.winOut = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.4), this.winMats.night); this.winOut.position.set(WIN[0], WIN[1], -3.6); this.winOut.layers.set(NOINK); T.add(this.winOut);
      const eyeM = new THREE.MeshBasicMaterial({ map: TEX.moon_eye, transparent: true, alphaTest: 0.05, fog: false }); eyeM.color.setScalar(1.6);
      this.eye = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.8), eyeM); this.eye.position.set(WIN[0] + 0.05, WIN[1] - 0.2, -3.4); this.eye.scale.x = -1; this.eye.layers.set(NOINK); T.add(this.eye);
      // three boards over the window (movable)
      for (let k = 0; k < 3; k++) {
        const pl = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.3, 0.045), k % 2 ? M.board2 : M.board);
        pl.castShadow = true; pl.receiveShadow = true; T.add(pl); this.boards.push(pl);
      }
      // door (pivot at its hinge edge z dz - 0.45), inner face with the scratches
      this.door = new THREE.Group(); this.door.position.set(X + 3.02, 0, dz + 0.45); T.add(this.door); // hinge on the far (+z) side
      const slab = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.04, 0.9), lam("moDoorM", () => ({ color: "#7a5236" }))); slab.position.set(0, 1.02, -0.45); slab.castShadow = true; slab.receiveShadow = true; this.door.add(slab);
      for (const [y, hgt] of [[1.45, 0.7], [0.5, 0.65]]) { const pnl = new THREE.Mesh(new THREE.BoxGeometry(0.012, hgt, 0.62), lam("moDoorP", () => ({ color: "#6a4630" }))); pnl.position.set(-0.03, y, -0.45); this.door.add(pnl); }
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 2.0), new THREE.MeshLambertMaterial({ map: TEX.scratches, transparent: true, alphaTest: 0.1 })); scr.position.set(-0.04, 1.0, -0.45); scr.rotation.y = -Math.PI / 2; scr.layers.set(NOINK); this.door.add(scr);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), lam("moKnob", () => ({ color: "#c8a050" }))); knob.position.set(-0.06, 1.0, -0.8); this.door.add(knob);
      for (const s of [-1, 1]) b.add(boxGeo(V(X + 2.94, 0, dz + s * 0.5 - 0.05), V(X + 3.0, 2.12, dz + s * 0.5 + 0.05)), M.white);
      b.add(boxGeo(V(X + 2.94, 2.07, dz - 0.55), V(X + 3.0, 2.15, dz + 0.55)), M.white);
      b.add(boxGeo(V(X + 3.1, 0, dz - 1.2), V(X + 4.6, 2.6, dz + 1.2)), lam("moDarkHall", () => ({ color: "#14121a", side: THREE.BackSide })));
      // bed (head against the back wall), quilt, pillow
      const bx = BED.x, bw = BED.w / 2;
      b.add(boxGeo(V(bx - bw - 0.04, 0, -3.0), V(bx + bw + 0.04, 0.4, -3.0 + BED.l)), M.woodD);
      b.add(boxGeo(V(bx - bw - 0.05, 0, -3.0), V(bx + bw + 0.05, 1.05, -2.94)), M.woodD); // headboard
      b.add(boxGeo(V(bx - bw - 0.05, 0, -1.03), V(bx + bw + 0.05, 0.62, -0.97)), M.woodD);  // footboard
      b.add(boxGeo(V(bx - bw, 0.4, -2.95), V(bx + bw, 0.55, -1.02)), M.white);             // mattress
      b.add(boxGeo(V(bx - bw - 0.03, 0.55, -2.35), V(bx + bw + 0.03, 0.66, -1.0)), lam("moQuilt", () => ({ map: rep(checker("moQuiltT", "#3a5a9a", "#5a7ac0", 6), 1, 1) })));
      b.add(boxGeo(V(bx - bw + 0.1, 0.55, -2.92), V(bx + bw - 0.1, 0.7, -2.6)), lam("moPillow", () => ({ color: "#f4f0e6" })));
      // nightstand + lamp
      const [nx, , nz] = NIGHTSTAND;
      b.add(boxGeo(V(nx - 0.24, 0, nz - 0.22), V(nx + 0.24, 0.55, nz + 0.22)), M.wood);
      b.add(new THREE.CylinderGeometry(0.08, 0.1, 0.04, 12).translate(nx, 0.57, nz), M.dark);
      b.add(new THREE.CylinderGeometry(0.015, 0.015, 0.3, 6).translate(nx, 0.72, nz), M.dark);
      b.add(new THREE.ConeGeometry(0.16, 0.18, 14, 1, true).translate(nx, 0.92, nz), lam("moShade", () => ({ color: "#e8b05a", side: THREE.DoubleSide })));
      this.lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.2, 1.2) })); this.lampBulb.position.set(nx, 0.86, nz); this.lampBulb.layers.set(NOINK); T.add(this.lampBulb);
      // father's armchair (faces +z; its own group, only in scene 16)
      { const cb = new Batch(), [cx, , cz] = CHAIR, chM = lam("moChair", () => ({ color: "#7a3a3a" }));
        cb.add(boxGeo(V(cx - 0.4, 0, cz - 0.38), V(cx + 0.4, 0.45, cz + 0.38)), chM);
        cb.add(boxGeo(V(cx - 0.4, 0.45, cz - 0.42), V(cx + 0.4, 1.1, cz - 0.28)), chM);
        for (const s2 of [-1, 1]) cb.add(boxGeo(V(cx + s2 * 0.4 - 0.08, 0.45, cz - 0.42), V(cx + s2 * 0.4 + 0.08, 0.68, cz + 0.38)), chM);
        this.chair = new THREE.Group(); T.add(this.chair); cb.build(this.chair); }
      // desk + notebook (page swapped per shot) + crayons
      const [ddx, , ddz] = DESK;
      b.add(boxGeo(V(ddx - 0.6, 0.72, ddz - 0.42), V(ddx + 0.6, 0.76, ddz + 0.42)), M.wood);
      for (const [a, c2] of [[-0.55, -0.37], [0.5, -0.37], [-0.55, 0.32], [0.5, 0.32]]) b.add(boxGeo(V(ddx + a, 0, ddz + c2), V(ddx + a + 0.05, 0.72, ddz + c2 + 0.05)), M.woodD);
      this.page = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.535), new THREE.MeshLambertMaterial({ map: TEX.page_crayon })); this.page.rotation.x = -Math.PI / 2; this.page.position.set(ddx, 0.765, ddz + 0.02); this.page.layers.set(NOINK); T.add(this.page);
      b.add(boxGeo(V(ddx - 0.23, 0.76, ddz - 0.25), V(ddx + 0.23, 0.763, ddz + 0.3)), lam("moCover", () => ({ color: "#2f5a8a" })));
      for (let k = 0; k < 4; k++) b.add(new THREE.CylinderGeometry(0.008, 0.008, 0.1, 6).rotateZ(Math.PI / 2).rotateY(0.3 * k).translate(ddx + 0.32, 0.772, ddz - 0.1 + 0.05 * k), lam("moCray" + k, () => ({ color: ["#e8c020", "#c83030", "#3050c8", "#30a040"][k] })));
      // rug, toy box, poster
      b.add(new THREE.CylinderGeometry(0.9, 0.9, 0.01, 30).translate(X + 0.6, 0.006, 0.3), lam("moRug", () => ({ color: "#8a4a5a" })));
      b.add(boxGeo(V(X - 2.9, 0, 1.6), V(X - 2.3, 0.45, 2.6)), lam("moToy", () => ({ color: "#3a8a6a" })));
      // ---- living room x 816..824, z -4..4 ----
      const LX = LIV;
      b.add(new THREE.PlaneGeometry(8, 8).rotateX(-Math.PI / 2).translate(LX, 0, 0), M.floor);
      const [lx0, lx1, ly0, ly1] = [LWIN[0] - 1.0, LWIN[0] + 1.0, LWIN[1] - 0.65, LWIN[1] + 0.65];
      b.add(boxGeo(V(LX - 4, 0, -4.1), V(lx0, 2.8, -4.0)), wp2); b.add(boxGeo(V(lx1, 0, -4.1), V(LX + 4, 2.8, -4.0)), wp2);
      b.add(boxGeo(V(lx0, 0, -4.1), V(lx1, ly0, -4.0)), wp2); b.add(boxGeo(V(lx0, ly1, -4.1), V(lx1, 2.8, -4.0)), wp2);
      const [, sy, sz] = SWIN;
      b.add(boxGeo(V(LX - 4.1, 0, -4.1), V(LX - 4.0, 2.8, sz - 0.45)), wp2); b.add(boxGeo(V(LX - 4.1, 0, sz + 0.45), V(LX - 4.0, 2.8, 4.1)), wp2);
      b.add(boxGeo(V(LX - 4.1, 0, sz - 0.45), V(LX - 4.0, sy - 0.5, sz + 0.45)), wp2); b.add(boxGeo(V(LX - 4.1, sy + 0.5, sz - 0.45), V(LX - 4.0, 2.8, sz + 0.45)), wp2);
      b.add(boxGeo(V(LX + 4.0, 0, -4.1), V(LX + 4.1, 2.8, 4.1)), wp2); b.add(boxGeo(V(LX - 4.1, 0, 4.0), V(LX + 4.1, 2.8, 4.1)), wp2);
      b.add(boxGeo(V(LX - 4.1, 2.8, -4.1), V(LX + 4.1, 2.9, 4.1)), ceil);
      for (const s of [-1, 1]) b.add(boxGeo(V(LWIN[0] + s * 1.05 - 0.06, ly0 - 0.06, -4.0), V(LWIN[0] + s * 1.05 + 0.06, ly1 + 0.06, -3.93)), M.white);
      b.add(boxGeo(V(lx0 - 0.15, ly0 - 0.07, -4.0), V(lx1 + 0.15, ly0, -3.84)), M.white);
      const lwo = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.6), basic(nightSkyWin(), 0.9)); lwo.position.set(LWIN[0], LWIN[1], -4.5); lwo.layers.set(NOINK); T.add(lwo);
      for (let k = 0; k < 4; k++) { const pl = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.3, 0.045), k % 2 ? M.board2 : M.board); pl.position.set(LWIN[0], ly0 + 0.2 + k * 0.33, -3.9); pl.rotation.z = (hh2(k + 40) - 0.5) * 0.08; pl.castShadow = true; T.add(pl); }
      // small side window (scene 8): frame + hills outside
      for (const s of [-1, 1]) b.add(boxGeo(V(LX - 4.0, sy - 0.55, sz + s * 0.48 - 0.05), V(LX - 3.93, sy + 0.55, sz + s * 0.48 + 0.05)), M.white);
      b.add(boxGeo(V(LX - 4.0, sy - 0.57, sz - 0.6), V(LX - 3.84, sy - 0.5, sz + 0.6)), M.white);
      b.add(boxGeo(V(LX - 4.0, sy - 0.5, sz - 0.02), V(LX - 3.97, sy + 0.5, sz + 0.02)), M.white); b.add(boxGeo(V(LX - 4.0, sy - 0.02, sz - 0.45), V(LX - 3.97, sy + 0.02, sz + 0.45)), M.white);
      this.swinMats = { day: basic(hillsWin(), 1.05), night: basic(nightSkyWin(), 0.8) };
      this.swin = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.6), this.swinMats.day); this.swin.position.set(LX - 4.4, sy, sz); this.swin.rotation.y = Math.PI / 2; this.swin.layers.set(NOINK); T.add(this.swin);
      b.add(boxGeo(V(LX - 4.0, 0.0, sz - 0.9), V(LX - 3.4, 0.5, sz + 0.9)), lam("moBench", () => ({ color: "#8a6a4a" })));
      // sofa, rug, standing lamp, frames
      const sofa = lam("moSofa", () => ({ color: "#4a6a5a" }));
      b.add(boxGeo(V(LX + 1.8, 0, -1.2), V(LX + 2.7, 0.45, 1.6)), sofa); b.add(boxGeo(V(LX + 2.5, 0.45, -1.2), V(LX + 2.75, 1.0, 1.6)), sofa);
      b.add(new THREE.CylinderGeometry(1.4, 1.4, 0.01, 32).translate(LX, 0.006, -0.5), lam("moRug2", () => ({ color: "#9a6a3a" })));
      b.add(new THREE.CylinderGeometry(0.03, 0.03, 1.6, 8).translate(LX - 2.6, 0.8, -3.4), M.dark);
      b.add(new THREE.ConeGeometry(0.25, 0.3, 14, 1, true).translate(LX - 2.6, 1.7, -3.4), lam("moShade", () => ({ color: "#e8b05a", side: THREE.DoubleSide })));
      const lb2 = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.2, 1.2) })); lb2.position.set(LX - 2.6, 1.62, -3.4); lb2.layers.set(NOINK); T.add(lb2);
      for (const [x, y, w2, h2] of [[LX + 2.2, 1.7, 0.5, 0.4], [LX - 1.8, 1.9, 0.4, 0.5]]) b.add(boxGeo(V(x - w2 / 2, y - h2 / 2, -3.99), V(x + w2 / 2, y + h2 / 2, -3.95)), lam("moFrame", () => ({ color: "#c8a060" })));
      // ---- hallway x 839.2..840.8, z -6.8..6; the corner at z -6.8..-5.2 opens toward +x ----
      const HX = HALL, hw2 = lam("moHallWall", () => ({ map: rep(wallpaper("moWP3", "#5a5262", "#504858"), 4, 1) })), wain = lam("moWain", () => ({ color: "#4a3a30" }));
      b.add(new THREE.PlaneGeometry(6, 16).rotateX(-Math.PI / 2).translate(HX + 1.5, 0, 0), lam("moHFloor", () => ({ map: rep(planksHD(), 1, 5) })));
      b.add(boxGeo(V(HX - 0.9, 0, -7.0), V(HX - 0.8, 2.6, 6.1)), hw2);
      b.add(boxGeo(V(HX + 0.8, 0, -5.2), V(HX + 0.9, 2.6, 6.1)), hw2);
      b.add(boxGeo(V(HX - 0.9, 0, -7.0), V(HX + 4.0, 2.6, -6.9)), hw2);
      b.add(boxGeo(V(HX + 0.8, 0, -5.25), V(HX + 4.0, 2.6, -5.2)), hw2);
      b.add(boxGeo(V(HX - 0.9, 0, 6.0), V(HX + 0.9, 2.6, 6.1)), hw2);
      b.add(boxGeo(V(HX - 0.9, 2.6, -7.0), V(HX + 4.0, 2.7, 6.1)), ceil);
      for (const s of [-1, 1]) b.add(boxGeo(V(HX + s * 0.8 - (s > 0 ? 0.03 : 0), 0, s > 0 ? -5.2 : -6.9), V(HX + s * 0.8 + (s < 0 ? 0.03 : 0), 0.9, 6.0)), wain);
      for (const s of [-1, 1]) for (const z of [-3.2, 1.2]) { // side doors (closed)
        b.add(boxGeo(V(HX + s * 0.8 - (s > 0 ? 0.04 : -0.0), 0, z - 0.45), V(HX + s * 0.8 + (s < 0 ? 0.04 : 0), 2.05, z + 0.45)), lam("moHDoor", () => ({ color: "#5a3a28" })));
        b.add(boxGeo(V(HX + s * 0.8 - (s > 0 ? 0.08 : -0.02), 0, z - 0.52), V(HX + s * 0.8 + (s < 0 ? 0.08 : -0.02), 2.12, z + 0.52)), M.white);
      }
      b.add(new THREE.PlaneGeometry(0.7, 11.5).rotateX(-Math.PI / 2).translate(HX, 0.006, 0), lam("moRunner", () => ({ map: rep(checker("moRunT", "#6a2a3a", "#7a3a46", 2), 1, 14) })));
      // the child's door at the end (z 6), a line of light under it
      b.add(boxGeo(V(HX - 0.45, 0.02, 5.95), V(HX + 0.45, 2.05, 6.0)), lam("moCDoor", () => ({ color: "#6a4630" })));
      for (const s of [-1, 1]) b.add(boxGeo(V(HX + s * 0.5 - 0.05, 0, 5.92), V(HX + s * 0.5 + 0.05, 2.12, 6.0)), M.white);
      b.add(boxGeo(V(HX - 0.55, 2.05, 5.92), V(HX + 0.55, 2.13, 6.0)), M.white);
      b.add(new THREE.SphereGeometry(0.035, 10, 8).translate(HX + 0.33, 1.0, 5.93), lam("moKnob", () => ({ color: "#c8a050" })));
      this.hallLine = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.022), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 2.5, 1.5), fog: false })); this.hallLine.position.set(HX, 0.012, 5.93); this.hallLine.rotation.y = Math.PI; this.hallLine.layers.set(NOINK); T.add(this.hallLine);
      // a small moonlit window at the corner end
      const cw = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.9), basic(nightSkyWin(), 1.3)); cw.position.set(HX + 0.1, 1.5, -6.88); cw.layers.set(NOINK); T.add(cw);
      b.add(boxGeo(V(HX - 0.3, 1.0, -6.9), V(HX + 0.5, 1.06, -6.8)), M.white);
      b.build(T);
    }
    // =============== bakery ===============
    {
      const T = this.groups.bakery, b = new Batch(), [X, , Z] = BAKERY;
      const wall = lam("moBakWall", () => ({ color: "#f2dcb8" }));
      b.add(new THREE.PlaneGeometry(10, 10).rotateX(-Math.PI / 2).translate(X, 0, Z), lam("moBakFloor", () => ({ map: rep(checker("moBakFl", "#e8dccb", "#b89a7a", 4), 5, 5) })));
      b.add(boxGeo(V(X - 4, 0, Z - 3.1), V(X + 4, 3, Z - 3.0)), wall);
      for (const s of [-1, 1]) b.add(boxGeo(V(X + s * 4 - 0.05, 0, Z - 3.1), V(X + s * 4 + 0.05, 3, Z + 4)), wall);
      b.add(boxGeo(V(X - 4, 3, Z - 3.1), V(X + 4, 3.1, Z + 4)), M.white);
      // counter + display + shelves of bread
      b.add(boxGeo(V(X - 2.6, 0, Z - 2.0), V(X + 2.6, 1.0, Z - 1.4)), lam("moCounter", () => ({ color: "#8a5a3a" })));
      b.add(boxGeo(V(X - 2.65, 1.0, Z - 2.05), V(X + 2.65, 1.06, Z - 1.35)), lam("moTop", () => ({ color: "#efe8dc" })));
      const loaf = lam("moLoaf", () => ({ color: "#d8964a" })), loaf2 = lam("moLoaf2", () => ({ color: "#b8763a" }));
      for (let y = 0; y < 3; y++) {
        b.add(boxGeo(V(X - 3.4, 1.2 + y * 0.55, Z - 2.98), V(X + 3.4, 1.24 + y * 0.55, Z - 2.6)), M.wood);
        for (let k = 0; k < 11; k++) b.add(new THREE.SphereGeometry(0.16, 12, 8).scale(1.4, 0.7, 0.9).translate(X - 3.0 + k * 0.6, 1.33 + y * 0.55, Z - 2.8), (k + y) % 2 ? loaf : loaf2);
      }
      for (let k = 0; k < 6; k++) b.add(new THREE.SphereGeometry(0.1, 12, 8).scale(1.2, 0.6, 1).translate(X - 1.8 + k * 0.7, 1.12, Z - 1.7), loaf);
      // window with daylight on the left wall
      const bw2 = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.6), basic(hillsWin(), 1.15)); bw2.position.set(X - 3.94, 1.6, Z + 1.0); bw2.rotation.y = Math.PI / 2; bw2.layers.set(NOINK); T.add(bw2);
      // the table (round), two cups, a plate of pastries, chairs
      const [tx, , tz] = BTABLE;
      b.add(new THREE.CylinderGeometry(0.55, 0.55, 0.04, 28).translate(tx, 0.75, tz), lam("moBTop", () => ({ color: "#f4eee2" })));
      b.add(new THREE.CylinderGeometry(0.05, 0.05, 0.75, 10).translate(tx, 0.37, tz), M.dark);
      for (const [px, pz] of [[-0.22, -0.15], [0.25, 0.2]]) { b.add(new THREE.CylinderGeometry(0.05, 0.04, 0.09, 12).translate(tx + px, 0.815, tz + pz), lam("moCupB", () => ({ color: "#e86a5a" }))); }
      b.add(new THREE.CylinderGeometry(0.16, 0.13, 0.02, 20).translate(tx + 0.05, 0.78, tz - 0.05), M.white);
      for (let k = 0; k < 3; k++) b.add(new THREE.SphereGeometry(0.05, 10, 8).scale(1.3, 0.6, 1).translate(tx + 0.0 + k * 0.06, 0.81, tz - 0.05 + (k % 2) * 0.04), loaf);
      for (const s of [-1, 1]) { b.add(boxGeo(V(tx - 0.22, 0.45, tz + s * 0.85 - 0.22), V(tx + 0.22, 0.5, tz + s * 0.85 + 0.22)), M.wood); }
      // pendant lamps
      for (const x of [-1.6, 0.4, 2.2]) {
        b.add(new THREE.CylinderGeometry(0.01, 0.01, 0.8, 6).translate(X + x, 2.6, Z + 0.2), M.dark);
        b.add(new THREE.ConeGeometry(0.22, 0.2, 14, 1, true).translate(X + x, 2.15, Z + 0.2), lam("moPendB", () => ({ color: "#2f6a5a", side: THREE.DoubleSide })));
        const pb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.3, 1.3) })); pb.position.set(X + x, 2.08, Z + 0.2); pb.layers.set(NOINK); T.add(pb);
      }
      b.build(T);
    }
    // =============== the church bell tower (top platform at y 0) ===============
    {
      const T = this.groups.tower, b = new Batch(), [X, , Z] = TOWER;
      const beam = lam("moBeam", () => ({ color: "#6a4630" })), beamL = lam("moBeamL", () => ({ color: "#8a5e3e" }));
      b.add(boxGeo(V(X - 2.2, -0.2, Z - 2.2), V(X + 2.2, 0, Z + 2.2)), M.floor);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.add(boxGeo(V(X + sx * 1.9 - 0.14, 0, Z + sz * 1.9 - 0.14), V(X + sx * 1.9 + 0.14, 7.4, Z + sz * 1.9 + 0.14)), beam);
      for (const y of [6.6, 7.3]) { b.add(boxGeo(V(X - 2.05, y, Z - 0.12), V(X + 2.05, y + 0.22, Z + 0.12)), beamL); b.add(boxGeo(V(X - 0.12, y - 0.25, Z - 2.05), V(X + 0.12, y - 0.03, Z + 2.05)), beam); }
      for (const s of [-1, 1]) { b.add(boxGeo(V(X - 2.05, 7.4, Z + s * 1.9 - 0.12), V(X + 2.05, 7.6, Z + s * 1.9 + 0.12)), beam); b.add(boxGeo(V(X + s * 1.9 - 0.12, 7.4, Z - 2.05), V(X + s * 1.9 + 0.12, 7.6, Z + 2.05)), beam); }
      for (const s of [-1, 1]) for (const k of [0, 1]) { // diagonal braces
        const g2 = new THREE.BoxGeometry(0.12, 2.4, 0.12); g2.rotateZ(s * 0.75); g2.translate(X + s * 1.2, 6.0, Z + (k ? 1.9 : -1.9)); b.add(g2, beam);
      }
      // railing
      for (const s of [-1, 1]) { b.add(boxGeo(V(X - 2.1, 1.0, Z + s * 2.0 - 0.05), V(X + 2.1, 1.08, Z + s * 2.0 + 0.05)), beamL); b.add(boxGeo(V(X + s * 2.0 - 0.05, 1.0, Z - 2.1), V(X + s * 2.0 + 0.05, 1.08, Z + 2.1)), beamL); }
      // pyramid roof
      const rm = lam("moTowerRoof", () => ({ map: roofHD("#4a4a58", true), side: THREE.DoubleSide }));
      const top = V(X, 10.2, Z), cs = [V(X - 2.5, 7.6, Z - 2.5), V(X + 2.5, 7.6, Z - 2.5), V(X + 2.5, 7.6, Z + 2.5), V(X - 2.5, 7.6, Z + 2.5)];
      for (let i = 0; i < 4; i++) b.add(tri(cs[i], cs[(i + 1) % 4], top), rm);
      b.build(T);
      // the bell (lathe), hung from the lower beam, swings per frame
      this.bellG = new THREE.Group(); this.bellG.position.set(X, 6.6, Z); T.add(this.bellG);
      const prof: THREE.Vector2[] = [];
      for (let i = 0; i <= 20; i++) { const u = i / 20; const y = -u * 1.4; const rr = 0.18 + 0.32 * Math.pow(u, 1.6) + (u > 0.85 ? (u - 0.85) * 1.6 : 0); prof.push(new THREE.Vector2(rr, y)); }
      const bell = new THREE.Mesh(new THREE.LatheGeometry(prof, 32), lam("moBell", () => ({ color: "#b8863a", side: THREE.DoubleSide }))); bell.castShadow = true; this.bellG.add(bell);
      const clap = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 8), M.dark); clap.position.y = -1.3; this.bellG.add(clap);
      const yoke = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.18, 0.18), M.woodD); yoke.position.y = 0.05; this.bellG.add(yoke);
      // evening clouds around the tower
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2 + 0.3, d = 70 + 40 * hh2(i + 3), m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.5), new THREE.MeshBasicMaterial({ map: cloudHD(i % 5, CLOUD_GOLD), transparent: true, depthWrite: false, fog: false }));
        m.position.set(X + Math.cos(a) * d, 30 + 50 * hh2(i + 9), Z + Math.sin(a) * d); m.scale.set(70, 35, 1); m.lookAt(X, 2, Z); m.layers.set(NOINK); (m.material as THREE.MeshBasicMaterial).color.setScalar(0.85); T.add(m);
      }
      const ov = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.5), new THREE.MeshBasicMaterial({ map: cloudHD(2, CLOUD_GOLD), transparent: true, depthWrite: false, fog: false }));
      ov.position.set(X + 6, 60, Z + 4); ov.scale.set(110, 55, 1); ov.rotation.x = Math.PI / 2; ov.layers.set(NOINK); T.add(ov);
    }
    // =============== the moon's surface ===============
    {
      const T = this.groups.lunar, b = new Batch(), [X, , Z] = LUNAR;
      const reg = ctex("moRegolith", 1024, 1024, (g, r) => {
        g.fillStyle = "#b8b6b0"; g.fillRect(0, 0, 1024, 1024);
        for (let i = 0; i < 3000; i++) { const v = 150 + r() * 60; g.fillStyle = `rgba(${v},${v},${v - 4},0.35)`; g.fillRect(r() * 1024, r() * 1024, 3, 3); }
        for (let i = 0; i < 40; i++) { const x = r() * 1024, y = r() * 1024, s = 10 + r() * 60; g.fillStyle = "rgba(120,118,114,0.6)"; g.beginPath(); g.ellipse(x, y, s, s * 0.8, 0, 0, 7); g.fill(); g.strokeStyle = "rgba(230,228,222,0.7)"; g.lineWidth = 3; g.beginPath(); g.ellipse(x, y, s, s * 0.8, 0, 3.4, 6.0); g.stroke(); }
      });
      b.add(new THREE.PlaneGeometry(400, 400, 1, 1).rotateX(-Math.PI / 2).translate(X, 0, Z), lam("moReg", () => ({ map: rep(reg, 40, 40) })));
      const rock = lam("moRock", () => ({ color: "#9a9892" }));
      for (let i = 0; i < 40; i++) { const a = hh2(i) * Math.PI * 2, d = 6 + 60 * hh2(i + 1), s = 0.3 + 3 * hh2(i + 2) ** 2; b.add(new THREE.SphereGeometry(s, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.4, 0.5, 1).translate(X + Math.cos(a) * d, -0.05, Z + Math.sin(a) * d - 10), rock); }
      for (let i = 0; i < 6; i++) { const x = X + (i - 3) * 14, z = Z - 30 - 10 * hh2(i + 5), s = 6 + 5 * hh2(i + 7); b.add(new THREE.TorusGeometry(s, 0.9, 6, 24).rotateX(Math.PI / 2).scale(1, 0.5, 1).translate(x, 0, z), rock); }
      b.build(T);
    }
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
  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private wide(i: number) { while (this.wides.length <= i) this.wides.push(new Actor(this.root, WIDE)); return this.wides[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  /** per-shot state of the movable parts */
  private pose(id: number, t: number, cam: THREE.PerspectiveCamera) {
    const s = SHOTS[id - 1], sc = s.scene;
    // the moon disc
    const mp = moonAt(id, t);
    this.moon.visible = !!mp && s.loc === "street";
    if (mp) { this.moon.material = this.moonMats[mp.face]; this.moon.position.set(...mp.pos); this.moon.scale.setScalar(mp.r); this.moon.quaternion.copy(cam.quaternion); }
    if (s.loc === "street") {
      const night = s.light === "night";
      this.lampBulbs.visible = night;
      // hero windows: boarded everywhere except scene 32 (only the upstairs-left one, the sister's, stays boarded)
      this.heroBoards.forEach((g, i) => { g.visible = sc !== 32 || i === 2; });
      this.heroGlass.forEach((m, i) => { if (sc === 32) m.color.setRGB(...(i === 2 ? [1.6, 1.1, 0.55] as [number, number, number] : [0.02, 0.025, 0.05] as [number, number, number])); else m.color.setRGB(night ? 0.03 : 0.08, night ? 0.035 : 0.09, night ? 0.06 : 0.12); });
      this.leoBoards.visible = !(sc === 10 && id !== SH(10)); this.leoLawn.visible = sc === 10 && id !== SH(10); this.leoOpen.visible = sc === 10 && id !== SH(10);
    }
    if (s.loc === "house") {
      // window boards: nailed (3 boards); scene 23-24 top board pried (a crack); 27 boards fly off; scene 8: n/a
      const [wx, wy] = [WIN[0], WIN[1]];
      const pry = sc === 23 ? smooth((t - (W.pull23 + 0.3)) / 0.8) : sc >= 24 && sc <= 26 ? 1 : 0;
      this.boards.forEach((pl, k) => {
        const y = wy + 0.36 - k * 0.36;
        pl.position.set(wx, y, -2.94); pl.rotation.set(0, 0, (hh2(k + 11) - 0.5) * 0.06); pl.visible = sc !== 19 || t > W.nail19 - 0.2 - (2 - k) * 0;
        if (k === 2 && pry > 0) { pl.position.y = y - 0.08 * pry; pl.rotation.z = -0.07 * pry; pl.position.z = -2.94 + 0.03 * pry; }
        if (sc === 19) { // mum nails them on one by one (top first)
          const on = [W.nail19, W.nail19b, W.nail19c][k]; pl.visible = t > on - 0.5; const u = smooth((t - (on - 0.5)) / 0.4); pl.position.z = -2.94 + 0.25 * (1 - u);
        }
        if (sc === 27) { const t0 = W.board27 + k * 0.12, u = clamp01((t - t0) / 1.2); if (t > t0) { pl.position.set(wx + (k - 1) * 0.9 * u, y + 1.4 * u - 1.2 * u * u, -2.94 + 2.8 * u); pl.rotation.set(2.5 * u * (k % 2 ? 1 : -1), 1.4 * u, 1.8 * u * (k - 1)); } }
        if (sc === 27 && t > W.board27 + 1.6) pl.visible = false;
      });
      const bright = sc === 27 ? smooth((t - W.hit27) / 0.6) : 0;
      this.winOut.material = sc >= 23 && sc <= 27 ? this.winMats.silver : this.winMats.night;
      this.winMats.silver.color.setScalar(sc === 27 ? 1.8 + 1.6 * bright : 1.5);
      this.eye.visible = sc === 24;
      // door: closed; scene 25 creaks open, 26 + 27 open
      const op = sc === 25 ? smooth((t - (W.creak25 - 0.2)) / 1.6) * 1.45 : sc === 26 || sc === 27 ? 1.45 : 0;
      this.door.rotation.y = op;
      (this.page.material as THREE.MeshLambertMaterial).map = sc === 14 ? TEX.page_note : TEX.page_crayon;
      this.lampBulb.visible = s.light === "homeN";
      this.swin.material = sc === 8 ? this.swinMats.day : this.swinMats.night;
      this.chair.visible = sc === 16;
    }
    if (s.loc === "tower") { const sw = 0.32 * Math.sin((t - W.bell18) * 3.2) * smooth((t - W.bell18 + 1.6) / 0.6); this.bellG.rotation.z = sw; }
  }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene, renderH: number) {
    const t = f / FPS, s = SHOTS[id - 1], L = LIGHTS[s.light], SK = SKIES[s.sky];
    const c = camAt(id, f, Q().shake);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    const indoor = s.loc === "house" || s.loc === "bakery";
    cam.fov = c.fov; cam.near = indoor ? 0.02 : 0.06; cam.far = 9000; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);
    for (const k of Object.keys(this.groups) as Loc[]) this.groups[k].visible = k === s.loc;
    const sunDir = this.shotSun(id);
    this.hemi.intensity = 0.3;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    const Rr = indoor ? 8 : THREE.MathUtils.clamp(dist * 1.2 + 10, 14, s.scene === 28 ? 160 : 120);
    const sc0 = indoor ? V(cam.position.x * 0.5 + c.look[0] * 0.5, 1.0, cam.position.z * 0.5 + c.look[2] * 0.5) : focus;
    this.sun.position.copy(sc0).addScaledVector(sunDir, indoor ? 40 : 300); this.sun.target.position.copy(sc0);
    const shc = this.sun.shadow.camera;
    shc.left = -Rr; shc.right = Rr; shc.top = Rr; shc.bottom = -Rr; shc.near = indoor ? 1 : 20; shc.far = indoor ? 90 : 700; shc.updateProjectionMatrix();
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
    this.pose(id, t, cam);
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0), up = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 1);
    const st = stage(id, t, { pos: cam.position, right, up, fov: c.fov, sun: sunDir, renderH });
    if (s.sky === "night" || s.sky === "space") stars(st.pts, cam.position.x, cam.position.z, Math.round((s.sky === "space" ? 900 : 380) * Math.max(0.5, Q().particles)), t, 21);
    this.add2.set(st.pts, cam, renderH); this.dark2.set(st.dark, cam, renderH);
    this.glows.set(st.glows);
    // cards
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    let ai = 0, wi = 0;
    const used: Actor[] = [];
    for (const p of st.places) {
      const sc2 = p.scale ?? 1;
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y + 1.1 * sc2, p.z), 1.8 * sc2 + 1.5))) continue;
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
      ef.soft.fog = !p.add;
      fused.push(ef);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (const a of used) a.bind();
    for (const ef of fused) ef.bind();
    void LAMP; void BAKERY; void BTABLE; void HDOOR; void HERO_X; void this.dayHills;
    return focus;
  }
}
const hh2 = (i: number) => { const v = Math.sin(i * 127.1 + 17.3) * 43758.5453; return v - Math.floor(v); };
