// FUTURE short: this file started as the Sleeping Dragon cast (kept helpers below); the FUTURE cast + cards are at the end.
// The Sleeping Dragon cast: ORIGINAL bean-head designs (toon.ts rig) and the custom cards the shots need:
// Theo (boy, blue sweater, striped socks), Lily (his little sister, pink dress, signs), the mayor (purple suit, top hat,
// golden socks), guards (navy coats, caps, fuzzy pink slippers, little red flags), townspeople in coloured socks.
// Close-up cards: theoBust (hiccups, hands to the mouth, purple face, upside-down drinking), lilyBust (sign language),
// signing hands, oven mitts, party hats, flags, the lock, the claw-sign glyph, sock feet, notes.
import { Pen, Outfit, Expr, INK, SKINS, mix, mul, shade, SH_SKIN, SH_CLOTH, headBlob, blobPts, thickAngle, DEF_LIGHT, hairBack, hatOn, faceFront, FrontOpts, bodyFront, handsOf, bodySide, rideGeom } from "./toon";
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

// =====================================================================================================================
// FUTURE ("آینده") cast: ORIGINAL bean-head designs. The teen (orange hoodie, jeans, backpack), his little brother
// (red tee), their father (green shirt, red cap), mother, the older teen variant (white shirt / brown jacket), passers-by.
// =====================================================================================================================
export const TEEN: Outfit = { jacket: "#e8713a", pants: "#34508c", boots: "#f4f0e2", hat: "hair", hair: "#4a2c1a", hairStyle: "spiky", skin: "#f3cfae", build: "slim", buttons: "#f6d9b8" };
export const TEEN_W: Outfit = { ...TEEN, jacket: "#f2efe8", buttons: "#c9c4ba" };            // younger version, white shirt
export const TEEN_OLD: Outfit = { ...TEEN, jacket: "#8a5a36", pants: "#2e3440", boots: "#3a2a20", buttons: "#f2efe8", build: "adult" }; // older, brown jacket
export const BRO: Outfit = { jacket: "#d9453c", pants: "#3b5b9a", boots: "#f4f1ea", hat: "hair", hair: "#4a2c1a", skin: "#f6d8bc", build: "kid", buttons: "#ffd0c8" };
export const BRO28: Outfit = { jacket: "#2f3440", pants: "#3b4458", boots: "#1a1a22", hat: "hair", hair: "#4a2c1a", skin: "#f6d8bc", build: "adult", buttons: "#9aa0aa" };
export const DAD: Outfit = { jacket: "#4f8a4a", pants: "#5a4a38", boots: "#3a2a20", hat: "cap", cap: "#c8423a", moustache: "#5a4030", skin: "#f0c09c", build: "stout", buttons: "#e8e2c8" };
export const DAD71: Outfit = { ...DAD, moustache: "#b8b0a8", wrinkles: true, hair: "#c8c2ba" };
export const DAD93: Outfit = { ...DAD, hat: "hair", hair: "#e8e4de", moustache: "#e8e4de", wrinkles: true, build: "thin", jacket: "#7a8a6a" };
export const MOM: Outfit = { jacket: "#e6a24a", pants: "#3f4a6a", boots: "#7a3a2a", hat: "hair", hair: "#7a3e22", hairStyle: "bob", dress: "#3f7fb5", skin: "#f3cfae", build: "slim", buttons: "#fff2d0" };
export const MAN12: Outfit = { jacket: "#5a6a8a", pants: "#2e3440", boots: "#2a2a30", hat: "fedora", skin: "#e8b890", build: "stout", moustache: "#3a2a20", buttons: "#c9ccd6" };

const rr = (x0: number, y0: number, x1: number, y1: number, r: number): P2[] => {
  const o: P2[] = [];
  const c = (cx: number, cy: number, a0: number) => { for (let i = 0; i <= 6; i++) { const a = rad(a0 + i * 15); o.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } };
  c(x1 - r, y0 + r, -90); c(x1 - r, y1 - r, 0); c(x0 + r, y1 - r, 90); c(x0 + r, y0 + r, 180);
  return o;
};
const txt = (p: Pen, s: string, x: number, y: number, px: number, col: string, align: CanvasTextAlign = "center", weight = "bold", font = "sans-serif") => {
  const g = p.g; g.save(); g.font = `${weight} ${px}px ${font}`; g.textAlign = align; g.textBaseline = "middle"; g.fillStyle = col; g.fillText(s, x, y); g.restore();
};

