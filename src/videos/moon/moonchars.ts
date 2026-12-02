// MOON short cast: ORIGINAL bean-head designs (toon.ts rig) + the custom cards the shots need.
// The boy (blond, red plaid shirt), his little sister Ellie (brown bob), Mum (brown hair, pale nightgown), Dad,
// Leo (red hair, yellow jacket), Leo's mum (red hair), the lost children; the night thing (a tall thin figure in Mum's
// nightgown with a far-too-wide grin; stylised, never gory); boy-in-bed cards, the nail-pulling hands, light streak.
import { Pen, Outfit, Expr, INK, mix, mul, SH_SKIN, SH_CLOTH, blobPts, headBlob, thickAngle, DEF_LIGHT, faceFront } from "./toon";
import { bigHead, KIDF } from "./chars";
type P2 = [number, number];

export const HERO: Outfit = { jacket: "#c8323a", plaid: "rgba(70,14,24,0.5)", pants: "#3b4a6a", boots: "#5a3b2a", hat: "hair", hair: "#f2d26a", skin: "#f6d8bc", build: "kid", buttons: "#f4e6d0" };
export const LEO: Outfit = { jacket: "#f2c21a", pants: "#3b5b9a", boots: "#f4f1ea", hat: "hair", hair: "#d8582a", hairStyle: "spiky", skin: "#f6d8bc", build: "kid", buttons: "#b88a10" };
export const SIS: Outfit = { jacket: "#e88aa8", dress: "#e88aa8", pants: "#5a4a66", boots: "#f4e6d0", hat: "hair", hair: "#6a3e22", hairStyle: "bob", skin: "#f6d8bc", build: "kid", buttons: "#fff2f6" };
export const MOM: Outfit = { jacket: "#dfe4ee", dress: "#dfe4ee", pants: "#3f4a6a", boots: "#e8d8c8", hat: "hair", hair: "#6a3e22", hairStyle: "long", skin: "#f3cfae", build: "slim", buttons: "#b8c0d0" };
export const MOM_DAY: Outfit = { ...MOM, jacket: "#8a6a9a", dress: "#5a7ab0", boots: "#5a3a2a", buttons: "#f4e6d0" };
export const DAD: Outfit = { jacket: "#4f6a8a", pants: "#5a4a38", boots: "#3a2a20", hat: "hair", hair: "#5a3a22", moustache: "#5a3a22", skin: "#f0c09c", build: "stout", buttons: "#e8e2c8" };
export const AUNT: Outfit = { jacket: "#3f8a6a", dress: "#3f8a6a", pants: "#3f4a6a", boots: "#5a3a2a", hat: "hair", hair: "#d8582a", hairStyle: "long", skin: "#f6d8bc", build: "slim", buttons: "#f4e6d0" };
export const LOST = (v: number): Outfit => ({ ...KIDF(v), hat: "hair", build: "kid" });

const rad = (d: number) => (d * Math.PI) / 180;
const limb = (p: Pen, pts: P2[], w: number, col: string) => { p.stroke(pts, w + 6, INK); p.stroke(pts, w, col); };

// ---------------- boy in bed: head on the pillow, the quilt pulled up (600 x 1000 card, soles line = card bottom) ----------------
export type BedOpts = { o: Outfit; expr: Expr; lid?: number; look?: number; light?: number; tilt?: number; facing?: number };
export const bedHead = (p: Pen, b: BedOpts) => {
  const light = b.light ?? DEF_LIGHT;
  p.poly([[60, 1000], [60, 770], [540, 770], [540, 1000]], "#f4f0e6", 6); // pillow
  bigHead(p, { o: b.o, x: 300, y: 640, a: 150, expr: b.expr, lid: b.lid, look: b.look, light, seed: 3, tilt: b.tilt, facing: b.facing });
  const q: P2[] = [[0, 1000], [0, 820], [150, 800], [300, 812], [450, 798], [600, 818], [600, 1000]];
  p.poly(q, "#4a6ab0", 7);
  p.clip(q, () => { for (let x = -40; x < 640; x += 90) p.band([[x, 780], [x, 1000]], "#3a5a9a", 34, 0); for (let y = 840; y < 1000; y += 90) p.band([[0, y], [600, y]], "#3a5a9a", 34, 0); });
  p.poly(q, null, 7);
  p.stroke([[20, 822], [580, 820]], 14, "#f4f0e6");
};

