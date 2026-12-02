// The Sleeping Dragon cast: ORIGINAL bean-head designs (toon.ts rig) and the custom cards the shots need:
// Theo (boy, blue sweater, striped socks), Lily (his little sister, pink dress, signs), the mayor (purple suit, top hat,
// golden socks), guards (navy coats, caps, fuzzy pink slippers, little red flags), townspeople in coloured socks.
// Close-up cards: theoBust (hiccups, hands to the mouth, purple face, upside-down drinking), lilyBust (sign language),
// signing hands, oven mitts, party hats, flags, the lock, the claw-sign glyph, sock feet, notes.
import { Pen, Outfit, Expr, INK, SKINS, mix, mul, shade, SH_SKIN, SH_CLOTH, headBlob, blobPts, thickAngle, DEF_LIGHT, hairBack, hatOn, faceFront, FrontOpts, bodyFront, handsOf } from "./toon";
type P2 = [number, number];
const rad = (d: number) => (d * Math.PI) / 180;

// ---------------- outfits ----------------
export const THEO: Outfit = { jacket: "#3d7cc9", pants: "#6a5038", boots: "#f4f0e2", sockStripe: "#d9453c", hat: "hair", hair: "#6a3a20", hairStyle: "spiky", skin: "#f3cfae", build: "kid", buttons: "#f4e6b0" };
export const LILY: Outfit = { jacket: "#f08aa8", pants: "#5a4a66", boots: "#ffd84a", sockStripe: "#ff8a3a", hat: "hair", hair: "#e0782e", hairStyle: "bob", dress: "#f08aa8", skin: "#f6d8bc", build: "kid", buttons: "#fff2f6" };
export const MAYOR: Outfit = { jacket: "#6b3f8f", pants: "#3a2c48", boots: "#e8c45a", sockStripe: "#b8862a", hat: "tophat", sash: "#e8c45a", moustache: "#3a2a20", skin: "#f0c09c", build: "stout", buttons: "#e8c45a" };
export const GUARD = (v: number): Outfit => ({ jacket: ["#36508a", "#2f4778", "#3b5896"][v % 3], pants: "#4a4e5a", boots: "#f6b6d0", slippers: ["#f6b6d0", "#f7c6da", "#efa9c8"][v % 3],
  hat: "cap", cap: "#2a3a66", belt: "#e8d8a0", buttons: "#e8c45a", skin: SKINS[v % 4], build: v % 2 ? "adult" : "big", moustache: v % 3 === 1 ? "#4a3020" : undefined });
const SOCKS = ["#e2453c", "#3f8fd2", "#f2c53a", "#4fae5a", "#9a5ac9", "#ff8a3a", "#f4f1ea", "#e86aa0"];
const COATS = ["#d9a03a", "#4a8f6a", "#c0453c", "#4a6ab0", "#8a5a9a", "#d27a52", "#3f8f8f", "#a8a040", "#6a7a9a", "#c46a8a"];
const HAIRS = ["#5a3b2a", "#2a2228", "#c98a3a", "#8a4a2a", "#e0c070", "#4a3a3a", "#a0a0a8"];
/** townsperson v: coloured socks (no shoes), varied coats, hats and hair */
export const FOLK = (v: number): Outfit => {
  const hats = ["hair", "hair", "cap", "fedora", "bonnet", "hair"];
  const h = hats[v % hats.length];
  return { jacket: COATS[v % COATS.length], pants: ["#3b3f52", "#5a4a3a", "#4a5a6a", "#6a5a7a"][v % 4], boots: SOCKS[(v * 3) % SOCKS.length],
    sockStripe: v % 3 === 0 ? "#ffffff" : v % 3 === 1 ? SOCKS[(v * 3 + 2) % SOCKS.length] : undefined,
    hat: h, hair: HAIRS[v % HAIRS.length], cap: COATS[(v + 4) % COATS.length], hairStyle: v % 5 === 2 ? "long" : v % 7 === 3 ? "bob" : undefined,
    dress: v % 4 === 1 ? COATS[(v + 2) % COATS.length] : undefined, skin: SKINS[v % 4], build: (["adult", "stout", "slim", "adult", "big", "thin"] as const)[v % 6],
    moustache: v % 6 === 4 ? "#4a3020" : undefined };
};
/** rich people in the glass house: fancy coats */
export const RICH = (v: number): Outfit => ({ ...FOLK(v + 3), jacket: ["#7a2a4a", "#2a5a6a", "#8a6a2a", "#4a2a6a"][v % 4], hat: v % 2 ? "tophat" : "hair", sash: v % 3 === 0 ? "#e8c45a" : undefined, build: v % 2 ? "stout" : "slim" });
export const KIDF = (v: number): Outfit => ({ ...FOLK(v + 7), build: "kid", hat: "hair", dress: v % 2 ? COATS[v % COATS.length] : undefined });