// ---------------- bikes: side view on the WIDE card (1000 x 800 = 2.5 x 2.0 m, ground at y 790) ----------------
const KW = 0.864; // wide units per person-design unit (0.00216 m / 0.0025 m)
export type BikeOpts = { kind: "bike" | "moto"; o: Outfit; phase: number; expr: Expr; blink?: number; helmet?: string; light?: number; seed?: number;
  rider?: boolean; bent?: boolean; col?: string };
/** a rider on a bicycle (kid) or motorbike, profile facing screen-right */
export const bikeCard = (p: Pen, b: BikeOpts) => {
  const g = p.g, seed = b.seed ?? 4, R = rideGeom(b.o, seed);
  const moto = b.kind === "moto", WR = moto ? 118 : 92, WB = moto ? 560 : 360, col = b.col ?? (moto ? "#c8323a" : "#2f7fd8");
  // map the rider's crank centre to the bottom bracket
  const bbx = moto ? 470 : 480, bby = 790 - WR * (moto ? 1.05 : 0.95);
  const ox = bbx - (R.cx - 300) * KW - 300 * KW, oy = bby - R.cy * KW;
  const M = (x: number, y: number): P2 => [ox + x * KW, oy + y * KW];
  const seat = M(300 - 18, R.hipY + 0.1 * R.HH), hand = M(R.hand[0], R.hand[1]);
  const rear: P2 = [bbx - WB * 0.45, 790 - WR], front: P2 = [bbx + WB * 0.55, 790 - WR];
  const wheel = (c: P2, spin: number) => {
    p.ell(c[0], c[1], WR, WR, moto ? "#2a2a30" : "#33343c", 9);
    p.ell(c[0], c[1], WR * 0.78, WR * 0.78, moto ? "#8d949c" : "#d8dde2", 5);
    p.ell(c[0], c[1], WR * 0.7, WR * 0.7, moto ? "#4a4e58" : "rgba(0,0,0,0)", 0);
    for (let k = 0; k < (moto ? 5 : 8); k++) { const a = spin + (k * Math.PI * 2) / (moto ? 5 : 8); p.stroke([[c[0], c[1]], [c[0] + Math.cos(a) * WR * 0.72, c[1] + Math.sin(a) * WR * 0.72]], moto ? 9 : 3, moto ? "#b8bec6" : "#8a9098"); }
    p.dot(c[0], c[1], moto ? 16 : 10, INK); p.dot(c[0], c[1], moto ? 10 : 6, "#c9ccd6");
  };
  const spin = b.phase * Math.PI * 2;
  wheel(rear, spin); wheel(front, spin);
  const head: P2 = [front[0] - (moto ? 70 : 40), Math.min(hand[1] + 18, 790 - WR * 2.1)];
  if (moto) {
    p.line([rear, [bbx, bby]], "#3a3e46", 14); // swing arm
    p.line([front, [head[0] + 8, head[1] + 10]], "#9aa0aa", 16); // fork
    // engine block + exhaust
    p.poly(rr(bbx - 90, bby - 80, bbx + 90, bby + 40, 22), "#4a4e58", 7);
    for (let k = 0; k < 4; k++) p.stroke([[bbx - 70 + k * 40, bby - 66], [bbx - 70 + k * 40, bby + 26]], 6, "#6a707a");
    p.line([[bbx + 40, bby + 30], [rear[0] - 20, bby + 26], [rear[0] - 70, bby - 6]], "#c9ccd6", 18);
    // tank + seat + tail + fenders
    const tankT = Math.min(seat[1], hand[1]) - 10;
    p.poly([[seat[0] + 30, seat[1] + 10], [head[0] - 6, head[1] + 20], [head[0] - 36, tankT - 26], [seat[0] + 70, tankT - 16]], col, 7);
    p.stroke([[seat[0] + 70, tankT - 6], [head[0] - 40, tankT - 18]], 7, mix(col, "#ffffff", 0.45));
    p.poly([[seat[0] - 120, seat[1] - 6], [seat[0] + 40, seat[1] - 14], [seat[0] + 50, seat[1] + 14], [seat[0] - 110, seat[1] + 22]], "#1e1e24", 6);
    p.poly([[rear[0] - 40, rear[1] - WR - 30], [seat[0] - 110, seat[1] + 2], [seat[0] - 90, seat[1] + 30], [rear[0] - 20, rear[1] - WR - 4]], col, 6);
    p.arc(front[0], front[1], WR + 12, WR + 12, 200, 300, 14, col);
    p.ell(head[0] + 30, head[1] + 30, 26, 22, "#fff4c0", 6); // headlight
  } else {
    const tube = (a: P2, c: P2) => p.line([a, c], col, 9);
    tube(rear, [bbx, bby]); tube([bbx, bby], seat); tube(seat, rear); tube([bbx, bby], [head[0], head[1] + 30]); tube([seat[0] + 6, seat[1] + 8], [head[0], head[1] + 6]);
    p.line([front, head], "#8a9098", 8);
    p.poly([[seat[0] - 34, seat[1] - 10], [seat[0] + 30, seat[1] - 12], [seat[0] + 22, seat[1] + 6], [seat[0] - 30, seat[1] + 8]], "#1e1e24", 5);
    p.ell(bbx, bby, 20, 20, "#5a5e68", 5);
  }
  // handlebar to the hands
  p.line([head, [hand[0] + 4, hand[1] + 4]], moto ? "#2a2a30" : "#5a5e68", moto ? 10 : 7);
  if (b.rider !== false) {
    g.save(); g.translate(ox, oy); g.scale(KW, KW);
    bodySide(new Pen(g), b.o, { mode: "ride", phase: b.phase, expr: b.expr, blink: b.blink ?? 0, light: b.light, seed });
    g.restore();
    if (b.helmet) { // helmet over the head (after lean)
      const hc = M(R.head[0], R.head[1]), r0 = R.headR * KW * 1.12;
      p.ell(hc[0] - 4, hc[1] - r0 * 0.18, r0, r0 * 0.92, b.helmet, 7, 160, 380);
      p.poly([[hc[0] - r0, hc[1] - r0 * 0.1], [hc[0] + r0 * 0.98, hc[1] - r0 * 0.12], [hc[0] + r0 * 0.9, hc[1] + r0 * 0.12], [hc[0] - r0 * 0.95, hc[1] + r0 * 0.22]], b.helmet, 6);
      p.poly([[hc[0] + r0 * 0.25, hc[1] - r0 * 0.5], [hc[0] + r0 * 1.02, hc[1] - r0 * 0.42], [hc[0] + r0 * 0.98, hc[1] - r0 * 0.05], [hc[0] + r0 * 0.3, hc[1] - r0 * 0.12]], "rgba(140,200,255,0.8)", 5);
    }
    p.ell(hand[0], hand[1], 9, 9, INK, 0);
  }
};
/** a fallen motorbike wreck on the road (scene 7): bike tipped, bent fork, scattered parts, a scraped helmet. 1000 x 600 */
export const wreckCard = (p: Pen) => {
  const g = p.g;
  g.save(); g.translate(520, 545); g.rotate(rad(-6)); g.translate(-500, -790);
  bikeCard(new Pen(g), { kind: "moto", o: BRO28, phase: 0.1, expr: "neutral", rider: false, col: "#b02e36" });
  g.restore();
  // scrape marks + debris
  for (const [x, y, w, h, c] of [[160, 560, 60, 18, "#9aa0aa"], [840, 570, 40, 22, "#b02e36"], [700, 585, 26, 12, "#fff4c0"], [260, 590, 34, 14, "#4a4e58"], [910, 560, 22, 16, "#c9ccd6"]] as const)
    p.poly([[x, y], [x + w, y - 4], [x + w * 0.8, y + h], [x - 6, y + h * 0.8]], c, 4);
  p.ell(930, 120, 54, 46, "#e8e4de", 6, 180, 360); p.poly([[876, 120], [984, 120], [974, 140], [886, 140]], "#e8e4de", 5); // dropped helmet
  for (const [x0, y0, x1, y1] of [[40, 60, 300, 120], [60, 90, 320, 150]] as const) p.stroke([[x0, y0], [x1, y1]], 8, "rgba(20,20,26,0.55)"); // skid marks
};

