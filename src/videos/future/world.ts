// The FUTURE short's world: five places built once (each its own group, shown only in its shots):
//   street  — a city street (road along z, sidewalks, painted building rows, crosswalk, shop with an OPEN neon sign,
//             lamp posts, parked cars, the yellow taxi; the vision wreck site at z 60)
//   room    — the teen's bedroom at night (desk + monitor with the math quiz, chair, bed, window, lamp)
//   yard    — the family house (facade z -10 with door + porch), lawn, wooden fence, trees, white bench, picnic table,
//             grill, string lights, lit windows at night
//   kitchen — fridge with the chore chart, counters, dinner table with a red checkered cloth
//   screens — a dark room with a wall of glowing screens
// update(id, f, camera) poses everything for shot `id` at frame f (pure function of id + f).
import * as THREE from "three";
import { Batch, boxGeo, V, lam, Kit, setSight, house, quad, prop, Ray } from "./build";
import { ctex, rep, grassHD, planksHD, stoneHD } from "./paint";
import { LIGHTS, LOOK } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { CARD_K } from "./cardshade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage, WIDE } from "./cast";
import { Particles, Glows } from "./fx3d";
import { Q } from "./quality";
import { quizScreen, choreChart, futureScreen } from "./chars";
import { FPS, SHOTS, camAt, Sky, Loc, W, HOUSE, BENCH, TABLE, GRILL, FRIDGE, DTABLE, SCR, DESK, SEAT2, TAXI_X, TAXIZ, SHOP_Z, smooth } from "./story";

let kitP: Promise<Kit> | null = null;
export const loadKit = () => { if (!kitP) kitP = Promise.resolve({} as Kit); return kitP; };