// ---------------- small drawing helpers ----------------
const limb = (p: Pen, pts: P2[], w: number, col: string) => { p.stroke(pts, w + 5, INK); p.stroke(pts, w, col); };
/** an open palm with spread fingers; ang = direction the fingers point (canvas radians) */
export const palm = (p: Pen, x: number, y: number, r: number, skin: string, ang: number, spread = 1, curl = 0) => {
  const c = Math.cos(ang), s = Math.sin(ang), px = -s, py = c;
  for (let i = 0; i < 4; i++) {
    const off = (i - 1.5) * 0.42 * r, a = ang + (i - 1.5) * 0.16 * spread, L = r * (1.25 - Math.abs(i - 1.6) * 0.14) * (1 - 0.5 * curl);
    const b: P2 = [x + px * off + c * r * 0.55, y + py * off + s * r * 0.55];
    limb(p, [b, [b[0] + Math.cos(a) * L, b[1] + Math.sin(a) * L]], r * 0.34, skin);
  }
  const ta = ang + 1.35 * spread * (curl > 0.5 ? 0.5 : 1);
  limb(p, [[x + px * r * 0.55, y + py * r * 0.55], [x + px * r * 0.6 + Math.cos(ta) * r * 0.85, y + py * r * 0.6 + Math.sin(ta) * r * 0.85]], r * 0.36, skin);
  p.ell(x, y, r * 0.78, r * 0.7, skin, Math.max(2, r * 0.12), 0, 360, ang);
};
/** a thick quilted oven mitt (the party guests clap in them) */
export const mitt = (p: Pen, x: number, y: number, r: number, col: string, ang = -Math.PI / 2) => {
  const c = Math.cos(ang), s = Math.sin(ang), px = -s, py = c;
  p.ell(x + c * r * 0.25, y + s * r * 0.25, r * 0.95, r * 1.25, col, Math.max(3, r * 0.14), 0, 360, ang + Math.PI / 2);
  p.ell(x + px * r * 0.9 + c * r * 0.1, y + py * r * 0.9 + s * r * 0.1, r * 0.36, r * 0.55, col, Math.max(3, r * 0.12), 0, 360, ang + Math.PI / 2 - 0.5);
  p.stroke([[x - c * r * 0.75 + px * r * 0.7, y - s * r * 0.75 + py * r * 0.7], [x - c * r * 0.75 - px * r * 0.7, y - s * r * 0.75 - py * r * 0.7]], r * 0.32, "#f4f1ea");
  for (let k = -1; k <= 1; k++) p.stroke([[x + px * k * r * 0.4 - c * r * 0.3, y + py * k * r * 0.4 - s * r * 0.3], [x + px * k * r * 0.4 + c * r * 0.9, y + py * k * r * 0.4 + s * r * 0.9]], r * 0.07, mul(col, [0.72, 0.72, 0.78]));
};
/** a little red flag on a stick held at (x, y); wave = 0..1 flutter phase */
export const flag = (p: Pen, x: number, y: number, u: number, wave: number, dir = 1) => {
  const top: P2 = [x + dir * 6 * u, y - 95 * u];
  p.stroke([[x, y + 10 * u], top], 6 * u, INK); p.stroke([[x, y + 10 * u], top], 3.4 * u, "#c89a5a");
  const w = Math.sin(wave * Math.PI * 2), pts: P2[] = [];
  for (let i = 0; i <= 8; i++) { const k = i / 8; pts.push([top[0] + dir * k * 62 * u, top[1] + 4 * u + Math.sin(k * 3 + wave * 6.28) * 7 * u * k + w * 3 * u * k]); }
  for (let i = 8; i >= 0; i--) { const k = i / 8; pts.push([top[0] + dir * k * 62 * u, top[1] + 40 * u - k * 6 * u + Math.sin(k * 3 + wave * 6.28 + 0.6) * 7 * u * k + w * 3 * u * k]); }
  p.poly(pts, "#e2302e", 3.2 * u);
  p.dot(top[0], top[1], 4.5 * u, "#e8c45a");
};
/** paper party cone on the crown */
const partyHat = (p: Pen, x: number, crown: number, u: number, col: string) => {
  p.poly([[x - 26 * u, crown + 10 * u], [x + 26 * u, crown + 10 * u], [x + 2 * u, crown - 62 * u]], col, 3 * u);
  for (const k of [0.3, 0.62]) p.stroke([[x - 26 * u * (1 - k) + 2 * u * k, crown + 10 * u - 72 * u * k], [x + 26 * u * (1 - k) + 2 * u * k, crown + 10 * u - 72 * u * k]], 4 * u, "#fff6c8");
  p.ell(x + 2 * u, crown - 64 * u, 8 * u, 8 * u, "#fff6c8", 2.4 * u);
};