// ---------------- hologram panels (additive, cyan) ----------------
export type HoloKind = "moto20" | "rider" | "fall1" | "fall2" | "fall3" | "motoCar" | "house50" | "house" | "car" | "dad71" | "dad93" | "motoNight";
const HOLO_W = 1000, HOLO_H = 680;
const carSide = (p: Pen, x: number, y: number, s: number, col: string) => { // simple sedan profile, wheels on y
  const P = (a: number, b: number): P2 => [x + a * s, y - b * s];
  p.poly([P(-200, 40), P(-190, 110), P(-110, 118), P(-60, 190), P(90, 190), P(150, 118), P(205, 108), P(210, 40)], col, 6);
  p.poly([P(-48, 178), P(-90, 120), P(20, 120), P(20, 178)], "#9fd0ff", 4); p.poly([P(36, 178), P(36, 120), P(132, 120), P(84, 178)], "#9fd0ff", 4);
  for (const wx of [-120, 130]) { p.ell(x + wx * s, y - 38 * s, 44 * s, 44 * s, "#2a2a30", 6); p.ell(x + wx * s, y - 38 * s, 20 * s, 20 * s, "#c9ccd6", 4); }
};
const houseIcon = (p: Pen, x: number, y: number, s: number) => {
  const P = (a: number, b: number): P2 => [x + a * s, y - b * s];
  p.poly([P(-170, 0), P(170, 0), P(170, 200), P(-170, 200)], "#e8dcc4", 7);
  p.poly([P(-200, 190), P(0, 340), P(200, 190)], "#c8644f", 7);
  p.poly([P(-40, 0), P(40, 0), P(40, 120), P(-40, 120)], "#7a4a2a", 5);
  for (const wx of [-120, 120]) p.poly([P(wx - 40, 90), P(wx + 40, 90), P(wx + 40, 160), P(wx - 40, 160)], "#ffe08a", 5);
  p.poly([P(90, 270), P(130, 240), P(130, 330), P(90, 330)], "#9a7a6a", 4);
};
/** content in full colour; holo() turns it into a cyan light picture */
const holoContent = (p: Pen, kind: HoloKind, t: number) => {
  const g = p.g;
  const person = (o: Outfit, x: number, y: number, s: number, fo: FrontOpts) => { g.save(); g.translate(x - 300 * s, y - 975 * s); g.scale(s, s); bodyFront(new Pen(g), o, fo); g.restore(); };
  const bike = (bo: BikeOpts, x: number, y: number, s: number) => { g.save(); g.translate(x - 500 * s, y - 790 * s); g.scale(s, s); bikeCard(new Pen(g), bo); g.restore(); };
  if (kind === "moto20" || kind === "rider" || kind === "motoNight") {
    p.stroke([[60, 600], [940, 600]], 8, "#d8dde2");
    for (let k = 0; k < 6; k++) { const x = ((k * 190 - t * 420) % 1140 + 1140) % 1140 - 80; p.stroke([[x, 640], [x + 90, 640]], 10, "#ffffff"); }
    bike({ kind: "moto", o: BRO28, phase: (t * 2) % 1, expr: kind === "rider" ? "grin" : "neutral", col: "#c8323a" }, 520, 600, 0.62);
    if (kind === "rider") for (let k = 0; k < 5; k++) p.stroke([[120 - k * 10, 330 + k * 40], [260 - k * 20, 330 + k * 40]], 6, "#ffffff"); // speed lines
  } else if (kind === "fall1" || kind === "fall2" || kind === "fall3") {
    // a past fall, and the teen's hand catching him
    if (kind === "fall1") { g.save(); g.translate(520, 600); g.rotate(rad(14)); g.translate(-520, -600); bike({ kind: "bike", o: BRO, phase: 0.3, expr: "shock" }, 520, 600, 0.75); g.restore(); }
    if (kind === "fall2") { p.poly([[620, 620], [660, 120], [720, 120], [760, 620]], "#8a5a3c", 6); p.ell(690, 140, 220, 120, "#5aa83c", 6); person(BRO, 470, 540, 0.42, { mode: "fall", expr: "shock" }); }
    if (kind === "fall3") { p.poly([[330, 600], [640, 600], [640, 616], [330, 616]], "#e2453c", 5); for (const x of [370, 600]) p.ell(x, 628, 14, 14, "#2a2a30", 4); person(BRO, 500, 560, 0.42, { mode: "fall", expr: "shock" }); }
    // the catching hand (from the right)
    p.line([[1000, 330], [760, 380]], "#e8713a", 46); palm(p, 735, 385, 34, "#f3cfae", Math.PI + 0.2, 0.7);
  } else if (kind === "motoCar") {
    p.stroke([[40, 610], [960, 610]], 8, "#d8dde2");
    for (let k = 0; k < 5; k++) p.stroke([[60 + k * 200, 646], [150 + k * 200, 646]], 10, "#ffffff");
    carSide(p, 700, 610, 1.05, "#5a8ad8");
    bike({ kind: "moto", o: BRO28, phase: 0.2, expr: "neutral", helmet: "#f2f0ea", col: "#c8323a" }, 300, 610, 0.55);
  } else if (kind === "house50" || kind === "house") houseIcon(p, 500, 610, 1.35);
  else if (kind === "car") carSide(p, 500, 590, 1.9, "#d84a3a");
  else if (kind === "dad71") {
    person(DAD71, 360, 640, 0.55, { mode: "stand", expr: "nervous", pose: "fist", seed: 2 });
    // heartbeat line: beats, then flat
    const pts: P2[] = [], flat = t > 0.55;
    for (let i = 0; i <= 60; i++) { const x = 560 + i * 7, ph2 = (i % 20) / 20; const bump = !flat || i < 24 ? (ph2 > 0.4 && ph2 < 0.5 ? -120 : ph2 >= 0.5 && ph2 < 0.58 ? 70 : 0) : 0; pts.push([x, 380 + bump]); }
    p.stroke(pts, 9, flat ? "#ff6a6a" : "#ffffff");
  } else if (kind === "dad93") {
    p.poly([[300, 640], [300, 380], [560, 380], [560, 640]], "#7a5a3c", 6); // armchair
    p.poly([[270, 640], [270, 300], [330, 300], [330, 640]], "#6a4a30", 6); p.poly([[530, 640], [530, 420], [590, 420], [590, 640]], "#6a4a30", 6);
    person(DAD93, 430, 650, 0.5, { mode: "sit", expr: "dazed", pose: "limp", seed: 2 });
    p.ell(760, 300, 70, 70, "#f2f0ea", 6); p.stroke([[760, 300], [760, 252]], 6); p.stroke([[760, 300], [796, 316]], 6); // clock on the wall
  }
};
/** a hologram panel 1000 x 680: frame, faint fill, cyan light picture, scanlines, optional label; glitch = red flicker 0..1 */
export const holo = (p: Pen, kind: HoloKind, label: string, t: number, glitch = 0, dim = 0) => {
  const g = p.g, W2 = HOLO_W, H2 = HOLO_H;
  const tint = glitch > 0.5 ? "#ff5a5a" : dim > 0.5 ? "#2a7ab8" : "#45c8ff";
  // content -> offscreen -> grey -> multiply tint -> masked
  const cv = document.createElement("canvas"); cv.width = W2; cv.height = H2;
  const cg = cv.getContext("2d")!; holoContent(new Pen(cg), kind, t);
  const cv2 = document.createElement("canvas"); cv2.width = W2; cv2.height = H2; const c2 = cv2.getContext("2d")!;
  c2.filter = "grayscale(1) brightness(1.7) contrast(1.15)"; c2.drawImage(cv, 0, 0); c2.filter = "none";
  c2.globalCompositeOperation = "multiply"; c2.fillStyle = tint; c2.fillRect(0, 0, W2, H2);
  c2.globalCompositeOperation = "destination-in"; c2.drawImage(cv, 0, 0); c2.globalCompositeOperation = "source-over";
  // panel
  g.save();
  g.fillStyle = glitch > 0.5 ? "rgba(60,8,12,0.5)" : "rgba(4,22,46,0.5)"; p.path(rr(20, 20, W2 - 20, H2 - 20, 40), true); g.fill();
  g.globalAlpha = 0.95; g.drawImage(cv2, glitch > 0 ? Math.sin(t * 90) * 14 * glitch : 0, 0); g.globalAlpha = 1;
  g.shadowColor = tint; g.shadowBlur = 30; g.strokeStyle = tint; g.lineWidth = 10; p.path(rr(20, 20, W2 - 20, H2 - 20, 40), true); g.stroke();
  g.shadowBlur = 0; g.lineWidth = 4; p.path(rr(44, 44, W2 - 44, H2 - 44, 26), true); g.globalAlpha = 0.5; g.stroke(); g.globalAlpha = 1;
  for (const [x, y, sx, sy] of [[44, 44, 1, 1], [W2 - 44, 44, -1, 1], [44, H2 - 44, 1, -1], [W2 - 44, H2 - 44, -1, -1]] as const) { g.lineWidth = 10; g.beginPath(); g.moveTo(x, y + sy * 70); g.lineTo(x, y); g.lineTo(x + sx * 70, y); g.stroke(); }
  if (label) { g.shadowColor = tint; g.shadowBlur = 18; txt(p, label, W2 / 2, 96, 74, "#e8f8ff", "center", "900"); g.shadowBlur = 0; }
  // scanlines
  g.globalCompositeOperation = "destination-out"; g.fillStyle = "rgba(0,0,0,0.35)";
  for (let y = 0; y < H2; y += 7) g.fillRect(0, y, W2, 3);
  const band = ((t * 260) % (H2 + 200)) - 100; g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(0, band, W2, 40);
  g.restore();
};

