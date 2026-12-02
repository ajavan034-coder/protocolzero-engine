// The HEADPHONE short's world: seven places built once (each its own group, shown only in its shots):
//   street   — a quiet residential street (road along z, x -4..4, sidewalks to x +-6.2, houses behind low hedges at
//              x +-9.5) that ends at the school yard (z -42..-12, the school building's front at z -42, fence + gate at
//              z -12). Crosswalk at z CROSS_Z. The truck (scene 18) drives down the road toward -z.
//   class    — the classroom (x 860)
//   boyroom  — the boy's bedroom (x 800): bed along the x 797 wall, the mirror on the z -3 wall (a mirrored room
//              box behind it holds his reflection), a window on the x 803 wall
//   girlroom — the girl's room at night (x 830): desk + lamp + whale books, night window
//   bus      — a school-bus interior (x 900), windows with the world scrolling past
//   yard     — the flashback back yard (x -300): grass, fence, the back of the house, a doghouse, the little dog
//   cemetery — a quiet cemetery (x 300): rows of stones, cypresses, the stone with the carved whale (x 300, z 0)
// Characters are TRUE 3D chars3d rigs (Char3DPool). update(id, f, camera) poses everything for shot `id` (pure in id + f).
import * as THREE from "three";
import { Batch, boxGeo, V, lam, Kit, quad, tri, prop } from "./build";
import { ctex, rep, grassHD, planksHD, stoneHD, roofHD, cobbleHD } from "./paint";
import { LIGHTS, LOOK } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import { Particles, Glows, type Pt, type Glow } from "./fx3d";
import { Q } from "./quality";
import { Char3DPool, toonMat, hullMats, type Char3DRig } from "../../chars3d";
import { addHull } from "../../chars3d/mat";
import { stage, type Api, type PropCmd } from "./cast";
import { FPS, SHOTS, camAt, type Sky, type Loc, SCH, CROSS_Z, BOY_X, GIRL_X, BUS_X, YARD_X, CEM_X, MIRROR_Z, type V3 } from "./story";

let kitP: Promise<Kit> | null = null;
export const loadKit = () => { if (!kitP) kitP = Promise.resolve({} as Kit); return kitP; };

const SKIES: Record<Sky, { c: string[]; e: number[] }> = {
  day: { c: ["#d2e2f0", "#b4cfee", "#86b4e6", "#609ada", "#4384d2"], e: [0, 5, 14, 30, 70] },
  morning: { c: ["#f6dcc0", "#d8dcea", "#a8c4e8", "#7aa8de", "#5a90d4"], e: [0, 4, 12, 28, 66] },
  grey: { c: ["#d8dce2", "#c8d0da", "#b4c0d0", "#a0b0c6", "#8a9cb8"], e: [0, 6, 16, 32, 70] },
  night: { c: ["#24345a", "#1a2848", "#121e3a", "#0c142c", "#070b1c"], e: [0, 5, 14, 30, 70] },
  none: { c: ["#000000", "#000000", "#000000", "#000000", "#000000"], e: [0, 5, 14, 30, 70] },
};
const rng = (seed: number) => { let s = seed % 2147483647 || 1; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; };
const hh2 = (i: number) => { const v = Math.sin(i * 127.1 + 17.3) * 43758.5453; return v - Math.floor(v); };
const basic = (map: THREE.Texture, k = 1, transparent = false) => { const m = new THREE.MeshBasicMaterial({ map, fog: false, transparent, alphaTest: transparent ? 0.02 : 0 }); m.color.setScalar(k); return m; };
const wallpaper = (key: string, a: string, b: string) => ctex(key, 256, 256, (g) => { g.fillStyle = a; g.fillRect(0, 0, 256, 256); g.fillStyle = b; for (let x = 0; x < 256; x += 64) g.fillRect(x, 0, 22, 256); g.fillStyle = "rgba(255,255,255,0.10)"; for (let y = 16; y < 256; y += 64) for (let x = 43; x < 256; x += 64) { g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); } });
const checker = (key: string, a: string, b: string, n: number) => ctex(key, 256, 256, (g) => { const s = 256 / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = (i + j) % 2 ? a : b; g.fillRect(i * s, j * s, s, s); } });
const asphalt = () => ctex("hpAsphalt", 512, 1024, (g, r) => {
  g.fillStyle = "#6e6a68"; g.fillRect(0, 0, 512, 1024);
  for (let i = 0; i < 2600; i++) { const v = 84 + r() * 40; g.fillStyle = `rgba(${v},${v - 3},${v - 6},0.35)`; g.fillRect(r() * 512, r() * 1024, 2, 2); }
  g.fillStyle = "rgba(245,240,225,0.85)"; for (let y = 0; y < 1024; y += 128) g.fillRect(250, y, 12, 64); // centre dashes
});
const concrete = () => ctex("hpConcrete", 512, 512, (g, r) => { g.fillStyle = "#c8c2b6"; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 1800; i++) { const v = 180 + r() * 40; g.fillStyle = `rgba(${v},${v - 4},${v - 10},0.3)`; g.fillRect(r() * 512, r() * 512, 3, 3); } g.strokeStyle = "rgba(90,80,70,0.35)"; g.lineWidth = 2; for (let k = 0; k <= 512; k += 128) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, 512); g.moveTo(0, k); g.lineTo(512, k); g.stroke(); } });
const sky2 = (key: string, top: string, bot: string, ground?: string) => ctex(key, 256, 256, (g) => { const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, top); gr.addColorStop(1, bot); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); if (ground) { g.fillStyle = ground; for (let x = 0; x < 256; x += 36) g.fillRect(x, 170 - (x % 72 ? 14 : 40), 30, 120); } });
const nightWin = () => ctex("hpNightWin", 256, 256, (g, r) => { const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "#0a1230"); gr.addColorStop(1, "#22305e"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(255,255,230,${0.3 + 0.6 * r()})`; g.fillRect(r() * 256, r() * 150, 2, 2); } g.fillStyle = "#fff4c8"; g.beginPath(); g.arc(190, 60, 16, 0, 7); g.fill(); g.fillStyle = "#141c3a"; for (let x = 0; x < 256; x += 40) g.fillRect(x, 200 - (x % 80 ? 10 : 34), 34, 80); g.fillStyle = "#ffd27a"; for (let x = 6; x < 256; x += 40) g.fillRect(x + 8, 214, 6, 8); });
const blackboard = () => ctex("hpBoard", 512, 256, (g, r) => { g.fillStyle = "#24402e"; g.fillRect(0, 0, 512, 256); for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(255,255,255,${0.02 + 0.03 * r()})`; g.beginPath(); g.ellipse(r() * 512, r() * 256, 40 + r() * 60, 8 + r() * 10, r(), 0, 7); g.fill(); } g.strokeStyle = "rgba(240,240,230,0.7)"; g.lineWidth = 3; g.beginPath(); g.moveTo(60, 80); g.bezierCurveTo(120, 40, 160, 120, 220, 70); g.stroke(); g.beginPath(); g.arc(360, 120, 40, 0, 7); g.stroke(); g.beginPath(); g.moveTo(300, 190); g.lineTo(440, 190); g.stroke(); });
/** a cartoon whale (side view) drawn into a canvas context at (x, y), width w, ink colour */
const whale = (g: CanvasRenderingContext2D, x: number, y: number, w: number, fill: string | null, ink: string, lw: number) => {
  const s = w / 200;
  g.save(); g.translate(x, y); g.scale(s, s); g.lineWidth = lw / s; g.strokeStyle = ink; g.lineJoin = "round"; g.lineCap = "round";
  g.beginPath(); g.moveTo(-90, 0); g.bezierCurveTo(-90, -55, 40, -60, 70, -10); g.bezierCurveTo(80, 5, 95, -5, 105, -30); g.bezierCurveTo(110, -10, 112, 10, 100, 18);
  g.bezierCurveTo(90, 22, 80, 18, 70, 15); g.bezierCurveTo(40, 40, -60, 45, -90, 0); g.closePath();
  if (fill) { g.fillStyle = fill; g.fill(); }
  g.stroke();
  g.beginPath(); g.arc(-55, -8, 5, 0, 7); if (fill) { g.fillStyle = ink; g.fill(); } else g.stroke();
  g.beginPath(); g.moveTo(-88, 8); g.bezierCurveTo(-60, 20, -30, 20, 0, 12); g.stroke();
  g.beginPath(); g.moveTo(-30, -50); g.bezierCurveTo(-35, -70, -45, -78, -55, -80); g.moveTo(-30, -50); g.bezierCurveTo(-25, -70, -15, -78, -5, -80); g.stroke();
  g.restore();
};
const bookTex = (i: number) => ctex("hpBook" + i, 256, 360, (g) => {
  const cols = ["#2a5a8a", "#1e7a8a", "#3a4a8a", "#2a6a6a", "#5a3a7a"], c = cols[i % cols.length];
  g.fillStyle = c; g.fillRect(0, 0, 256, 360); g.fillStyle = "rgba(255,255,255,0.12)"; g.fillRect(0, 250, 256, 110);
  g.fillStyle = "rgba(255,255,255,0.5)"; for (let k = 0; k < 6; k++) g.fillRect(30, 290 + k * 10, 196 - k * 20, 4);
  whale(g, 128, 150, 180, "#a8d4f0", "#0e1a2a", 6);
  g.strokeStyle = "rgba(255,255,255,0.6)"; g.lineWidth = 3; for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(70 + k * 50, 230, 10, Math.PI, 0); g.stroke(); }
});
const graveTex = () => ctex("hpGrave", 512, 640, (g, r) => {
  g.fillStyle = "#b8b4ac"; g.fillRect(0, 0, 512, 640);
  for (let i = 0; i < 900; i++) { const v = 150 + r() * 60; g.fillStyle = `rgba(${v},${v},${v - 6},0.25)`; g.fillRect(r() * 512, r() * 640, 3, 3); }
  g.strokeStyle = "rgba(80,76,70,0.5)"; g.lineWidth = 6; g.strokeRect(46, 46, 420, 548);
  whale(g, 256, 260, 300, "rgba(90,86,80,0.25)", "rgba(60,56,52,0.95)", 9);
  g.fillStyle = "rgba(70,66,60,0.6)"; for (let k = 0; k < 3; k++) g.fillRect(156 + k * 6, 430 + k * 34, 200 - k * 12, 10);
});
const stoneTex = (i: number) => ctex("hpStone" + i, 256, 320, (g, r) => { g.fillStyle = ["#aaa69e", "#9e9a94", "#b4aea4"][i % 3]; g.fillRect(0, 0, 256, 320); for (let k = 0; k < 500; k++) { const v = 140 + r() * 60; g.fillStyle = `rgba(${v},${v},${v - 6},0.25)`; g.fillRect(r() * 256, r() * 320, 3, 3); } g.fillStyle = "rgba(70,66,60,0.45)"; for (let k = 0; k < 3; k++) g.fillRect(70, 120 + k * 36, 116 - k * 18, 8); });
const busOut = () => ctex("hpBusOut", 1024, 256, (g, r) => { const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "#bcd6ee"); gr.addColorStop(0.55, "#e8eef0"); gr.addColorStop(0.56, "#8ab070"); gr.addColorStop(1, "#6a9058"); g.fillStyle = gr; g.fillRect(0, 0, 1024, 256);
  for (let x = 0; x < 1024; x += 60 + Math.floor(r() * 50)) { g.fillStyle = ["#5a9a4a", "#4a8a40", "#6aa850"][Math.floor(r() * 3)]; g.beginPath(); g.arc(x, 120, 26 + r() * 20, 0, 7); g.fill(); g.fillStyle = "#6a4a30"; g.fillRect(x - 3, 130, 6, 30); }
  for (let x = 30; x < 1024; x += 220) { g.fillStyle = ["#e8d0a8", "#d8a878", "#e0c4a0"][Math.floor(r() * 3)]; g.fillRect(x, 96, 80, 50); g.fillStyle = "#a85a40"; g.beginPath(); g.moveTo(x - 6, 96); g.lineTo(x + 40, 70); g.lineTo(x + 86, 96); g.fill(); } });