// ---------------- the night thing ----------------
const SKIN_M = "#d6d2c4", GOWN = "#dfe4ee", HAIR_M = "#4a2e1e";
/** long stringy hair falling around a small head */
const strands = (p: Pen, cx: number, cy: number, a: number, len: number, sway: number) => {
  for (let i = 0; i < 9; i++) { const x = cx - a * 1.05 + (2.1 * a * i) / 8, w = 9 + 4 * Math.sin(i * 2.3); p.stroke([[x, cy - a * 0.7], [x + sway * 0.3, cy + len * 0.5], [x + sway, cy + len]], w + 5, INK); p.stroke([[x, cy - a * 0.7], [x + sway * 0.3, cy + len * 0.5], [x + sway, cy + len]], w, HAIR_M); }
};
/** the long grin + hanging jaw (`jaw` 0 = a cheek-to-cheek grin, 1 = the jaw hangs to the chest) */
const grin = (p: Pen, cx: number, cy: number, w: number, jaw: number) => {
  const drop = 26 + jaw * 190, top: P2[] = [], bot: P2[] = [];
  for (let i = 0; i <= 16; i++) { const t = i / 16, x = cx - w + 2 * w * t, c = Math.sin(Math.PI * t); top.push([x, cy - 18 + 12 * c]); bot.push([x * (1 - jaw * 0.25) + cx * jaw * 0.25, cy - 18 + (drop + 14) * c ** (1 - jaw * 0.5)]); }
  const pts = [...top, ...bot.reverse()];
  p.poly(pts, "#2a0e18", 5);
  p.clip(pts, () => {
    for (let j = -7; j <= 7; j++) { const x = cx + j * (w / 7.5); p.poly([[x - w / 17, cy - 30], [x + w / 17, cy - 30], [x + w / 22, cy - 2], [x - w / 22, cy - 2]], "#f2eedc", 2.5); }
    for (let j = -6; j <= 6; j++) { const x = cx + j * (w / 7.5) * (1 - jaw * 0.25), yb = cy - 18 + (drop + 14) * Math.sin(Math.PI * (0.5 + j / 15)) ** (1 - jaw * 0.5); p.poly([[x - w / 19, yb + 6], [x + w / 19, yb + 6], [x + w / 24, yb - 22], [x - w / 24, yb - 22]], "#f2eedc", 2.5); }
  });
  p.poly(pts, null, 5);
};
const thinHead = (p: Pen, cx: number, cy: number, a: number, light: number, jaw: number, tilt = 0) => {
  const H = { ...headBlob(7, a, 0), b: a * 1.2, rot: rad(tilt) }, hp = blobPts(cx, cy, H);
  strands(p, cx, cy, a, a * 2.6, 10);
  p.shadedFill(hp, SKIN_M, mul(SKIN_M, SH_SKIN), light, a);
  p.inkRing(hp, 6, thickAngle(light));
  p.clip(hp, () => { p.poly([[cx - a * 1.3, cy - a * 1.6], [cx + a * 1.3, cy - a * 1.6], [cx + a * 1.2, cy - a * 0.5], [cx - a * 1.2, cy - a * 0.5]], HAIR_M, 0); });
  for (const s of [-1, 1]) { p.ell(cx + s * a * 0.36, cy - a * 0.12, a * 0.11, a * 0.13, "#14080c", 0); p.dot(cx + s * a * 0.36 + 3, cy - a * 0.15, a * 0.03, "#f4f0e0"); }
  grin(p, cx, cy + a * 0.42, a * 0.86, jaw);
};
export type MonOpts = { mode: "stand" | "drag" | "recoil" | "crawl"; t: number; light?: number };
/** full body, 600 x 1000 design (soles at 975); stand = in the doorway (arms hang to the floor), drag = jaw to the chest */
export const monster = (p: Pen, o: MonOpts) => {
  const light = o.light ?? DEF_LIGHT, t = o.t;
  if (o.mode === "crawl") return monsterCrawl(p, light, t);
  const jaw = o.mode === "drag" ? 1 : o.mode === "recoil" ? 0.7 : 0.15, sway = 6 * Math.sin(t * 1.7);
  const hx = 300 + sway, hy = o.mode === "recoil" ? 170 : 130, a = 62;
  // legs: thin, bare feet under the gown
  for (const s of [-1, 1]) { limb(p, [[300 + s * 22, 780], [300 + s * 30, 900], [300 + s * 26, 968]], 12, SKIN_M); p.stroke([[300 + s * 26, 970], [300 + s * 58, 974]], 14, INK); p.stroke([[300 + s * 26, 970], [300 + s * 56, 974]], 9, SKIN_M); }
  // the nightgown: narrow shoulders, long to the shins, a lace hem
  const gown: P2[] = [[300 - 62, 270], [300 + 62, 270], [300 + 78, 500], [300 + 96, 820], [300 - 96, 820], [300 - 78, 500]];
  p.gradFill(gown, GOWN, mul(GOWN, SH_CLOTH), light);
  p.clip(gown, () => { for (let k = 0; k < 5; k++) p.stroke([[300 - 50 + k * 25, 300], [300 - 64 + k * 32, 815]], 2.5, mul(GOWN, [0.8, 0.8, 0.86])); p.stroke([[248, 300], [300, 340], [352, 300]], 4, "#c8cede"); });
  p.inkRing(gown, 6, thickAngle(light));
  for (let k = 0; k < 9; k++) p.ell(300 - 92 + k * 23, 822, 12, 8, "#f4f6fa", 3);
  // arms: from the shoulders down past the knees to the floor, long fingers
  const sh = (s: number): P2 => [300 + s * 58, 285];
  const armPts = (s: number): P2[] => o.mode === "recoil"
    ? [sh(s), [300 + s * 150, 230], [300 + s * 120, 120 + 10 * Math.sin(t * 9)]]
    : [sh(s), [300 + s * 122, 560], [300 + s * (134 + 6 * Math.sin(t * 2 + s)), 930]];
  for (const s of [-1, 1]) {
    const pts = armPts(s); limb(p, pts, 13, SKIN_M);
    const [fx, fy] = pts[2];
    for (let k = 0; k < 4; k++) { const ang = o.mode === "recoil" ? -Math.PI / 2 + s * (0.2 + k * 0.22) : Math.PI / 2 + s * (0.15 + k * 0.18); limb(p, [[fx, fy], [fx + Math.cos(ang) * 46, fy + Math.sin(ang) * 46]], 5, SKIN_M); }
  }
  // neck + head (jaw hangs to the chest in "drag")
  p.stroke([[hx - 4, 210], [298, 272]], 26, INK); p.stroke([[hx - 4, 210], [298, 272]], 18, SKIN_M);
  thinHead(p, hx, hy, a, light, jaw, o.mode === "recoil" ? -14 : 6 * Math.sin(t * 1.3));
};
/** on all fours, seen from behind: a hump of nightgown, spidery elbows up, hair spilling forward */
const monsterCrawl = (p: Pen, light: number, t: number) => {
  const ph = Math.sin(t * 5.5), ph2 = Math.sin(t * 5.5 + Math.PI);
  for (const [s, k] of [[-1, ph], [1, ph2]] as const) { // legs (back): knees out, feet near the card bottom
    limb(p, [[300 + s * 40, 760], [300 + s * 170, 720 - 20 * k], [300 + s * 120, 968]], 13, SKIN_M);
  }
  for (const [s, k] of [[-1, ph2], [1, ph]] as const) { // arms (front): elbows high like a spider
    limb(p, [[300 + s * 60, 640], [300 + s * 230, 470 - 30 * k], [300 + s * 200, 960 - 14 * Math.max(0, k)]], 12, SKIN_M);
    for (let f = 0; f < 4; f++) limb(p, [[300 + s * 200, 960], [300 + s * (200 + 14 + 10 * f), 975]], 4, SKIN_M);
  }
  const hump: P2[] = [[300 - 120, 840], [300 - 140, 700], [300 - 90, 590], [300, 560], [300 + 90, 590], [300 + 140, 700], [300 + 120, 840]];
  p.gradFill(hump, GOWN, mul(GOWN, SH_CLOTH), light);
  p.clip(hump, () => { for (let k = 0; k < 6; k++) p.stroke([[300 - 90 + k * 36, 580], [300 - 110 + k * 44, 840]], 2.5, mul(GOWN, [0.8, 0.8, 0.86])); });
  p.inkRing(hump, 6, thickAngle(light));
  for (let k = 0; k < 9; k++) p.ell(300 - 112 + k * 28, 842, 13, 8, "#f4f6fa", 3);
  // back of the head + hair, low and forward
  const hp = blobPts(300, 560, { ...headBlob(7, 62, 0), b: 70, rot: 0 });
  p.shadedFill(hp, HAIR_M, mul(HAIR_M, [0.7, 0.7, 0.8]), light, 62); p.inkRing(hp, 6, thickAngle(light));
  strands(p, 300, 560, 62, 120, -6);
};
/** the grin peeking around a corner: head tilted sideways, long fingers curled on the wall edge (head at x 360) */
export const monsterPeek = (p: Pen, t: number, light = DEF_LIGHT) => {
  const a = 120, cx = 380, cy = 420;
  for (let k = 0; k < 4; k++) { const y = 300 + k * 70; limb(p, [[560, y + 10], [470, y], [452, y + 30]], 11, SKIN_M); }
  p.rot = [rad(-28 + 3 * Math.sin(t * 2)), cx, cy];
  const H = { ...headBlob(7, a, 0), b: a * 1.2, rot: 0 }, hp = blobPts(cx, cy, H);
  strands(p, cx, cy, a, a * 2.2, 30);
  p.shadedFill(hp, SKIN_M, mul(SKIN_M, SH_SKIN), light, a); p.inkRing(hp, 9, thickAngle(light));
  p.clip(hp, () => { p.poly([[cx - a * 1.3, cy - a * 1.6], [cx + a * 1.3, cy - a * 1.6], [cx + a * 1.2, cy - a * 0.55], [cx - a * 1.2, cy - a * 0.55]], HAIR_M, 0); });
  for (const s of [-1, 1]) { p.ell(cx + s * a * 0.36, cy - a * 0.12, a * 0.1, a * 0.12, "#14080c", 0); p.dot(cx + s * a * 0.36 + 4, cy - a * 0.15, a * 0.03, "#f4f0e0"); }
  grin(p, cx, cy + a * 0.42, a * 0.9, 0.05);
  p.rot = null;
};
/** Mum close-up with the far-too-wide grin (600 x 1000, head at 470) */
export const momGrinBust = (p: Pen, lid: number, light = DEF_LIGHT, wide = 1) => {
  const o = MOM, u = 3;
  const tp = blobPts(300, 820, { a: 190, b: 200, nTop: 2.4, nBot: 3, egg: 0.08, asym: 0, rot: 0, noise: 0.006, seed: 9 });
  p.gradFill(tp, o.jacket, mul(o.jacket, SH_CLOTH), light); p.inkRing(tp, 5 * u, thickAngle(light));
  p.stroke([[220, 640], [300, 700], [380, 640]], 4 * u, "#c8cede");
  const { H } = bigHead(p, { o, x: 300, y: 470, a: 150, expr: "neutral", lid, look: 0, light, seed: 5 });
  // cover the small mouth with skin, then the grin, cheek to cheek
  p.ell(300, 470 + 0.2 * 300, 34, 16, o.skin!, 0);
  const W = 2 * H.a;
  grin(p, 300, 470 + 0.18 * W + 10, W * (0.22 + 0.2 * wide), 0);
  for (const s of [-1, 1]) p.arc(300 + s * W * (0.42 + 0.0 * wide), 470 + 0.13 * W, 16, 10, s > 0 ? 200 : -20, s > 0 ? 300 : 80, 3, INK); // cheek creases
};
/** the boy's hands prying a nail out of the bottom board with a screwdriver (300 x 300) */
export const nailHands = (p: Pen, k: number, skin = HERO.skin!) => {
  const sl = "#b02a34";
  limb(p, [[0, 300], [60, 220], [118, 190 - 6 * k]], 34, sl);
  limb(p, [[300, 300], [250, 240], [196, 182 - 14 * k]], 34, sl);
  p.band([[110, 196 - 4 * k], [200, 150 - 22 * k]], "#e8c020", 26, 4, "round");   // handle
  p.band([[200, 150 - 22 * k], [246, 124 - 34 * k]], "#b8c0c8", 9, 3, "round");   // shaft
  p.dot(250, 128 - 28 * k, 10, "#8a8a92");                                         // nail head lifting
  p.stroke([[250, 128 - 28 * k], [250, 150 - 6 * k]], 6, "#6a6a72");
  p.ell(124, 192 - 6 * k, 26, 24, skin, 4); p.ell(194, 176 - 12 * k, 26, 24, skin, 4);
  for (let f = 0; f < 3; f++) p.stroke([[112 + f * 10, 178 - 6 * k], [146 + f * 10, 168 - 8 * k]], 7, INK);
};
/** soft silver streak (use additive) */
export const lightStreak = (p: Pen) => {
  const g = p.g, gr = g.createLinearGradient(0, 0, 512, 0);
  gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.3, "rgba(220,232,255,0.9)"); gr.addColorStop(0.5, "rgba(255,255,255,1)"); gr.addColorStop(0.7, "rgba(220,232,255,0.9)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 512, 64);
  const v = g.createLinearGradient(0, 0, 0, 64); v.addColorStop(0, "rgba(0,0,0,1)"); v.addColorStop(0.5, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(0,0,0,1)");
  g.globalCompositeOperation = "destination-out"; g.fillStyle = v; g.fillRect(0, 0, 512, 64); g.globalCompositeOperation = "source-over";
};
/** tears for the crying mother (small blue drops) */
export const tears = (p: Pen) => { for (const x of [40, 90]) p.poly([[x, 10], [x + 14, 44], [x, 60], [x - 14, 44]], "#8ac8ff", 4); };
export { faceFront, mix };