// ---------------- full-body cards (600 x 1000, soles at y 975) ----------------
export type Extra = { flag?: number; mitts?: string; partyHat?: string; signs?: "hello" | "open" | "ask" | "warm"; flagDir?: number };
/** bodyFront + the dragon-town extras drawn at the hands / crown */
export const folkCard = (p: Pen, o: Outfit, fo: FrontOpts, ex: Extra = {}) => {
  bodyFront(p, o, fo);
  if (fo.back) return;
  const h = handsOf(o, fo), u = (o.build === "kid" ? 2.24 : 2.36) * (o.build === "kid" ? 1 : 1);
  const skin = o.skin ?? "#f3cfae";
  if (ex.flag !== undefined) flag(p, h.r[0], h.r[1], u, ex.flag, ex.flagDir ?? 1);
  if (ex.mitts) { mitt(p, h.l[0] - 3 * u, h.l[1], 15 * u, ex.mitts, -Math.PI / 2 - 0.25); mitt(p, h.r[0] + 3 * u, h.r[1], 15 * u, ex.mitts, -Math.PI / 2 + 0.25); }
  if (ex.partyHat) partyHat(p, 300, h.crown, u, ex.partyHat);
  if (ex.signs === "hello") palm(p, h.r[0], h.r[1], 11 * u, skin, -Math.PI / 2 + 0.35, 0.6);
  if (ex.signs === "open" || ex.signs === "warm") { palm(p, h.l[0], h.l[1], 11 * u, skin, -Math.PI / 2 - 0.4, 1); palm(p, h.r[0], h.r[1], 11 * u, skin, -Math.PI / 2 + 0.4, 1); }
  if (ex.signs === "ask") { palm(p, h.l[0], h.l[1], 11 * u, skin, -Math.PI / 2 - 1.1, 0.7, 0.3); palm(p, h.r[0], h.r[1], 11 * u, skin, -Math.PI / 2 + 1.1, 0.7, 0.3); }
};