/** a residential facade: wall colour, windows with shutters, a door in the middle of the ground floor */
type FacO = { col: string; floors: number; nWin: number; door: boolean; brick?: boolean };
const facTex = (key: string, wm: number, hm: number, o: FacO) => {
  const PX = 48, Wd = Math.round(wm * PX), Ht = Math.round(hm * PX), m = (v: number) => v * PX;
  return ctex("hpFac" + key, Wd, Ht, (g, r) => {
    g.fillStyle = o.col; g.fillRect(0, 0, Wd, Ht);
    if (o.brick) { const bw = m(0.3), bh = m(0.1); for (let y = 0, row = 0; y < Ht; y += bh, row++) for (let x = -(row % 2) * bw / 2; x < Wd; x += bw) { g.fillStyle = `rgba(80,30,20,${0.1 + 0.15 * r()})`; g.fillRect(x + 1, y + 1, bw - 2, bh - 2); } }
    else for (let i = 0; i < 40; i++) { g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.07)" : "rgba(80,60,40,0.08)"; g.beginPath(); g.arc(r() * Wd, r() * Ht, m(0.3 + r()), 0, 7); g.fill(); }
    g.fillStyle = "rgba(40,30,25,0.25)"; g.fillRect(0, Ht - m(0.45), Wd, m(0.45));
    for (let fl = 1; fl < o.floors; fl++) { g.fillStyle = "rgba(255,250,235,0.5)"; g.fillRect(0, Ht - m(fl * 3.0 + 0.05), Wd, m(0.14)); }
    g.fillStyle = "rgba(40,30,25,0.5)"; g.fillRect(0, 0, Wd, m(0.2));
    for (let fl = 0; fl < o.floors; fl++) for (let i = 0; i < o.nWin; i++) {
      const cx = ((i + 0.5) / o.nWin) * Wd, yb = Ht - m(fl * 3.0 + 0.9);
      if (fl === 0 && o.door && i === Math.floor(o.nWin / 2)) {
        const dw = m(1.1), dh = m(2.1); g.fillStyle = "#f2e8d4"; g.fillRect(cx - dw / 2 - 5, Ht - dh - 5, dw + 10, dh + 5);
        g.fillStyle = ["#6a3a2a", "#2a4a6a", "#3a5a3a"][(key.length + i) % 3]; g.fillRect(cx - dw / 2, Ht - dh, dw, dh);
        g.fillStyle = "#e8c860"; g.beginPath(); g.arc(cx + dw * 0.32, Ht - dh * 0.48, 4, 0, 7); g.fill(); continue;
      }
      const ww = m(0.95), wh = m(1.35), x0 = cx - ww / 2, y0 = yb - wh;
      g.fillStyle = "#f2e8d4"; g.fillRect(x0 - 5, y0 - 5, ww + 10, wh + 10);
      g.fillStyle = "#2c3442"; g.fillRect(x0, y0, ww, wh);
      g.fillStyle = "rgba(190,210,235,0.3)"; g.fillRect(x0 + 4, y0 + 4, ww * 0.35, wh - 8);
      g.fillStyle = "rgba(240,230,210,0.8)"; g.fillRect(x0 + 3, y0 + 3, ww - 6, wh * 0.22); // curtain
      g.strokeStyle = "#f2e8d4"; g.lineWidth = 3; g.beginPath(); g.moveTo(cx, y0); g.lineTo(cx, y0 + wh); g.stroke();
      const sc = ["#3a6a5a", "#7a3a2a", "#3a4a7a", "#8a6a2a"][(i + fl) % 4];
      g.fillStyle = sc; g.fillRect(x0 - m(0.34), y0 - 2, m(0.3), wh + 4); g.fillRect(x0 + ww + m(0.04), y0 - 2, m(0.3), wh + 4);
      g.fillStyle = "#e8dcc4"; g.fillRect(x0 - 10, yb, ww + 20, m(0.1));
      if (r() > 0.5) { g.fillStyle = "#c84a4a"; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(x0 + 8 + k * (ww - 16) / 4, yb - 4, 5, 0, 7); g.fill(); } }
    }
  });
};
const schoolFac = (wm: number, hm: number) => {
  const PX = 40, Wd = Math.round(wm * PX), Ht = Math.round(hm * PX), m = (v: number) => v * PX;
  return ctex("hpSchoolFac", Wd, Ht, (g, r) => {
    g.fillStyle = "#e4c89a"; g.fillRect(0, 0, Wd, Ht);
    for (let i = 0; i < 60; i++) { g.fillStyle = "rgba(255,255,255,0.06)"; g.beginPath(); g.arc(r() * Wd, r() * Ht, m(0.5 + r()), 0, 7); g.fill(); }
    g.fillStyle = "#b86a4a"; g.fillRect(0, Ht - m(1.0), Wd, m(1.0));
    for (let fl = 1; fl < 3; fl++) { g.fillStyle = "#f4ead8"; g.fillRect(0, Ht - m(fl * 3.4 + 0.1), Wd, m(0.22)); }
    for (let fl = 0; fl < 3; fl++) for (let i = 0; i < 14; i++) {
      const cx = ((i + 0.5) / 14) * Wd; if (fl === 0 && (i === 6 || i === 7)) continue;
      const ww = m(1.6), wh = m(1.8), x0 = cx - ww / 2, y0 = Ht - m(fl * 3.4 + 1.2) - wh;
      g.fillStyle = "#f4ead8"; g.fillRect(x0 - 6, y0 - 6, ww + 12, wh + 12); g.fillStyle = "#3a4a5e"; g.fillRect(x0, y0, ww, wh);
      g.fillStyle = "rgba(200,220,240,0.35)"; g.fillRect(x0 + 5, y0 + 5, ww * 0.3, wh - 10);
      g.strokeStyle = "#f4ead8"; g.lineWidth = 4; g.beginPath(); g.moveTo(cx, y0); g.lineTo(cx, y0 + wh); g.moveTo(x0, y0 + wh * 0.4); g.lineTo(x0 + ww, y0 + wh * 0.4); g.stroke();
    }
  });
};
const WALLC = ["#e8d6b4", "#d8b48a", "#cfa886", "#ecdcc0", "#d4bc9c", "#c8a494", "#dcc8a4", "#b8c4b0"];
const ROOFS = ["#9a5a40", "#7a4a3a", "#8a6248", "#6a5a58", "#a8684a"];

