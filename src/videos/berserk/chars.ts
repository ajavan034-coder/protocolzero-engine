// Berserk short cast + effect drawings: ORIGINAL bean-head card designs (not the manga's art). Pen API.
// People use toon.ts bodyFront (600 x 1000 design units, soles at y 975); props / creatures / FX have their own canvases.
import { Pen, Outfit, INK, mul, mix } from "./toon";

type P2 = [number, number];
const rad = (d: number) => (d * Math.PI) / 180;
const rnd = (seed: number, k: number) => { const x = Math.sin(seed * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };

// ---------------- cast ----------------
/** the swordsman: tall, broad, spiky black hair, dark iron armour, a strap for the great sword */
export const SWORDSMAN: Outfit = { jacket: "#3b3640", pants: "#2c2a31", boots: "#1f1b20", hat: "hair", hair: "#17131b", hairStyle: "spiky",
  armor: "#565a66", skin: "#f1c6a2", build: "big", scar: true };
export const SWORDSMAN_BRANDED: Outfit = { ...SWORDSMAN, oneEye: true, brand: true, torn: true };
/** the white-haired leader: long white hair, white uniform with gold trim, silver plate, white cape */
export const LEADER: Outfit = { jacket: "#f1f2f6", pants: "#dfe2ea", boots: "#c9ced8", hat: "hair", hair: "#f4f4f8", hairStyle: "long",
  armor: "#c6ccd8", trim: "#d9b257", cape: "#fbfbfd", skin: "#ffe6cf", build: "slim" };
/** the same man after the cell: thin, torn grey clothes, dull hair */
export const PRISONER: Outfit = { jacket: "#8d8993", pants: "#6f6b75", boots: "#5a5660", hat: "hair", hair: "#c9c7cf", hairStyle: "long",
  skin: "#e7cdbd", build: "thin", torn: true };
/** transformed: black armour, white wings come as their own card */
export const GODLIKE: Outfit = { jacket: "#1d1a26", pants: "#15131c", boots: "#0f0d14", hat: "hair", hair: "#ffffff", hairStyle: "long",
  armor: "#2e2a3a", trim: "#8f7bd6", cape: "#2a2236", skin: "#fff1e6", build: "slim" };
/** the fierce captain: short dark bob, darker skin, steel armour */
export const CAPTAIN: Outfit = { jacket: "#5a4a6a", pants: "#3b3346", boots: "#2a2230", hat: "hair", hair: "#1e1620", hairStyle: "bob",
  armor: "#8c93a3", skin: "#b9805e", build: "slim" };
/** mercenaries of the hawk band (varied) */
export const MERC = (v: number): Outfit => {
  const coats = ["#6a5a48", "#4e5a6a", "#6a4a46", "#556048", "#5c5466"];
  const hair = ["#3a2a20", "#1e1a1c", "#7a4a2a", "#c08a4a", "#4a3a30"];
  const skins = ["#f1c6a2", "#e3b090", "#ffd9bd", "#c98d68", "#f5cfae"];
  return { jacket: coats[v % 5], pants: "#3b3640", boots: "#2a2228", hat: v % 3 === 0 ? "cap" : "hair", cap: "#6f747c", hair: hair[v % 5],
    skin: skins[(v * 3) % 5], armor: v % 2 ? "#7c818c" : undefined, moustache: v % 4 === 1 ? "#4a3426" : undefined, build: v % 4 === 2 ? "stout" : "adult" };
};
/** enemy soldiers: crimson tabards, grey caps */
export const FOE = (v: number): Outfit => ({ jacket: "#8a2f34", pants: "#3a3236", boots: "#211b1e", hat: "cap", cap: "#5c616a", armor: "#6c717c",
  skin: ["#f1c6a2", "#e3b090", "#ffd9bd", "#c98d68"][v % 4], moustache: v % 3 === 1 ? "#3a2a20" : undefined });

// ---------------- props ----------------
/** the great sword: a huge plain iron slab, 200 x 1000 canvas, grip at the bottom (pommel y ~985), tip at y ~15 */
export const fxSword = (p: Pen, glint = 0) => {
  const blade: P2[] = [[48, 300], [70, 40], [100, 12], [130, 40], [152, 300], [152, 770], [48, 770]];
  p.poly(blade, "#6d737e", 9);
  p.poly([[100, 30], [128, 52], [146, 300], [146, 765], [100, 765]], "#8f96a1", 0);
  p.stroke([[100, 40], [100, 760]], 4, "#4b5059");
  p.stroke([[64, 90], [58, 300]], 3, "rgba(255,255,255,0.35)");
  if (glint > 0) p.stroke([[132, 120 + 600 * glint], [138, 200 + 600 * glint]], 8, "rgba(255,255,255,0.9)");
  p.poly([[14, 770], [186, 770], [182, 806], [18, 806]], "#3e3a42", 8); // guard
  p.poly([[80, 806], [120, 806], [118, 950], [82, 950]], "#5a3d2c", 7); // grip
  for (let y = 822; y < 950; y += 22) p.stroke([[82, y], [118, y + 10]], 4, "#3a271c");
  p.ell(100, 966, 26, 22, "#3e3a42", 7);
};
/** small egg-shaped stone pendant, 200 x 260; crack 0..1 opens glowing seams */
export const fxPendant = (p: Pen, crack = 0) => {
  p.stroke([[100, 6], [100, 40]], 6, "#2a2228");
  p.ell(100, 36, 14, 12, null, 5);
  p.ell(100, 150, 70, 100, mix("#a7756a", "#3a1a20", crack * 0.5), 8);
  p.ell(78, 112, 20, 26, "rgba(255,255,255,0.18)", 0);
  // carved swirl (our own motif)
  const s: P2[] = []; for (let i = 0; i < 30; i++) { const a = i * 0.42, r = 4 + i * 1.5; s.push([100 + r * Math.cos(a), 150 + r * Math.sin(a) * 1.3]); }
  p.stroke(s, 5, "#5a3236");
  if (crack > 0) {
    const n = 2 + Math.round(crack * 4), col = crack > 0.5 ? "#ffe0c0" : "#ff5a3a";
    for (let k = 0; k < n; k++) {
      const pts: P2[] = [[100, 150]]; let x = 100, y = 150; const a = rad(k * (360 / n) + 20);
      for (let i = 1; i < 5; i++) { x += Math.cos(a) * 18 + (rnd(k, i) - 0.5) * 16; y += Math.sin(a) * 24 + (rnd(k, i + 9) - 0.5) * 16; pts.push([x, y]); }
      p.stroke(pts, 7 + 4 * crack, "#ff3020"); p.stroke(pts, 3, col);
    }
  }
};
/** white horse in profile facing right, 1000 x 800 canvas, hooves at y ~790. phase 0..1 walk cycle */
export const fxHorse = (p: Pen, phase = 0, col = "#f3f2f0") => {
  const sh = mul(col, [0.78, 0.8, 0.88]), two = Math.PI * 2;
  const legs: [number, number][] = [[300, 0], [370, 0.5], [640, 0.25], [700, 0.75]];
  for (const [x, ph] of legs.slice().reverse()) { // far legs darker
    const sw = Math.sin(two * (phase + ph)) * 26, lift = Math.max(0, Math.sin(two * (phase + ph))) * 30;
    const far = x === 370 || x === 700;
    p.line([[x, 470], [x + sw * 0.5, 620 - lift * 0.5], [x + sw, 770 - lift]], far ? sh : col, 34);
    p.poly([[x + sw - 22, 770 - lift], [x + sw + 22, 770 - lift], [x + sw + 24, 792 - lift], [x + sw - 24, 792 - lift]], "#3a3236", 6);
  }
  const tail: P2[] = [[220, 360], [150, 420], [140, 560], [175, 600], [200, 470], [240, 400]];
  p.poly(tail, "#e6e2dc", 9);
  p.ell(500, 420, 250, 120, col, 10); // barrel
  p.ell(470, 470, 210, 60, "rgba(120,120,150,0.18)", 0);
  const neck: P2[] = [[640, 380], [720, 220], [780, 160], [850, 190], [800, 300], [740, 430]];
  p.poly(neck, col, 10);
  const head: P2[] = [[760, 150], [830, 120], [930, 230], [945, 270], [905, 290], [830, 240]];
  p.poly(head, col, 10);
  p.dot(842, 172, 9, INK);
  p.poly([[780, 140], [790, 95], [808, 138]], col, 7); // ear
  const mane: P2[] = [[780, 130], [700, 200], [640, 320], [660, 330], [720, 240], [800, 170]];
  p.poly(mane, "#e9e4dc", 8);
  p.stroke([[910, 262], [930, 262]], 5);
  // saddle + blanket in the band's colours
  p.poly([[400, 300], [600, 300], [610, 420], [390, 420]], "#2c3f6e", 8);
  p.stroke([[390, 400], [610, 400]], 10, "#d9b257");
  p.poly([[430, 270], [570, 270], [585, 320], [415, 320]], "#6a4630", 8);
  p.stroke([[850, 240], [640, 330]], 6, "#5a3d2c"); // rein
};
/** a pair of great white wings, 1200 x 800 canvas, joint at (600, 420); spread 0 (folded) .. 1 (open) */
export const fxWings = (p: Pen, spread = 1, col = "#ffffff") => {
  const sh = "#c9d6ff";
  for (const s of [-1, 1]) {
    const span = 120 + 440 * spread, up = 160 + 200 * spread;
    const tip: P2 = [600 + s * span, 420 - up];
    const outline: P2[] = [[600 + s * 30, 430], [600 + s * span * 0.45, 420 - up * 0.9], tip];
    for (let k = 0; k <= 6; k++) { // feather scallops along the lower edge
      const t = k / 6, x = tip[0] + (600 + s * 60 - tip[0]) * t, y = tip[1] + (700 - tip[1]) * t + Math.sin(t * Math.PI) * 90 * spread;
      outline.push([x + s * 20, y + 40], [x, y]);
    }
    p.poly(outline, col, 10);
    for (let k = 1; k < 6; k++) { const t = k / 6; p.stroke([[600 + s * 50, 460], [tip[0] + (600 + s * 60 - tip[0]) * t + s * 10, tip[1] + (700 - tip[1]) * t + Math.sin(t * Math.PI) * 90 * spread + 10]], 5, sh); }
  }
};
/** twisted demon silhouette (family-safe: pure shadow + two glowing eyes), 400 x 600 canvas */
export const fxDemon = (p: Pen, k: number, phase = 0) => {
  const r = (i: number) => rnd(k + 3, i), sway = Math.sin(phase * Math.PI * 2) * 12;
  const body: P2[] = [[200 + sway, 70], [250 + 30 * r(1), 40 - 40 * r(2)], [255, 110], [300, 160], [360 + 20 * r(3), 330 + sway], [330, 360], [300, 260], [290, 420],
    [320, 590], [260, 590], [210, 470], [160, 590], [95, 590], [120, 420], [110, 260], [70, 360], [40 - 20 * r(4), 330 - sway], [100, 160], [145, 110], [150, 40 - 40 * r(5)]];
  p.poly(body, "#100a14", 0);
  p.poly(body, null, 6);
  p.stroke([[110, 300], [80, 340]], 3, "#3a2246");
  p.ell(170 + sway * 0.5, 120, 11, 6, "#ff4a3a", 0); p.ell(230 + sway * 0.5, 120, 11, 6, "#ff4a3a", 0);
};
/** shadowy clawed hand rising from the ground, 300 x 500 canvas */
export const fxShadowHand = (p: Pen, k: number, curl = 0) => {
  const c = "#120c18";
  p.poly([[110, 500], [100, 300], [80, 230], [200, 230], [190, 300], [190, 500]], c, 0);
  for (let i = 0; i < 4; i++) {
    const bx = 90 + i * 35, a = rad(-100 + i * 18 + curl * 40), L = 140 + 30 * rnd(k, i);
    const mid: P2 = [bx + Math.cos(a) * L * 0.55, 240 + Math.sin(a) * L * 0.55], tip: P2 = [bx + Math.cos(a + curl) * L, 240 + Math.sin(a + curl) * L];
    p.line([[bx, 250], mid, tip], c, 22, false);
  }
  p.line([[80, 300], [30, 240], [20, 170]], c, 22, false);
};
/** a hawk emblem banner (our own crest), 300 x 420 canvas, wave 0..1 */
export const fxHawkBanner = (p: Pen, wave = 0, cloth = "#24396e", torn = 0) => {
  const pts: P2[] = [];
  for (let i = 0; i <= 10; i++) pts.push([20 + i * 26, 20 + 10 * Math.sin(wave * 6.28 + i * 0.7) * (i / 10)]);
  const bot = 360 - torn * 60;
  for (let i = 10; i >= 0; i--) pts.push([20 + i * 26, bot + 10 * Math.sin(wave * 6.28 + i * 0.7) * (i / 10) + (torn && i % 3 === 1 ? -60 * torn : 0) + (i === 5 ? 50 : 0)]);
  p.poly(pts, cloth, 8);
  // stylised hawk: body diamond + two swept wings + tail
  const cx = 150, cy = 170;
  p.poly([[cx, cy - 60], [cx + 18, cy], [cx, cy + 60], [cx - 18, cy]], "#f1e7c8", 0);
  for (const s of [-1, 1]) p.poly([[cx + s * 10, cy - 10], [cx + s * 110, cy - 70], [cx + s * 90, cy - 20], [cx + s * 60, cy + 10]], "#f1e7c8", 0);
  p.poly([[cx - 14, cy + 50], [cx + 14, cy + 50], [cx, cy + 90]], "#f1e7c8", 0);
};
/** fallen helmet + shield on the ground (no bodies), 300 x 200 */
export const fxDebris = (p: Pen, k: number) => {
  p.ell(110, 130, 90, 50, k % 2 ? "#8a2f34" : "#4e5a6a", 7);
  p.ell(110, 130, 30, 18, "#9aa0aa", 5);
  p.ell(220, 150, 48, 34, "#7c818c", 6, 180, 360);
  p.stroke([[172, 150], [268, 150]], 6);
};
/** ring of light shaped like a crown, 600 x 400 canvas (additive) */
export const fxCrown = (p: Pen) => {
  const g = p.g;
  g.save(); g.globalCompositeOperation = "lighter";
  for (const [w, a] of [[60, 0.08], [30, 0.2], [12, 0.6], [5, 1]] as const) {
    g.strokeStyle = `rgba(255,214,120,${a})`; g.lineWidth = w; g.lineJoin = "round"; g.beginPath();
    g.ellipse(300, 290, 230, 60, 0, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.moveTo(80, 270);
    for (let i = 0; i < 5; i++) { const x = 100 + i * 100; g.lineTo(x + 0, 270); g.lineTo(x + 50, 90 + (i === 2 ? -40 : 0)); }
    g.lineTo(520, 270); g.stroke();
  }
  g.restore();
};