// ---------------- busts (close-ups): 600 x 1000 card, head big ----------------
type HeadArgs = { o: Outfit; x: number; y: number; a: number; expr: Expr; lid?: number; look?: number; light?: number; seed?: number; tilt?: number; facing?: number; skin?: string };
export const bigHead = (p: Pen, h: HeadArgs) => {
  const light = h.light ?? DEF_LIGHT, thick = thickAngle(light), facing = h.facing ?? 0, seed = h.seed ?? 3;
  const H = { ...headBlob(seed, h.a, facing), rot: rad(h.tilt ?? 0) }, W = 2 * H.a, u = W / 100, ow = 5 * u, skin = h.skin ?? h.o.skin ?? "#f3cfae";
  const o2 = { ...h.o, skin };
  hairBack(p, o2, H, h.x, h.y, light, thick, ow);
  const hp = blobPts(h.x, h.y, H);
  p.shadedFill(hp, skin, mul(skin, SH_SKIN), light, H.a);
  p.inkRing(hp, ow, thick);
  hatOn(p, o2, hp, H, h.x, h.y, light, seed, facing, false);
  faceFront(p, h.x, h.y, W, h.expr, facing, h.look ?? 0, h.lid ?? 0, false, skin, h.o.moustache, false, false, false);
  return { H, u, W };
};
const torsoB = (p: Pen, col: string, cx: number, cy: number, a: number, b: number, light: number, u: number) => {
  const tp = blobPts(cx, cy, { a, b, nTop: 2.4, nBot: 3, egg: 0.08, asym: 0, rot: 0, noise: 0.006, seed: 9 });
  p.gradFill(tp, col, mul(col, SH_CLOTH), light);
  p.inkRing(tp, 5 * u, thickAngle(light));
};
export type TheoBust = { expr: Expr; lid?: number; purple?: number; hands?: "none" | "mouth" | "squeeze" | "glass" | "fists"; puff?: number; light?: number; look?: number;
  blanket?: boolean; tilt?: number; drip?: number };