export class World {
  root = new THREE.Group();
  private sun: THREE.DirectionalLight; private hemi: THREE.HemisphereLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#000", 25, 420);
  private groups: Record<Loc, THREE.Group>;
  private add2: Particles; private glows: Glows;
  private sunCache = new Map<number, THREE.Vector3>();
  private chars = new Char3DPool(undefined, NOINK);
  private props: { mesh: THREE.Object3D; kind: string }[] = [];
  private truck!: THREE.Group; private truckLights: THREE.MeshBasicMaterial;
  private busTex!: THREE.Texture; private lampMat!: THREE.MeshBasicMaterial; private boyWin!: THREE.MeshBasicMaterial;
  private dog!: THREE.Group;
  private phones = new WeakSet<Char3DRig>();
  private phoneMats = { band: toonMat("#2a2a32"), cup: toonMat("#b8483a"), pad: toonMat("#3a3036"), tape: toonMat("#ece4d0"), wire: toonMat("#1e1e22") };
  private phoneHull = hullMats(1, 0.25);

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
    this.add2 = new Particles(R, Math.round(1500 * Math.max(1, Q().particles)), true);
    this.glows = new Glows(R);
    const G = (): THREE.Group => { const g = new THREE.Group(); R.add(g); return g; };
    this.groups = { street: G(), class: G(), boyroom: G(), girlroom: G(), bus: G(), yard: G(), cemetery: G() };
    const r = rng(31);
    const M = {
      grass: lam("hpGrass", () => ({ map: rep(grassHD(), 60, 60), color: "#a8b878" })),
      grassS: lam("hpGrassS", () => ({ map: rep(grassHD(), 10, 10), color: "#a8bc7c" })),
      road: lam("hpRoad", () => ({ map: rep(asphalt(), 1, 26) })),
      walk: lam("hpWalk", () => ({ map: rep(cobbleHD(), 1, 30), color: "#d8ccb8" })),
      yard: lam("hpYardC", () => ({ map: rep(concrete(), 12, 8) })),
      white: lam("hpWhite", () => ({ color: "#f2ede2" })),
      wood: lam("hpWood", () => ({ color: "#a8724a" })),
      woodD: lam("hpWoodD", () => ({ color: "#6e4630" })),
      dark: lam("hpDark", () => ({ color: "#2a2c34" })),
      iron: lam("hpIron", () => ({ color: "#3a3e46" })),
      floor: lam("hpFloor", () => ({ map: rep(planksHD(), 2, 2) })),
      stone: lam("hpStoneM", () => ({ map: rep(stoneHD("hpStoneHD"), 2, 2) })),
      hedge: lam("hpHedge", () => ({ color: "#4e8a3e" })),
      fence: lam("hpFence", () => ({ color: "#e8e0cc" })),
    };
    const facMats = new Map<string, THREE.MeshLambertMaterial>();
    const facMat = (si: number, w: number, h: number, floors: number, door: boolean) => {
      const key = `${si}_${w}_${h}_${floors}_${door ? 1 : 0}`; let m = facMats.get(key);
      if (!m) { const o: FacO = { col: WALLC[si % WALLC.length], floors, nWin: Math.max(2, Math.round(w / 2.4)), door, brick: si % 4 === 2 }; m = lam("hpF" + key, () => ({ map: facTex(key, w, h, o) })); facMats.set(key, m); }
      return m;
    };
    /** a house: front centre (fx, fz) on the ground, front faces `yaw` (0 = +z); w wide, d deep, h wall height */
    const house = (b: Batch, fx: number, fz: number, yaw: number, w: number, d: number, h: number, si: number, door = true) => {
      const m4 = new THREE.Matrix4().makeRotationY(yaw).setPosition(fx, 0, fz);
      const floors = Math.max(1, Math.round(h / 3.0));
      const fm = facMat(si, w, h, floors, door), sm = facMat(si, d, h, floors, false), hw = w / 2;
      b.add(quad(V(-hw, 0, 0), V(hw, 0, 0), V(hw, h, 0), V(-hw, h, 0)), fm, m4);
      b.add(quad(V(hw, 0, -d), V(-hw, 0, -d), V(-hw, h, -d), V(hw, h, -d)), sm, m4);
      b.add(quad(V(-hw, 0, -d), V(-hw, 0, 0), V(-hw, h, 0), V(-hw, h, -d)), sm, m4);
      b.add(quad(V(hw, 0, 0), V(hw, 0, -d), V(hw, h, -d), V(hw, h, 0)), sm, m4);
      const cm = lam("hpCornice" + (si % 3), () => ({ color: ["#f0e4cc", "#e0ccb0", "#d8c0a0"][si % 3] }));
      b.add(boxGeo(V(-hw - 0.1, h - 0.3, -0.2), V(hw + 0.1, h, 0.2)), cm, m4);
      const rh = d * 0.4, rm = lam("hpRoof" + (si % 5), () => ({ map: roofHD(ROOFS[si % 5]), side: THREE.DoubleSide }));
      const o = 0.4, zm = -d / 2;
      b.add(quad(V(-hw - o, h, o), V(hw + o, h, o), V(hw + o, h + rh, zm), V(-hw - o, h + rh, zm), 3, 2), rm, m4);
      b.add(quad(V(hw + o, h, -d - o), V(-hw - o, h, -d - o), V(-hw - o, h + rh, zm), V(hw + o, h + rh, zm), 3, 2), rm, m4);
      const gm = lam("hpGable" + (si % WALLC.length), () => ({ color: WALLC[si % WALLC.length] }));
      b.add(tri(V(-hw, h, -d), V(-hw, h, 0), V(-hw, h + rh, zm)), gm, m4); b.add(tri(V(hw, h, 0), V(hw, h, -d), V(hw, h + rh, zm)), gm, m4);
      if (si % 2) b.add(boxGeo(V(hw * 0.4, h + rh * 0.3, zm - 0.9), V(hw * 0.4 + 0.6, h + rh + 0.7, zm - 0.3)), lam("hpChim", () => ({ color: "#8a5a4a" })), m4);
      if (door) b.add(boxGeo(V(-0.9, 0, 0), V(0.9, 0.16, 0.6)), M.stone, m4);
    };
    const room = (b: Batch, X: number, hw: number, hd: number, H: number, wm: THREE.Material, win: [number, number, number, number] | null, noBack = false) => {
      b.add(new THREE.PlaneGeometry(hw * 2, hd * 2).rotateX(-Math.PI / 2).translate(X, 0, 0), M.floor);
      if (win) {
        const [x0, x1, y0, y1] = win;
        b.add(boxGeo(V(X - hw, 0, -hd - 0.1), V(x0, H, -hd)), wm); b.add(boxGeo(V(x1, 0, -hd - 0.1), V(X + hw, H, -hd)), wm);
        b.add(boxGeo(V(x0, 0, -hd - 0.1), V(x1, y0, -hd)), wm); b.add(boxGeo(V(x0, y1, -hd - 0.1), V(x1, H, -hd)), wm);
        for (const s of [x0, x1]) b.add(boxGeo(V(s - 0.06, y0 - 0.06, -hd), V(s + 0.06, y1 + 0.06, -hd + 0.07)), M.white);
        b.add(boxGeo(V(x0 - 0.15, y0 - 0.07, -hd), V(x1 + 0.15, y0, -hd + 0.16)), M.white); b.add(boxGeo(V(x0 - 0.1, y1, -hd), V(x1 + 0.1, y1 + 0.07, -hd + 0.07)), M.white);
        b.add(boxGeo(V((x0 + x1) / 2 - 0.02, y0, -hd - 0.02), V((x0 + x1) / 2 + 0.02, y1, -hd + 0.02)), M.white);
      } else if (!noBack) b.add(boxGeo(V(X - hw, 0, -hd - 0.1), V(X + hw, H, -hd)), wm);
      b.add(boxGeo(V(X - hw - 0.1, 0, -hd - 0.1), V(X - hw, H, hd + 0.1)), wm); b.add(boxGeo(V(X + hw, 0, -hd - 0.1), V(X + hw + 0.1, H, hd + 0.1)), wm);
      b.add(boxGeo(V(X - hw, 0, hd), V(X + hw, H, hd + 0.1)), wm);
      b.add(boxGeo(V(X - hw - 0.1, H, -hd - 0.1), V(X + hw + 0.1, H + 0.1, hd + 0.1)), lam("hpCeil", () => ({ color: "#d8d0c0" })));
      b.add(boxGeo(V(X - hw, 0, -hd), V(X + hw, 0.1, -hd + 0.02)), M.woodD);
    };