// ---------------- props / inserts ----------------
/** the computer screen (scene 2): a math quiz, 1024 x 640 */
export const quizScreen = (g: CanvasRenderingContext2D) => {
  const gr = g.createLinearGradient(0, 0, 0, 640); gr.addColorStop(0, "#1e3a6a"); gr.addColorStop(1, "#14284e"); g.fillStyle = gr; g.fillRect(0, 0, 1024, 640);
  g.fillStyle = "#2f6fd0"; g.fillRect(0, 0, 1024, 90); g.fillStyle = "#ffffff"; g.font = "900 56px sans-serif"; g.textBaseline = "middle"; g.fillText("MATH QUIZ", 40, 46);
  g.fillStyle = "#ffd84a"; g.fillText("TOMORROW", 690, 46);
  g.font = "bold 50px sans-serif"; const L = ["1)  3x + 5 = 20", "2)  7 × 8 = ?", "3)  √81 = ?", "4)  12 ÷ 4 + 9 = ?"];
  L.forEach((l, i) => { g.fillStyle = "#e8f0ff"; g.fillText(l, 60, 170 + i * 108); g.strokeStyle = "#6a8ac0"; g.lineWidth = 4; g.strokeRect(700, 135 + i * 108, 260, 70); });
};
/** thought bubble (scene 2): tomorrow's classroom (board + desks + the teen's hand up), 900 x 700 */
export const bubbleClass = (p: Pen) => {
  const g = p.g, pts: P2[] = [];
  for (let i = 0; i < 64; i++) { const a = (i / 64) * Math.PI * 2, k = 1 + 0.07 * Math.cos(a * 9); pts.push([450 + Math.cos(a) * 400 * k, 300 + Math.sin(a) * 250 * k]); }
  p.poly(pts, "#fbf8f1", 12);
  for (const [x, y, r] of [[300, 600, 44], [230, 660, 26], [180, 690, 14]] as const) p.ell(x, y, r, r * 0.8, "#fbf8f1", 8);
  p.clip(pts, () => {
    p.poly([[160, 120], [740, 120], [740, 320], [160, 320]], "#2f5a44", 10);
    txt(p, "TEST  A+", 450, 190, 70, "#f4f0e6", "center", "900");
    txt(p, "3x + 5 = 20  →  x = 5", 450, 270, 40, "#f4f0e6", "center", "bold");
    for (const x of [230, 450, 670]) { p.poly([[x - 90, 400], [x + 90, 400], [x + 80, 440], [x - 80, 440]], "#c49a6a", 6); p.stroke([[x - 70, 440], [x - 70, 520]], 8); p.stroke([[x + 70, 440], [x + 70, 520]], 8); }
    g.save(); g.translate(450 - 300 * 0.34, 520 - 975 * 0.34); g.scale(0.34, 0.34); bodyFront(new Pen(g), TEEN, { mode: "sit", expr: "grin", pose: "raise", back: false, seed: 3 }); g.restore();
  });
};
/** a translucent "ghost" of the fall (scene 3): bike on its side + the kid on the grass (WIDE 1000 x 800) */
export const ghostFall = (p: Pen) => {
  const g = p.g;
  g.save(); g.translate(560, 790); g.rotate(rad(78)); g.translate(-500, -790); bikeCard(new Pen(g), { kind: "bike", o: BRO, phase: 0.2, expr: "shock", rider: false }); g.restore();
  g.save(); g.translate(330, 700); g.rotate(rad(-70)); g.translate(-300 * 0.72, -975 * 0.72); g.scale(0.72, 0.72); bodyFront(new Pen(g), BRO, { mode: "fall", expr: "pained", seed: 4 }); g.restore();
};
/** rock / paper / scissors hand (300 x 300); kind 0 = rock, 2 = scissors */
export const rpsHand = (p: Pen, kind: number, skin: string, sleeve: string) => {
  p.line([[0, 200], [120, 170]], sleeve, 70);
  if (kind === 2) for (const [a, l] of [[-0.35, 150], [0.05, 160]] as const) p.line([[150, 160], [150 + Math.cos(a) * l, 160 + Math.sin(a) * l * 0.9 - 20]], skin, 30);
  p.ell(160, 170, 62, 54, skin, 9);
  for (let k = 0; k < 3; k++) p.arc(190, 140 + k * 26, 26, 14, -80, 80, 5);
};
/** lottery ticket (300 x 200) */
export const ticket = (p: Pen, glow: number) => {
  p.poly(rr(10, 10, 290, 190, 16), "#ffe27a", 7);
  p.poly(rr(10, 10, 290, 64, 14), "#e2453c", 0);
  txt(p, "LOTTO", 150, 38, 40, "#ffffff", "center", "900");
  const ns = ["07", "14", "21", "33", "42"];
  ns.forEach((n, i) => { const x = 46 + i * 52; p.ell(x, 120, 22, 22, glow > 0.5 ? "#fff6c8" : "#ffffff", 4); txt(p, n, x, 121, 22, "#241726", "center", "900"); });
  txt(p, "SAT", 150, 168, 24, "#7a3a2a", "center", "900");
};
/** fridge chore chart (512 x 640) */
export const choreChart = (g: CanvasRenderingContext2D) => {
  g.fillStyle = "#fbf8f1"; g.fillRect(0, 0, 512, 640); g.fillStyle = "#2f7fd8"; g.fillRect(0, 0, 512, 96);
  g.fillStyle = "#ffffff"; g.font = "900 60px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("DISHES", 256, 50);
  const days = ["MON", "TUE", "WED", "THU", "FRI"];
  g.font = "bold 40px sans-serif"; g.textAlign = "left";
  days.forEach((d, i) => { const y = 150 + i * 100; g.fillStyle = "#241726"; g.fillText(d, 30, y); g.strokeStyle = "#c9c4ba"; g.lineWidth = 3; g.beginPath(); g.moveTo(20, y + 48); g.lineTo(492, y + 48); g.stroke();
    g.fillStyle = "#e2453c"; g.font = "900 40px sans-serif"; g.fillText("✓ little bro", 160, y); g.font = "bold 40px sans-serif"; });
};
/** phone in a hand (scene 19), 600 x 1000: contact "Dr E. Brown" with a green call button; press 0..1 = thumb on the button */
export const phoneHand = (p: Pen, press: number) => {
  const skin = "#f3cfae";
  p.line([[40, 1000], [150, 780]], "#e8713a", 150); // sleeve
  p.ell(300, 760, 190, 150, skin, 10); // palm behind
  p.poly(rr(150, 130, 450, 760, 46), "#1e1e24", 10);
  p.poly(rr(168, 160, 432, 732, 30), "#f4f6fa", 0);
  p.ell(300, 300, 72, 72, "#7aa8d8", 6); txt(p, "EB", 300, 302, 56, "#ffffff", "center", "900");
  txt(p, "Dr E. Brown", 300, 420, 40, "#1e1e24", "center", "900");
  txt(p, "Mobile", 300, 466, 28, "#7a7f8a", "center", "bold");
  const r = 54 * (1 - 0.08 * press); p.ell(300, 620, r, r, press > 0.5 ? "#2fb35a" : "#3cc96a", 6);
  p.poly([[276, 600], [294, 596], [302, 616], [292, 626], [306, 644], [318, 636], [330, 650], [322, 664], [290, 652], [268, 616]], "#ffffff", 0);
  // fingers wrapping the left edge + thumb on the right
  for (let k = 0; k < 4; k++) p.ell(140, 520 + k * 66, 30, 26, skin, 8);
  const tx = 470 - 120 * press, ty = 700 - 60 * press;
  p.line([[470, 830], [tx, ty]], skin, 62);
};
/** the dog (WIDE card, profile facing right): wag 0..1 */
export const dogCard = (p: Pen, wag: number, sit = false) => {
  const col = "#b8783a", dark = "#7a4a24";
  const tailA = rad(-40 + 30 * Math.sin(wag * Math.PI * 2));
  p.line([[330, 560], [330 - 110 * Math.cos(tailA), 560 + 110 * Math.sin(tailA) - 40]], col, 26);
  for (const [x, f] of [[370, 1], [640, 1], [400, 0], [610, 0]] as const) p.line([[x, sit && x < 500 ? 640 : 600], [x + (sit && x < 500 ? 40 : 0), 780]], f ? col : dark, 34);
  p.ell(500, 580, 200, 95, col, 10);
  p.ell(700, 470, 95, 85, col, 10); p.ell(785, 495, 52, 38, mix(col, "#f4e6c8", 0.5), 8); p.dot(828, 482, 13);
  p.ell(650, 450, 34, 70, dark, 8, 0, 360, 0.4); p.dot(716, 444, 10); p.stroke([[790, 525], [760, 535]], 5);
};
/** a screen texture on the wall of futures (scene 14), 512 x 320; v = variant */
export const futureScreen = (g: CanvasRenderingContext2D, v: number) => {
  const bgs = ["#2a4a7a", "#3a6a4a", "#7a3a3a", "#5a3a7a", "#2a6a7a", "#7a5a2a", "#3a3a5a", "#6a2a4a"];
  const gr = g.createLinearGradient(0, 0, 0, 320); gr.addColorStop(0, mix(bgs[v % 8], "#ffffff", 0.25)); gr.addColorStop(1, bgs[v % 8]); g.fillStyle = gr; g.fillRect(0, 0, 512, 320);
  const p = new Pen(g);
  const k = v % 6;
  if (k === 0) houseIcon(p, 360, 290, 0.55);
  if (k === 1) carSide(p, 340, 290, 0.6, "#e2453c");
  if (k === 2) { p.poly([[300, 200], [470, 140], [470, 260]], "#f4f0e6", 5); p.stroke([[290, 290], [490, 290]], 6, "#d8dde2"); } // plane-ish
  if (k === 3) { p.ell(380, 170, 70, 70, "#ffd84a", 6); for (let i = 0; i < 8; i++) { const a = i * 0.785; p.stroke([[380 + Math.cos(a) * 85, 170 + Math.sin(a) * 85], [380 + Math.cos(a) * 110, 170 + Math.sin(a) * 110]], 6, "#ffd84a"); } }
  if (k === 4) { p.poly([[320, 120], [440, 120], [440, 290], [320, 290]], "#f4f0e6", 6); p.stroke([[380, 150], [380, 260]], 18, "#e2453c"); p.stroke([[325, 205], [435, 205]], 18, "#e2453c"); }
  if (k === 5) { for (let i = 0; i < 4; i++) p.poly([[300 + i * 45, 290], [300 + i * 45, 290 - 40 - i * 40], [334 + i * 45, 290 - 40 - i * 40], [334 + i * 45, 290]], "#7ad87a", 4); }
  const o = [TEEN_OLD, TEEN_W, { ...TEEN_OLD, jacket: "#3a5a8a" }, { ...TEEN_OLD, jacket: "#f2efe8", hat: "cap", cap: "#2f7fd8" }][v % 4];
  g.save(); g.translate(130 - 300 * 0.27, 315 - 975 * 0.27); g.scale(0.27, 0.27); bodyFront(new Pen(g), o, { mode: "stand", expr: (["smile", "grin", "sad", "nervous", "calm", "neutral"] as Expr[])[v % 6], pose: v % 3 ? "limp" : "pockets", seed: 3 + (v % 3) }); g.restore();
  g.fillStyle = "rgba(255,255,255,0.06)"; for (let y = 0; y < 320; y += 6) g.fillRect(0, y, 512, 2);
};
/** the big counter above the wall (scene 14): 1000 x 220 */
export const counterCard = (p: Pen, n: number, stop: boolean) => {
  const g = p.g;
  g.save(); g.fillStyle = "rgba(10,20,40,0.9)"; p.path(rr(10, 10, 990, 210, 26), true); g.fill();
  g.strokeStyle = stop ? "#ff6a6a" : "#45c8ff"; g.lineWidth = 8; g.shadowColor = g.strokeStyle; g.shadowBlur = 24; g.stroke(); g.shadowBlur = 0; g.restore();
  txt(p, "VERSIONS CHECKED", 500, 62, 44, "#9fd8ff", "center", "900");
  txt(p, n.toLocaleString("en-US"), 500, 150, 96, stop ? "#ff8a8a" : "#ffffff", "center", "900", "monospace");
};
/** a plate of grilled food (scene 20), 300 x 160 */
export const plate = (p: Pen) => {
  p.ell(150, 100, 140, 46, "#f4f6fa", 7);
  p.ell(110, 86, 52, 22, "#8a4a2a", 5); p.ell(190, 90, 50, 20, "#9a5a32", 5);
  for (const x of [150, 175]) p.stroke([[x - 30, 72], [x + 20, 78]], 5, "#3aa04a");
};
// ---------------- busts ----------------
export type Bust2 = { o: Outfit; expr: Expr; lid?: number; look?: number; light?: number; facing?: number; cast?: boolean; collar?: string; seed?: number; tilt?: number };
/** chest-up card (600 x 1000, head at 470): brother with an arm cast in a sling, the older teen (collar) */
export const bust2 = (p: Pen, b: Bust2) => {
  const o = b.o, light = b.light ?? DEF_LIGHT, hx = 300, hy = 470, a = o.build === "kid" ? 140 : 150, u = (2 * a) / 100;
  torsoB(p, o.jacket, 300, 800, o.build === "kid" ? 180 : 200, 190, light, u);
  if (b.collar) { p.poly([[250, 615], [300, 700], [350, 615], [330, 600], [300, 640], [270, 600]], b.collar, 3 * u); }
  bigHead(p, { o, x: hx, y: hy, a, expr: b.expr, lid: b.lid, look: b.look, light, seed: b.seed ?? 4, facing: b.facing, tilt: b.tilt });
  if (b.cast) {
    p.line([[170, 630], [330, 760]], "#e8e4de", 30, true); // sling strap
    p.poly([[150, 770], [180, 700], [470, 710], [470, 790], [190, 810]], "#f4f2ec", 5 * u); // cast across the chest
    for (const x of [240, 320, 400]) p.stroke([[x, 710], [x - 8, 795]], 2 * u, "#c9c4ba");
    p.ell(480, 752, 26 * u * 0.6, 22 * u * 0.6, o.skin!, 3 * u);
  }
};
