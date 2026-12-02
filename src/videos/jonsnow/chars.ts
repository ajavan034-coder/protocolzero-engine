// Jon-Snow-INSPIRED cast for the shorts engine: ORIGINAL bean-head card designs (Pen API, toon.ts look), not the actor's
// likeness. "The northern swordsman": dark shoulder-length curls (top tied back in a knot), light stubble, a serious
// frown, a layered black leather tunic, a thick black cloak with a shaggy fur mantle, black gloves (the house ink-dot
// hands) and tall black boots, a long sword at the left hip. "The white wolf": a big shaggy white wolf with red eyes.
//
// Canvases (same units as toon.ts):
//   northman(p, o)   600 x 1000 person card, soles at y 975 (2.16 m tall card, cast.ts SU). o.view = front | back | side,
//                    o.facing -1 / 0 / 1 = 3/4 left / front / 3/4 right (front view). side faces screen-right (mirror it).
//   whiteWolf(p, o)  1000 x 800 wide card (cast.ts WIDE, 2.5 x 2.0 m), profile facing screen-right, paws at y ~790.
//   NORTH_OUTFIT     the same man as a plain toon.ts Outfit, for bodyFront / bodySide walk cycles in crowd shots.
import { Pen, Outfit, INK, mul, mix, blobPts, headBlob, faceFront, faceSide, SH_SKIN, SH_CLOTH, SH_FELT, thickAngle, DEF_LIGHT, type Expr, type Blob } from "./toon";

