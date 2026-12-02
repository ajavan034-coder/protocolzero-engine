// Death Note short cast + effect drawings: ORIGINAL bean-head card designs (Pen API, toon.ts look). None of these copy
// the anime's character designs: the bored student, the gaunt spirit, the crouching detective, the blonde girl, the
// white-haired boy and the detectives are our own. People use toon.ts bodyFront (600 x 1000 design units, soles at
// y 975) or the custom seated / crouched / profile rigs below (same canvas, same units).
import { Pen, Outfit, INK, mul, mix, shade, Expr, blobPts, headBlob, faceFront, faceSide, hatOn, hairBack, SH_SKIN, SH_CLOTH, SH_FELT, thickAngle, DEF_LIGHT } from "./toon";

type P2 = [number, number];
const rad = (d: number) => (d * Math.PI) / 180;
const rnd = (seed: number, k: number) => { const x = Math.sin(seed * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const rot = (q: P2, a: number, c: P2): P2 => { const cs = Math.cos(a), sn = Math.sin(a); return [c[0] + (q[0] - c[0]) * cs - (q[1] - c[1]) * sn, c[1] + (q[0] - c[0]) * sn + (q[1] - c[1]) * cs]; };
const rotAll = (pts: P2[], a: number, c: P2) => pts.map((q) => rot(q, a, c));

// ---------------- cast outfits ----------------
/** the bright, bored student: slate-teal school blazer, chestnut hair, slim */
export const STUDENT: Outfit = { jacket: "#2f5563", pants: "#2e323c", boots: "#2a2228", hat: "hair", hair: "#7a4426", skin: "#f4d2b4", build: "slim", buttons: "#d9c27a" };
/** the student as a young man on the team (grey suit) and in the rain (dark coat) */
export const STUDENT_SUIT: Outfit = { ...STUDENT, jacket: "#6a707e", pants: "#3a3e48", buttons: "#2a2e36" };
export const STUDENT_COAT: Outfit = { ...STUDENT, jacket: "#3c3442", pants: "#2a2a32", buttons: "#1a1a20" };
/** the blonde young woman: lavender coat over a dark dress, long blonde hair */
export const GIRL: Outfit = { jacket: "#b9a2d6", pants: "#2c2632", boots: "#2a2030", hat: "hair", hair: "#f0cf62", hairStyle: "long", dress: "#2f2838", skin: "#f8dcc8", build: "slim", buttons: "#f2e6ff" };
/** the small white-haired boy: white pyjamas, white socks */
export const BOYW: Outfit = { jacket: "#f1f1ee", pants: "#ecebe6", boots: "#f4f4f2", hat: "hair", hair: "#f4f5f8", hairStyle: "bob", skin: "#f8e4d8", build: "kid", buttons: "#c9ccd6" };
/** the criminal on the street: rust hoodie, dark beanie, stubble */
export const CRIMINAL: Outfit = { jacket: "#8a3d32", pants: "#383840", boots: "#22201f", hat: "cap", cap: "#2a2a32", moustache: "#4a3426", skin: "#e3b090", build: "big" };
/** detectives of the team: plain suits */
export const COP = (v: number): Outfit => {
  const coats = ["#3a3f4c", "#5a4a3e", "#2e3a4e", "#4a4a40", "#5c5048", "#38404a"];
  const hair = ["#2a2220", "#4a3428", "#1e1a1c", "#8a8580", "#3a2a22"];
  const skins = ["#f1c6a2", "#e3b090", "#ffd9bd", "#c98d68", "#f5cfae"];
  return { jacket: coats[v % 6], pants: "#2a2a32", boots: "#1c1a1e", hat: "hair", hair: hair[v % 5], skin: skins[(v * 3) % 5], moustache: v % 4 === 1 ? "#3a2a22" : undefined,
    build: v % 3 === 1 ? "stout" : "adult", buttons: "#c9ccd6" };
};
/** city people */
export const PEDESTRIAN = (v: number): Outfit => {
  const coats = ["#8a6a4a", "#4a6a9a", "#9a4a42", "#5a7a4a", "#7a5a8a", "#b0803a", "#3f7a7a", "#c8b07a"];
  const hair = ["#3a2a20", "#5a3a28", "#7a4a2a", "#9a9590", "#1e1a1c", "#c08a4a"];
  const skins = ["#f1c6a2", "#e3b090", "#ffd9bd", "#c98d68", "#f5cfae"];
  return { jacket: coats[v % 8], pants: ["#33303a", "#3b4a6a", "#4a3a40"][v % 3], boots: "#241c20", hat: v % 5 === 0 ? "cap" : "hair", cap: ["#4a4038", "#3a3a48"][v % 2],
    hair: hair[v % 6], hairStyle: v % 6 === 3 ? "long" : v % 7 === 2 ? "bob" : undefined, skin: skins[(v * 3) % 5], build: v % 4 === 2 ? "stout" : "adult",
    dress: v % 6 === 3 ? coats[(v + 3) % 8] : undefined };
};
/** the detective (our own design): oversized grey knit sweater, faded jeans, bare feet, messy blue-black hair, pale */
export const DETECTIVE = { sweater: "#9aa2ae", cuff: "#7a828e", jeans: "#5a6a88", hair: "#1c202c", skin: "#f4e6dc" };
const DET_O: Outfit = { jacket: DETECTIVE.sweater, pants: DETECTIVE.jeans, boots: DETECTIVE.skin, hat: "hair", hair: DETECTIVE.hair, hairStyle: "spiky", skin: DETECTIVE.skin, build: "slim" };

// ---------------- shared rig helpers ----------------
type Head = { o: Outfit; x: number; y: number; a?: number; expr: Expr; lid?: number; look?: number; light?: number; seed?: number; tilt?: number; facing?: number };
/** a profile head facing screen-right (hair via toon hatOn, face via toon faceSide) */
export const sideHead = (p: Pen, h: Head) => {
  const a = h.a ?? 112, seed = h.seed ?? 3, light = h.light ?? DEF_LIGHT, thick = thickAngle(light);
  const H = { ...headBlob(seed, a, 1), asym: 0.12, rot: rad(3 + (h.tilt ?? 0)) }, W = 2 * H.a, u = W / 100, ow = 5 * u, skin = h.o.skin ?? "#f4d2b4";
  const hp = blobPts(h.x, h.y, H);
  p.shadedFill(hp, skin, mul(skin, SH_SKIN), light, H.a);
  p.inkRing(hp, ow, thick);
  hatOn(p, h.o, hp, H, h.x, h.y, light, seed, 1, true);
  faceSide(p, h.x, h.y, W, h.expr, h.lid ?? 0, false, skin, h.o.moustache, h.o.build === "stout");
  return { H, u };
};
/** a front head (slightly turned with `facing`) */
export const frontHead = (p: Pen, h: Head) => {
  const a = h.a ?? 112, seed = h.seed ?? 3, light = h.light ?? DEF_LIGHT, thick = thickAngle(light), facing = h.facing ?? 0;
  const H = { ...headBlob(seed, a, facing), rot: rad(h.tilt ?? 0) }, W = 2 * H.a, u = W / 100, ow = 5 * u, skin = h.o.skin ?? "#f4d2b4";
  hairBack(p, h.o, H, h.x, h.y, light, thick, ow);
  const hp = blobPts(h.x, h.y, H);
  p.shadedFill(hp, skin, mul(skin, SH_SKIN), light, H.a);
  p.inkRing(hp, ow, thick);
  hatOn(p, h.o, hp, H, h.x, h.y, light, seed, facing, false);
  faceFront(p, h.x, h.y, W, h.expr, facing, h.look ?? 0, h.lid ?? 0, false, skin, h.o.moustache, false, false, false);
  return { H, u };
};
/** torso blob with the toon cloth gradient and ink ring */
const torso = (p: Pen, col: string, cx: number, cy: number, a: number, b: number, r: number, light: number, u: number, seed = 5, egg = 0.1) => {
  const tp = blobPts(cx, cy, { a, b, nTop: 2.2, nBot: 2.5, egg, asym: 0.05, rot: r, noise: 0.006, seed });
  p.gradFill(tp, col, mul(col, SH_CLOTH), light);
  p.inkRing(tp, 5 * u, thickAngle(light));
  return tp;
};
const limbS = (p: Pen, pts: P2[], w: number, col: string) => { p.stroke(pts, w + 4, INK); p.stroke(pts, w, col); };
const handS = (p: Pen, x: number, y: number, r: number, skin: string) => p.ell(x, y, r, r * 0.85, skin, Math.max(2, r * 0.28));

// ---------------- the student, profile rigs (facing screen-right) ----------------
export type SideOpts = { pose: "chin" | "write" | "sit" | "stand"; expr: Expr; lid?: number; light?: number; lean?: number; tilt?: number };
export const studentSide = (p: Pen, o: Outfit, s: SideOpts) => {
  const light = s.light ?? DEF_LIGHT, a = 112, u = (2 * a) / 100, HH = 2 * a * 0.94;
  const skin = o.skin ?? "#f4d2b4", armN = mix(o.jacket, INK, 0.35), armF = mix(o.jacket, INK, 0.6), leg = mix(o.pants, INK, 0.3);
  const standing = s.pose === "stand";
  const hip: P2 = standing ? [300, 975 - 1.45 * HH] : [262, 767];
  // legs
  if (standing) {
    limbS(p, [[hip[0] - 4 * u, hip[1]], [hip[0] - 6 * u, 880], [hip[0] - 8 * u, 960]], 11 * u, mix(o.pants, INK, 0.5));
    limbS(p, [[hip[0] + 4 * u, hip[1]], [hip[0] + 6 * u, 880], [hip[0] + 4 * u, 960]], 11 * u, leg);
    p.poly([[hip[0] - 8 * u, 950], [hip[0] + 30 * u, 950], [hip[0] + 32 * u, 975], [hip[0] - 10 * u, 975]], o.boots, 2.5 * u);
  } else {
    limbS(p, [[hip[0], hip[1]], [hip[0] + 190, hip[1] + 6], [hip[0] + 196, 960]], 12 * u, leg);
    p.poly([[hip[0] + 180, 948], [hip[0] + 236, 950], [hip[0] + 238, 975], [hip[0] + 178, 975]], o.boots, 2.5 * u);
  }
  // upper body leans forward about the hip
  const lean = rad((s.pose === "chin" ? 16 : s.pose === "write" ? 24 : 6) + (s.lean ?? 0));
  const tb = 1.12 * HH, chin: P2 = rot([hip[0] + 6 * u, hip[1] - tb], lean, hip), tc: P2 = rot([hip[0] + 2 * u, hip[1] - tb / 2 + 4 * u], lean, hip);
  const sh: P2 = rot([hip[0] + 8 * u, hip[1] - tb + 0.16 * HH], lean, hip);
  // far arm
  const desk = 628;
  if (s.pose === "chin" || s.pose === "write" || s.pose === "sit") limbS(p, [sh, [sh[0] + 30 * u, desk - 10 * u], [sh[0] + 82 * u, desk - 14 * u]], 9 * u, armF);
  torso(p, o.jacket, tc[0], tc[1], 0.34 * 2 * a, tb / 2 + 6 * u, lean, light, u, 7);
  // collar + tie line
  p.stroke([rot([hip[0] + 30 * u, hip[1] - tb + 6 * u], lean, hip), rot([hip[0] + 28 * u, hip[1] - tb + 40 * u], lean, hip)], 3 * u, "#e9e6dc");
  // head
  let hx = chin[0] + 8 * u, hy = chin[1] - 0.47 * HH;
  if (s.pose === "chin") { hx += 6 * u; hy += 6 * u; }
  const tilt = (s.tilt ?? 0) + (s.pose === "write" ? 14 : s.pose === "chin" ? -4 : 0);
  sideHead(p, { o, x: hx, y: hy, expr: s.expr, lid: s.lid, light, seed: 3, tilt });
  // near arm
  if (s.pose === "chin") {
    const el: P2 = [sh[0] + 46 * u, desk - 8 * u], hand: P2 = [hx + 30 * u, hy + 0.5 * HH];
    limbS(p, [sh, el, [hand[0] - 2 * u, hand[1] + 10 * u]], 10 * u, armN);
    p.poly([[hand[0] - 14 * u, hand[1] + 8 * u], [hand[0] + 14 * u, hand[1] - 2 * u], [hand[0] + 18 * u, hand[1] + 10 * u], [hand[0] - 4 * u, hand[1] + 22 * u]], skin, 2.5 * u);
  } else if (s.pose === "write") {
    const el: P2 = [sh[0] + 30 * u, desk - 26 * u], hand: P2 = [sh[0] + 92 * u, desk - 8 * u];
    limbS(p, [sh, el, hand], 10 * u, armN); handS(p, hand[0], hand[1], 9 * u, skin);
    p.stroke([[hand[0] + 4 * u, hand[1] + 4 * u], [hand[0] + 18 * u, hand[1] + 14 * u]], 3 * u, "#1a1a22");
  } else if (s.pose === "sit") {
    const el: P2 = [sh[0] + 20 * u, desk - 14 * u], hand: P2 = [sh[0] + 76 * u, desk - 12 * u];
    limbS(p, [sh, el, hand], 10 * u, armN); handS(p, hand[0], hand[1], 9 * u, skin);
  } else {
    const hand: P2 = [sh[0] + 6 * u, sh[1] + 0.95 * HH];
    limbS(p, [sh, [sh[0] + 4 * u, sh[1] + 0.48 * HH], hand], 10 * u, armN); handS(p, hand[0], hand[1], 9 * u, skin);
  }
};

// ---------------- the detective (crouched on a chair: feet on the seat, knees up) ----------------
export type DetOpts = { view: "front" | "side" | "back"; expr?: Expr; lid?: number; light?: number; lean?: number; eat?: number; fall?: number; look?: number };
const eyeBags = (p: Pen, x: number, y: number, u: number, sep: number) => { for (const s of [-1, 1]) p.arc(x + s * sep, y + 9 * u, 9 * u, 4 * u, 20, 160, 2.2 * u, "#8a7a88"); };
const lolly = (p: Pen, x: number, y: number, u: number, tip: P2) => {
  p.stroke([[x, y], tip], 3.2 * u, "#f4f1ea"); p.stroke([[x, y], tip], 1.4 * u, "#d9d4c8");
  p.ell(tip[0], tip[1], 15 * u, 15 * u, "#ff6f91", 2.6 * u);
  p.arc(tip[0], tip[1], 9 * u, 9 * u, 0, 300, 3.4 * u, "#fff0f4"); p.arc(tip[0], tip[1], 4 * u, 4 * u, 0, 300, 2.4 * u, "#fff0f4");
};
export const detective = (p: Pen, d: DetOpts) => {
  const light = d.light ?? DEF_LIGHT, a = 108, u = (2 * a) / 100, HH = 2 * a * 0.94, D = DETECTIVE;
  const seat = 767, sk = D.skin, sw = D.sweater, swD = mix(sw, INK, 0.3), jn = mix(D.jeans, INK, 0.2), jnD = mix(D.jeans, INK, 0.45);
  if (d.view === "front") {
    // feet on the seat, knees up high, arms around the knees, head low between the shoulders
    for (const s of [-1, 1]) {
      limbS(p, [[300 + s * 46 * u, seat - 40 * u], [300 + s * 40 * u, seat - 150 * u]], 15 * u, s < 0 ? jnD : jn); // shins
      p.poly([[300 + s * 26 * u, seat - 6 * u], [300 + s * 60 * u, seat - 8 * u], [300 + s * 62 * u, seat + 4 * u], [300 + s * 24 * u, seat + 4 * u]], sk, 2.4 * u); // bare feet
      for (let k = 0; k < 4; k++) p.dot(300 + s * (30 + k * 8) * u, seat - 6 * u, 3.4 * u, sk);
    }
    torso(p, sw, 300, seat - 110 * u, 74 * u, 82 * u, 0, light, u, 9, 0.05);
    for (const s of [-1, 1]) p.ell(300 + s * 40 * u, seat - 152 * u, 22 * u, 18 * u, s < 0 ? jnD : jn, 3 * u); // knee caps
    const hc = seat - 214 * u + (d.lean ?? 0) * 10 * u;
    // arms wrap the knees; the right hand lifts the sweet to the mouth when eating
    const e = d.eat ?? 0, fall = d.fall ?? 0;
    if (fall > 0.2) { // collapsing: the sweet drops, the right hand reaches out toward the lens
      const k = Math.min(1, (fall - 0.2) / 0.5), hd: P2 = [300 + (110 + 60 * k) * u, seat - (150 + 40 * k) * u];
      limbS(p, [[300 - 62 * u, seat - 150 * u], [300 - 74 * u, seat - 112 * u], [300 - 34 * u, seat - 142 * u]], 13 * u, swD);
      p.ell(300 - 30 * u, seat - 144 * u, 9 * u, 8 * u, sk, 2.4 * u);
      const { u: hu } = frontHead(p, { o: DET_O, x: 300, y: seat - 214 * u + 18 * fall * u, a, expr: d.expr ?? "shock", lid: d.lid, light, seed: 6, facing: 0, tilt: 16 * fall });
      eyeBags(p, 300, seat - 214 * u + 18 * fall * u, hu, 13 * hu);
      limbS(p, [[300 + 62 * u, seat - 150 * u], [300 + (96 + 30 * k) * u, seat - 150 * u], hd], 13 * u, swD);
      p.ell(hd[0], hd[1], 11 * u, 10 * u, sk, 2.4 * u);
      for (let f = 0; f < 4; f++) p.line([[hd[0] + 6 * u, hd[1] - 6 * u + f * 4 * u], [hd[0] + 20 * u, hd[1] - 14 * u + f * 7 * u]], sk, 4 * u);
      return;
    }
    limbS(p, [[300 - 62 * u, seat - 150 * u], [300 - 74 * u, seat - 112 * u], [300 - 34 * u, seat - 142 * u]], 13 * u, swD);
    p.ell(300 - 30 * u, seat - 144 * u, 9 * u, 8 * u, sk, 2.4 * u);
    const candy: P2 = [300 + (96 - 70 * e) * u, seat - (226 - 30 * e) * u], hand: P2 = [candy[0] + (14 - 6 * e) * u, candy[1] + 44 * u];
    limbS(p, [[300 + 62 * u, seat - 150 * u], [300 + 74 * u, seat - 112 * u + -10 * e * u], [hand[0] + 4 * u, hand[1] + 4 * u]], 13 * u, swD);
    p.ell(hand[0], hand[1], 9 * u, 8 * u, sk, 2.4 * u);
    const { u: hu } = frontHead(p, { o: DET_O, x: 300, y: hc, a, expr: d.expr ?? "neutral", lid: d.lid, look: d.look, light, seed: 6, facing: 0 });
    eyeBags(p, 300, hc, hu, 13 * hu);
    lolly(p, hand[0], hand[1], u, candy);
    return;
  }
  if (d.view === "back") {
    // seen from behind: a hunched grey back, messy hair, the soles of his bare feet under him on the seat
    for (const s of [-1, 1]) p.poly([[300 + s * 20 * u, seat - 2 * u], [300 + s * 58 * u, seat - 4 * u], [300 + s * 56 * u, seat + 6 * u], [300 + s * 22 * u, seat + 6 * u]], mul(sk, [0.92, 0.85, 0.85]), 2.4 * u);
    torso(p, sw, 300, seat - 96 * u, 80 * u, 92 * u, 0, light, u, 9, -0.1);
    p.stroke([[300 - 40 * u, seat - 150 * u], [300, seat - 128 * u], [300 + 40 * u, seat - 150 * u]], 2 * u, mul(sw, [0.75, 0.75, 0.8]));
    const H = { ...headBlob(6, a, 0) }, hc = seat - 196 * u + (d.lean ?? 0) * 12 * u;
    const hp = blobPts(300, hc, H), ow = 5 * u, thick = thickAngle(light);
    for (let k = 0; k < 11; k++) {
      const a0 = rad(150 + k * 24), da = rad(10), L = (0.3 + 0.18 * rnd(6, 40 + k)) * H.a;
      p.poly([[300 + H.a * 0.95 * Math.cos(a0 - da), hc + H.b * 0.95 * Math.sin(a0 - da)], [300 + (H.a + L) * Math.cos(a0), hc + (H.b + L) * Math.sin(a0)],
        [300 + H.a * 0.95 * Math.cos(a0 + da), hc + H.b * 0.95 * Math.sin(a0 + da)], [300, hc]], D.hair, ow);
    }
    p.shadedFill(hp, D.hair, mul(D.hair, SH_FELT), light, H.a, 0.35); p.inkRing(hp, ow, thick);
    p.stroke([[300 - 10 * u, hc - 40 * u], [300 - 4 * u, hc + 20 * u]], 1.4 * u, "#3a4050");
    return;
  }
  // side view (facing screen-right): knees up in front, back curved; lean = head pushed forward toward the other one;
  // fall 0..1 = the upper body slumps forward over the knees and the near arm reaches out
  const fall = d.fall ?? 0, lean = d.lean ?? 0;
  const hip: P2 = [150 - 90 * fall, seat - 14 * u];
  const knee: P2 = [hip[0] + 76 * u, seat - 150 * u], foot: P2 = [hip[0] + 64 * u, seat - 6 * u];
  if (fall < 0.5) {
    limbS(p, [hip, knee, foot], 16 * u, jn);
    p.poly([[foot[0] - 14 * u, foot[1] - 6 * u], [foot[0] + 40 * u, foot[1] - 4 * u], [foot[0] + 42 * u, foot[1] + 8 * u], [foot[0] - 16 * u, foot[1] + 8 * u]], sk, 2.4 * u);
  } else {
    limbS(p, [hip, [hip[0] + 110 * u, seat - 30 * u], [hip[0] + 170 * u, seat + 40 * u]], 16 * u, jn);
    p.poly([[hip[0] + 160 * u, seat + 36 * u], [hip[0] + 205 * u, seat + 46 * u], [hip[0] + 200 * u, seat + 58 * u], [hip[0] + 156 * u, seat + 50 * u]], sk, 2.4 * u);
  }
  const ang = rad(15 + 14 * lean + 40 * fall);
  const tc = rot([hip[0] + 4 * u, hip[1] - 96 * u], ang, hip), sh: P2 = rot([hip[0] + 20 * u, hip[1] - 170 * u], ang, hip);
  // far arm around the knee
  if (fall < 0.3) limbS(p, [sh, [knee[0] - 4 * u, knee[1] + 26 * u], [knee[0] + 18 * u, knee[1] - 4 * u]], 12 * u, mix(sw, INK, 0.5));
  torso(p, sw, tc[0], tc[1], 64 * u, 98 * u, ang, light, u, 9, -0.05);
  const hcp = rot([hip[0] + 40 * u, hip[1] - 236 * u], ang * 0.9, hip);
  const { u: hu } = sideHead(p, { o: DET_O, x: hcp[0], y: hcp[1], a, expr: d.expr ?? "neutral", lid: d.lid, light, seed: 6, tilt: 10 + 30 * fall });
  if (fall < 0.6) p.arc(hcp[0] + 27 * hu, hcp[1] + 9 * hu, 9 * hu, 4 * hu, 20, 160, 2.2 * hu, "#8a7a88");
  if (fall < 0.3) {
    limbS(p, [sh, [knee[0] - 10 * u, knee[1] + 10 * u], [knee[0] + 24 * u, knee[1] - 14 * u]], 13 * u, swD); // near arm over the knee
    p.ell(knee[0] + 26 * u, knee[1] - 16 * u, 9 * u, 8 * u, sk, 2.4 * u);
  } else { // the near arm reaches out
    const reach = Math.min(1, (fall - 0.3) / 0.4), hand: P2 = rot([sh[0] + (90 + 60 * reach) * u, sh[1] - (60 * reach - 10) * u], -ang * 0.5, sh);
    limbS(p, [sh, [(sh[0] + hand[0]) / 2, (sh[1] + hand[1]) / 2 + 6 * u], hand], 13 * u, swD);
    p.ell(hand[0], hand[1], 10 * u, 8 * u, sk, 2.4 * u);
    for (let k = 0; k < 4; k++) p.stroke([[hand[0] + 6 * u, hand[1] - 4 * u + k * 3 * u], [hand[0] + 18 * u, hand[1] - 8 * u + k * 5 * u]], 3 * u, sk);
  }
};

// ---------------- the spirit (our own creature): gaunt, 2.8 m, ash-violet, spiky teal-black crest, a huge grin ----------------
export const SPIRIT = { skin: "#c9c2d8", skinD: "#9c94b0", robe: "#3a3350", robeD: "#272238", hair: "#18242e", hairHi: "#2f5a64", wing: "#5d5672", eye: "#d8ff62", mouth: "#2a0e1e" };
/** front view on the 600 x 1000 card (shown at scale ~1.35): grin 0..1 (wider + laugh), lean = hunch forward, arm 0..1 lifts a long hand */
export const spirit = (p: Pen, grin = 0.5, lean = 0, arm = 0) => {
  const S = SPIRIT, u = 2.2, g = p.g;
  // ragged moth wings behind the shoulders
  for (const s of [-1, 1]) {
    const w: P2[] = [[300 + s * 40, 300], [300 + s * 250, 150], [300 + s * 280, 260], [300 + s * 230, 330], [300 + s * 270, 420], [300 + s * 180, 470], [300 + s * 200, 560], [300 + s * 80, 470]];
    g.save(); g.globalAlpha = 0.92; p.poly(w, S.wing, 7); g.restore();
    for (let k = 0; k < 3; k++) p.stroke([[300 + s * 70, 330 + k * 30], [300 + s * (210 - k * 20), 200 + k * 110]], 3, mul(S.wing, [0.7, 0.7, 0.8]));
  }
  // long thin legs + bony feet
  for (const s of [-1, 1]) {
    limbS(p, [[300 + s * 34, 690], [300 + s * 44, 830], [300 + s * 40, 958]], 22, mix(S.robeD, INK, 0.2));
    p.poly([[300 + s * 22, 950], [300 + s * 82, 958], [300 + s * 86, 975], [300 + s * 20, 975]], S.skinD, 5);
  }
  // tattered robe: long torso, ragged hem, crossing straps
  const hunch = 24 * lean;
  const robe: P2[] = [[300 - 70, 330 + hunch], [300 + 70, 330 + hunch], [300 + 92, 520], [300 + 110, 700], [300 + 76, 742], [300 + 60, 700], [300 + 36, 760], [300 + 10, 716], [300 - 20, 770], [300 - 44, 712], [300 - 74, 748], [300 - 106, 700], [300 - 92, 520]];
  p.gradFill(robe, S.robe, S.robeD, DEF_LIGHT, 0.3); p.poly(robe, null, 8);
  p.band([[300 - 66, 360 + hunch], [300 + 80, 560]], "#4c4462", 10, 3); p.band([[300 + 66, 360 + hunch], [300 - 80, 560]], "#4c4462", 10, 3);
  for (let k = 0; k < 5; k++) p.dot(300 - 60 + k * 30, 600 + (k % 2) * 8, 6, "#8f86a6");
  // arms: shoulders high and bony, very long forearms, long fingers
  for (const s of [-1, 1]) {
    const up = s > 0 ? arm : 0, sh: P2 = [300 + s * 82, 350 + hunch], el: P2 = [300 + s * (150 - 30 * up), 500 - 170 * up], hd: P2 = [300 + s * (150 - 70 * up), 650 - 330 * up];
    limbS(p, [sh, el, hd], 18, S.robeD);
    p.dot(sh[0], sh[1], 22, S.robeD);
    for (let k = 0; k < 4; k++) { const b = rad(90 + s * (k - 1.5) * 12 - s * 70 * up); limbS(p, [hd, [hd[0] + Math.cos(b) * 38, hd[1] + Math.sin(b) * 38], [hd[0] + Math.cos(b + s * 0.3) * 70, hd[1] + Math.sin(b + s * 0.3) * 70]], 6, S.skinD); }
    p.ell(hd[0], hd[1], 16, 14, S.skin, 4);
  }
  // neck + long head
  const hx = 300, hy = 210 + hunch * 1.3;
  limbS(p, [[300, 340 + hunch], [hx, hy + 70]], 26, S.skinD);
  // spiky crest behind the head
  for (let k = 0; k < 11; k++) {
    const a0 = rad(190 + k * 16), L = 120 + 60 * rnd(4, k);
    const b0: P2 = [hx + 80 * Math.cos(a0 - 0.12), hy - 20 + 90 * Math.sin(a0 - 0.12)], b1: P2 = [hx + 80 * Math.cos(a0 + 0.12), hy - 20 + 90 * Math.sin(a0 + 0.12)];
    const tip: P2 = [hx + (80 + L) * Math.cos(a0), hy - 20 + (90 + L) * Math.sin(a0)];
    p.poly([b0, tip, b1, [hx, hy - 10]], k % 3 === 1 ? S.hairHi : S.hair, 6);
  }
  const head: P2[] = blobPts(hx, hy, { a: 86, b: 112, nTop: 2.0, nBot: 1.6, egg: -0.22, asym: 0, rot: 0, noise: 0.01, seed: 8 });
  p.shadedFill(head, S.skin, S.skinD, DEF_LIGHT, 90); p.inkRing(head, 9, thickAngle(DEF_LIGHT));
  // hair fringe over the brow
  for (let k = 0; k < 6; k++) { const x = hx - 70 + k * 28; p.poly([[x - 16, hy - 92], [x + 18, hy - 96], [x + 6 + (k % 2 ? 6 : -6), hy - 44 - 14 * rnd(9, k)]], k % 2 ? S.hairHi : S.hair, 5); }
  // sunken cheeks, brow ridges
  for (const s of [-1, 1]) { p.arc(hx + s * 52, hy + 26, 16, 34, s < 0 ? -60 : 200, s < 0 ? 20 : 280, 3, S.skinD); p.stroke([[hx + s * 14, hy - 34], [hx + s * 60, hy - 46]], 7, INK); }
  // glowing eyes: round, pale lime, tiny pupils
  for (const s of [-1, 1]) { p.ell(hx + s * 36, hy - 12, 20, 18, S.eye, 5); p.dot(hx + s * 34, hy - 12, 4, "#1a2a10"); }
  // the grin: very wide, full of small pointed teeth
  const gw = 64 + 26 * grin, gh = 24 + 26 * grin, my = hy + 44;
  const mouth: P2[] = []; for (let i = 0; i <= 20; i++) { const t = i / 20; mouth.push([hx - gw + 2 * gw * t, my - 8 * Math.sin(Math.PI * t) + 6 * (1 - Math.sin(Math.PI * t))]); }
  for (let i = 20; i >= 0; i--) { const t = i / 20; mouth.push([hx - gw + 2 * gw * t, my + gh * Math.sin(Math.PI * t)]); }
  p.poly(mouth, S.mouth, 6);
  for (let k = 0; k < 9; k++) { const t = (k + 0.5) / 9, x = hx - gw + 2 * gw * t, y0 = my - 8 * Math.sin(Math.PI * t) + 6 * (1 - Math.sin(Math.PI * t)); p.poly([[x - 6, y0 + 1], [x + 6, y0 + 1], [x, y0 + 12 + 4 * Math.sin(Math.PI * t)]], "#f2eedc", 2); }
  for (let k = 0; k < 8; k++) { const t = (k + 1) / 9, x = hx - gw + 2 * gw * t, y1 = my + gh * Math.sin(Math.PI * t); p.poly([[x - 5, y1 - 1], [x + 5, y1 - 1], [x, y1 - 10]], "#e6e0cc", 2); }
  p.stroke([[hx - gw - 10, my - 2], [hx - gw + 4, my + 4]], 4, INK); p.stroke([[hx + gw + 10, my - 2], [hx + gw - 4, my + 4]], 4, INK);
  void u;
};
/** where the spirit's eyes are on its card (design units) for the glow sprites */
export const SPIRIT_EYES = (lean = 0): [P2, P2] => { const hy = 210 + 24 * lean * 1.3; return [[300 - 36, hy - 12], [300 + 36, hy - 12]]; };

// ---------------- props + effect cards ----------------
/** a plain black notebook, front cover (300 x 400 canvas): no lettering, only a faint sheen and cream page edges */
export const fxNotebook = (p: Pen) => {
  p.poly([[40, 30], [272, 30], [272, 378], [40, 378]], "#eee6cf", 6);
  p.poly([[28, 22], [262, 22], [262, 370], [28, 370]], "#101014", 8);
  const g = p.g, gr = g.createLinearGradient(40, 30, 250, 360); gr.addColorStop(0, "rgba(120,130,160,0.32)"); gr.addColorStop(0.35, "rgba(60,64,80,0.05)"); gr.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = gr; g.fillRect(34, 28, 222, 336);
  p.stroke([[44, 30], [44, 362]], 3, "#26262e");
};
/** the open notebook spread seen from above (1024 x 700 canvas): ruled cream pages, older names as grey scribble
 *  lines, the new name (invented, Latin letters) written up to `prog` 0..1 */
export const PAGE_NAME = "Ryo Varenne";
export const fxPage = (p: Pen, prog: number) => {
  const g = p.g;
  p.poly([[10, 10], [1014, 10], [1014, 690], [10, 690]], "#0c0c10", 6); // cover edge
  for (const [x0, x1] of [[30, 506], [518, 994]]) {
    p.poly([[x0, 26], [x1, 26], [x1, 674], [x0, 674]], "#f1ead6", 3);
    g.strokeStyle = "rgba(120,140,170,0.45)"; g.lineWidth = 2;
    for (let y = 92; y < 660; y += 46) { g.beginPath(); g.moveTo(x0 + 24, y); g.lineTo(x1 - 24, y); g.stroke(); }
  }
  const sh = g.createLinearGradient(470, 0, 554, 0); sh.addColorStop(0, "rgba(0,0,0,0)"); sh.addColorStop(0.5, "rgba(60,40,20,0.35)"); sh.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = sh; g.fillRect(470, 26, 84, 648);
  // older entries on the left page: scribbled grey lines
  g.strokeStyle = "rgba(40,40,52,0.55)"; g.lineWidth = 3; g.lineCap = "round";
  for (let l = 0; l < 8; l++) { const y = 84 + l * 46; let x = 64; g.beginPath(); g.moveTo(x, y); const n = 18 + Math.floor(rnd(l, 2) * 14); for (let k = 0; k < n; k++) { x += 9 + 5 * rnd(l, k); g.lineTo(x, y - 6 - 12 * rnd(l * 7, k)); } g.stroke(); }
  // the new name, being written on the right page
  g.save(); g.font = "italic 600 62px Georgia, 'Times New Roman', serif"; g.fillStyle = "#15131c"; g.textBaseline = "alphabetic";
  const tw = g.measureText(PAGE_NAME).width, x0 = 560, y0 = 270;
  g.beginPath(); g.rect(x0 - 10, y0 - 70, (tw + 20) * Math.max(0, Math.min(1, prog)), 100); g.clip();
  g.fillText(PAGE_NAME, x0, y0);
  g.restore();
};
/** where the pen tip is on the page at prog (page canvas units) */
export const pageTip = (prog: number): P2 => [560 + 380 * Math.max(0, Math.min(1, prog)), 262 - 14 * Math.sin(prog * 40)];
/** the writing hand with the pen, from over the shoulder (500 x 420 canvas); pen tip at (60, 400) */
export const PEN_TIP: P2 = [60, 400];
export const fxWriteHand = (p: Pen, skin = "#f4d2b4", sleeve = "#2f5563") => {
  p.poly([[300, 120], [500, 40], [500, 260], [380, 300]], sleeve, 7);
  p.stroke([[318, 132], [392, 292]], 5, mix(sleeve, INK, 0.4));
  p.poly([[180, 190], [330, 140], [380, 290], [270, 330], [190, 300]], skin, 7);
  for (let k = 0; k < 3; k++) p.line([[230 - k * 4, 200 + k * 30], [170 - k * 10, 240 + k * 34]], skin, 22);
  p.band([[PEN_TIP[0], PEN_TIP[1]], [250, 180]], "#1c1c24", 12, 3, "round");
  p.band([[PEN_TIP[0] + 8, PEN_TIP[1] - 18], [88, 352]], "#c9ccd6", 6, 1.5, "round");
  p.line([[240, 260], [150, 300], [122, 318]], skin, 26); // thumb over the pen
};
/** a hand reaching in from the right edge, palm down, fingers open (640 x 300 canvas) */
export const fxReachHand = (p: Pen, skin = "#f4d2b4", sleeve = "#2f5563") => {
  p.poly([[420, 70], [640, 40], [640, 250], [430, 230]], sleeve, 7);
  p.poly([[440, 80], [460, 230]], null, 0);
  p.poly([[200, 110], [440, 90], [452, 220], [230, 220], [190, 190]], skin, 7);
  for (let k = 0; k < 4; k++) p.line([[220, 120 + k * 26], [120 - 10 * Math.abs(k - 1.5), 112 + k * 30]], skin, 22);
  p.line([[300, 210], [230, 262], [184, 270]], skin, 26);
  p.stroke([[380, 120], [400, 200]], 3, mul(skin, [0.8, 0.7, 0.7]));
};
/** a floating name over a head, seen through the eyes (512 x 128): glowing red letters, invented Latin names */
export const NAMES = ["Tomas Ekwall", "Mira Sandoval", "Oren Haldt", "Lena Kovač", "Iver Moss", "Sana Rehn", "Dario Pell", "Ines Faro", "Kaito Brenn", "Ruth Ambler", "Yusuf Kade", "Nora Vint", "Emil Sato", "Pia Lund"];
export const fxName = (p: Pen, i: number) => {
  const g = p.g, s = NAMES[i % NAMES.length];
  g.font = "600 54px 'Courier New', monospace"; g.textAlign = "center"; g.textBaseline = "middle";
  g.shadowColor = "rgba(255,40,40,0.95)"; g.shadowBlur = 18; g.fillStyle = "#ffd0c8"; g.fillText(s, 256, 66);
  g.shadowBlur = 0; g.fillStyle = "#ff5a4a"; g.fillText(s, 256, 66);
};
/** the boy seen from straight above, sitting cross-legged on the floor (600 x 600 canvas, head toward -y); reach 0..1 */
export const nearTop = (p: Pen, reach = 0, side = 1) => {
  const O = BOYW, sk = O.skin!, wht = O.jacket, wD = mul(wht, [0.82, 0.83, 0.88]);
  // crossed legs (knees left and right, feet in the middle)
  for (const s of [-1, 1]) p.poly(blobPts(300 + s * 96, 390, { a: 70, b: 46, nTop: 2.2, nBot: 2.2, egg: 0, asym: 0, rot: s * 0.25, noise: 0.01, seed: 3 + s }), wD, 6);
  for (const s of [-1, 1]) p.ell(300 + s * 30, 418, 26, 18, "#f6f6f4", 5);
  // shoulders + back
  p.poly(blobPts(300, 300, { a: 104, b: 74, nTop: 2.4, nBot: 2.4, egg: 0, asym: 0, rot: 0, noise: 0.01, seed: 6 }), wht, 7);
  // arms: one rests on a knee, the near one reaches down to the toys
  limbS(p, [[300 - side * 96, 300], [300 - side * 140, 360], [300 - side * 120, 410]], 26, wD);
  p.ell(300 - side * 116, 414, 16, 14, sk, 4);
  const hd: P2 = [300 + side * (130 + 40 * reach), 360 + 120 * reach];
  limbS(p, [[300 + side * 96, 300], [300 + side * 150, 340 + 40 * reach], hd], 26, wD);
  p.ell(hd[0], hd[1], 16, 14, sk, 4);
  // white curly hair (top of the head), a tiny nose tip peeking under it
  p.ell(300, 330, 18, 12, sk, 4);
  for (let k = 0; k < 14; k++) { const a = (k / 14) * Math.PI * 2, r = 44 + 8 * rnd(2, k); p.ell(300 + Math.cos(a) * r * 0.9, 270 + Math.sin(a) * r * 0.85, 26, 24, "#f8f8fb", 5); }
  p.ell(300, 270, 54, 50, "#fbfbfd", 0);
  for (let k = 0; k < 7; k++) { const a = (k / 7) * Math.PI * 2; p.arc(300 + Math.cos(a) * 24, 270 + Math.sin(a) * 22, 12, 10, 0, 260, 2.4, "#d4d6e0"); }
};
/** the boy pointing (front card, 600 x 1000): uses toon bodyFront through cast.ts; a pointing finger overlay */
export { mix, INK, shade };
