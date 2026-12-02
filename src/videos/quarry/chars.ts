// Quarry short cast + effect drawings: ORIGINAL bean-head card designs. Pen API.
// People use toon.ts bodyFront (600 x 1000 design units, soles at y 975); the creature, props and FX have their own canvases.
// The creature is pure shadow: a long, thin, black, smoking silhouette with two small pale eyes (scary, never gory).
import { Pen, Outfit, INK, mul, mix } from "./toon";

type P2 = [number, number];
const rad = (d: number) => (d * Math.PI) / 180;
const rnd = (seed: number, k: number) => { const x = Math.sin(seed * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };

// ---------------- cast ----------------
/** the grandfather: long brown coat, felt hat, grey moustache, thin */
export const OLDMAN: Outfit = { jacket: "#6a4e3a", pants: "#3e3a40", boots: "#2a2024", hat: "fedora", cap: "#4c4440", hair: "#c9c6c2",
  dress: "#6a4e3a", moustache: "#d8d4cf", skin: "#efc9ac", build: "thin", wrinkles: true, buttons: "#c9a46a" };
/** the grandfather indoors at night / morning (no hat, grey hair, cardigan) */
export const OLDMAN_HOME: Outfit = { ...OLDMAN, hat: "hair", hairStyle: undefined, hair: "#d4d1cc", dress: undefined, jacket: "#7a6a5a", pants: "#4a4448" };
/** the boy (11): striped red jumper, blue jeans, metal brace on the left leg */
export const BOY: Outfit = { jacket: "#c8453c", pants: "#3b5b9a", boots: "#e9e4da", hat: "hair", hair: "#3a2a22", skin: "#f3cfb0", build: "kid", brace: true };
/** the boy in pyjamas (night window, breakfast) */
export const BOY_PJ: Outfit = { ...BOY, jacket: "#5a7ab8", pants: "#4a62a0", boots: "#e9e4da" };
/** the older boy (16) who ran: green hoodie, grey joggers, white sneakers */
export const TEEN: Outfit = { jacket: "#3f7a52", pants: "#5a5e68", boots: "#f4f4f2", hat: "hair", hair: "#1e1a1c", skin: "#e8bc98", build: "slim", hairStyle: "spiky" };
/** the boy who vanished in the hook (scene 5): yellow raincoat */
export const LOSTBOY: Outfit = { jacket: "#e0b03a", pants: "#3b4a6a", boots: "#6a4a34", hat: "hair", hair: "#6a4028", skin: "#f5d2b4", build: "kid" };
/** townsfolk kids (blindfold practice, school) */
export const KIDS = (v: number, blind = false): Outfit => {
  const coats = ["#d9783a", "#4e7ab5", "#8a5ab0", "#3f9a6a", "#c24a5a", "#d9b23a"];
  const hair = ["#3a2a20", "#1e1a1c", "#7a4a2a", "#c08a4a", "#4a3a30"];
  const skins = ["#f1c6a2", "#e3b090", "#ffd9bd", "#c98d68", "#f5cfae"];
  return { jacket: coats[v % 6], pants: ["#3b4a6a", "#4a3a40", "#3a5a4a"][v % 3], boots: "#2a2228", hat: v % 4 === 3 ? "cap" : "hair", cap: "#3a5a9a",
    hair: hair[v % 5], hairStyle: v % 5 === 2 ? "bob" : undefined, skin: skins[(v * 3) % 5], build: "kid", blindfold: blind ? ["#f2efe6", "#e8d9b0", "#d9e2ee"][v % 3] : undefined };
};
/** grown-ups: fathers, old men of the festival, the crowd */
export const ADULT = (v: number): Outfit => {
  const coats = ["#8a6a4a", "#4a6a9a", "#9a4a42", "#5a7a4a", "#7a5a8a", "#b0803a"];
  const hair = ["#3a2a20", "#5a3a28", "#7a4a2a", "#9a9590", "#4a3a30"];
  const skins = ["#f1c6a2", "#e3b090", "#ffd9bd", "#c98d68", "#f5cfae"];
  return { jacket: coats[v % 6], pants: "#33303a", boots: "#241c20", hat: v % 3 === 0 ? "cap" : "hair", cap: ["#4a4038", "#3a3a48"][v % 2], hair: hair[v % 5],
    skin: skins[(v * 3) % 5], moustache: v % 4 === 1 ? "#4a3426" : undefined, build: v % 4 === 2 ? "stout" : "adult", dress: v % 5 === 4 ? coats[(v + 2) % 6] : undefined };
};
/** old men of the festival: felt hats, grey hair, moustaches */
export const ELDER = (v: number): Outfit => ({ ...OLDMAN, jacket: ["#5a4a3a", "#3e4a5a", "#6a4a40", "#4a4a3a"][v % 4], dress: ["#5a4a3a", "#3e4a5a", "#6a4a40", "#4a4a3a"][v % 4],
  cap: ["#3a3430", "#4c4440", "#2e2e36"][v % 3], hat: v % 3 === 2 ? "cap" : "fedora", moustache: v % 2 ? "#d8d4cf" : undefined, skin: ["#efc9ac", "#e3b090", "#d9a07a"][v % 3] });

// ---------------- the creature ----------------
const BLACK = "#07060a", RIM = "#2c3048", EYE = "#dfe4ee";
/** soft blue rim light along a contour so the black reads against the night */
const rim = (p: Pen, pts: P2[], w: number) => { p.stroke(pts, w + 3, RIM); };
/** bony limb: thin black stroke with a knob at each joint */
const limb = (p: Pen, pts: P2[], w: number) => {
  rim(p, pts, w); p.stroke(pts, w, BLACK);
  for (let i = 1; i < pts.length - 1; i++) p.dot(pts[i][0], pts[i][1], w * 0.75, BLACK);
};
/** long thin hand at h, fingers fanned toward angle a (canvas radians), finger length L */
const claw = (p: Pen, h: P2, a: number, L: number, w: number, spread = 0.5, curl = 0.2) => {
  for (let k = 0; k < 4; k++) {
    const b = a + (k - 1.5) * spread * 0.45, m: P2 = [h[0] + Math.cos(b) * L * 0.55, h[1] + Math.sin(b) * L * 0.55];
    const t: P2 = [m[0] + Math.cos(b + curl) * L * 0.5, m[1] + Math.sin(b + curl) * L * 0.5];
    limb(p, [h, m, t], w * (k === 0 || k === 3 ? 0.55 : 0.65));
  }
  p.dot(h[0], h[1], w * 1.2, BLACK);
};
const eyes = (p: Pen, x: number, y: number, s: number, glow = 1) => {
  for (const d of [-1, 1]) {
    p.g.save(); p.g.globalAlpha = 0.25 * glow; p.ell(x + d * s * 1.6, y, s * 2.2, s * 1.4, EYE, 0); p.g.restore();
    p.ell(x + d * s * 1.6, y, s, s * 0.45, EYE, 0);
  }
};
/** side view, crawling to the RIGHT on all fours, 1200 x 700 canvas, hands/feet on y 690.
 *  phase 0..1 gait, headUp 0 (low, sniffing) .. 1 (neck reared up high, head near the top of the canvas) */
export const fxCreatureSide = (p: Pen, phase = 0, headUp = 0, seed = 1) => {
  const two = Math.PI * 2, G = 690, s1 = Math.sin(two * phase), s2 = Math.sin(two * (phase + 0.5));
  const hip: P2 = [330, 330 + 8 * s1], sh: P2 = [760, 360 - 10 * s2 - 60 * headUp];
  // far limbs first (slightly lighter)
  const legB = (hx: number, ph: number, knee: number): P2[] => { const sw = Math.sin(two * (phase + ph)) * 70, up = Math.max(0, Math.sin(two * (phase + ph))) * 40;
    return [[hx, hip[1]], [hx - 40 + sw * 0.4, knee - up], [hx - 150 + sw, G - 20 - up], [hx - 120 + sw, G - up]]; };
  const armF = (ph: number): P2[] => { const sw = Math.sin(two * (phase + ph)) * 90, up = Math.max(0, Math.sin(two * (phase + ph))) * 50;
    return [[sh[0], sh[1]], [sh[0] + 90 + sw * 0.3, sh[1] + 150 - up * 0.5], [sh[0] + 170 + sw, G - 10 - up]]; };
  const far = legB(hip[0] + 20, 0.5, 120), farA = armF(0);
  limb(p, far, 15); claw(p, farA[2], rad(10), 60, 12, 0.8, 0.5); limb(p, farA, 16);
  // body: a long thin arched spine, ribs pressing through
  const spine: P2[] = [];
  for (let i = 0; i <= 12; i++) { const t = i / 12; spine.push([hip[0] - 40 + (sh[0] - hip[0] + 60) * t, hip[1] + (sh[1] - hip[1]) * t - 70 * Math.sin(Math.PI * t) - 8 * Math.sin(two * (phase + t))]); }
  const belly = spine.map(([x, y], i) => [x, y + 42 - 10 * Math.sin((Math.PI * i) / 12)] as P2).reverse();
  const body = [...spine, ...belly];
  p.g.save(); p.g.lineJoin = "round"; p.path(body, true); p.g.strokeStyle = RIM; p.g.lineWidth = 7; p.g.stroke(); p.g.restore();
  p.poly(body, BLACK, 0);
  for (let k = 1; k < 6; k++) { const [x, y] = spine[3 + k]; p.stroke([[x, y + 10], [x + 6, y + 34]], 3, "#1a1c28"); }
  // neck + head
  const nk: P2 = [sh[0] + 60, sh[1] - 20 - 260 * headUp], hd: P2 = [nk[0] + 70 - 30 * headUp, nk[1] + 30 - 10 * headUp];
  limb(p, [[sh[0] - 10, sh[1] + 10], [sh[0] + 30, sh[1] - 10 - 120 * headUp], nk], 26);
  const K = 1.6, H2 = (dx: number, dy: number): P2 => [hd[0] + dx * K, hd[1] + dy * K]; // the head, 1.6x (reads next to a person's head)
  const head: P2[] = [[nk[0] - 20, nk[1] - 18], H2(-24, -30), H2(10, -32), H2(46, -8), H2(60, 8), H2(40, 18), H2(14, 26), [nk[0] - 6, nk[1] + 26]];
  p.g.save(); p.path(head, true); p.g.strokeStyle = RIM; p.g.lineWidth = 7; p.g.stroke(); p.g.restore();
  p.poly(head, BLACK, 0);
  const [ex, ey] = H2(18, -4);
  p.ell(ex, ey, 9, 4, EYE, 0); p.g.save(); p.g.globalAlpha = 0.25; p.ell(ex, ey, 20, 10, EYE, 0); p.g.restore();
  p.stroke([H2(30, 12), H2(52, 10)], 3, "#1c2030"); // the long mouth line
  // near limbs: hind leg with the knee jutting ABOVE the spine, long front arm with a long hand
  const near = legB(hip[0], 0, 150), nearA = armF(0.5);
  limb(p, near, 18);
  limb(p, nearA, 18); claw(p, nearA[2], rad(5), 70, 13, 0.9, 0.45);
  // a few spiny hairs along the back
  for (let k = 0; k < 7; k++) { const [x, y] = spine[2 + k]; p.stroke([[x, y], [x - 12 + 24 * rnd(seed, k), y - 18 - 16 * rnd(seed, k + 9)]], 3, BLACK); }
};
/** front view, crawling TOWARD the lens, 900 x 800 canvas, hands on y ~780: a gaunt crawler — bony shoulders hunched high,
 *  the head hanging low between them, two long straight arms planted forward, the knees jutting up behind */
export const fxCreatureFront = (p: Pen, phase = 0, lift = 0, seed = 2, back = false) => {
  const two = Math.PI * 2, s = Math.sin(two * phase), c = 450;
  // hind legs: knees up behind the shoulders, feet behind the hands
  for (const d of [-1, 1]) limb(p, [[c + d * 50, 300], [c + d * 175, 150 - 18 * d * s], [c + d * 205, 470], [c + d * 175, 770]], 15);
  // the back rising away from the lens (narrow ribcage, spine knobs)
  const bk: P2[] = [[c - 125, 345], [c - 70, 250], [c - 30, 175 - 20 * lift], [c + 30, 175 - 20 * lift], [c + 70, 250], [c + 125, 345], [c, 380]];
  p.g.save(); p.path(bk, true); p.g.strokeStyle = RIM; p.g.lineWidth = 8; p.g.stroke(); p.g.restore(); p.poly(bk, BLACK, 0);
  for (let k = 0; k < 5; k++) p.dot(c, 205 + k * 28, 6, "#151826");
  for (let k = 0; k < 3; k++) for (const d of [-1, 1]) p.stroke([[c + d * 18, 250 + k * 26], [c + d * (60 - k * 6), 270 + k * 28]], 3, "#161a28");
  // arms: from the hunched shoulders, long and nearly straight, elbows slightly out, hands planted forward
  for (const d of [-1, 1]) {
    const up = Math.max(0, d * s) * 55, sh: P2 = [c + d * 120, 345];
    const pts: P2[] = [sh, [c + d * 205, 545 - up * 0.6], [c + d * 225, 772 - up]];
    limb(p, pts, 21);
    claw(p, pts[2], rad(90 - d * 15), 74, 13, 1.0, d * 0.25);
    p.dot(sh[0], sh[1], 30, BLACK);
  }
  // head: small, long-jawed, hanging low and forward between the shoulders
  const hy = 450 - 110 * lift;
  limb(p, [[c, 360], [c, hy - 30]], 30);
  const head: P2[] = [[c - 48, hy - 34], [c, hy - 56], [c + 48, hy - 34], [c + 40, hy + 30], [c + 16, hy + 76], [c - 16, hy + 76], [c - 40, hy + 30]];
  p.g.save(); p.path(head, true); p.g.strokeStyle = RIM; p.g.lineWidth = 7; p.g.stroke(); p.g.restore(); p.poly(head, BLACK, 0);
  if (!back) eyes(p, c, hy + 4, 9);
  for (let k = 0; k < 7; k++) { const x = c - 96 + k * 32; p.stroke([[x, 330 - 30 * (1 - Math.abs(k - 3) / 3)], [x - 10 + 20 * rnd(seed, k), 300 - 30 * (1 - Math.abs(k - 3) / 3) - 14 * rnd(seed, k + 3)]], 3, BLACK); }
};
/** close-up of one long black hand pressing on the road, 700 x 420 canvas, wrist at the top-left; press 0..1 */
export const fxBigHand = (p: Pen, press = 0, seed = 3) => {
  const wr: P2 = [140, 40], pa: P2 = [330, 260 + 20 * press];
  limb(p, [[0, -40], wr, pa], 70);
  const palm: P2[] = [[250, 200], [420, 210 + 10 * press], [440, 300], [300, 330], [230, 290]];
  p.g.save(); p.path(palm, true); p.g.strokeStyle = RIM; p.g.lineWidth = 8; p.g.stroke(); p.g.restore(); p.poly(palm, BLACK, 0);
  for (let k = 0; k < 4; k++) {
    const b0: P2 = [400 + k * 4, 220 + k * 26], k1: P2 = [520 + k * 10 - 20 * press, 190 + k * 40 - 10 * press], tip: P2 = [650 - k * 12, 300 + k * 30 + 40 * press];
    limb(p, [b0, k1, tip], 20 - k * 1.5);
  }
  limb(p, [[290, 300], [300, 380], [380, 408]], 18); // thumb
  for (let k = 0; k < 3; k++) p.stroke([[300 + k * 30, 240], [320 + k * 30, 290]], 2, "#1c1e2a");
  void seed;
};
/** smoke wisp drifting off the body (dark grey, soft) 200 x 400 */
export const fxWisp = (p: Pen, u: number, seed = 0) => {
  const g = p.g;
  for (let i = 0; i < 5; i++) {
    const t = i / 5, y = 380 - t * 360 - u * 40, x = 100 + Math.sin(t * 5 + seed + u * 3) * 40 * t;
    const gr = g.createRadialGradient(x, y, 0, x, y, 40 + 30 * t);
    gr.addColorStop(0, `rgba(40,42,52,${0.55 * (1 - t) * (1 - u * 0.6)})`); gr.addColorStop(1, "rgba(40,42,52,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 200, 400);
  }
};

// ---------------- props ----------------
/** a pair of empty shoes, laces tied in bows, 400 x 240; kind 0 = brown school shoes, 1 = white sneakers */
export const fxShoes = (p: Pen, kind = 0) => {
  const body = kind ? "#f2f1ec" : "#6a4630", sole = kind ? "#d8d4cc" : "#2a1e18", lace = kind ? "#ffffff" : "#e8dcc0";
  for (const [x, s] of [[110, -1], [285, 1]] as const) {
    const sh: P2[] = [[x - 70, 200], [x - 72, 150], [x - 40, 100], [x + 20, 96], [x + 40, 130], [x + 78, 160], [x + 84, 200]];
    p.poly([[x - 76, 196], [x + 88, 196], [x + 86, 218], [x - 74, 218]], sole, 6);
    p.poly(sh, body, 7);
    if (kind) { p.stroke([[x - 50, 170], [x + 40, 150]], 9, "#c8453c"); p.ell(x + 50, 185, 26, 12, "#e6e3dc", 4); }
    p.ell(x - 14, 108, 30, 12, "#2a2024", 5); // opening
    for (let k = 0; k < 3; k++) p.stroke([[x - 10 + k * 12, 122 + k * 6], [x + 14 + k * 12, 128 + k * 6]], 4, lace);
    p.ell(x + 2 + s * 4, 112, 14, 9, null, 4); p.ell(x + 22 + s * 4, 112, 14, 9, null, 4); // bow loops
    p.stroke([[x + 12, 116], [x + 4, 138]], 3, lace); p.stroke([[x + 12, 116], [x + 22, 140]], 3, lace);
    p.ell(x + 2 + s * 4, 112, 12, 7, null, 0);
  }
};
/** glowing paper lantern, 200 x 300 (string at top) — drawn bright, the world adds the HDR glow */
export const fxLantern = (p: Pen, hue = 0) => {
  const c = ["#ffcf6a", "#ff9a4a", "#ffe08a", "#ff7a5a"][hue % 4];
  p.stroke([[100, 0], [100, 60]], 4);
  p.poly([[70, 60], [130, 60], [130, 76], [70, 76]], "#3a2a22", 4);
  p.ell(100, 160, 78, 92, c, 6);
  for (const d of [-44, 0, 44]) p.arc(100 + d * 0.2, 160, Math.abs(d) * 0.9 + 6, 90, 270 - (d > 0 ? 180 : 0), 450 - (d > 0 ? 180 : 0), 2.5, mul(c, [0.8, 0.7, 0.6]));
  p.ell(100, 150, 40, 50, "rgba(255,255,230,0.6)", 0);
  p.poly([[72, 246], [128, 246], [128, 262], [72, 262]], "#3a2a22", 4);
  p.stroke([[100, 262], [100, 296]], 5, "#c8453c");
};
/** a coffee mug, steaming, 260 x 260 */
export const fxMug = (p: Pen, spill = 0) => {
  p.poly([[60, 70], [180, 70], [172, 230], [68, 230]], "#e6e0d4", 7);
  p.ell(120, 70, 60, 16, "#5a3a26", 6);
  p.ell(200, 140, 30, 42, null, 12);
  p.stroke([[80, 110], [160, 110]], 6, "#c8453c");
  if (spill > 0) p.ell(120 + 40 * spill, 236, 40 + 40 * spill, 8, "#5a3a26", 0);
};
/** an old, shaking hand from the side, 300 x 200 (fingers to the right) */
export const fxOldHand = (p: Pen, skin = "#efc9ac", sleeve = "#7a6a5a") => {
  p.poly([[0, 60], [110, 50], [120, 150], [0, 160]], sleeve, 7);
  p.poly([[110, 64], [210, 58], [262, 86], [266, 118], [210, 136], [116, 140]], skin, 7);
  for (let k = 0; k < 3; k++) p.stroke([[200, 80 + k * 16], [250, 92 + k * 10]], 3, mul(skin, [0.7, 0.6, 0.58]));
  p.stroke([[140, 70], [180, 100]], 2, mul(skin, [0.75, 0.62, 0.6]));
};
/** felt hat held in the hand, 300 x 200 */
export const fxHat = (p: Pen, col = "#4c4440") => {
  p.ell(150, 140, 140, 34, mul(col, [0.85, 0.85, 0.85]), 7);
  p.poly([[70, 140], [80, 50], [150, 64], [220, 50], [230, 140]], col, 7);
  p.poly([[74, 118], [226, 118], [228, 140], [72, 140]], "#231c1c", 0);
};
/** a mailbox on its post, 300 x 600 (base at y 600) */
export const fxMailbox = (p: Pen) => {
  p.poly([[130, 300], [170, 300], [170, 600], [130, 600]], "#5a4030", 7);
  p.poly([[40, 170], [260, 170], [260, 320], [40, 320]], "#3a5a8a", 8);
  p.ell(150, 170, 110, 60, "#3a5a8a", 8, 180, 360);
  p.poly([[262, 190], [282, 190], [282, 250], [262, 250]], "#c8453c", 5);
  p.stroke([[70, 240], [230, 240]], 4, "#2a3a5a");
};
export { mix, INK };