/** Theo from the chest up (a = 150): hiccups, hands over the mouth, purple face, upside-down drinking (draw then roll the card) */
export const theoBust = (p: Pen, b: TheoBust) => {
  const o = THEO, light = b.light ?? DEF_LIGHT, pu = b.purple ?? 0;
  const skin = pu > 0 ? mix(mix(o.skin!, "#b05ad0", Math.min(1, pu)), "#8a4ab8", Math.max(0, pu - 1) * 0.5) : o.skin!;
  const hx = 300, hy = 470, a = 150, u = (2 * a) / 100;
  torsoB(p, o.jacket, 300, 800, 195, 190, light, u);
  p.stroke([[262, 622], [300, 655], [338, 622]], 4 * u, "#f4e6b0"); // collar
  if (b.blanket) {
    const bl: P2[] = [[40, 1000], [60, 840], [180, 800], [300, 820], [420, 798], [548, 842], [570, 1000]];
    p.poly(bl, "#e8a04a", 5 * u);
    for (const x of [140, 260, 380, 500]) p.stroke([[x, 830], [x - 10, 1000]], 2.5 * u, "#c9802e");
    for (const y of [880, 950]) p.stroke([[50, y], [560, y]], 2.5 * u, "#c9802e");
  }
  const { H } = bigHead(p, { o, x: hx, y: hy, a, expr: b.expr, lid: b.lid, look: b.look, light, seed: 3, tilt: b.tilt, skin });
  const jaw = hy + H.b * 0.55;
  if (b.puff) for (const s of [-1, 1]) p.ell(hx + s * H.a * 0.56, jaw - 12 * u, 15 * u * (0.6 + 0.4 * b.puff), 13 * u * (0.6 + 0.4 * b.puff), mix(skin, "#ff6a8a", 0.12), 2.2 * u);
  const sk = skin, sleeve = mix(o.jacket, INK, 0.25);
  if (b.hands === "mouth") {
    limb(p, [[400, 880], [430, 760], [hx + 20, jaw + 18]], 15 * u, sleeve);
    palm(p, hx + 4, jaw + 8, 20 * u, o.skin!, Math.PI + 0.25, 0.5);
  } else if (b.hands === "squeeze") {
    for (const s of [-1, 1]) {
      limb(p, [[300 + s * 170, 900], [300 + s * 190, 760], [hx + s * 48, jaw + 20]], 15 * u, sleeve);
      palm(p, hx + s * 30, jaw + 10, 19 * u, o.skin!, s > 0 ? Math.PI - 0.15 : 0.15, 0.4);
    }
  } else if (b.hands === "glass") {
    limb(p, [[410, 900], [440, 780], [hx + 52, jaw + 22]], 15 * u, sleeve);
    const gx = hx + 18, gy = jaw + 8;
    p.poly([[gx - 34, gy - 20], [gx + 34, gy - 20], [gx + 26, gy + 70], [gx - 26, gy + 70]], "rgba(200,230,255,0.55)", 3 * u);
    p.poly([[gx - 30, gy - 2], [gx + 30, gy - 2], [gx + 26, gy + 66], [gx - 26, gy + 66]], "rgba(90,170,240,0.6)", 0);
    p.stroke([[gx - 22, gy - 12], [gx - 16, gy + 56]], 3 * u, "rgba(255,255,255,0.7)");
    palm(p, gx + 44, gy + 46, 14 * u, o.skin!, Math.PI - 0.1, 0.3, 0.75);
    for (let k = 0; k < 3; k++) p.stroke([[gx - 10 + k * 10, gy - 22], [gx - 14 + k * 12, gy - 60 - 16 * k]], 3 * u, "rgba(120,190,255,0.85)");
  } else if (b.hands === "fists") {
    for (const s of [-1, 1]) { limb(p, [[300 + s * 160, 900], [300 + s * 200, 840], [300 + s * 180, 760]], 15 * u, sleeve); p.ell(300 + s * 180, 750, 24 * u, 22 * u, o.skin!, 3 * u); }
  }
  void sk;
};
export type LilyBust = { expr: Expr; lid?: number; sign?: "none" | "hello" | "helloOut" | "ask" | "open" | "hug"; light?: number; look?: number; k?: number };
/** Lily from the chest up (a = 145): sign language close-ups */
export const lilyBust = (p: Pen, b: LilyBust) => {
  const o = LILY, light = b.light ?? DEF_LIGHT, hx = 300, hy = 470, a = 145, u = (2 * a) / 100, skin = o.skin!, k = b.k ?? 0;
  torsoB(p, o.jacket, 300, 800, 185, 190, light, u);
  p.ell(300, 622, 50 * u * 0.5, 12 * u * 0.5, "#fff2f6", 2 * u); // collar
  bigHead(p, { o, x: hx, y: hy, a, expr: b.expr, lid: b.lid, look: b.look, light, seed: 5 });
  const sleeve = mix(o.jacket, INK, 0.2);
  if (b.sign === "hello" || b.sign === "helloOut") { // flat hand from the brow outward (a salute)
    const out = b.sign === "helloOut" ? 1 : k, hp: P2 = [hx + 80 + 120 * out, hy - 70 - 20 * out];
    limb(p, [[440, 900], [500 - 20 * out, 720], hp], 14 * u, sleeve);
    palm(p, hp[0], hp[1], 19 * u, skin, -Math.PI / 2 + 0.5 + 0.4 * out, 0.35);
  } else if (b.sign === "ask") { // both palms up, a shrug: why?
    for (const s of [-1, 1]) { const hp: P2 = [300 + s * 190, 700 - 20 * k]; limb(p, [[300 + s * 150, 900], [300 + s * 200, 800], hp], 14 * u, sleeve); palm(p, hp[0], hp[1], 19 * u, skin, -Math.PI / 2 + s * 1.0, 0.8, 0.2); }
  } else if (b.sign === "open") {
    for (const s of [-1, 1]) { const hp: P2 = [300 + s * 175, 600 - 30 * k]; limb(p, [[300 + s * 150, 900], [300 + s * 205, 760], hp], 14 * u, sleeve); palm(p, hp[0], hp[1], 19 * u, skin, -Math.PI / 2 + s * 0.35, 1); }
  }
};