const SKIES: Record<Sky, { c: string[]; e: number[] }> = {
  day: { c: ["#c6d8ee", "#a9c6ea", "#7eaee4", "#5b93d8", "#3e7fd2"], e: [0, 5, 14, 30, 70] },
  golden: { c: ["#ffc47c", "#f7ae78", "#e8967c", "#c4848e", "#8a6f8a"], e: [0, 4, 10, 20, 40] },
  dusk: { c: ["#e88a6a", "#b86a7a", "#6a4a7a", "#3a2e5a", "#1e1a3a"], e: [0, 4, 10, 22, 50] },
  night: { c: ["#1a2440", "#141c34", "#0e1428", "#0a0e1e", "#070a16"], e: [0, 5, 14, 30, 70] },
  none: { c: ["#000000", "#000000", "#000000", "#000000", "#000000"], e: [0, 5, 14, 30, 70] },
};
const rng = (seed: number) => { let s = seed % 2147483647 || 1; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; };
const asphalt = () => ctex("fuAsphalt", 512, 1024, (g, r) => {
  g.fillStyle = "#55575e"; g.fillRect(0, 0, 512, 1024);
  for (let i = 0; i < 2600; i++) { const v = 70 + r() * 40; g.fillStyle = `rgba(${v},${v},${v + 6},0.35)`; g.fillRect(r() * 512, r() * 1024, 2, 2); }
  g.fillStyle = "#e8d070"; for (let y = 0; y < 1024; y += 256) g.fillRect(250, y, 12, 150); // dashed centre line
  g.fillStyle = "rgba(240,240,240,0.85)"; g.fillRect(8, 0, 8, 1024); g.fillRect(496, 0, 8, 1024);
});
const paving = () => ctex("fuPaving", 256, 256, (g) => { g.fillStyle = "#cfc8ba"; g.fillRect(0, 0, 256, 256); g.strokeStyle = "rgba(90,80,70,0.35)"; g.lineWidth = 3; for (let k = 0; k <= 256; k += 128) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, 256); g.moveTo(0, k); g.lineTo(256, k); g.stroke(); } });
const checker = (key: string, a: string, b: string, n: number) => ctex(key, 256, 256, (g) => { const s = 256 / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = (i + j) % 2 ? a : b; g.fillRect(i * s, j * s, s, s); } });
const neonOpen = () => ctex("fuNeonOpen", 512, 200, (g) => {
  g.fillStyle = "rgba(0,0,0,0)"; g.clearRect(0, 0, 512, 200);
  g.font = "900 140px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  g.shadowColor = "#ff3a6a"; g.shadowBlur = 30; g.strokeStyle = "#ff5a8a"; g.lineWidth = 16; g.strokeText("OPEN", 256, 104);
  g.shadowBlur = 0; g.strokeStyle = "#fff0f4"; g.lineWidth = 5; g.strokeText("OPEN", 256, 104);
});
const taxiSign = () => ctex("fuTaxiSign", 256, 96, (g) => { g.fillStyle = "#fff6c8"; g.fillRect(0, 0, 256, 96); g.fillStyle = "#241726"; g.font = "900 70px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("TAXI", 128, 52); });
const nightWin = () => ctex("fuNightWin", 256, 256, (g) => { const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "#0e1a3a"); gr.addColorStop(1, "#1e3260"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); g.fillStyle = "#f4f0dc"; g.beginPath(); g.arc(180, 70, 26, 0, 7); g.fill(); g.fillStyle = "#fff"; for (let i = 0; i < 20; i++) g.fillRect((i * 97) % 256, (i * 53) % 150, 2, 2); });
const kitchenWin = () => ctex("fuKitWin", 256, 256, (g) => { const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "#9cc6ee"); gr.addColorStop(1, "#d8ecf8"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); g.fillStyle = "#6aab4f"; g.fillRect(0, 190, 256, 66); });
const poster = (key: string, col: string, txt: string) => ctex(key, 256, 360, (g) => { g.fillStyle = col; g.fillRect(0, 0, 256, 360); g.fillStyle = "#fff6e0"; g.font = "900 64px sans-serif"; g.textAlign = "center"; g.fillText(txt, 128, 200); g.beginPath(); g.arc(128, 90, 46, 0, 7); g.fill(); });
const basic = (map: THREE.Texture, k = 1) => { const m = new THREE.MeshBasicMaterial({ map, fog: false }); m.color.setScalar(k); return m; };

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = []; private wides: Actor[] = []; private fxs: Fx[] = [];
  private sun: THREE.DirectionalLight; private hemi: THREE.HemisphereLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#000", 25, 420);
  private groups: Record<Loc, THREE.Group>;
  private add2: Particles; private dark2: Particles; private glows: Glows;
  private taxi!: THREE.Group; private taxiWheels: THREE.Mesh[] = [];
  private nightWins!: THREE.Group; private lamps!: THREE.Group; private bulbs!: THREE.Group;
  private screens: THREE.MeshBasicMaterial[] = [];
  private frustum = new THREE.Frustum(); private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();
  private sunCache = new Map<number, THREE.Vector3>();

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
    this.groups = { street: G(), room: G(), yard: G(), kitchen: G(), screens: G() };
    // sight lines: buildings / trees never stand in front of an outdoor lens
    const rays: Ray[] = [];
    for (const s of SHOTS) {
      if (s.loc !== "street" && s.loc !== "yard") continue;
      for (let f = s.a; f < s.b; f += 5) {
        const c = camAt(s.id, f, 0), o = V(...c.pos), d = V(c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]), L = d.length();
        rays.push({ o, d: d.normalize(), len: Math.min(L * 0.85, 40), core: true });
      }
    }
    setSight(rays);
    const r = rng(23);
    const M = {
      grass: lam("fuGrass", () => ({ map: rep(grassHD(), 40, 40), color: "#9fc27a" })),
      road: lam("fuRoad", () => ({ map: rep(asphalt(), 1, 30) })),
      walk: lam("fuWalk", () => ({ map: rep(paving(), 6, 60) })),
      curb: lam("fuCurb", () => ({ color: "#b8b2a6" })),
      white: lam("fuWhite", () => ({ color: "#f2f0ea" })),
      wood: lam("fuWood", () => ({ color: "#a8724a" })),
      woodD: lam("fuWoodD", () => ({ color: "#7a4f33" })),
      fence: lam("fuFence", () => ({ color: "#c49264" })),
      dark: lam("fuDark", () => ({ color: "#2a2c34" })),
      iron: lam("fuIron", () => ({ color: "#3a3e46" })),
      stone: lam("fuStone", () => ({ map: rep(stoneHD("fuStoneHD"), 3, 3) })),
      floor: lam("fuFloor", () => ({ map: rep(planksHD(), 2, 2) })),
    };
    // =============== street ===============
    {
      const T = this.groups.street, b = new Batch();
      b.add(new THREE.PlaneGeometry(10, 400).rotateX(-Math.PI / 2).translate(0, 0, 0), M.road);
      for (const s of [-1, 1]) {
        b.add(boxGeo(V(s > 0 ? 5 : -8.5, 0, -200), V(s > 0 ? 8.5 : -5, 0.15, 200)), M.walk);
        b.add(boxGeo(V(s > 0 ? 4.9 : -5.1, 0, -200), V(s > 0 ? 5.1 : -4.9, 0.17, 200)), M.curb);
      }
      for (let x = -4.4; x <= 4.1; x += 0.95) b.add(boxGeo(V(x, 0.005, -1.8), V(x + 0.5, 0.02, 1.8)), M.white); // zebra crossing
      // building rows: fronts at x = +-8.5
      for (const s of [-1, 1]) {
        let z = -170;
        while (z < 170) {
          const w = [7, 8, 9, 10][Math.floor(r() * 4)], h = [8.4, 11.2, 14, 16.8][Math.floor(r() * 4)], d = 9;
          house(b, s * (8.5 + d / 2), z + w / 2, s < 0 ? Math.PI / 2 : -Math.PI / 2, w, d, h, Math.floor(r() * 8));
          z += w + 0.1;
        }
      }
      // awnings + shop windows (the OPEN shop at z SHOP_Z, left side)
      const awn = (s: number, z0: number, z1: number, col: string, key: string) => {
        const x0 = s * 8.5, x1 = s * 7.2;
        const m = lam("fuAwn" + key, () => ({ map: ctex("fuAwnT" + key, 256, 64, (g) => { for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? "#f4f0e6" : col; g.fillRect(k * 32, 0, 32, 64); } }), side: THREE.DoubleSide }));
        b.add(quad(V(x0, 3.0, z0), V(x0, 3.0, z1), V(x1, 2.55, z1), V(x1, 2.55, z0)), m);
        const win = new THREE.Mesh(new THREE.PlaneGeometry(Math.abs(z1 - z0) - 1.2, 1.7), basic(ctex("fuShopWin" + key, 256, 128, (g) => { const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, "#ffe2a8"); gr.addColorStop(1, "#f0b060"); g.fillStyle = gr; g.fillRect(0, 0, 256, 128); g.fillStyle = "rgba(120,70,40,0.5)"; for (let k = 0; k < 5; k++) g.fillRect(20 + k * 48, 70, 30, 50); }), 1.0));
        win.position.set(s * 8.47, 1.45, (z0 + z1) / 2); win.rotation.y = s < 0 ? Math.PI / 2 : -Math.PI / 2; win.layers.set(NOINK); T.add(win);
      };
      awn(-1, SHOP_Z - 3, SHOP_Z + 3, "#c8323a", "a"); awn(-1, -12, -7, "#2f7fd8", "b"); awn(1, 6, 11, "#2f8a4a", "c"); awn(1, -40, -34, "#e8a03a", "d"); awn(-1, 14, 19, "#8a4ac8", "e"); awn(1, -58, -52, "#c8323a", "f");
      const neon = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.58), new THREE.MeshBasicMaterial({ map: neonOpen(), transparent: true, depthWrite: false, fog: false }));
      (neon.material as THREE.MeshBasicMaterial).color.setScalar(2.6);
      neon.position.set(-8.4, 2.05, SHOP_Z + 1.2); neon.rotation.y = Math.PI / 2; neon.layers.set(NOINK); T.add(neon);
      // lamp posts
      const lb = new Batch(); this.lamps = new THREE.Group(); T.add(this.lamps);
      for (let z = -150; z <= 150; z += 16) for (const s of [-1, 1]) {
        if (Math.abs(z) < 3) continue;
        b.add(new THREE.CylinderGeometry(0.07, 0.09, 4.6, 8).translate(s * 5.55, 2.3, z), M.iron);
        b.add(boxGeo(V(s * 5.55 - (s > 0 ? 0.9 : 0), 4.5, z - 0.08), V(s * 5.55 + (s < 0 ? 0.9 : 0), 4.6, z + 0.08)), M.iron);
        lb.add(new THREE.SphereGeometry(0.2, 12, 8).translate(s * 4.75, 4.42, z), lam("fuLampB", () => ({ color: "#fff2c8", emissive: new THREE.Color("#ffd890") })));
      }
      lb.build(this.lamps, false);
      // parked cars
      const car = (x: number, z: number, col: string) => {
        b.add(boxGeo(V(x - 0.9, 0.35, z - 2.2), V(x + 0.9, 1.05, z + 2.2)), lam("fuCar" + col, () => ({ color: col })));
        b.add(boxGeo(V(x - 0.8, 1.05, z - 1.1), V(x + 0.8, 1.6, z + 1.0)), lam("fuCarG", () => ({ color: "#6a8aa8" })));
        for (const dz of [-1.4, 1.4]) for (const dx of [-0.92, 0.92]) b.add(new THREE.CylinderGeometry(0.36, 0.36, 0.25, 14).rotateZ(Math.PI / 2).translate(x + dx, 0.36, z + dz), M.dark);
      };
      car(-4.0, -14, "#3a6ac8"); car(-4.0, 24, "#c8323a"); car(4.0, -22, "#e8e2d4"); car(4.0, -64, "#2f8a4a"); car(-4.0, -40, "#8a4ac8");
      for (let z = -120; z <= 120; z += 26) for (const s of [-1, 1]) if (Math.abs(z) > 8) prop(b, {} as Kit, "tree_oak", s * 6.9, 0.15, z + s * 7, 4.8, z);
      b.build(T);
      // the taxi
      const tx = new THREE.Group(), tb = new Batch(), yel = lam("fuTaxiY", () => ({ color: "#f2c21a" }));
      tb.add(boxGeo(V(-0.9, 0.32, -2.25), V(0.9, 1.02, 2.25)), yel);
      tb.add(boxGeo(V(-0.82, 1.02, -1.2), V(0.82, 1.55, 0.9)), yel);
      tb.add(boxGeo(V(-0.84, 1.07, -1.1), V(0.84, 1.48, 0.8)), lam("fuTaxiGl", () => ({ color: "#4a6a8a" })));
      tb.add(boxGeo(V(-0.92, 0.62, -2.26), V(0.92, 0.7, 2.26)), lam("fuTaxiChk", () => ({ map: checker("fuChk", "#241726", "#f4f0e6", 8) })));
      tb.add(boxGeo(V(-0.95, 0.3, -2.3), V(0.95, 0.42, -2.18)), M.iron);
      tb.build(tx);
      const sign = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.26, 0.3), lam("fuTaxiS", () => ({ map: taxiSign() }))); sign.position.set(0, 1.68, -0.2); sign.rotation.y = Math.PI / 2; tx.add(sign);
      for (const dz of [-1.45, 1.45]) for (const dx of [-0.92, 0.92]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.26, 16).rotateZ(Math.PI / 2), M.dark); w.position.set(dx, 0.36, dz); tx.add(w); this.taxiWheels.push(w); }
      for (const dx of [-0.6, 0.6]) { const hl = new THREE.Mesh(new THREE.CircleGeometry(0.14, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.8, 2.2), fog: false })); hl.position.set(dx, 0.82, -2.27); hl.rotation.y = Math.PI; hl.layers.set(NOINK); tx.add(hl); }
      tx.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
      this.taxi = tx; T.add(tx);
    }
    // =============== bedroom ===============
    {
      const T = this.groups.room, b = new Batch(), X = 800;
      const wallM = lam("fuRoomWall", () => ({ color: "#6a7aa0" })), wallM2 = lam("fuRoomWall2", () => ({ color: "#7a86a8" }));
      b.add(new THREE.PlaneGeometry(6, 5).rotateX(-Math.PI / 2).translate(X + 0.5, 0, 0), M.floor);
      b.add(boxGeo(V(X - 2.6, 0, -2.6), V(X + 3.6, 2.7, -2.5)), wallM);   // back wall (-z)
      b.add(boxGeo(V(X + 3.5, 0, -2.6), V(X + 3.6, 2.7, 2.6)), wallM2);    // desk wall (+x)
      b.add(boxGeo(V(X - 2.6, 0, 2.5), V(X + 3.6, 2.7, 2.6)), wallM);     // front wall (+z, behind the camera)
      b.add(boxGeo(V(X - 2.6, 0, -2.6), V(X - 2.5, 2.7, 2.6)), wallM2);
      b.add(boxGeo(V(X - 2.6, 2.7, -2.6), V(X + 3.6, 2.8, 2.6)), lam("fuCeil", () => ({ color: "#4a5270" })));
      // desk + chair + monitor
      const [dx, , dz] = DESK;
      b.add(boxGeo(V(dx - 0.42, 0.72, dz - 0.95), V(dx + 0.85, 0.77, dz + 0.95)), M.wood);
      for (const [a, c] of [[-0.38, -0.9], [-0.38, 0.86], [0.8, -0.9], [0.8, 0.86]]) b.add(boxGeo(V(dx + a, 0, dz + c), V(dx + a + 0.05, 0.72, dz + c + 0.05)), M.woodD);
      b.add(boxGeo(V(dx + 0.55, 0.77, dz - 0.12), V(dx + 0.65, 1.0, dz + 0.12)), M.dark);
      b.add(boxGeo(V(dx + 0.5, 0.92, dz - 0.56), V(dx + 0.58, 1.5, dz + 0.56)), M.dark);
      b.add(boxGeo(V(dx - 0.05, 0.77, dz - 0.3), V(dx + 0.15, 0.8, dz + 0.3)), lam("fuKbd", () => ({ color: "#3a3e46" })));
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.54), basic(ctex("fuQuiz", 1024, 576, (g) => quizScreen(g)), 1.35));
      scr.position.set(dx + 0.495, 1.21, dz); scr.rotation.y = -Math.PI / 2; scr.layers.set(NOINK); T.add(scr);
      const [sx, , sz] = SEAT2;
      b.add(boxGeo(V(sx - 0.25, 0.42, sz - 0.25), V(sx + 0.25, 0.48, sz + 0.25)), lam("fuChair", () => ({ color: "#c8423a" })));
      b.add(boxGeo(V(sx - 0.3, 0.48, sz - 0.24), V(sx - 0.25, 1.0, sz + 0.24)), lam("fuChair", () => ({ color: "#c8423a" })));
      b.add(new THREE.CylinderGeometry(0.03, 0.03, 0.42, 8).translate(sx, 0.21, sz), M.iron);
      // bed + quilt on the back wall, window, poster, lamp
      b.add(boxGeo(V(X - 1.9, 0, -2.5), V(X + 0.2, 0.45, -1.5)), M.woodD);
      b.add(boxGeo(V(X - 1.85, 0.45, -2.45), V(X + 0.15, 0.62, -1.55)), lam("fuQuilt", () => ({ map: checker("fuQuiltT", "#3a6ac8", "#5a8ae0", 6) })));
      const win = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.1), basic(nightWin(), 1.0)); win.position.set(X + 1.6, 1.65, -2.49); win.layers.set(NOINK); T.add(win);
      b.add(boxGeo(V(X + 0.95, 1.05, -2.5), V(X + 2.25, 1.1, -2.4)), M.white); b.add(boxGeo(V(X + 1.57, 1.1, -2.5), V(X + 1.63, 2.2, -2.45)), M.white);
      const po = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.84), lam("fuPoster", () => ({ map: poster("fuPosterT", "#c8423a", "GO!") }))); po.position.set(X + 3.49, 1.75, 1.2); po.rotation.y = -Math.PI / 2; T.add(po);
      b.add(new THREE.CylinderGeometry(0.1, 0.12, 0.04, 12).translate(dx + 0.6, 0.79, dz + 0.8), M.dark);
      b.add(new THREE.CylinderGeometry(0.015, 0.015, 0.4, 6).translate(dx + 0.6, 0.99, dz + 0.8), M.dark);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.2, 1.2) })); bulb.position.set(dx + 0.55, 1.17, dz + 0.8); bulb.layers.set(NOINK); T.add(bulb);
      b.add(new THREE.ConeGeometry(0.16, 0.18, 14, 1, true).translate(dx + 0.55, 1.22, dz + 0.8), lam("fuShade", () => ({ color: "#e8a03a", side: THREE.DoubleSide })));
      // a shelf with books
      b.add(boxGeo(V(X + 3.25, 1.75, -1.6), V(X + 3.5, 1.79, -0.6)), M.wood);
      for (let k = 0; k < 7; k++) b.add(boxGeo(V(X + 3.28, 1.79, -1.55 + k * 0.13), V(X + 3.48, 1.98 + (k % 3) * 0.03, -1.45 + k * 0.13)), lam("fuBook" + (k % 4), () => ({ color: ["#c8423a", "#2f7fd8", "#e8a03a", "#2f8a4a"][k % 4] })));
      b.build(T);
    }
    // =============== yard ===============
    {
      const T = this.groups.yard, b = new Batch(), X = -800;
      b.add(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2).translate(X, 0, 0), M.grass);
      b.add(boxGeo(V(X - 7.5, 0, -10), V(X + 7.5, 0.06, -7.2), 1), M.stone); // patio
      house(b, HOUSE.x, HOUSE.z, 0, HOUSE.w, HOUSE.d, HOUSE.h, 0);
      // porch: steps + a little roof on posts
      for (let k = 0; k < 3; k++) b.add(boxGeo(V(X - 1.1, 0, -10 + k * 0), V(X + 1.1, 0.18 * (3 - k), -10 + 0.36 * (k + 1))), M.stone);
      b.add(boxGeo(V(X - 1.5, 2.6, -10), V(X + 1.5, 2.85, -8.45)), lam("fuPorchR", () => ({ color: "#8a4a3a" })));
      for (const s of [-1, 1]) b.add(boxGeo(V(X + s * 1.32 - 0.1, 0, -8.75), V(X + s * 1.32 + 0.1, 2.6, -8.55)), M.white);
      // fence
      for (let x = -15.5; x <= 15.5; x += 0.2) b.add(boxGeo(V(X + x - 0.08, 0, 16), V(X + x + 0.08, 1.55 + 0.06 * Math.sin(x * 9), 16.05)), M.fence);
      for (const s of [-1, 1]) for (let z = -9.5; z <= 16; z += 0.2) b.add(boxGeo(V(X + s * 15.6 - 0.03, 0, z - 0.08), V(X + s * 15.6 + 0.03, 1.55, z + 0.08)), M.fence);
      for (const y of [0.4, 1.2]) { b.add(boxGeo(V(X - 15.6, y, 15.9), V(X + 15.6, y + 0.08, 16)), M.woodD); }
      // trees + bushes
      for (const [x, z, h] of [[-12, 11, 6.5], [11.5, 12.5, 7], [-13, -3, 7.5], [-4, 22, 9], [6, 24, 10], [-18, 26, 11], [20, 20, 9], [0, 34, 12], [-28, 14, 10], [26, 4, 10], [-9, -22, 11], [9, -24, 12]] as const)
        prop(b, {} as Kit, "tree_oak", X + x, 0, z, h, x * 3 + z);
      for (let x = -14; x <= 14; x += 3.2) prop(b, {} as Kit, "plant_bushLarge", X + x, 0, 15.2, 1.1 + 0.3 * Math.sin(x), x);
      // white bench
      const [bx, , bz] = BENCH;
      b.add(boxGeo(V(bx - 0.9, 0.42, bz - 0.22), V(bx + 0.9, 0.48, bz + 0.22)), M.white);
      b.add(boxGeo(V(bx - 0.9, 0.55, bz - 0.26), V(bx + 0.9, 0.95, bz - 0.21)), M.white);
      for (const s of [-1, 1]) b.add(boxGeo(V(bx + s * 0.8 - 0.04, 0, bz - 0.2), V(bx + s * 0.8 + 0.04, 0.42, bz + 0.2)), M.white);
      // picnic table
      const [tx, , tz] = TABLE;
      b.add(boxGeo(V(tx - 1.25, 0.72, tz - 0.48), V(tx + 1.25, 0.78, tz + 0.48)), M.wood);
      for (const s of [-1, 1]) { b.add(boxGeo(V(tx - 1.25, 0.42, tz + s * 0.85 - 0.15), V(tx + 1.25, 0.47, tz + s * 0.85 + 0.15)), M.wood); for (const e of [-1, 1]) b.add(boxGeo(V(tx + e * 1.0 - 0.05, 0, tz + s * 0.45 - 0.05), V(tx + e * 1.0 + 0.05, 0.72, tz + s * 0.45 + 0.05)), M.woodD); }
      for (const e of [-1, 1]) b.add(boxGeo(V(tx + e * 1.0 - 0.05, 0, tz - 0.95), V(tx + e * 1.0 + 0.05, 0.42, tz + 0.95)), M.woodD);
      for (const [px, pz] of [[-0.7, 0.2], [0, -0.2], [0.7, 0.2], [-0.2, 0.25]]) b.add(new THREE.CylinderGeometry(0.13, 0.11, 0.02, 16).translate(tx + px, 0.79, tz + pz), M.white);
      b.add(new THREE.CylinderGeometry(0.05, 0.05, 0.18, 10).translate(tx + 0.35, 0.87, tz - 0.1), lam("fuJug", () => ({ color: "#e8a03a" })));
      // grill (kettle on legs) + side table
      const [gx, , gz] = GRILL;
      b.add(new THREE.SphereGeometry(0.34, 18, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).translate(gx, 0.92, gz), lam("fuGrill", () => ({ color: "#2a2c34", side: THREE.DoubleSide })));
      b.add(new THREE.CylinderGeometry(0.35, 0.35, 0.04, 18).translate(gx, 0.92, gz), M.iron);
      for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2; b.add(new THREE.CylinderGeometry(0.02, 0.02, 0.8, 6).translate(gx + 0.2 * Math.cos(a), 0.4, gz + 0.2 * Math.sin(a)), M.iron); }
      b.add(boxGeo(V(gx + 0.42, 0.78, gz - 0.25), V(gx + 0.95, 0.82, gz + 0.25)), M.wood);
      for (const [a, c] of [[0.45, -0.22], [0.9, -0.22], [0.45, 0.2], [0.9, 0.2]]) b.add(boxGeo(V(gx + a, 0, gz + c), V(gx + a + 0.04, 0.78, gz + c + 0.04)), M.woodD);
      // string-light poles + bicycle-free lawn
      b.build(T);
      // lit windows (night) on the facade at z -10
      this.nightWins = new THREE.Group(); T.add(this.nightWins);
      const wm = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.0, 1.45, 0.75), fog: false });
      const nWin = Math.floor(HOUSE.w / 2.2);
      for (let fl = 0; fl < 2; fl++) for (let i = 0; i < nWin; i++) {
        if (fl === 0 && i === Math.floor(nWin / 2)) continue;
        const x = X - HOUSE.w / 2 + ((i + 0.5) / nWin) * HOUSE.w, y = fl * 2.8 + 0.9 + 0.62;
        const m = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 1.15), wm); m.position.set(x, y, -9.965); m.layers.set(NOINK); this.nightWins.add(m);
      }
      const door = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.5), wm); door.position.set(X, 1.95, -9.96); door.layers.set(NOINK); this.nightWins.add(door);
      // string light bulbs (emissive), shown at golden + night
      this.bulbs = new THREE.Group(); T.add(this.bulbs);
      for (const x of [-803.2, -789.8]) { const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 3.2, 8), M.woodD); pole.position.set(x, 1.6, 6); pole.castShadow = true; this.bulbs.add(pole); }
      const bm = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 2.4, 1.2), fog: false });
      const wire: THREE.Vector3[] = [];
      const span = (a: THREE.Vector3, c: THREE.Vector3, sag: number, n: number) => { for (let i = 0; i <= n; i++) { const u = i / n, p = a.clone().lerp(c, u); p.y -= sag * 4 * u * (1 - u); wire.push(p); { const m = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), bm); m.position.copy(p).y -= 0.06; m.layers.set(NOINK); this.bulbs.add(m); } } };
      span(V(X - 6, 3.4, -9.95), V(-803.2, 3.15, 6), 0.6, 18); span(V(X + 6, 3.4, -9.95), V(-789.8, 3.15, 6), 0.6, 18); span(V(-803.2, 3.15, 6), V(-789.8, 3.15, 6), 0.5, 26);
      for (let i = 0; i + 1 < wire.length; i++) { if (wire[i].distanceTo(wire[i + 1]) > 1.5) continue; const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, wire[i].distanceTo(wire[i + 1]), 4), M.dark);
        seg.position.copy(wire[i]).lerp(wire[i + 1], 0.5); seg.quaternion.setFromUnitVectors(V(0, 1, 0), wire[i + 1].clone().sub(wire[i]).normalize()); this.bulbs.add(seg); }
    }
    // =============== kitchen ===============
    {
      const T = this.groups.kitchen, b = new Batch(), Z = 800;
      const wallM = lam("fuKWall", () => ({ color: "#f0e2c0" }));
      b.add(new THREE.PlaneGeometry(8, 7).rotateX(-Math.PI / 2).translate(0, 0, Z), lam("fuKFloor", () => ({ map: rep(checker("fuKFloorT", "#e8e2d4", "#c8bca8", 4), 4, 4) })));
      b.add(boxGeo(V(-3.6, 0, Z - 3.0), V(3.6, 2.8, Z - 2.9)), wallM);
      for (const s of [-1, 1]) b.add(boxGeo(V(s * 3.6 - 0.05, 0, Z - 3.0), V(s * 3.6 + 0.05, 2.8, Z + 3.5)), wallM);
      b.add(boxGeo(V(-3.6, 0, Z + 3.5), V(3.6, 2.8, Z + 3.6)), wallM);
      b.add(boxGeo(V(-3.6, 2.8, Z - 3.0), V(3.6, 2.9, Z + 3.6)), M.white);
      // counters + upper cabinets along the back wall (x 0..3.5), a window over the sink
      b.add(boxGeo(V(0.0, 0, Z - 2.9), V(3.5, 0.88, Z - 2.3)), lam("fuCab", () => ({ color: "#5a8ab8" })));
      b.add(boxGeo(V(-0.02, 0.88, Z - 2.92), V(3.52, 0.93, Z - 2.26)), lam("fuTop", () => ({ color: "#e8e4dc" })));
      b.add(boxGeo(V(0.0, 1.6, Z - 2.9), V(1.2, 2.3, Z - 2.55)), lam("fuCab", () => ({ color: "#5a8ab8" })));
      b.add(boxGeo(V(2.6, 1.6, Z - 2.9), V(3.5, 2.3, Z - 2.55)), lam("fuCab", () => ({ color: "#5a8ab8" })));
      const kw = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.9), basic(kitchenWin(), 1.15)); kw.position.set(1.9, 1.7, Z - 2.89); kw.layers.set(NOINK); T.add(kw);
      // fridge with the chore chart
      const [fx, , fz] = FRIDGE;
      b.add(boxGeo(V(fx - 0.45, 0, fz - 0.42), V(fx + 0.45, 1.88, fz + 0.32)), lam("fuFridge", () => ({ color: "#e4e8ec" })));
      b.add(boxGeo(V(fx - 0.45, 1.24, fz + 0.32), V(fx + 0.45, 1.27, fz + 0.34)), M.iron);
      b.add(boxGeo(V(fx + 0.34, 0.5, fz + 0.32), V(fx + 0.38, 1.15, fz + 0.37)), M.iron);
      b.add(boxGeo(V(fx + 0.34, 1.36, fz + 0.32), V(fx + 0.38, 1.7, fz + 0.37)), M.iron);
      const ch = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.52), lam("fuChart", () => ({ map: ctex("fuChartT", 512, 640, (g) => choreChart(g)) }))); ch.position.set(fx - 0.05, 0.86, fz + 0.345); T.add(ch);
      for (const [mx, my, mc] of [[-0.28, 1.12, "#e2453c"], [0.17, 1.12, "#2f7fd8"]] as const) b.add(new THREE.CylinderGeometry(0.025, 0.025, 0.02, 10).rotateX(Math.PI / 2).translate(fx + mx, my, fz + 0.355), lam("fuMag" + mc, () => ({ color: mc })));
      // dinner table with a red checkered cloth, plates, cups; pendant lamp
      const [dx, , dz] = DTABLE;
      b.add(boxGeo(V(dx - 0.95, 0.72, dz - 0.75), V(dx + 0.95, 0.77, dz + 0.75)), lam("fuCloth", () => ({ map: rep(checker("fuClothT", "#c8323a", "#f4f0e6", 8), 2, 2) })));
      for (const [a, c] of [[-0.85, -0.65], [0.8, -0.65], [-0.85, 0.6], [0.8, 0.6]]) b.add(boxGeo(V(dx + a, 0, dz + c), V(dx + a + 0.05, 0.72, dz + c + 0.05)), M.woodD);
      for (const [px, pz] of [[-0.05, 0.45], [0.55, -0.4], [-0.6, -0.35]]) { b.add(new THREE.CylinderGeometry(0.15, 0.12, 0.02, 18).translate(dx + px, 0.785, dz + pz), M.white); b.add(new THREE.CylinderGeometry(0.035, 0.035, 0.1, 10).translate(dx + px + 0.22, 0.82, dz + pz), lam("fuCup", () => ({ color: "#2f7fd8" }))); }
      b.add(new THREE.CylinderGeometry(0.012, 0.012, 1.1, 6).translate(dx, 2.35, dz), M.dark);
      b.add(new THREE.ConeGeometry(0.26, 0.22, 16, 1, true).translate(dx, 1.72, dz), lam("fuPend", () => ({ color: "#e8a03a", side: THREE.DoubleSide })));
      const pb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.3, 1.3) })); pb.position.set(dx, 1.64, dz); pb.layers.set(NOINK); T.add(pb);
      for (const [cx, cz] of [[dx - 0.05, dz + 1.05], [dx + 0.6, dz - 1.05], [dx - 0.6, dz - 1.05]]) { b.add(boxGeo(V(cx - 0.2, 0.42, cz - 0.2), V(cx + 0.2, 0.47, cz + 0.2)), M.wood); }
      b.build(T);
    }
    // =============== the room of screens ===============
    {
      const T = this.groups.screens, b = new Batch(), [X, , Z] = SCR;
      b.add(new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2).translate(X, 0, Z), lam("fuScrFloor", () => ({ color: "#1a2030" })));
      b.add(boxGeo(V(X - 12, 0, Z - 6.9), V(X + 12, 9, Z - 6.6)), lam("fuScrWall", () => ({ color: "#141824" })));
      const cols = 11, rows = 6, sw = 1.25, sh = 0.78, gap = 0.12;
      for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
        const x = X + (i - (cols - 1) / 2) * (sw + gap), y = 0.5 + sh / 2 + j * (sh + gap), v = (i * 7 + j * 3) % 24;
        b.add(boxGeo(V(x - sw / 2 - 0.04, y - sh / 2 - 0.04, Z - 6.6), V(x + sw / 2 + 0.04, y + sh / 2 + 0.04, Z - 6.5)), M.dark);
        const m = basic(ctex("fuScr" + v, 512, 320, (g) => futureScreen(g, v)), 1.25); this.screens.push(m);
        const s = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), m); s.position.set(x, y, Z - 6.49); s.layers.set(NOINK); T.add(s);
      }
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

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene, renderH: number) {
    const t = f / FPS, s = SHOTS[id - 1], L = LIGHTS[s.light], SK = SKIES[s.sky];
    const c = camAt(id, f, Q().shake);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    const indoor = s.loc === "room" || s.loc === "kitchen" || s.loc === "screens";
    cam.fov = c.fov; cam.near = indoor ? 0.02 : 0.06; cam.far = 9000; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);
    for (const k of Object.keys(this.groups) as Loc[]) this.groups[k].visible = k === s.loc;
    const sunDir = this.shotSun(id);
    this.hemi.intensity = 0.3;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    const Rr = indoor ? 8 : THREE.MathUtils.clamp(dist * 1.2 + 10, 14, 120);
    const sc0 = indoor ? V(cam.position.x * 0.5 + c.look[0] * 0.5, 1.0, cam.position.z * 0.5 + c.look[2] * 0.5) : focus;
    this.sun.position.copy(sc0).addScaledVector(sunDir, indoor ? 40 : 300); this.sun.target.position.copy(sc0);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = indoor ? 1 : 20; sc.far = indoor ? 90 : 700; sc.updateProjectionMatrix();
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
    // per-place state
    if (s.loc === "street") {
      const tz = id === 1 ? TAXIZ(t) : 400; this.taxi.position.set(TAXI_X, 0, tz); this.taxi.visible = id === 1;
      for (const w of this.taxiWheels) w.rotation.x = tz / 0.36;
      this.lamps.visible = id === 12 || id === 7;
    }
    if (s.loc === "yard") {
      this.nightWins.visible = s.light === "night";
      this.bulbs.visible = s.light === "night" || s.light === "golden";
    }
    if (s.loc === "screens") { const k = id === 14 ? 1.25 * (1 - 0.45 * smooth((t - W.exist) / 0.8)) : 0.7; for (const m of this.screens) m.color.setScalar(k); }
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0), up = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 1);
    const st = stage(id, t, { pos: cam.position, right, up, fov: c.fov, sun: sunDir, renderH });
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
    void DTABLE; void GRILL; void TABLE; void BENCH; void quad;
    return focus;
  }
}