type P2 = [number, number];
const rad = (d: number) => (d * Math.PI) / 180;
const rnd = (seed: number, k: number) => { const x = Math.sin(seed * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const curve = (a: P2, k: P2, b: P2, n = 10): P2[] => {
  const c: P2 = [2 * k[0] - (a[0] + b[0]) / 2, 2 * k[1] - (a[1] + b[1]) / 2], out: P2[] = [];
  for (let i = 0; i <= n; i++) { const t = i / n, s = 1 - t; out.push([s * s * a[0] + 2 * s * t * c[0] + t * t * b[0], s * s * a[1] + 2 * s * t * c[1] + t * t * b[1]]); }
  return out;
};
const add = (a: P2, d: P2, k: number): P2 => [a[0] + d[0] * k, a[1] + d[1] * k];

// ---------------- palette ----------------
export const NORTH = {
  skin: "#f0c8a6", hair: "#2e211b", hairHi: "#5a4234", stubble: "60,40,32",
  leather: "#423d48", leatherD: "#2c2932", leatherHi: "#5e5868",
  cloak: "#2a2830", fur: "#4e4448", furHi: "#857479", furD: "#2e282c",
  boot: "#221e22", bootHi: "#4a4248", breeches: "#34303a",
  belt: "#5a4030", buckle: "#c9c0ae", grip: "#5a4434", guard: "#9ea2ac", pommel: "#b4aa98", scabbard: "#30262a", chape: "#9a948a",
};
export const WOLF = { fur: "#f4f4f7", shade: "#c6cada", deep: "#a3a8bc", nose: "#1c1a20", eye: "#e3242e", eyeHi: "#ff8a7a", mouth: "#3a2028" };
/** the swordsman as a plain toon Outfit (walk cycles, background use): leather tunic, black cloak, long dark hair */
export const NORTH_OUTFIT: Outfit = { jacket: NORTH.leather, pants: NORTH.breeches, boots: NORTH.boot, hat: "hair", hair: NORTH.hair, hairStyle: "long",
  cape: NORTH.cloak, skin: NORTH.skin, build: "big", buttons: "#6a5444" };

// ---------------- helpers ----------------
/** a curly mass: ink discs, then colour discs (one clean outer contour), then a C-shaped highlight per curl */
const curls = (p: Pen, list: [number, number, number][], col: string, hi: string, ow: number, seed = 3) => {
  const J = list.map(([x, y, r], i): [number, number, number, number] => [x + (rnd(seed, i) - 0.5) * 0.3 * r, y + (rnd(seed, 50 + i) - 0.5) * 0.3 * r, r * (0.84 + 0.32 * rnd(seed, 100 + i)), rnd(seed, 150 + i)]);
  for (const [x, y, r, k] of J) p.ell(x, y, r + ow * 0.55, r * (0.92 + 0.1 * k) + ow * 0.55, INK, 0);
  for (const [x, y, r, k] of J) p.ell(x, y, r, r * (0.92 + 0.1 * k), col, 0);
  J.forEach(([x, y, r, k], i) => { if (i % 2 === 0) { const a0 = 150 + 160 * k; p.arc(x, y, r * 0.5, r * 0.42, a0, a0 + 110, Math.max(1.2, r * 0.11), hi); } });
};
/** ellipse contour with tufts (alternate points pushed out) inside an angle window (canvas degrees, clockwise) */
const tuftPts = (cx: number, cy: number, a: number, b: number, n: number, amp: number, seed: number, a0 = 0, a1 = 360): P2[] => {
  const pts: P2[] = [], N = n * 2;
  for (let i = 0; i < N; i++) {
    const deg = (i / N) * 360, th = rad(deg);
    const inW = a0 <= a1 ? deg >= a0 && deg <= a1 : deg >= a0 || deg <= a1;
    const k = inW ? (i % 2 === 0 ? 1 + amp * (0.55 + 0.45 * rnd(seed, i)) : 1 - amp * 0.2) : 1;
    pts.push([cx + Math.cos(th) * a * k, cy + Math.sin(th) * b * k]);
  }
  return pts;
};
const foot = (p: Pen, a: P2, b: P2, w: number, col: string) => { p.stroke([a, b], w + 3, INK); p.stroke([a, b], w, col); };
/** tall boot over the lower leg (from `top` along the leg line to the ankle) + foot */
const boot = (p: Pen, top: P2, ank: P2, toe: P2, u: number, col = NORTH.boot) => {
  p.stroke([top, ank], 9.6 * u, INK); p.stroke([[top[0], top[1] + 1.2 * u], ank], 7 * u, col);
  p.stroke([[top[0] - 4.6 * u, top[1] + 1.5 * u], [top[0] + 4.6 * u, top[1] + 1.5 * u]], 3.4 * u, INK); // turned cuff
  p.stroke([[top[0] - 3.6 * u, top[1] + 1.5 * u], [top[0] + 3.6 * u, top[1] + 1.5 * u]], 1.6 * u, NORTH.bootHi);
  foot(p, [ank[0] - (toe[0] - ank[0]) * 0.25, ank[1]], toe, 8 * u, col);
};
/** scabbard + hilt of the long sword; `dn` = unit vector down the scabbard (the hilt points the other way) */
const scabbard = (p: Pen, top: P2, dn: P2, L: number, u: number, HH: number) => {
  const tip = add(top, dn, L), chape = add(top, dn, L - 0.13 * HH);
  p.band([top, tip], NORTH.scabbard, 4.8 * u, 1.3 * u, "round");
  p.band([chape, tip], NORTH.chape, 4.8 * u, 1.3 * u, "round");
  p.stroke([add(top, dn, 0.1 * HH), add(top, dn, 0.13 * HH)], 6.4 * u, INK); // locket band
  p.stroke([add(top, dn, 0.105 * HH), add(top, dn, 0.125 * HH)], 4.2 * u, NORTH.chape);
};
const hilt = (p: Pen, top: P2, dn: P2, u: number, HH: number) => {
  const up: P2 = [-dn[0], -dn[1]], n: P2 = [dn[1], -dn[0]], g = add(top, up, 5 * u);
  const g0 = add(g, up, 0.03 * HH), g1 = add(g, up, 0.4 * HH);
  p.band([g0, g1], NORTH.grip, 3.6 * u, 1.2 * u, "butt");
  for (let k = 1; k < 7; k++) { const c = add(g0, up, (k / 7) * 0.37 * HH); p.stroke([add(c, n, -1.8 * u), add(add(c, n, 1.8 * u), up, 1.4 * u)], 0.9 * u, mul(NORTH.grip, [0.6, 0.6, 0.6])); }
  p.band([add(g, n, -0.12 * HH), add(g, n, 0.12 * HH)], NORTH.guard, 2.8 * u, 1.2 * u, "round"); // cross-guard
  const pm = add(g, up, 0.44 * HH); p.ell(pm[0], pm[1], 4.6 * u, 4.6 * u, NORTH.pommel, 1.4 * u);
  return { grip: add(g, up, 0.24 * HH), pommel: pm };
};
const stubble = (p: Pen, hp: P2[], cx: number, cy: number, rx: number, ry: number, u: number, seed: number) => p.clip(hp, () => {
  const S = NORTH.stubble, g = p.g;
  g.save(); g.globalAlpha = 1;
  const gr = g.createRadialGradient(cx, cy + 0.25 * ry, 0.2 * ry, cx, cy + 0.25 * ry, 1.25 * Math.max(rx, ry));
  gr.addColorStop(0, `rgba(${S},0.2)`); gr.addColorStop(0.7, `rgba(${S},0.16)`); gr.addColorStop(1, `rgba(${S},0)`);
  g.fillStyle = gr; g.beginPath(); g.ellipse(cx, cy + 0.1 * ry, rx * 1.15, ry * 1.25, 0, 0, Math.PI * 2); g.fill();
  p.ell(cx, cy - 0.62 * ry, rx * 0.3, ry * 0.13, `rgba(${S},0.14)`, 0); // moustache shadow over the lip
  for (let i = 0; i < 70; i++) {
    const a = rnd(seed, i) * Math.PI * 2, r = Math.sqrt(rnd(seed, 300 + i));
    p.dot(cx + Math.cos(a) * r * rx, cy + 0.1 * ry + Math.sin(a) * r * ry, 0.42 * u, `rgba(${S},0.32)`);
  }
  g.restore();
});

// ---------------- the northern swordsman ----------------
export type NorthView = "front" | "back" | "side";
export type NorthOpts = {
  view?: NorthView; facing?: -1 | 0 | 1; expr?: Expr; lid?: number; look?: number; light?: number;
  /** cloak flutter -1..1 */ wave?: number; /** left hand on the sword hilt (front / side) */ hand?: "hilt" | "limp"; seed?: number;
};
export const NORTH_SEED = 4;
const A = 116;
/** body frame (design units) for the front / back views */
export const northFrame = (facing = 0, seed = NORTH_SEED) => {
  const H = headBlob(seed, A, facing), W = 2 * H.a, HH = 2 * H.b, u = W / 100, sole = 975;
  const torsoBot = sole - 1.42 * HH, chin = torsoBot - 1.15 * HH, hc = chin - H.b, crown = hc - H.b;
  const Ta = ((0.5 * W) / 1.06) * 0.97, tcx = 300 + 3 * u * facing, hipY = torsoBot - 0.12 * HH, beltY = torsoBot - 0.22 * HH;
  return { H, W, HH, u, sole, torsoBot, chin, hc, crown, Ta, tcx, hipY, beltY };
};
/** side-view frame (as toon bodySide "stand") */
export const northSideFrame = (seed = NORTH_SEED) => {
  const H: Blob = { ...headBlob(seed, A, 1), asym: 0.12, rot: rad(3) }, W = 2 * H.a, HH = 2 * H.b, u = W / 100, sole = 975;
  const ankY = sole - 4 * u, legLen = (1.42 + 0.12) * HH - 4 * u, hipY = ankY - legLen * 0.995;
  const torsoBot = hipY + 0.12 * HH, chin = torsoBot - 1.15 * HH, hc = chin - H.b, crown = hc - H.b;
  return { H, W, HH, u, sole, ankY, hipY, torsoBot, chin, hc, crown, hx: 300 + 4 * u, tcx: 300 + 2 * u, Ta: 0.33 * W, beltY: torsoBot - 0.22 * HH };
};
/** where the mouth is on the card (design units), for breath puffs */
export const northMouth = (view: NorthView = "front", facing = 0): P2 => {
  if (view === "side") { const F = northSideFrame(); return [F.hx + 33 * F.u, F.hc + 21 * F.u]; }
  const F = northFrame(facing); return [300 + 8 * F.u * facing, F.hc + 20 * F.u];
};

export const northman = (p: Pen, o: NorthOpts = {}) => (o.view === "side" ? northSide(p, o) : northFrontBack(p, o));

const northFrontBack = (p: Pen, o: NorthOpts) => {
  const N = NORTH, back = o.view === "back", f = back ? 0 : o.facing ?? 0, seed = o.seed ?? NORTH_SEED;
  const F = northFrame(f, seed), { H, W, HH, u, sole, torsoBot, chin, hc, crown, Ta, tcx, hipY, beltY } = F;
  const light = o.light ?? DEF_LIGHT, thick = thickAngle(light), ow = 5 * u, wave = o.wave ?? 0, hand = back ? "limp" : o.hand ?? "hilt";
  const hem = sole - 0.3 * HH;
  // ---- cloak (front: behind the body; back: over it) ----
  const cloak = () => {
    const y0 = chin + 0.02 * HH, w = back ? 1.0 : 1.0;
    const pts: P2[] = [[tcx - 0.92 * Ta, y0], [tcx + 0.92 * Ta, y0], [tcx + 1.42 * Ta * w + 20 * u * Math.max(0, wave), (y0 + hem) / 2], [tcx + 1.7 * Ta * w + 50 * u * wave, hem - 10 * u * Math.abs(wave)]];
    for (let i = 1; i < 9; i++) { const t = i / 9; pts.push([tcx + 1.7 * Ta * w - t * 3.4 * Ta * w + 50 * u * wave * (1 - t * 0.7), hem + (i % 2 ? 9 : -3) * u - 10 * u * Math.abs(wave) * (1 - t)]); }
    pts.push([tcx - 1.7 * Ta * w + 15 * u * wave, hem], [tcx - 1.42 * Ta * w + 10 * u * Math.min(0, wave), (y0 + hem) / 2]);
    p.gradFill(pts, N.cloak, mul(N.cloak, SH_CLOTH), light, 0.3);
    p.inkRing(pts, ow * 0.9, thick);
    for (const k of back ? [-1, -0.45, 0.1, 0.6, 1.05] : [-1, 1]) p.stroke([[tcx + k * 0.55 * Ta, chin + 0.32 * HH], [tcx + k * 1.3 * Ta + 30 * u * wave, hem - 6 * u]], 1.7 * u, mul(N.cloak, [0.62, 0.62, 0.7]));
    if (back) p.stroke([[tcx - 0.85 * Ta, y0 + 0.2 * HH], [tcx + 0.85 * Ta, y0 + 0.2 * HH]], 0, INK);
  };
  // ---- sword geometry: his left hip (screen right from the front, screen left from behind) ----
  const sx = back ? -1 : 1, sa = rad(26), dn: P2 = [sx * Math.sin(sa), Math.cos(sa)];
  const sTop: P2 = [tcx + sx * 0.8 * Ta, beltY + 0.05 * HH], sLen = 1.22 * HH;
  // ---- hair mass behind the head (front views) ----
  const backHair = () => {
    const list: [number, number, number][] = [];
    for (const side of [-1, 1]) for (let j = 0; j < 12; j++) {
      const t = j / 11, extra = f && side === -f ? 0.12 : f && side === f ? -0.05 : 0;
      list.push([300 + side * H.a * (1.02 + extra + 0.045 * Math.sin(j * 2.3 + side) + 0.12 * t), hc - 0.55 * H.b + t * (1.5 * H.b + 0.12 * HH), H.a * (0.15 - 0.02 * t)]);
      list.push([300 + side * H.a * (0.9 + extra + 0.1 * t), hc - 0.4 * H.b + t * (1.4 * H.b + 0.1 * HH), H.a * 0.15]);
    }
    for (let k = -3; k <= 3; k++) list.push([300 + k * 0.26 * H.a, chin + 0.05 * HH, 0.18 * H.a]);
    p.ell(300, hc + 0.2 * H.b, H.a * 1.02, H.b * 1.08, N.hair, 0);
    curls(p, list, N.hair, N.hairHi, ow, seed + 21);
    if (f) { // the tied knot shows behind the head on the far side
      const kx = 300 - f * 0.9 * H.a, ky = hc - 0.66 * H.b;
      curls(p, [[kx, ky, 0.17 * H.a], [kx - f * 0.12 * H.a, ky - 0.12 * H.b, 0.12 * H.a]], N.hair, N.hairHi, ow);
    }
  };
  // ---- legs + boots ----
  const legs = () => {
    const legCol = mix(N.breeches, INK, 0.4), bootTop = sole - 0.62 * HH;
    for (const side of [-1, 1]) {
      const hx = 300 + side * 15 * u, fx = 300 + side * 22 * u, fy = sole - 4 * u, k: P2 = [(hx + fx) / 2 + side * 1.5 * u, (hipY + fy) / 2];
      p.stroke(curve([hx, hipY], k, [fx, fy]), 5.8 * u, legCol);
      const bx = hx + (fx - hx) * ((bootTop - hipY) / (fy - hipY)) + side * 1.2 * u;
      boot(p, [bx, bootTop], [fx, fy], [fx + side * 13 * u, fy + 0.5 * u], u);
    }
  };
  // ---- tunic skirt below the belt ----
  const skirt = () => {
    const y1 = torsoBot + 0.3 * HH, pts: P2[] = [[tcx - 0.84 * Ta, beltY], [tcx + 0.84 * Ta, beltY], [tcx + 1.02 * Ta, y1], [tcx + 0.07 * Ta, y1 - 0.03 * HH],
      [tcx + 0.02 * Ta * f, torsoBot + 0.12 * HH], [tcx - 0.07 * Ta, y1 - 0.03 * HH], [tcx - 1.02 * Ta, y1]];
    p.gradFill(pts, N.leatherD, mul(N.leatherD, SH_CLOTH), light, 0.3);
    p.inkRing(pts, ow * 0.8, thick);
    for (const s of [-0.55, 0.55]) p.stroke([[tcx + s * Ta, beltY + 0.1 * HH], [tcx + s * 1.15 * Ta, y1 - 4 * u]], 1.4 * u, N.leatherHi);
  };
  // ---- arms ----
  const S = (side: number): P2 => [tcx + side * 0.86 * Ta, chin + 0.12 * HH];
  const armCol = mix(N.leather, INK, 0.45);
  const limpArm = (side: number) => { const s = S(side), h: P2 = [tcx + side * (1.06 * Ta + 4 * u), chin + 1.08 * HH]; p.stroke(curve(s, [tcx + side * (1.1 * Ta + 3 * u), s[1] + 0.5 * HH], h), 5.2 * u, armCol); p.dot(h[0], h[1], 6.2 * u); };
  // ---- torso: layered leather ----
  const torso = () => {
    const T: Blob = { a: Ta, b: 0.5 * (torsoBot - (chin - 0.25 * HH)), nTop: 2.2, nBot: 2.6, egg: 0.12, asym: 0.04 * f, rot: 0, noise: 0.006, seed: seed + 7 };
    const tp = blobPts(tcx, torsoBot - T.b, T);
    p.gradFill(tp, N.leather, mul(N.leather, SH_CLOTH), light);
    p.clip(tp, () => {
      for (let i = 0; i < 4; i++) { // overlapping leather layers
        const y = chin + 0.22 * HH + i * 0.17 * HH;
        p.arc(tcx, y - 0.13 * HH, 1.3 * Ta, 0.13 * HH, 22, 158, 2.4 * u, N.leatherD);
        p.arc(tcx, y - 0.13 * HH - 2.2 * u, 1.3 * Ta, 0.13 * HH, 30, 150, 1.1 * u, N.leatherHi);
      }
      if (!back) { // the front opening, laced at the chest
        const lx = tcx + 3 * u * f;
        p.stroke([[lx, chin], [lx, beltY]], 2 * u, N.leatherD);
        for (let k = 0; k < 3; k++) { const y = chin + 0.12 * HH + k * 0.1 * HH; p.stroke([[lx - 4 * u, y - 2 * u], [lx + 4 * u, y + 2 * u]], 1.2 * u, N.leatherHi); p.stroke([[lx + 4 * u, y - 2 * u], [lx - 4 * u, y + 2 * u]], 1.2 * u, N.leatherHi); }
      } else p.stroke([[tcx, chin], [tcx, beltY]], 1.6 * u, N.leatherD);
      p.band([[tcx - 1.3 * Ta, beltY], [tcx + 1.3 * Ta, beltY]], N.belt, 0.075 * HH, 1.3 * u);
      if (!back) { const bx = tcx + 3 * u * f; p.poly([[bx - 5 * u, beltY - 4.4 * u], [bx + 5 * u, beltY - 4.4 * u], [bx + 5 * u, beltY + 4.4 * u], [bx - 5 * u, beltY + 4.4 * u]], null, 1.6 * u); p.stroke([[bx - 4 * u, beltY - 3.6 * u], [bx + 4 * u, beltY - 3.6 * u], [bx + 4 * u, beltY + 3.6 * u], [bx - 4 * u, beltY + 3.6 * u], [bx - 4 * u, beltY - 3.6 * u]], 1.4 * u, N.buckle); }
    });
    p.inkRing(tp, ow, thick);
  };
  // ---- the fur mantle over the shoulders ----
  const mantle = () => {
    const cy = chin + 0.07 * HH, a = 1.4 * Ta, b = 0.2 * HH;
    const fp = tuftPts(tcx, cy, a, b, 30, 0.13, seed + 11, back ? 0 : 0, 360);
    p.gradFill(fp, N.fur, N.furD, light, 0.25);
    p.inkRing(fp, ow * 0.8, thick);
    for (let k = 0; k < 22; k++) { // fur tufts
      const x = tcx + (rnd(seed, 80 + k) - 0.5) * 1.75 * a, y = cy + (rnd(seed, 120 + k) - 0.25) * 1.1 * b, d = (rnd(seed, 160 + k) - 0.5) * 6 * u;
      p.stroke(curve([x, y - 4 * u], [x + d * 0.25 - 1.5 * u, y], [x + d * 0.4, y + 4.5 * u], 6), 1.3 * u, k % 3 ? N.furHi : N.furD);
    }
  };
  // ---- head (front / 3-4) ----
  const headFront = () => {
    const hp = blobPts(300, hc, H);
    p.shadedFill(hp, N.skin, mul(N.skin, SH_SKIN), light, H.a);
    stubble(p, hp, 300 + 7 * u * f, hc + 28 * u, 0.66 * H.a, 0.42 * H.b, u, seed + 3);
    p.inkRing(hp, ow, thick);
    faceFront(p, 300, hc, W, o.expr ?? "stern", f, o.look ?? 0, o.lid ?? 0, false, N.skin);
    // hair on top, swept back to the knot; scalloped curly hairline above the brows
    const xc = 300 + 5 * u * f, cutY = (x: number) => hc - 0.62 * H.b + 0.42 * H.b * Math.min(1, ((x - xc) / H.a) ** 2), n = hp.length;
    const keep = (q: P2) => q[1] < cutY(q[0]);
    const st = Math.max(0, hp.findIndex((q, i) => keep(q) && !keep(hp[(i + n - 1) % n])));
    const arc = [...hp.slice(st), ...hp.slice(0, st)].filter(keep).map(([x, y]) => [300 + (x - 300) * 1.04, hc + (y - hc) * 1.05] as P2);
    const x0 = arc[arc.length - 1][0], x1 = arc[0][0];
    for (let i = 1; i < 24; i++) { const x = x0 + ((x1 - x0) * i) / 24; arc.push([x, cutY(x) + 2.2 * u * Math.sin(i * 1.9) + 1.5 * u]); }
    p.shadedFill(arc, N.hair, mul(N.hair, SH_FELT), light, H.a, 0.35);
    p.poly(arc, null, ow * 0.85);
    for (const k of [-0.5, -0.15, 0.2, 0.52]) p.stroke(curve([xc + k * H.a, cutY(xc + k * H.a) - 4 * u], [xc + k * 0.95 * H.a, hc - 0.85 * H.b], [300 + k * 0.45 * H.a - 6 * u * f, crown + 10 * u]), 1.2 * u, N.hairHi);
    // a loose curl on the forehead, a few curls framing the cheeks and jaw
    const fs = f || 1;
    curls(p, [[xc + fs * 14 * u, cutY(xc + fs * 14 * u) + 2 * u, 0.07 * H.a]], N.hair, N.hairHi, ow * 0.6, seed + 30);
    for (const side of [-1, 1]) { // two loose curls at the jaw line, mostly outside the face
      const far = f !== 0 && side === f, k = far ? 0.97 : 1.06;
      curls(p, [[300 + side * H.a * k + 3 * u * f, hc + 0.5 * H.b, 0.13 * H.a], [300 + side * H.a * (k - 0.05) + 3 * u * f, hc + 0.8 * H.b, 0.11 * H.a]], N.hair, N.hairHi, ow * 0.75, seed + 40 + side);
    }
  };
  // ---- head from behind: all hair, curls to the shoulders, the top tied in a knot ----
  const headBack = () => {
    const hp = blobPts(300, hc, H);
    p.shadedFill(hp, N.hair, mul(N.hair, SH_FELT), light, H.a, 0.35);
    p.inkRing(hp, ow, thick);
    const kx = 300, ky = hc - 0.38 * H.b;
    for (const s of [-1, 1]) for (const k of [0.25, 0.55]) p.stroke(curve([300 + s * 0.92 * H.a, hc - (0.1 + k * 0.5) * H.b], [300 + s * 0.5 * H.a, ky - (0.25 - k * 0.2) * H.b], [kx + s * 0.1 * H.a, ky]), 1.5 * u, N.hairHi);
    const list: [number, number, number][] = [];
    for (const side of [-1, 1]) for (let j = 0; j < 5; j++) { const t = j / 4; list.push([300 + side * H.a * (0.96 - 0.25 * t * t), hc + 0.05 * H.b + t * (0.95 * H.b + 0.12 * HH), H.a * (0.23 - 0.03 * t)]); }
    for (let k = -2; k <= 2; k++) list.push([300 + k * 0.3 * H.a, hc + 0.78 * H.b + 0.12 * HH * (1 - Math.abs(k) * 0.2), 0.21 * H.a]);
    for (let k = -1; k <= 1; k++) list.push([300 + k * 0.42 * H.a, hc + 0.42 * H.b, 0.2 * H.a]);
    curls(p, list, N.hair, N.hairHi, ow, seed + 60);
    p.band([[kx - 0.13 * H.a, ky + 0.1 * H.b], [kx + 0.13 * H.a, ky + 0.1 * H.b]], N.belt, 3.2 * u, 1 * u, "round"); // leather tie
    curls(p, [[kx, ky - 0.08 * H.b, 0.16 * H.a], [kx - 0.13 * H.a, ky - 0.02 * H.b, 0.1 * H.a], [kx + 0.13 * H.a, ky - 0.03 * H.b, 0.1 * H.a]], N.hair, N.hairHi, ow * 0.8);
  };

  if (!back) {
    scabbard(p, sTop, dn, sLen, u, HH);
    cloak(); backHair();
    legs(); skirt();
    limpArm(-1); if (hand === "limp") limpArm(1);
    torso();
    const hl = hilt(p, sTop, dn, u, HH);
    if (hand === "hilt") { const s = S(1), h = hl.grip; p.stroke(curve(s, [tcx + 1.3 * Ta + 6 * u, s[1] + 0.34 * HH], h), 5.2 * u, armCol); }
    mantle();
    if (hand === "hilt") p.dot(hl.grip[0], hl.grip[1], 6.6 * u); // gloved hand over the grip, pommel above it
    headFront();
  } else {
    legs();
    scabbard(p, sTop, dn, 1.62 * HH, u, HH);
    limpArm(-1); limpArm(1); torso();
    cloak();
    for (const side of [-1, 1]) { const h: P2 = [tcx + side * 1.18 * Ta, chin + 1.1 * HH]; p.dot(h[0], h[1], 6.2 * u); } // gloved hands at the cloak edges
    mantle(); headBack();
  }
};

/** profile facing screen-right; the sword hangs on the far (left) hip: hilt forward-up, scabbard trailing back-down */
const northSide = (p: Pen, o: NorthOpts) => {
  const N = NORTH, seed = o.seed ?? NORTH_SEED, F = northSideFrame(seed), { H, W, HH, u, sole, ankY, hipY, torsoBot, chin, hc, crown, hx, tcx, Ta, beltY } = F;
  const light = o.light ?? DEF_LIGHT, thick = thickAngle(light), ow = 5 * u, wave = o.wave ?? 0, hem = sole - 0.3 * HH;
  void crown;
  // cloak behind the back
  {
    const pts: P2[] = [[tcx - 0.3 * Ta, chin - 0.02 * HH], [tcx + 0.45 * Ta, chin + 0.03 * HH], [tcx + 0.62 * Ta, torsoBot - 0.2 * HH], [tcx + 0.5 * Ta + 12 * u * wave, hem - 6 * u]];
    for (let i = 1; i < 8; i++) { const t = i / 8; pts.push([tcx + 0.5 * Ta - t * (2.2 * Ta + 30 * u * Math.max(0, wave)), hem + (i % 2 ? 9 : -3) * u - 8 * u * t * Math.abs(wave)]); }
    pts.push([tcx - 1.75 * Ta - 34 * u * Math.max(0, wave), hem - 14 * u], [tcx - 1.3 * Ta - 14 * u * wave, (chin + hem) / 2], [tcx - 0.9 * Ta, chin + 0.12 * HH]);
    p.gradFill(pts, N.cloak, mul(N.cloak, SH_CLOTH), light, 0.3);
    p.inkRing(pts, ow * 0.9, thick);
    for (const k of [0.2, 0.55, 0.85]) p.stroke([[tcx - k * 1.1 * Ta, chin + 0.35 * HH], [tcx - k * 1.9 * Ta, hem - 8 * u]], 1.7 * u, mul(N.cloak, [0.62, 0.62, 0.7]));
  }
  // curls behind the head + the knot at the back
  {
    const list: [number, number, number][] = [];
    for (let j = 0; j < 6; j++) { const t = j / 5; list.push([hx - H.a * (0.86 - 0.22 * t), hc - 0.42 * H.b + t * (1.4 * H.b + 0.1 * HH), H.a * (0.24 - 0.04 * t)]); }
    list.push([hx - 0.45 * H.a, chin + 0.04 * HH, 0.2 * H.a]);
    curls(p, list, N.hair, N.hairHi, ow);
    const kx = hx - 0.93 * H.a, ky = hc - 0.5 * H.b;
    curls(p, [[kx, ky, 0.17 * H.a], [kx - 0.1 * H.a, ky + 0.12 * H.b, 0.12 * H.a]], N.hair, N.hairHi, ow);
  }
  const legCol = mix(N.breeches, INK, 0.4), farCol = mix(N.breeches, INK, 0.65), bootTop = sole - 0.62 * HH;
  const leg = (dx: number, near: boolean) => {
    const hip0: P2 = [300 + (near ? 0 : -5 * u), hipY], ank: P2 = [300 + dx, ankY];
    p.stroke([hip0, [300 + dx * 0.5 + 1.5 * u, (hipY + ankY) / 2], ank], 5.8 * u, near ? legCol : farCol);
    boot(p, [300 + dx * 0.8, bootTop], ank, [ank[0] + 14 * u, ank[1] + 0.5 * u], u, near ? N.boot : mul(N.boot, [0.85, 0.85, 0.85]));
  };
  leg(-4 * u, false);
  const sa = rad(40), dn: P2 = [-Math.sin(sa), Math.cos(sa)], sTop: P2 = [tcx + 0.2 * Ta, beltY + 0.06 * HH];
  scabbard(p, sTop, dn, 1.6 * HH, u, HH);
  leg(4 * u, true);
  // skirt + torso
  {
    const y1 = torsoBot + 0.3 * HH, pts: P2[] = [[tcx - 0.9 * Ta, beltY], [tcx + 0.95 * Ta, beltY], [tcx + 1.08 * Ta, y1], [tcx - 1.02 * Ta, y1 + 0.02 * HH]];
    p.gradFill(pts, N.leatherD, mul(N.leatherD, SH_CLOTH), light, 0.3); p.inkRing(pts, ow * 0.8, thick);
    p.stroke([[tcx + 0.1 * Ta, beltY + 0.1 * HH], [tcx + 0.15 * Ta, y1 - 4 * u]], 1.4 * u, N.leatherHi);
    const T: Blob = { a: Ta, b: 0.5 * (torsoBot - (chin - 0.25 * HH)), nTop: 2.2, nBot: 2.5, egg: 0.1, asym: 0.06, rot: 0, noise: 0.006, seed: seed + 7 };
    const tp = blobPts(tcx, torsoBot - T.b, T);
    p.gradFill(tp, N.leather, mul(N.leather, SH_CLOTH), light);
    p.clip(tp, () => {
      for (let i = 0; i < 4; i++) { const y = chin + 0.22 * HH + i * 0.17 * HH; p.arc(tcx + 0.2 * Ta, y - 0.13 * HH, 1.3 * Ta, 0.13 * HH, 22, 158, 2.4 * u, N.leatherD); p.arc(tcx + 0.2 * Ta, y - 0.13 * HH - 2.2 * u, 1.3 * Ta, 0.13 * HH, 30, 150, 1.1 * u, N.leatherHi); }
      p.band([[tcx - 1.3 * Ta, beltY], [tcx + 1.3 * Ta, beltY]], N.belt, 0.075 * HH, 1.3 * u);
    });
    p.inkRing(tp, ow, thick);
  }
  const hl = hilt(p, sTop, dn, u, HH);
  // fur mantle over the shoulder
  {
    const cy = chin + 0.06 * HH, a = 1.3 * Ta, b = 0.2 * HH, fp = tuftPts(tcx - 0.08 * Ta, cy, a, b, 22, 0.14, seed + 13);
    p.gradFill(fp, N.fur, N.furD, light, 0.25); p.inkRing(fp, ow * 0.8, thick);
    for (let k = 0; k < 14; k++) { const x = tcx + (rnd(seed, 200 + k) - 0.55) * 1.7 * a, y = cy + (rnd(seed, 240 + k) - 0.25) * 1.1 * b; p.stroke(curve([x, y - 4 * u], [x - 1.5 * u, y], [x + 1 * u, y + 4.5 * u], 6), 1.3 * u, k % 3 ? N.furHi : N.furD); }
  }
  // near arm: the gloved hand rests on the hilt
  if ((o.hand ?? "hilt") === "hilt") {
    const s: P2 = [tcx + 0.05 * Ta, chin + 0.14 * HH], h = hl.grip;
    p.stroke(curve(s, [s[0] - 0.05 * Ta, (s[1] + h[1]) / 2 + 0.1 * HH], h), 5.2 * u, mix(N.leather, INK, 0.45)); p.dot(h[0], h[1], 6.6 * u);
  } else { const s: P2 = [tcx + 0.05 * Ta, chin + 0.14 * HH], h: P2 = [s[0] + 4 * u, s[1] + 0.95 * HH]; p.stroke([s, [s[0] + 2 * u, s[1] + 0.48 * HH], h], 5.2 * u, mix(N.leather, INK, 0.45)); p.dot(h[0], h[1], 6.2 * u); }
  // head: skin, stubble, profile face, hair cap swept back
  const hp = blobPts(hx, hc, H);
  p.shadedFill(hp, N.skin, mul(N.skin, SH_SKIN), light, H.a);
  stubble(p, hp, hx + 0.5 * H.a, hc + 0.5 * H.b, 0.5 * H.a, 0.42 * H.b, u, seed + 5);
  p.inkRing(hp, ow, thick);
  faceSide(p, hx, hc, W, o.expr ?? "stern", o.lid ?? 0, false, N.skin);
  const cut = hc - 0.58 * H.b, n = hp.length;
  const keep = (q: P2) => q[1] < cut || (q[0] < hx - 0.08 * H.a && q[1] < hc + 0.5 * H.b);
  const st = Math.max(0, hp.findIndex((q, i) => keep(q) && !keep(hp[(i + n - 1) % n])));
  const arc = [...hp.slice(st), ...hp.slice(0, st)].filter(keep).map(([x, y]) => [hx + (x - hx) * 1.04, hc + (y - hc) * 1.04] as P2);
  if (arc.length > 3) {
    const [x0, y0] = arc[arc.length - 1], [x1, y1] = arc[0];
    const path: P2[] = [[x0, y0], [hx + 0.1 * H.a, cut + 3 * u], [hx - 0.12 * H.a, hc - 0.1 * H.b], [hx - 0.2 * H.a, hc + 0.3 * H.b], [x1, y1]];
    for (let s2 = 0; s2 < path.length - 1; s2++) for (let i = 1; i <= 5; i++) { const t = i / 5, a2 = path[s2], b2 = path[s2 + 1]; arc.push([a2[0] + (b2[0] - a2[0]) * t + 1.6 * u * Math.sin(i * 2.1 + s2), a2[1] + (b2[1] - a2[1]) * t]); }
    p.shadedFill(arc, N.hair, mul(N.hair, SH_FELT), light, H.a, 0.35); p.poly(arc, null, ow * 0.85);
  }
  for (const k of [0.15, 0.4]) p.stroke(curve([hx + (0.55 - k) * H.a, cut - 2 * u], [hx + (0.1 - k) * H.a, hc - (0.95 - k * 0.3) * H.b], [hx - 0.85 * H.a, hc - 0.5 * H.b]), 1.4 * u, N.hairHi);
  curls(p, [[hx - 0.62 * H.a, hc + 0.5 * H.b, 0.17 * H.a], [hx - 0.42 * H.a, hc + 0.72 * H.b, 0.14 * H.a], [hx - 0.75 * H.a, hc + 0.2 * H.b, 0.15 * H.a]], N.hair, N.hairHi, ow * 0.8, seed + 70);
};

// ---------------- the white wolf ----------------
export type WolfOpts = { light?: number; pose?: "stand" | "sit"; /** head tilt up (deg) */ lift?: number; /** tail sway -1..1 */ tail?: number; /** mouth open 0..1 */ pant?: number };
const HEAD0: P2 = [772, 330];
const WOLF_HEAD: Record<"stand" | "sit", P2> = { stand: [772, 330], sit: [690, 348] };
/** drawing scale about the paws (500, 790) per pose */
const WOLF_K: Record<"stand" | "sit", number> = { stand: 1, sit: 0.92 };
/** where the near eye is on the 1000 x 800 card (for the red glow sprite) */
export const wolfEye = (pose: "stand" | "sit" = "stand"): P2 => { const h = WOLF_HEAD[pose], k = WOLF_K[pose]; return [500 + (782 + h[0] - HEAD0[0] - 500) * k, 790 + (318 + h[1] - HEAD0[1] - 790) * k]; };
export const WOLF_EYE: P2 = wolfEye("stand");
/** soft fur contour: an ellipse with a few irregular rounded tufts */
const furPts = (cx: number, cy: number, a: number, b: number, seed: number, amp = 0.07, n = 11, rot = 0, a0 = 0, a1 = 360): P2[] => {
  const pts: P2[] = [], N = 96, ph = rnd(seed, 1) * 6.28;
  for (let i = 0; i < N; i++) {
    const deg = (i / N) * 360, th = rad(deg), inW = a0 <= a1 ? deg >= a0 && deg <= a1 : deg >= a0 || deg <= a1;
    const w = Math.abs(Math.sin((th * n) / 2 + ph)) ** 0.6, k = 1 + (inW ? amp * (w - 0.55) * (0.7 + 0.6 * rnd(seed, Math.floor((th * n) / Math.PI))) : 0);
    const x = Math.cos(th) * a * k, y = Math.sin(th) * b * k;
    pts.push([cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)]);
  }
  return pts;
};
export const whiteWolf = (p: Pen, o: WolfOpts = {}) => {
  const C = WOLF, light = o.light ?? DEF_LIGHT, thick = thickAngle(light), ow = 9, tl = o.tail ?? 0, pose = o.pose ?? "stand";
  const blob = (pts: P2[], col = C.fur, sh = C.shade) => { p.gradFill(pts, col, sh, light, 0.32); p.inkRing(pts, ow, thick); };
  const fur = (x: number, y: number, s = 1, col = C.shade) => p.stroke(curve([x, y - 10 * s], [x - 5 * s, y], [x + 2 * s, y + 12 * s], 6), 3, col);
  const leg = (pts: P2[], col: string, w = 30) => { p.line(pts, col, w); const e = pts[pts.length - 1]; p.ell(e[0] + 10, e[1] - 3, 26, 13, col, 7); };
  const K = WOLF_K[pose], g = p.g; g.save(); g.translate(500, 790); g.scale(K, K); g.translate(-500, -790);
  if (pose === "stand") {
    leg([[618, 500], [610, 650], [604, 776]], C.deep);
    leg([[330, 520], [282, 640], [300, 776]], C.deep);
    blob([[268, 400], [200, 430 - 20 * tl], [150, 500 - 30 * tl], [126, 585 - 20 * tl], [138, 640 - 10 * tl], [170, 612 - 20 * tl], [178, 560 - 25 * tl], [214, 500 - 20 * tl], [262, 474], [292, 440]]);
    for (let k = 0; k < 3; k++) fur(158 + k * 18, 590 - 45 * k - 20 * tl);
    blob(furPts(455, 452, 215, 90, 7, 0.08, 13, 0, 20, 170));
    for (let k = 0; k < 7; k++) fur(300 + k * 44, 432 + 26 * Math.sin(k * 1.7));
    blob(furPts(338, 505, 72, 92, 9, 0.05, 7)); // haunch
    leg([[350, 540], [318, 650], [338, 778]], C.fur, 32);
    blob(furPts(640, 510, 50, 78, 4, 0.05, 6)); // shoulder
    leg([[648, 540], [652, 650], [660, 778]], C.fur, 32);
    blob(furPts(650, 410, 100, 118, 11, 0.12, 9, 0, 330, 250)); // neck ruff
    for (let k = 0; k < 6; k++) { const a = rad(80 + k * 26); fur(650 + Math.cos(a) * 62, 410 + Math.sin(a) * 74); }
  } else {
    // sitting: tail curled on the snow in front, haunch low, chest up, straight front legs
    blob([[262, 716], [312, 772], [430, 794], [560, 788], [612, 772], [566, 758], [446, 760], [346, 740], [300, 700]]); // tail on the snow
    for (let k = 0; k < 4; k++) fur(372 + k * 52, 772 - 4 * k, 0.8);
    leg([[586, 600], [592, 690], [598, 776]], C.deep, 36);
    blob(furPts(500, 575, 150, 92, 7, 0.06, 9, rad(-32))); // back rising to the chest
    blob(furPts(405, 668, 120, 116, 9, 0.06, 8)); // haunch
    for (let k = 0; k < 4; k++) fur(372 + k * 26, 640 + 22 * (k % 2));
    p.ell(486, 778, 44, 16, C.fur, 7); // hind paw
    leg([[628, 590], [632, 690], [636, 778]], C.fur, 38);
    blob(furPts(612, 478, 98, 124, 11, 0.11, 9, 0, 330, 250)); // chest + neck ruff
    for (let k = 0; k < 6; k++) { const a = rad(80 + k * 26); fur(612 + Math.cos(a) * 60, 478 + Math.sin(a) * 78); }
  }
  // head: skull, ears, long muzzle (drawn at the standing spot, moved by the pose offset)
  const H = WOLF_HEAD[pose], dx = H[0] - HEAD0[0], dy = H[1] - HEAD0[1];
  p.rot = [rad(-(o.lift ?? 0)), 700, 380, dx, dy];
  p.poly([[714, 290], [722, 214], [762, 274]], C.shade, ow * 0.8); // far ear
  const skull = blobPts(772, 330, { a: 74, b: 62, nTop: 2.2, nBot: 2.2, egg: -0.1, asym: 0.06, rot: rad(8), noise: 0.01, seed: 5 });
  p.shadedFill(skull, C.fur, C.shade, light, 74); p.inkRing(skull, ow, thick);
  const pant = o.pant ?? 0;
  const muzzle: P2[] = [[812, 300], [880, 322], [906, 340], [904, 360], [880, 372 + 8 * pant], [820, 388 + 10 * pant], [790, 380]];
  p.shadedFill(muzzle, C.fur, C.shade, light, 60); p.inkRing(muzzle, ow * 0.85, thick);
  if (pant > 0) p.poly([[836, 380], [890, 368], [880, 372 + 18 * pant], [830, 392 + 14 * pant]], C.mouth, 4);
  p.stroke([[840, 378 + 6 * pant], [888, 366 + 4 * pant]], 4);
  p.ell(902, 344, 14, 11, C.nose, 0);
  p.poly([[744, 286], [752, 206], [792, 270]], C.fur, ow * 0.8); // near ear
  p.poly([[756, 268], [760, 228], [778, 264]], "#e2c2c8", 0);
  const [ex, ey] = [782, 318]; // red eye + heavy brow
  p.poly([[ex - 18, ey + 2], [ex - 2, ey - 9], [ex + 18, ey - 4], [ex + 6, ey + 8]], C.eye, 4);
  p.dot(ex + 3, ey - 1, 4.2, "#4a0a10"); p.dot(ex + 7, ey - 4, 2.2, C.eyeHi);
  p.stroke([[ex - 22, ey - 16], [ex + 22, ey - 12]], 6);
  const cheek = furPts(742, 368, 40, 30, 3, 0.18, 5, 0, 20, 200); // cheek ruff
  p.shadedFill(cheek, C.fur, C.shade, light, 40); p.inkRing(cheek, ow * 0.7, thick);
  p.rot = null; g.restore();
};
export { mix, INK, mul };