// ---------------- effect drawings ----------------
/** the padlock on the mansion's glass door with the mayor's hand turning the key (512 x 512), k = turn 0..1 */
export const fxLock = (p: Pen, k: number) => {
  p.poly([[0, 0], [512, 0], [512, 512], [0, 512]], "rgba(0,0,0,0)", 0);
  p.arc(256, 210, 90, 100, 180, 360, 34, INK); p.arc(256, 210, 90, 100, 180, 360, 22, "#c9ccd6");
  p.poly([[130, 200], [382, 200], [382, 420], [130, 420]], "#e8c45a", 10);
  p.stroke([[150, 230], [362, 230]], 8, "#fff0a8");
  p.ell(256, 300, 26, 26, INK, 0); p.poly([[244, 300], [268, 300], [262, 360], [250, 360]], INK, 0);
  const a = -Math.PI / 2 + k * Math.PI / 2, kx = 256 + Math.cos(a) * 10, ky = 300;
  p.stroke([[256, 300], [kx + Math.cos(a) * 120, ky + Math.sin(a) * 120]], 18, INK); p.stroke([[256, 300], [kx + Math.cos(a) * 120, ky + Math.sin(a) * 120]], 10, "#c9ccd6");
  const hx = 256 + Math.cos(a) * 150, hy = 300 + Math.sin(a) * 150;
  p.ell(hx, hy, 52, 40, "#f0c09c", 8, 0, 360, a);
  p.stroke([[hx + Math.cos(a) * 40, hy + Math.sin(a) * 40], [hx + Math.cos(a) * 140, hy + Math.sin(a) * 140]], 56, INK);
  p.stroke([[hx + Math.cos(a) * 40, hy + Math.sin(a) * 40], [hx + Math.cos(a) * 140, hy + Math.sin(a) * 140]], 44, "#6b3f8f");
};
/** a music note (fx), kind 0..2 */
export const fxNoteD = (p: Pen, kind: number) => {
  const c = ["#ffd24a", "#ff8ab0", "#8ad0ff"][kind % 3];
  p.ell(50, 150, 34, 26, c, 8, 0, 360, -0.4); p.stroke([[80, 140], [80, 30]], 10, INK);
  if (kind % 2) p.ell(132, 130, 34, 26, c, 8, 0, 360, -0.4), p.stroke([[162, 120], [162, 20]], 10, INK), p.stroke([[80, 30], [162, 20]], 16, INK);
  else p.stroke([[80, 30], [130, 70]], 12, INK);
};
/** a cartoon glass shard (fx 128 x 128), seed varies the shape */
export const fxShard = (p: Pen, seed: number) => {
  const r = (k: number) => { const v = Math.sin(seed * 91.7 + k * 37.1) * 4375.5; return v - Math.floor(v); };
  const pts: P2[] = [[20 + 30 * r(1), 10 + 20 * r(2)], [100 + 20 * r(3), 30 + 30 * r(4)], [70 + 40 * r(5), 118], [10 + 20 * r(6), 80 + 30 * r(7)]];
  p.poly(pts, "rgba(190,230,255,0.85)", 5);
  p.stroke([[pts[0][0] + 10, pts[0][1] + 12], [pts[2][0] - 12, pts[2][1] - 18]], 5, "rgba(255,255,255,0.9)");
};
/** laundry: a shirt / sock / towel on the line (fx 256 x 256) */
export const fxLaundry = (p: Pen, kind: number, col: string) => {
  if (kind === 0) p.poly([[60, 30], [196, 30], [236, 80], [206, 100], [190, 84], [190, 230], [66, 230], [66, 84], [50, 100], [20, 80]], col, 7);
  else if (kind === 1) p.poly([[100, 20], [150, 20], [150, 170], [200, 190], [200, 235], [100, 235]], col, 7);
  else p.poly([[40, 20], [216, 20], [210, 220], [46, 226]], col, 7);
  p.stroke([[30, 22], [226, 22]], 8, mul(col, [0.75, 0.75, 0.8]));
};
/** a candle flame + glow core (fx 64 x 128) */
export const fxCandle = (p: Pen) => { p.poly([[32, 4], [52, 70], [32, 120], [12, 70]], "#ffb43a", 0); p.poly([[32, 40], [42, 80], [32, 112], [22, 80]], "#fff4c0", 0); };
/** the dragon's claw sign 'hello' is posed in 3D (dragon3d.ts); this is the soot puff on the mayor */
export const fxSoot = (p: Pen, k: number) => {
  for (let i = 0; i < 7; i++) { const a = i * 0.9, r = 60 + 40 * k; p.ell(256 + Math.cos(a) * r, 256 + Math.sin(a) * r * 0.7, 70 + 20 * (i % 3), 60, `rgba(60,52,60,${(0.7 * (1 - k)).toFixed(3)})`, 0); }
};
export { shade };