    // =============== street + school yard ===============
    {
      const T = this.groups.street, b = new Batch();
      b.add(new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2), M.grass);
      b.add(new THREE.PlaneGeometry(8, 214).rotateX(-Math.PI / 2).translate(0, 0.015, 94), M.road);
      for (const s of [-1, 1]) b.add(boxGeo(V(s > 0 ? 4 : -6.2, 0, -12), V(s > 0 ? 6.2 : -4, 0.14, 200)), M.walk);
      for (const s of [-1, 1]) b.add(boxGeo(V(s > 0 ? 3.92 : -4.08, 0, -12), V(s > 0 ? 4.08 : -3.92, 0.16, 200)), lam("hpCurb", () => ({ color: "#e4ded2" })));
      // crosswalk
      for (let k = -3; k <= 3; k++) b.add(boxGeo(V(k * 1.1 - 0.35, 0.016, CROSS_Z - 1.6), V(k * 1.1 + 0.35, 0.03, CROSS_Z + 1.6)), lam("hpZebra", () => ({ color: "#f4f0e6" })));
      // houses behind hedges, both sides
      for (const s of [-1, 1]) {
        let z = -6, k = 0;
        while (z < 196) {
          const w = 8 + Math.floor(hh2(s * 50 + k) * 3), h = 6 + Math.floor(hh2(s * 70 + k) * 2) * 3, cz = z + w / 2;
          if (Math.abs(cz - CROSS_Z) > 1) house(b, s * 10.5, cz, s < 0 ? Math.PI / 2 : -Math.PI / 2, w, 10, h, 3 + k * 2 + (s > 0 ? 1 : 0));
          // front garden: hedge with a gap at the path, path stones
          b.add(boxGeo(V(s * 6.45 - 0.3, 0, z + 0.3), V(s * 6.45 + 0.3, 0.85, cz - 0.8)), M.hedge); b.add(boxGeo(V(s * 6.45 - 0.3, 0, cz + 0.8), V(s * 6.45 + 0.3, 0.85, z + w - 0.3)), M.hedge);
          b.add(boxGeo(V(Math.min(s * 6.75, s * 10.5), 0, cz - 0.6), V(Math.max(s * 6.75, s * 10.5), 0.05, cz + 0.6)), M.stone);
          z += w + 0.6; k++;
        }
      }
      // front-garden trees (between hedge and house, so the west sidewalk stays clear) + lamp posts on the east curb
      for (let z = 2, k = 0; z < 190; z += 13, k++) {
        prop(b, {} as Kit, "tree_oak", -7.7, 0, z + 4 + (k % 2) * 5, 5.2 + hh2(k) * 1.4, k);
        prop(b, {} as Kit, "tree_oak", 7.7, 0, z + 10.5 - (k % 2) * 4, 4.8 + hh2(k + 9) * 1.4, k + 3);
        if (k % 2 === 0) { b.add(new THREE.CylinderGeometry(0.07, 0.1, 4.0, 8).translate(4.35, 2.1, z + 7), M.iron); b.add(boxGeo(V(3.75, 3.95, z + 6.95), V(4.4, 4.05, z + 7.05)), M.iron); }
      }
      // the school yard + building
      b.add(new THREE.PlaneGeometry(56, 32).rotateX(-Math.PI / 2).translate(0, 0.02, -27), M.yard);
      {
        const W = 44, H = 10.5, Z = -42, wmat = lam("hpSchoolF", () => ({ map: schoolFac(W, H) })), side = lam("hpSchoolS", () => ({ color: "#dcc092" }));
        b.add(quad(V(-W / 2, 0, Z), V(W / 2, 0, Z), V(W / 2, H, Z), V(-W / 2, H, Z)), wmat);
        b.add(boxGeo(V(-W / 2, 0, Z - 14), V(-W / 2 + 0.1, H, Z)), side); b.add(boxGeo(V(W / 2 - 0.1, 0, Z - 14), V(W / 2, H, Z)), side);
        b.add(boxGeo(V(-W / 2 - 0.3, H, Z - 14.3), V(W / 2 + 0.3, H + 0.7, Z + 0.4)), lam("hpSchoolTop", () => ({ color: "#b86a4a" })));
        // entrance porch + doors
        b.add(boxGeo(V(-4, 0, Z), V(4, 0.25, Z + 3.2)), M.stone);
        b.add(boxGeo(V(-4, 3.6, Z), V(4, 4.0, Z + 3.2)), lam("hpPorch", () => ({ color: "#f0e4cc" })));
        for (const x of [-3.7, 3.7]) b.add(new THREE.CylinderGeometry(0.18, 0.2, 3.6, 12).translate(x, 1.8, Z + 2.9), lam("hpPorch", () => ({ color: "#f0e4cc" })));
        b.add(boxGeo(V(-2.4, 0.25, Z - 0.05), V(2.4, 3.1, Z + 0.03)), lam("hpDoorS", () => ({ color: "#3a5a7a" })));
        b.add(boxGeo(V(-0.04, 0.25, Z), V(0.04, 3.1, Z + 0.06)), M.white);
        // a round clock over the porch (no text)
        b.add(new THREE.CylinderGeometry(0.8, 0.8, 0.12, 28).rotateX(Math.PI / 2).translate(0, 6.4, Z + 0.06), M.white);
        b.add(boxGeo(V(-0.04, 6.4, Z + 0.12), V(0.04, 6.95, Z + 0.16)), M.dark); b.add(boxGeo(V(0, 6.36, Z + 0.12), V(0.42, 6.44, Z + 0.16)), M.dark);
        // a gable on top
        b.add(tri(V(-9, H + 0.7, Z + 0.4), V(9, H + 0.7, Z + 0.4), V(0, H + 4, Z + 0.4)), lam("hpSchoolS", () => ({ color: "#dcc092" })));
      }
      // yard fence (z -12) with the gate gap, sides; benches; a tree or two in the yard
      const fenceRun = (x0: number, z0: number, x1: number, z1: number) => {
        const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 2.2));
        for (let i = 0; i <= n; i++) { const u = i / n, x = x0 + (x1 - x0) * u, z = z0 + (z1 - z0) * u; b.add(boxGeo(V(x - 0.07, 0, z - 0.07), V(x + 0.07, 1.25, z + 0.07)), M.fence); }
        const ax = Math.abs(x1 - x0) > Math.abs(z1 - z0);
        for (const y of [0.45, 1.05]) b.add(ax ? boxGeo(V(Math.min(x0, x1), y, z0 - 0.04), V(Math.max(x0, x1), y + 0.09, z0 + 0.04)) : boxGeo(V(x0 - 0.04, y, Math.min(z0, z1)), V(x0 + 0.04, y + 0.09, Math.max(z0, z1))), M.fence);
      };
      fenceRun(-28, -12, -6.4, -12); fenceRun(6.4, -12, 28, -12); fenceRun(-28, -42, -28, -12); fenceRun(28, -42, 28, -12);
      for (const x of [-6.4, 6.4]) b.add(boxGeo(V(x - 0.3, 0, -12.3), V(x + 0.3, 2.0, -11.7)), M.stone);
      for (const [x, z] of [[-18, -20], [18, -22]] as const) prop(b, {} as Kit, "tree_oak", x, 0, z, 6.5, x);
      for (const [x, z] of [[-12, -30], [12, -30]] as const) { b.add(boxGeo(V(x - 1.0, 0.4, z - 0.25), V(x + 1.0, 0.48, z + 0.25)), M.wood); for (const s of [-0.8, 0.8]) b.add(boxGeo(V(x + s - 0.05, 0, z - 0.2), V(x + s + 0.05, 0.4, z + 0.2)), M.iron); }
      // background: more roofs + hills
      for (let gx = -150; gx <= 150; gx += 16) for (let gz = -170; gz <= 230; gz += 16) {
        if (Math.abs(gx) < 26 && gz > -60 && gz < 205) continue;
        if (Math.hypot(gx, gz - 30) > 190) continue;
        const si = Math.floor(r() * 7), h = 6 + Math.floor(r() * 2) * 3;
        house(b, gx + (r() - 0.5) * 3, gz + (r() - 0.5) * 3, [0, Math.PI / 2, Math.PI, -Math.PI / 2][Math.floor(r() * 4)], 8 + r() * 3, 9, h, si, false);
        if (r() > 0.55) prop(b, {} as Kit, "tree_oak", gx + 7, 0, gz + 7, 5 + r() * 2, gx + gz);
      }
      const hills = lam("hpHills", () => ({ color: "#8aa06a" }));
      for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2, d = 330 + 40 * r(), h = 40 + 60 * r(); b.add(new THREE.ConeGeometry(80 + 40 * r(), h, 7).translate(Math.cos(a) * d, h / 2 - 4, Math.sin(a) * d + 30), hills); }
      b.build(T, false);
      // the truck (scene 18): faces -z, front at local z 0
      const tg = this.truck = new THREE.Group(), tb = new Batch();
      const cab = lam("hpTruckCab", () => ({ color: "#d8d4c8" })), box = lam("hpTruckBox", () => ({ color: "#8a96a4" }));
      tb.add(boxGeo(V(-1.25, 0.7, 0), V(1.25, 3.0, 2.4)), cab); tb.add(boxGeo(V(-1.3, 0.9, 2.5), V(1.3, 3.9, 9.5)), box);
      tb.add(boxGeo(V(-1.1, 1.9, -0.02), V(1.1, 2.8, 0.02)), lam("hpTruckGlass", () => ({ color: "#2a3444" })));
      tb.add(boxGeo(V(-1.2, 0.55, -0.12), V(1.2, 0.95, 0.1)), M.iron);
      for (const [x, z] of [[-1.15, 1.4], [1.15, 1.4], [-1.15, 7.4], [1.15, 7.4]] as const) tb.add(new THREE.CylinderGeometry(0.55, 0.55, 0.4, 18).rotateZ(Math.PI / 2).translate(x, 0.55, z), M.dark);
      tb.build(tg, true);
      this.truckLights = new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 5.6, 4.6) });
      for (const x of [-0.85, 0.85]) { const l = new THREE.Mesh(new THREE.CircleGeometry(0.22, 20), this.truckLights); l.position.set(x, 1.15, -0.13); l.rotation.y = Math.PI; l.layers.set(NOINK); tg.add(l); }
      tg.visible = false; T.add(tg);
    }
    // =============== classroom (x 860) ===============
    {
      const T = this.groups.class, b = new Batch(), X = SCH[0];
      const wpS = lam("hpWallS", () => ({ color: "#dcd8bc" })), H = 3.2;
      b.add(new THREE.PlaneGeometry(10, 9).rotateX(-Math.PI / 2).translate(X, 0, 0.5), M.floor);
      b.add(boxGeo(V(X - 5, 0, -4.1), V(X + 5, H, -4.0)), wpS); b.add(boxGeo(V(X - 5, 0, 5.0), V(X + 5, H, 5.1)), wpS);
      b.add(boxGeo(V(X - 5.1, 0, -4.1), V(X - 5, H, 5.1)), wpS);
      const wx = X + 5;
      for (const [z0, z1] of [[-4.1, -3.2], [-1.8, -0.8], [0.6, 1.6], [3.0, 5.1]] as const) b.add(boxGeo(V(wx, 0, z0), V(wx + 0.1, H, z1)), wpS);
      for (const [z0, z1] of [[-3.2, -1.8], [-0.8, 0.6], [1.6, 3.0]] as const) { b.add(boxGeo(V(wx, 0, z0), V(wx + 0.1, 1.0, z1)), wpS); b.add(boxGeo(V(wx, 2.6, z0), V(wx + 0.1, H, z1)), wpS); }
      const sw = new THREE.Mesh(new THREE.PlaneGeometry(9, 3), basic(sky2("hpSchWin", "#9cc4ee", "#e4eef6", "#7aa860"), 1.15)); sw.position.set(wx + 0.6, 1.8, 0); sw.rotation.y = -Math.PI / 2; sw.layers.set(NOINK); T.add(sw);
      b.add(boxGeo(V(X - 5.1, H, -4.1), V(X + 5.1, H + 0.1, 5.1)), lam("hpCeilS", () => ({ color: "#ece8dc" })));
      b.add(boxGeo(V(X - 5, 0, -4.0), V(X + 5, 0.9, -3.97)), lam("hpDado", () => ({ color: "#8aa08a" })));
      b.add(boxGeo(V(X - 2.3, 1.0, -4.0), V(X + 2.3, 2.5, -3.94)), lam("hpBoardF", () => ({ color: "#7a5a3a" })));
      const bb = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 1.36), lam("hpBoardM", () => ({ map: blackboard() }))); bb.position.set(X, 1.75, -3.93); bb.receiveShadow = true; T.add(bb);
      b.add(boxGeo(V(X + 1.6, 0.72, -3.2), V(X + 3.0, 0.78, -2.5)), M.wood); b.add(boxGeo(V(X + 1.65, 0, -3.15), V(X + 2.95, 0.72, -3.05)), M.woodD);
      for (let rr = 0; rr < 3; rr++) for (let c = 0; c < 3; c++) {
        const dx = X - 2.4 + c * 2.4, dz = -0.9 + rr * 1.6;
        b.add(boxGeo(V(dx - 0.5, 0.62, dz - 0.3), V(dx + 0.5, 0.67, dz + 0.1)), M.wood);
        for (const [a, cc] of [[-0.46, -0.26], [0.42, -0.26], [-0.46, 0.06], [0.42, 0.06]]) b.add(boxGeo(V(dx + a, 0, dz + cc), V(dx + a + 0.04, 0.62, dz + cc + 0.04)), M.iron);
      }
      // cork board with paper notes on the back wall, a whale poster (her), a world map
      b.add(boxGeo(V(X - 4.0, 1.2, 4.96), V(X - 1.6, 2.4, 5.0)), lam("hpCork", () => ({ color: "#b8885a" })));
      for (let k = 0; k < 6; k++) b.add(boxGeo(V(X - 3.8 + k * 0.38, 1.4 + (k % 2) * 0.45, 4.94), V(X - 3.5 + k * 0.38, 1.78 + (k % 2) * 0.45, 4.96)), lam("hpNote" + (k % 3), () => ({ color: ["#f4f0d0", "#d8ecf4", "#f4d8d8"][k % 3] })));
      b.add(boxGeo(V(X - 4.96, 1.4, 0.0), V(X - 5.0, 2.2, 1.4)), lam("hpMap", () => ({ color: "#5a8aa8" })));
      b.build(T, false);
    }
    // =============== the boy's bedroom (x 800) + the mirror ===============
    {
      const T = this.groups.boyroom, b = new Batch(), X = BOY_X;
      const wp = lam("hpWallB", () => ({ map: rep(wallpaper("hpWPB", "#9aaab8", "#8e9eac"), 3, 1.2) }));
      room(b, X, 3, 3, 2.7, wp, null, true);
      // back wall z -3 with the mirror opening (x 800.65..801.35, y 0.55..1.95)
      const mx0 = X + 0.6, mx1 = X + 1.4, my0 = 0.5, my1 = 2.0, Z = MIRROR_Z;
      b.add(boxGeo(V(X - 3, 0, Z - 0.1), V(mx0, 2.7, Z)), wp); b.add(boxGeo(V(mx1, 0, Z - 0.1), V(X + 3, 2.7, Z)), wp);
      b.add(boxGeo(V(mx0, 0, Z - 0.1), V(mx1, my0, Z)), wp); b.add(boxGeo(V(mx0, my1, Z - 0.1), V(mx1, 2.7, Z)), wp);
      const frame = lam("hpMirrorF", () => ({ color: "#c89a5a" }));
      b.add(boxGeo(V(mx0 - 0.08, my0 - 0.08, Z), V(mx1 + 0.08, my0, Z + 0.05)), frame); b.add(boxGeo(V(mx0 - 0.08, my1, Z), V(mx1 + 0.08, my1 + 0.08, Z + 0.05)), frame);
      b.add(boxGeo(V(mx0 - 0.08, my0, Z), V(mx0, my1, Z + 0.05)), frame); b.add(boxGeo(V(mx1, my0, Z), V(mx1 + 0.08, my1, Z + 0.05)), frame);
      // the mirrored room behind the glass (z -3 .. -9): the reflection of the room's front half
      b.add(new THREE.PlaneGeometry(6, 6).rotateX(-Math.PI / 2).translate(X, 0, Z - 3), M.floor);
      b.add(boxGeo(V(X - 3.1, 0, Z - 6.1), V(X + 3.1, 2.7, Z - 6)), wp);
      b.add(boxGeo(V(X - 3.1, 0, Z - 6), V(X - 3, 2.7, Z)), wp); b.add(boxGeo(V(X + 3, 0, Z - 6), V(X + 3.1, 2.7, Z)), wp);
      b.add(boxGeo(V(X - 3.1, 2.7, Z - 6.1), V(X + 3.1, 2.8, Z)), lam("hpCeil", () => ({ color: "#d8d0c0" })));
      b.add(boxGeo(V(X + 1.9, 0, Z - 6), V(X + 2.9, 2.0, Z - 5.4)), M.woodD); // reflected door/wardrobe
      // bed along the x 797 wall (head at z -2.9), nightstand, desk + chair, posters, rug
      const bx = X - 2.35, bz = -1.6;
      b.add(boxGeo(V(bx - 0.55, 0, bz - 1.25), V(bx + 0.55, 0.36, bz + 1.05)), M.woodD); b.add(boxGeo(V(bx - 0.56, 0, bz - 1.3), V(bx + 0.56, 0.95, bz - 1.22)), M.woodD);
      b.add(boxGeo(V(bx - 0.5, 0.36, bz - 1.2), V(bx + 0.5, 0.5, bz + 1.0)), M.white);
      b.add(boxGeo(V(bx - 0.53, 0.5, bz - 0.2), V(bx + 0.53, 0.58, bz + 1.02)), lam("hpQuilt", () => ({ map: rep(checker("hpQuiltT", "#3a5a8a", "#4a6a9a", 6), 1, 1) })));
      b.add(boxGeo(V(bx - 0.38, 0.5, bz - 1.18), V(bx + 0.38, 0.64, bz - 0.86)), lam("hpPillow", () => ({ color: "#f4f0e6" })));
      b.add(boxGeo(V(bx + 0.62, 0, -2.95), V(bx + 1.1, 0.5, -2.45)), M.wood);
      b.add(boxGeo(V(X + 2.2, 0.72, 0.2), V(X + 2.95, 0.77, 1.6)), M.wood); b.add(boxGeo(V(X + 2.25, 0, 0.25), V(X + 2.9, 0.72, 0.32)), M.woodD);
      b.add(boxGeo(V(X - 2.98, 1.3, 0.3), V(X - 2.95, 2.0, 0.9)), lam("hpPosterB", () => ({ color: "#d8743a" })));
      b.add(boxGeo(V(X - 2.98, 1.4, 1.1), V(X - 2.95, 2.1, 1.6)), lam("hpPosterB2", () => ({ color: "#3a8a7a" })));
      b.add(new THREE.CylinderGeometry(0.8, 0.8, 0.01, 30).translate(X + 0.2, 0.006, 0.4), lam("hpRug", () => ({ color: "#8a4a3a" })));
      b.add(new THREE.CylinderGeometry(0.8, 0.8, 0.01, 30).translate(X + 0.2, 0.006, 2 * Z - 0.4), lam("hpRug", () => ({ color: "#8a4a3a" })));
      // window on the x 803 wall (z 0.4..1.6): a sky plane outside it (day or night)
      b.build(T, false);
      this.boyWin = basic(sky2("hpBoyDay", "#a8c8ee", "#f0e8d8", "#c8a888"), 1.15);
      const ww = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.4), this.boyWin); ww.position.set(X + 3.12, 1.6, 1.0); ww.rotation.y = -Math.PI / 2; ww.layers.set(NOINK); T.add(ww);
      const wf = new Batch(); for (const [z0, z1, y0, y1] of [[0.3, 0.4, 0.8, 2.4], [1.6, 1.7, 0.8, 2.4], [0.3, 1.7, 0.8, 0.9], [0.3, 1.7, 2.3, 2.4], [0.97, 1.03, 0.9, 2.3]] as const) wf.add(boxGeo(V(X + 2.95, y0, z0), V(X + 3.0, y1, z1)), M.white); wf.build(T, false);
      // cut the window hole: the x 803 wall is a full box; put the window plane just inside instead
      ww.position.x = X + 2.94;
    }
    // =============== the girl's room at night (x 830) ===============
    {
      const T = this.groups.girlroom, b = new Batch(), X = GIRL_X;
      const wp = lam("hpWallG", () => ({ map: rep(wallpaper("hpWPG", "#c8a8b0", "#bc9ca4"), 3, 1.2) }));
      room(b, X, 3, 3, 2.7, wp, [X + 0.9, X + 2.1, 0.95, 2.1]);
      // desk against z -3, chair, books (some open), a globe, posters of whales on the wall
      b.add(boxGeo(V(X - 1.0, 0.72, -2.95), V(X + 0.6, 0.77, -2.25)), M.wood);
      for (const [a, c] of [[-0.98, -2.93], [0.54, -2.93], [-0.98, -2.33], [0.54, -2.33]]) b.add(boxGeo(V(X + a, 0, c), V(X + a + 0.05, 0.72, c + 0.05)), M.woodD);
      b.add(boxGeo(V(X - 0.45, 0.42, -1.85), V(X + 0.05, 0.46, -1.4)), M.wood); b.add(boxGeo(V(X - 0.45, 0.46, -1.42), V(X + 0.05, 0.95, -1.38)), M.wood);
      for (const [a, c] of [[-0.43, -1.83], [0.0, -1.83], [-0.43, -1.45], [0.0, -1.45]]) b.add(boxGeo(V(X + a, 0, c), V(X + a + 0.04, 0.42, c + 0.04)), M.iron);
      b.add(boxGeo(V(X - 2.98, 1.2, -1.6), V(X - 2.95, 2.0, -0.6)), lam("hpPosterG", () => ({ map: bookTex(1) })));
      b.add(boxGeo(V(X - 2.0, 1.3, -2.98), V(X - 1.2, 2.1, -2.95)), lam("hpPosterG2", () => ({ map: bookTex(3) })));
      b.add(boxGeo(V(X - 2.85, 0, 0.2), V(X - 1.85, 0.4, 2.3)), M.woodD); b.add(boxGeo(V(X - 2.8, 0.4, 0.25), V(X - 1.9, 0.55, 2.25)), lam("hpQuiltG", () => ({ map: rep(checker("hpQuiltGT", "#c86a7a", "#d88a98", 6), 1, 1) })));
      // book stacks on the desk and the floor around her chair (covers = whales)
      const books: [number, number, number, number, number][] = [[-0.8, 0.77, -2.7, 5, 0], [0.35, 0.77, -2.65, 4, 2], [-0.6, 0.77, -2.45, 1, 4], [-1.1, 0, -1.4, 6, 1], [0.35, 0, -1.2, 4, 3], [-0.9, 0, -0.9, 3, 0], [0.55, 0, -1.8, 5, 2]];
      books.forEach(([x, y, z, n, c]) => { for (let k = 0; k < n; k++) { const bw = 0.22 + 0.04 * hh2(k + c), bd = 0.3, th = 0.045, yaw = (hh2(k * 3 + c) - 0.5) * 0.5;
        b.add(boxGeo(V(-bw / 2, 0, -bd / 2), V(bw / 2, th, bd / 2)), lam("hpBookM" + ((k + c) % 5), () => ({ map: bookTex((k + c) % 5) })), new THREE.Matrix4().makeRotationY(yaw).setPosition(X + x, y + k * th, z)); } });
      // an open book under the lamp
      b.add(boxGeo(V(X - 0.42, 0.77, -2.55), V(X + 0.02, 0.79, -2.25)), lam("hpOpenBook", () => ({ map: ctex("hpOpenBookT", 256, 160, (g) => { g.fillStyle = "#f6f0e0"; g.fillRect(0, 0, 256, 160); g.fillStyle = "#d8ccb4"; g.fillRect(126, 0, 4, 160); whale(g, 64, 70, 90, "#7ab8e0", "#1a2a3a", 3); g.fillStyle = "rgba(60,60,60,0.5)"; for (let k = 0; k < 8; k++) g.fillRect(146, 20 + k * 15, 90, 4); }) })));
      // the desk lamp (bulb glows), globe
      b.add(new THREE.CylinderGeometry(0.09, 0.11, 0.03, 16).translate(X + 0.25, 0.79, -2.75), M.iron);
      b.add(new THREE.CylinderGeometry(0.015, 0.015, 0.42, 8).rotateZ(-0.25).translate(X + 0.2, 1.0, -2.75), M.iron);
      b.add(new THREE.ConeGeometry(0.12, 0.16, 18, 1, true).rotateZ(0.6).translate(X + 0.08, 1.2, -2.7), lam("hpLampShade", () => ({ color: "#e8b84a", side: THREE.DoubleSide })));
      b.add(new THREE.SphereGeometry(0.12, 16, 12).translate(X - 0.4, 1.02, -2.78), lam("hpGlobe", () => ({ color: "#4a8ac8" })));
      b.add(new THREE.CylinderGeometry(0.01, 0.05, 0.14, 8).translate(X - 0.4, 0.84, -2.78), M.woodD);
      b.build(T, false);
      this.lampMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 3.2, 1.8) });
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 8), this.lampMat); bulb.position.set(X + 0.04, 1.14, -2.68); bulb.layers.set(NOINK); T.add(bulb);
      const nw = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.6), basic(nightWin(), 1.0)); nw.position.set(X + 1.5, 1.5, -3.5); nw.layers.set(NOINK); T.add(nw);
    }
    // =============== the bus (x 900) ===============
    {
      const T = this.groups.bus, b = new Batch(), X = BUS_X;
      const hw = 1.25, L = 6, H = 2.25, wallC = lam("hpBusWall", () => ({ color: "#e8e2d4" })), seatC = lam("hpSeat", () => ({ color: "#3a6aa8" })), seatD = lam("hpSeatD", () => ({ color: "#2a5088" }));
      b.add(new THREE.PlaneGeometry(hw * 2, L * 2).rotateX(-Math.PI / 2).translate(X, 0, 0), lam("hpBusFloor", () => ({ color: "#6a6460" })));
      b.add(boxGeo(V(X - 0.3, 0.005, -L), V(X + 0.3, 0.012, L)), lam("hpBusAisle", () => ({ color: "#8a8478" })));
      for (const s of [-1, 1]) {
        const x0 = s > 0 ? X + hw : X - hw - 0.08, x1 = x0 + 0.08;
        b.add(boxGeo(V(x0, 0, -L), V(x1, 0.95, L)), wallC); b.add(boxGeo(V(x0, 1.85, -L), V(x1, H, L)), wallC);
        for (let z = -L; z <= L; z += 1.5) b.add(boxGeo(V(x0, 0.95, z - 0.08), V(x1, 1.85, z + 0.08)), wallC);
        b.add(boxGeo(V(s > 0 ? X + hw - 0.06 : X - hw, 0.92, -L), V(s > 0 ? X + hw : X - hw + 0.06, 0.97, L)), lam("hpBusSill", () => ({ color: "#c8c0b0" })));
      }
      b.add(boxGeo(V(X - hw - 0.1, H, -L), V(X + hw + 0.1, H + 0.08, L)), lam("hpBusCeil", () => ({ color: "#f0ece2" })));
      b.add(boxGeo(V(X - hw, 0, -L - 0.1), V(X + hw, H, -L)), wallC); b.add(boxGeo(V(X - hw, 0, L), V(X + hw, H, L + 0.1)), wallC);
      for (const s of [-1, 1]) b.add(new THREE.CylinderGeometry(0.02, 0.02, L * 2, 8).rotateX(Math.PI / 2).translate(X + s * 0.45, 1.95, 0), M.iron);
      // seat pairs facing -z
      for (let z = -4.8; z <= 4.8; z += 0.95) for (const s of [-1, 1]) {
        if (s > 0 && z > -3.2 && z < 0.5) continue; // clear sight line for the scene-13 lens
        const c = X + s * 0.78;
        b.add(boxGeo(V(c - 0.44, 0.42, z - 0.22), V(c + 0.44, 0.52, z + 0.22)), seatC);
        b.add(boxGeo(V(c - 0.44, 0.5, z + 0.2), V(c + 0.44, 1.12, z + 0.3)), seatD);
        b.add(boxGeo(V(c - 0.42, 0, z - 0.05), V(c + 0.42, 0.42, z + 0.05)), M.iron);
      }
      b.build(T, false);
      this.busTex = rep(busOut(), 1, 1);
      for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(L * 2, 1.6), basic(this.busTex, 1.1)); m.position.set(X + s * (hw + 0.6), 1.4, 0); m.rotation.y = s > 0 ? -Math.PI / 2 : Math.PI / 2; m.layers.set(NOINK); T.add(m); }
    }
    // =============== the flashback yard (x -300) + the little dog ===============
    {
      const T = this.groups.yard, b = new Batch(), X = YARD_X;
      b.add(new THREE.PlaneGeometry(200, 200).rotateX(-Math.PI / 2).translate(X, 0, 0), M.grassS);
      house(b, X, -9, 0, 12, 9, 6, 6, true);
      b.add(boxGeo(V(X - 2.5, 0, -9), V(X + 2.5, 0.2, -7.6)), M.wood); // back porch
      const picket = (x0: number, z0: number, x1: number, z1: number) => {
        const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / 0.22);
        for (let i = 0; i <= n; i++) { const u = i / n, x = x0 + (x1 - x0) * u, z = z0 + (z1 - z0) * u; b.add(boxGeo(V(x - 0.05, 0, z - 0.03), V(x + 0.05, 1.05, z + 0.03)), lam("hpPicket", () => ({ color: "#f0e8d8" }))); }
        const ax = Math.abs(x1 - x0) > Math.abs(z1 - z0);
        for (const y of [0.3, 0.8]) b.add(ax ? boxGeo(V(Math.min(x0, x1), y, z0 - 0.06), V(Math.max(x0, x1), y + 0.07, z0 - 0.03)) : boxGeo(V(x0 - 0.06, y, Math.min(z0, z1)), V(x0 - 0.03, y + 0.07, Math.max(z0, z1))), lam("hpPicket", () => ({ color: "#f0e8d8" })));
      };
      picket(X - 9, 9, X + 9, 9); picket(X - 9, -9, X - 9, 9); picket(X + 9, -9, X + 9, 9);
      // doghouse (red roof), a bowl, the big tree, flowers by the fence
      const dh = X + 2.6, dz = -1.6;
      b.add(boxGeo(V(dh - 0.6, 0, dz - 0.6), V(dh + 0.6, 0.8, dz + 0.6)), lam("hpDogH", () => ({ color: "#d8a868" })));
      b.add(boxGeo(V(dh - 0.25, 0, dz + 0.6), V(dh + 0.25, 0.55, dz + 0.62)), M.dark);
      const rf = lam("hpDogRoof", () => ({ color: "#b8483a", side: THREE.DoubleSide }));
      b.add(quad(V(dh - 0.72, 0.8, dz + 0.72), V(dh, 1.3, dz + 0.72), V(dh, 1.3, dz - 0.72), V(dh - 0.72, 0.8, dz - 0.72)), rf); b.add(quad(V(dh, 1.3, dz + 0.72), V(dh + 0.72, 0.8, dz + 0.72), V(dh + 0.72, 0.8, dz - 0.72), V(dh, 1.3, dz - 0.72)), rf);
      b.add(tri(V(dh - 0.6, 0.8, dz + 0.6), V(dh + 0.6, 0.8, dz + 0.6), V(dh, 1.25, dz + 0.6)), lam("hpDogH", () => ({ color: "#d8a868" })));
      b.add(new THREE.CylinderGeometry(0.14, 0.11, 0.08, 16).translate(dh - 0.9, 0.04, dz + 0.9), lam("hpBowl", () => ({ color: "#3a7ac8" })));
      prop(b, {} as Kit, "tree_oak", X - 5, 0, -3, 7.5, 3);
      for (let k = 0; k < 16; k++) { const x = X - 8 + k * 1.05, z = 8.4; b.add(new THREE.CylinderGeometry(0.012, 0.012, 0.35, 5).translate(x, 0.17, z), lam("hpStem", () => ({ color: "#4a8a3a" }))); b.add(new THREE.SphereGeometry(0.08, 8, 6).translate(x, 0.38, z), lam("hpFl" + (k % 3), () => ({ color: ["#f0d040", "#e86a6a", "#f4f0f0"][k % 3] }))); }
      for (let i = 0; i < 10; i++) prop(b, {} as Kit, "tree_oak", X - 40 + i * 9, 0, 22 + (i % 3) * 4, 6 + (i % 2), i);
      b.build(T, false);
      // the little dog lying on its side, asleep-looking (built once; lies at YARD + (0, 0, 0.6))
      const dg = this.dog = new THREE.Group(), fur = toonMat("#c8925a"), furL = toonMat("#f0dcc0"), dark = toonMat("#2a1e1a");
      const ms: THREE.Mesh[] = [];
      const add = (geo: THREE.BufferGeometry, m: THREE.Material, p: V3, s: V3 = [1, 1, 1], rz = 0, ry = 0) => { const mm = new THREE.Mesh(geo, m); mm.position.set(...p); mm.scale.set(...s); mm.rotation.set(0, ry, rz); mm.castShadow = true; mm.receiveShadow = true; dg.add(mm); ms.push(mm); return mm; };
      const sph = new THREE.SphereGeometry(1, 20, 14);
      add(sph, fur, [0, 0.17, 0], [0.34, 0.17, 0.2]);                 // body (lying on its side, long axis x)
      add(sph, furL, [0.02, 0.13, 0.12], [0.24, 0.1, 0.09]);           // belly patch
      add(sph, fur, [0.38, 0.17, 0.02], [0.15, 0.13, 0.14]);           // head resting on the grass
      add(sph, furL, [0.5, 0.13, 0.03], [0.08, 0.06, 0.07]);           // snout
      add(sph, dark, [0.575, 0.15, 0.03], [0.022, 0.018, 0.022]);      // nose
      add(sph, toonMat("#8a5a34"), [0.34, 0.27, 0.1], [0.06, 0.03, 0.08], 0.5); // ear (floppy)
      add(sph, toonMat("#8a5a34"), [0.34, 0.25, -0.1], [0.06, 0.03, 0.08], 0.5);
      const eye = new THREE.TorusGeometry(0.02, 0.005, 6, 12, Math.PI); // closed eyes (peaceful arcs)
      add(eye, dark, [0.47, 0.22, 0.12], [1, 1, 1], Math.PI, 0.25);
      for (const [x, z] of [[-0.2, 0.12], [-0.22, 0.02], [0.18, 0.13], [0.16, 0.03]] as const) add(new THREE.CapsuleGeometry(0.035, 0.12, 4, 8), fur, [x, 0.06, z + 0.06], [1, 1, 1], Math.PI / 2 - 0.2);
      add(new THREE.CapsuleGeometry(0.025, 0.14, 4, 8), fur, [-0.4, 0.1, 0.0], [1, 1, 1], 1.1);
      add(new THREE.TorusGeometry(0.13, 0.018, 8, 20), toonMat("#c83a3a"), [0.28, 0.17, 0.02], [1, 1, 1], 0, Math.PI / 2); // red collar
      const hm = hullMats(1, 0.15); for (const m of ms) addHull(m, hm, false);
      dg.traverse((o) => o.layers.set(NOINK));
      dg.position.set(X, 0, 0.6); dg.rotation.y = 0.15; dg.scale.setScalar(0.85); T.add(dg);
    }
    // =============== the cemetery (x 300) ===============
    {
      const T = this.groups.cemetery, b = new Batch(), X = CEM_X;
      b.add(new THREE.PlaneGeometry(300, 300).rotateX(-Math.PI / 2).translate(X, 0, 0), M.grassS);
      b.add(new THREE.PlaneGeometry(1.6, 60).rotateX(-Math.PI / 2).translate(X - 2.2, 0.01, 10), lam("hpPath", () => ({ color: "#c8b898" })));
      for (let row = -3; row <= 3; row++) for (let c = -4; c <= 4; c++) {
        if (row === 0 && c === 0) continue;
        if (c === -1 && row !== 0) continue; // the path column
        const x = X + c * 2.2 + (hh2(row * 9 + c) - 0.5) * 0.3, z = row * 3.2, h = 0.75 + 0.35 * hh2(row * 5 + c * 3), w = 0.55 + 0.2 * hh2(c * 7 + row);
        const sm = lam("hpStoneT" + ((row + c + 9) % 3), () => ({ map: stoneTex((row + c + 9) % 3) }));
        b.add(boxGeo(V(x - w / 2, 0, z - 0.1), V(x + w / 2, h, z + 0.1)), sm);
        b.add(new THREE.CylinderGeometry(w / 2, w / 2, 0.2, 16, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2).translate(x, h, z), sm);
      }
      // THE stone (x 300, z 0): taller, rounded top, the carved whale facing +z, flowers at its base
      const gm = lam("hpGraveM", () => ({ map: graveTex() })), gs = lam("hpGraveS", () => ({ color: "#b0aca4" }));
      b.add(boxGeo(V(X - 0.5, 0, -0.12), V(X + 0.5, 1.1, 0.12)), gs);
      b.add(quad(V(X - 0.5, 0, 0.121), V(X + 0.5, 0, 0.121), V(X + 0.5, 1.1, 0.121), V(X - 0.5, 1.1, 0.121), 1, 0.86), gm);
      b.add(new THREE.CylinderGeometry(0.5, 0.5, 0.24, 24, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2).translate(X, 1.1, 0), gs);
      b.add(boxGeo(V(X - 0.7, 0, -0.3), V(X + 0.7, 0.12, 0.45)), lam("hpPlinth", () => ({ color: "#a09c94" })));
      for (let k = 0; k < 14; k++) {
        const x = X - 0.42 + (k % 7) * 0.14, z = 0.3 + Math.floor(k / 7) * 0.08, h = 0.18 + 0.1 * hh2(k);
        b.add(new THREE.CylinderGeometry(0.008, 0.008, h, 5).translate(x, 0.12 + h / 2, z), lam("hpStem", () => ({ color: "#4a8a3a" })));
        b.add(new THREE.SphereGeometry(0.045, 8, 6).translate(x, 0.12 + h, z), lam("hpFlC" + (k % 3), () => ({ color: ["#f4f0f0", "#f0c040", "#e8a0b8"][k % 3] })));
      }
      for (let i = 0; i < 9; i++) { prop(b, {} as Kit, "tree_cone", X - 12 + (i % 3) * 12 + (hh2(i) - 0.5) * 3, 0, -14 - Math.floor(i / 3) * 6, 7 + 2 * hh2(i + 3), i); }
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) prop(b, {} as Kit, "tree_cone", X + s * 13, 0, -8 + i * 7, 6.5 + hh2(i * 2 + s), i * 3 + s);
      // low stone wall at the back
      b.add(boxGeo(V(X - 30, 0, -10.2), V(X + 30, 0.8, -9.8)), M.stone);
      const hills = lam("hpHills", () => ({ color: "#8aa06a" }));
      for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2, d = 200 + 40 * r(), h = 30 + 40 * r(); b.add(new THREE.ConeGeometry(60 + 30 * r(), h, 7).translate(X + Math.cos(a) * d, h / 2 - 4, Math.sin(a) * d), hills); }
      b.build(T, false);
    }
    this.root.add(this.chars.root);
  }

  /** a small hair-coloured cap at the crown (the hair shells leave a skin-coloured dot at the pole) */
  private caps = new WeakSet<Char3DRig>();
  private crownCap(rig: Char3DRig) {
    if (this.caps.has(rig)) return;
    this.caps.add(rig);
    const h = rig.spec.hair; if (!h || h.style === "bald") return;
    const d = rig.dims, m = new THREE.Mesh(new THREE.SphereGeometry(d.hw * 0.17, 14, 10), toonMat(h.color ?? "#1a1410"));
    m.position.set(0, d.hh * 0.9, -d.hd * 0.06); m.scale.set(1, 0.55, 1); m.layers.set(NOINK); rig.head.add(m);
  }
  /** big over-ear headphones on a rig's head (worn, taped band, one cracked cup); attached once per rig */
  private headphones(rig: Char3DRig) {
    if (this.phones.has(rig)) return;
    this.phones.add(rig);
    const d = rig.dims, g = new THREE.Group(), P = this.phoneMats, ms: THREE.Mesh[] = [];
    const hw = d.hw, cy = d.hh * 0.4, rx = hw * 0.53;
    const add = (geo: THREE.BufferGeometry, m: THREE.Material, p: V3, rot: V3 = [0, 0, 0], s: V3 = [1, 1, 1]) => { const mm = new THREE.Mesh(geo, m); mm.position.set(...p); mm.rotation.set(...rot); mm.scale.set(...s); mm.castShadow = true; g.add(mm); ms.push(mm); return mm; };
    // band: half torus over the crown (sits a little proud of the spiky hair)
    add(new THREE.TorusGeometry(rx, hw * 0.06, 10, 40, Math.PI), P.band, [0, cy, -hw * 0.02], [0, 0, 0], [1, 1.36, 1]);
    add(new THREE.TorusGeometry(rx * 1.002, hw * 0.068, 8, 10, 0.35), P.tape, [0, cy, -hw * 0.02], [0, 0, Math.PI / 2 - 0.75], [1, 1.36, 1]); // white tape wrap (the crack)
    for (const s of [-1, 1]) {
      add(new THREE.CylinderGeometry(hw * 0.2, hw * 0.21, hw * 0.13, 24), P.cup, [s * rx, cy, 0], [0, 0, Math.PI / 2]);
      add(new THREE.CylinderGeometry(hw * 0.17, hw * 0.17, hw * 0.06, 20), P.pad, [s * (rx - hw * 0.08), cy, 0], [0, 0, Math.PI / 2]);
      add(new THREE.BoxGeometry(hw * 0.05, hw * 0.16, hw * 0.06), P.band, [s * rx, cy + hw * 0.2, 0]);
    }
    // the crack on the right cup: a dark zig-zag strip + a strip of tape
    add(new THREE.BoxGeometry(hw * 0.01, hw * 0.26, hw * 0.03), P.wire, [rx + hw * 0.068, cy, hw * 0.02], [0.5, 0, 0]);
    // a dangling wire from the left cup
    add(new THREE.CylinderGeometry(hw * 0.012, hw * 0.012, hw * 0.5, 6), P.wire, [-rx - hw * 0.02, cy - hw * 0.35, hw * 0.05], [0.2, 0, 0.12]);
    for (const m of ms) addHull(m, this.phoneHull, true);
    g.traverse((o) => o.layers.set(NOINK));
    g.name = "headphones"; rig.head.add(g);
  }
  /** headphones in hand (scene 3 / 15): a free-standing copy, sized for `hw` */
  private phonesProp(hw: number) {
    const key = "phones" + hw.toFixed(3);
    let p = this.props.find((x) => x.kind === key && !x.mesh.visible);
    if (!p) {
      const g = new THREE.Group(), P = this.phoneMats, ms: THREE.Mesh[] = [], rx = hw * 0.53;
      const add = (geo: THREE.BufferGeometry, m: THREE.Material, pp: V3, rot: V3 = [0, 0, 0]) => { const mm = new THREE.Mesh(geo, m); mm.position.set(...pp); mm.rotation.set(...rot); mm.castShadow = true; g.add(mm); ms.push(mm); };
      add(new THREE.TorusGeometry(rx, hw * 0.045, 10, 40, Math.PI), P.band, [0, 0, 0]);
      add(new THREE.TorusGeometry(rx * 1.002, hw * 0.05, 8, 10, 0.35), P.tape, [0, 0, 0], [0, 0, Math.PI / 2 - 0.55]);
      for (const s of [-1, 1]) add(new THREE.CylinderGeometry(hw * 0.2, hw * 0.21, hw * 0.13, 24), P.cup, [s * rx, 0, 0], [0, 0, Math.PI / 2]);
      add(new THREE.BoxGeometry(hw * 0.01, hw * 0.26, hw * 0.03), P.wire, [rx + hw * 0.068, 0, hw * 0.02], [0.5, 0, 0]);
      for (const m of ms) addHull(m, this.phoneHull, true);
      g.traverse((o) => o.layers.set(NOINK)); this.root.add(g);
      p = { mesh: g, kind: key }; this.props.push(p);
    }
    return p.mesh;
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

  private propMesh(kind: PropCmd["kind"]) {
    let p = this.props.find((x) => x.kind === kind && !x.mesh.visible);
    if (!p) {
      let mesh: THREE.Mesh;
      if (kind === "pillow") mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), lam("hpPillow", () => ({ color: "#f4f0e6" })));
      else mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), lam("hpBookM0", () => ({ map: bookTex(0) })));
      mesh.castShadow = true; this.root.add(mesh);
      p = { mesh, kind }; this.props.push(p);
    }
    return p;
  }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene, renderH: number) {
    const t = f / FPS, s = SHOTS[id - 1], L = LIGHTS[s.light], SK = SKIES[s.sky];
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    const indoor = s.loc !== "street" && s.loc !== "yard" && s.loc !== "cemetery";
    cam.fov = c.fov; cam.near = indoor ? 0.02 : 0.04; cam.far = 9000; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const dist0 = cam.position.distanceTo(V(...c.look));
    cam.layers.enable(NOINK);
    for (const k of Object.keys(this.groups) as Loc[]) this.groups[k].visible = k === s.loc;
    const sunDir = this.shotSun(id);
    this.hemi.intensity = s.light === "night" || s.light === "homeN" ? 0.85 : s.light === "dark" ? 0.75 : indoor ? 0.95 : 1.1;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    const lookV = V(...c.look);
    const sc0 = indoor ? V(cam.position.x * 0.5 + c.look[0] * 0.5, 1.0, cam.position.z * 0.5 + c.look[2] * 0.5) : lookV.clone().setY(Math.min(lookV.y, 4));
    const Rr = indoor ? 9 : THREE.MathUtils.clamp(dist0 * 1.2 + 10, 14, 90);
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
    // ---- the cast ----
    this.chars.begin();
    for (const p of this.props) p.mesh.visible = false;
    const glows: Glow[] = [], pts: Pt[] = [];
    let focus: THREE.Vector3 | null = null;
    const api: Api = {
      char: (key, spec, st, o) => { const rig = this.chars.get(key, spec); this.crownCap(rig); if (o?.phones) this.headphones(rig); const hp = rig.head.getObjectByName("headphones"); if (hp) hp.visible = !!o?.phones && !o?.phonesOff; return rig.apply(st); },
      prop: (p: PropCmd) => { const m = this.propMesh(p.kind).mesh; m.visible = true; m.position.set(...p.pos); m.rotation.set(...(p.rot ?? [0, 0, 0] as V3), "YXZ"); m.scale.set(...(p.scale ?? [1, 1, 1] as V3)); },
      phones: (hw, pos, rot) => { const g = this.phonesProp(hw); g.visible = true; g.position.set(...pos); g.rotation.set(...rot, "YXZ"); },
      focus: (p) => { focus = p.clone(); },
      glows, pts, flags: {},
    };
    stage(id, t, api, cam.position);
    this.chars.end();
    // ---- per-place animated bits ----
    this.truck.visible = api.flags.truckZ !== undefined;
    if (api.flags.truckZ !== undefined) { this.truck.position.set(0.6, 0, api.flags.truckZ); for (const x of [-0.85, 0.85]) glows.push({ x: 0.6 + x, y: 1.15, z: api.flags.truckZ - 0.3, w: 2.6, r: 2.4, g: 2.2, b: 1.8, a: 0.9 }); }
    if (s.loc === "bus") this.busTex.offset.x = (t * 0.16) % 1;
    if (s.loc === "girlroom") glows.push({ x: GIRL_X + 0.04, y: 1.12, z: -2.66, w: 1.3, r: 1.6, g: 1.1, b: 0.5, a: 0.7 });
    if (s.loc === "boyroom") this.boyWin.map = s.light === "homeN" ? nightWin() : sky2("hpBoyDay", "#a8c8ee", "#f0e8d8", "#c8a888");
    this.add2.set(pts, cam, renderH);
    this.glows.set(glows);
    // DOF focus: the main character's head (set by stage); fallback = the look point
    return focus ?? lookV.clone().sub(cam.position).normalize().multiplyScalar(Math.min(dist0, 7)).add(cam.position);
  }
}
