// Our own original giants and effect drawings for the wall short (Pen API, 600 x 1000 design space, soles at 975).
// Designs are deliberately generic storybook giants: smooth doll-like bodies, bald bean heads, big round eyes and a
// too-wide grin; a basalt-and-ember colossus; a lean hero giant with a dark spiky crest and amber eyes.
import { Pen, INK, blobPts, Blob, thickAngle, mul, shade, mix } from "./toon";

type P2 = [number, number];
const rad = (d: number) => (d * Math.PI) / 180;
const rnd = (seed: number, k: number) => { const x = Math.sin(seed * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const SH: [number, number, number] = [0.8, 0.72, 0.8];
const ellP = (cx: number, cy: number, rx: number, ry: number, n = 40, rot = 0): P2[] =>
  Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2, x = rx * Math.cos(a), y = ry * Math.sin(a);
    return [cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)] as P2; });

export type GiantKind = "grin" | "hero" | "ember";
export type GiantOpts = {
  kind: GiantKind; skin?: string; seed?: number; phase?: number; light?: number;
  /** mouth 0 closed grin .. 1 wide open */
  open?: number; pose?: "walk" | "stand" | "lift" | "reach" | "roar"; blink?: number; look?: number; heavy?: number;
};
export const GIANT_SKINS = ["#f0c09c", "#e6ae8a", "#f3cfae", "#d99c7c", "#eab896"];

/** arm as one thick tapering limb with a mitten hand */
const limb = (p: Pen, a: P2, k: P2, b: P2, w: number, col: string, ow: number, hand = 1.0) => {
  p.line([a, k, b], col, w);
  p.ell(b[0], b[1], w * 0.62 * hand, w * 0.7 * hand, col, ow * 0.8);
};

export const giant = (p: Pen, o: GiantOpts) => {
  const { kind, seed = 1, phase = 0, light = rad(-120), open = 0, pose = "walk", blink = 0, look = 0, heavy = 0 } = o;
  const skin = o.skin ?? (kind === "ember" ? "#6a5458" : kind === "hero" ? "#c99a80" : GIANT_SKINS[seed % GIANT_SKINS.length]);
  const sh = mul(skin, SH), thick = thickAngle(light), ow = 9;
  const two = Math.PI * 2, walk = pose === "walk";
  const bob = walk ? 10 * Math.cos(2 * two * phase) : 0;
  const sway = walk ? 6 * Math.sin(two * phase) : 0;
  const big = kind === "grin";
  // proportions: the grinning giants are top-heavy (big head, short legs), the hero is lean, the colossus blocky
  const hipY = kind === "grin" ? 720 : kind === "hero" ? 650 : 690;
  const shY = (kind === "grin" ? 470 : kind === "hero" ? 400 : 420) + bob;
  const headR = kind === "grin" ? 118 + 10 * rnd(seed, 1) : kind === "hero" ? 82 : 104;
  const hc = shY - headR * (kind === "grin" ? 0.85 : 0.95) - 18;
  const cx = 300 + sway;
  const tw = kind === "grin" ? 150 + 20 * rnd(seed, 2) : kind === "hero" ? 140 : 175; // half width at the shoulders
  // ---- legs ----
  const legW = kind === "grin" ? 70 : kind === "hero" ? 58 : 84;
  for (const s of [-1, 1]) {
    const sw = walk ? Math.sin(two * phase + (s > 0 ? 0 : Math.PI)) : 0;
    const hx = cx + s * tw * 0.42, fx = 300 + s * tw * 0.4 + sw * 40, lift = walk ? Math.max(0, sw) * 26 : 0;
    p.line([[hx, hipY + bob], [hx + (fx - hx) * 0.5 + s * 6, (hipY + 975) / 2 + bob * 0.5 - lift * 0.5], [fx, 960 - lift]], skin, legW);
    p.ell(fx + s * 8, 962 - lift, legW * 0.75, 20, skin, ow * 0.8);
  }
  // ---- arms behind (far arm when walking) ----
  const armW = kind === "grin" ? 44 : kind === "hero" ? 48 : 64;
  const arms: { a: P2; k: P2; b: P2 }[] = [];
  for (const s of [-1, 1]) {
    const a: P2 = [cx + s * (tw - 14), shY + 30];
    let k: P2, b: P2;
    if (pose === "lift") { k = [cx + s * (tw + 30), shY - 110]; b = [cx + s * (tw - 20), shY - 230]; }
    else if (pose === "reach") { k = [cx + s * (tw + 60), shY + 40]; b = [cx + s * (tw + 150), shY + 10 - (s > 0 ? 120 : 0)]; }
    else if (pose === "roar") { k = [cx + s * (tw + 70), shY + 90]; b = [cx + s * (tw + 60), shY + 210]; }
    else {
      const sw = walk ? Math.sin(two * phase + (s > 0 ? Math.PI : 0)) : 0;
      k = [cx + s * (tw + 20), shY + 140]; b = [cx + s * (tw + 16) + sw * 38, (kind === "grin" ? 690 : 640) + bob];
    }
    arms.push({ a, k, b });
  }
  // ---- torso ----
  const torso: P2[] = [];
  const belly = kind === "grin" ? 1.12 : kind === "hero" ? 0.9 : 1.0;
  for (let i = 0; i <= 24; i++) { // right side down
    const t = i / 24, y = shY + (hipY + 20 + bob - shY) * t;
    const w = tw * (1 - 0.15 * t) * (1 + (belly - 1) * Math.sin(Math.PI * t) * 1.4) - (kind === "hero" ? 40 * t : 0);
    torso.push([cx + w, y]);
  }
  for (let i = 24; i >= 0; i--) { const [x, y] = torso[i]; torso.push([2 * cx - x, y]); }
  p.shadedFill(torso, skin, sh, light, tw * 1.1, 0.4);
  if (kind === "ember") { // basalt plates and glowing seams
    p.clip(torso, () => {
      for (let i = 0; i < 9; i++) {
        const x0 = cx - tw + rnd(seed, 30 + i) * 2 * tw, y0 = shY + rnd(seed, 40 + i) * (hipY - shY);
        p.stroke([[x0, y0], [x0 + 40 - 80 * rnd(seed, 50 + i), y0 + 60], [x0 + 30 - 60 * rnd(seed, 60 + i), y0 + 130]], 14, "#ff9a2e");
        p.stroke([[x0, y0], [x0 + 40 - 80 * rnd(seed, 50 + i), y0 + 60], [x0 + 30 - 60 * rnd(seed, 60 + i), y0 + 130]], 5, "#ffe08a");
      }
    });
  }
  if (kind === "hero") { // lean ridges: collarbones + a chest line
    p.stroke([[cx - tw * 0.6, shY + 40], [cx - 12, shY + 58]], 6, mix(skin, INK, 0.45));
    p.stroke([[cx + tw * 0.6, shY + 40], [cx + 12, shY + 58]], 6, mix(skin, INK, 0.45));
    p.stroke([[cx - tw * 0.45, shY + 130], [cx, shY + 150], [cx + tw * 0.45, shY + 130]], 5, mix(skin, INK, 0.4));
  }
  if (kind === "grin") p.stroke([[cx - 10, hipY - 60 + bob], [cx, hipY - 50 + bob], [cx + 10, hipY - 60 + bob]], 5, mix(skin, INK, 0.5)); // navel
  p.inkRing(torso, ow, thick);
  for (const a of arms) limb(p, a.a, a.k, a.b, armW, skin, ow, kind === "ember" ? 1.25 : 1.1);
  // ---- head ----
  const B: Blob = { a: headR, b: headR * (kind === "hero" ? 1.12 : kind === "ember" ? 1.0 : 0.96), nTop: kind === "ember" ? 2.8 : 1.9, nBot: kind === "ember" ? 3.0 : 2.2,
    egg: kind === "hero" ? -0.18 : -0.05, asym: 0.04 * (rnd(seed, 3) - 0.5), rot: rad(6 * (rnd(seed, 4) - 0.5)) + (walk ? 0.03 * Math.sin(two * phase) : 0), noise: 0.01, seed };
  const hp = blobPts(cx, hc, B);
  // ears
  if (kind !== "ember") for (const s of [-1, 1]) p.ell(cx + s * headR * 0.98, hc + 6, headR * 0.16, headR * 0.24, skin, ow * 0.8);
  p.shadedFill(hp, skin, sh, light, headR, 0.4);
  if (kind === "ember") p.clip(hp, () => {
    p.stroke([[cx - 60, hc - headR], [cx - 40, hc - 40], [cx - 70, hc + 20]], 12, "#ff9a2e");
    p.stroke([[cx + 50, hc - headR], [cx + 30, hc - 50], [cx + 64, hc + 10]], 12, "#ff9a2e");
    p.stroke([[cx - 60, hc - headR], [cx - 40, hc - 40], [cx - 70, hc + 20]], 4, "#ffe08a");
    p.stroke([[cx + 50, hc - headR], [cx + 30, hc - 50], [cx + 64, hc + 10]], 4, "#ffe08a");
  });
  p.inkRing(hp, ow, thick);
  if (kind === "hero") { // dark spiky crest of hair, our own design
    const hair: P2[] = [];
    const n = 9;
    for (let i = 0; i <= n; i++) {
      const t = i / n, a = rad(200 + 140 * t), r = headR * (1.05 + (i % 2 ? 0.42 : 0.05));
      hair.push([cx + r * Math.cos(a) * 1.0, hc - 10 + r * Math.sin(a) * 1.1]);
    }
    hair.push([cx + headR * 0.95, hc - headR * 0.2], [cx + headR * 0.5, hc - headR * 0.55], [cx, hc - headR * 0.4], [cx - headR * 0.5, hc - headR * 0.55], [cx - headR * 0.95, hc - headR * 0.2]);
    p.poly(hair, "#2a2131", ow);
  } else if (kind === "grin" && seed % 3 === 1) { // a sad tuft
    p.stroke([[cx - 10, hc - headR * 0.95], [cx, hc - headR * 1.2], [cx + 18, hc - headR * 1.1]], 7, INK);
  }
  // ---- face ----
  const u = headR / 100, ey = hc - 14 * u, ex = 34 * u;
  if (kind === "grin") {
    for (const s of [-1, 1]) {
      p.ell(cx + s * ex, ey, 21 * u, (blink > 0.5 ? 3 : 22) * u, "#ffffff", 5 * u * 0.6);
      if (blink <= 0.5) p.dot(cx + s * ex + look * 6 * u, ey + 2 * u, 5 * u, INK);
    }
    const mw = 64 * u, my = hc + 38 * u, mo = open * 52 * u;
    const lip: P2[] = [];
    for (let i = 0; i <= 20; i++) { const t = i / 20, x = cx - mw + 2 * mw * t; lip.push([x, my - 6 * u * Math.sin(Math.PI * t) - 10 * u * (1 - 4 * (t - 0.5) ** 2) * 0]); }
    const low: P2[] = [];
    for (let i = 20; i >= 0; i--) { const t = i / 20, x = cx - mw + 2 * mw * t; low.push([x, my + (14 * u + mo) * Math.sin(Math.PI * t)]); }
    const mouth = [...lip, ...low];
    p.poly(mouth, open > 0.1 ? "#5a1e28" : "#ffffff", 5 * u);
    // teeth: a row of tall rounded teeth along the lips
    p.clip(mouth, () => {
      for (let i = 0; i < 9; i++) {
        const x = cx - mw + (i + 0.5) * (2 * mw / 9);
        p.poly([[x - 6.5 * u, my - 8 * u], [x + 6.5 * u, my - 8 * u], [x + 6 * u, my + 9 * u], [x - 6 * u, my + 9 * u]], "#fbf6ea", 2 * u);
        if (open > 0.1) p.poly([[x - 6 * u, my + 14 * u + mo + 8], [x + 6 * u, my + 14 * u + mo + 8], [x + 6 * u, my + 14 * u + mo - 10 * u], [x - 6 * u, my + 14 * u + mo - 10 * u]], "#fbf6ea", 2 * u);
      }
    });
    p.poly(mouth, null, 5 * u);
    p.stroke([[cx - mw - 6 * u, my - 4 * u], [cx - mw + 2 * u, my + 6 * u]], 3 * u); // dimples
    p.stroke([[cx + mw + 6 * u, my - 4 * u], [cx + mw - 2 * u, my + 6 * u]], 3 * u);
  } else if (kind === "ember") {
    for (const s of [-1, 1]) { p.ell(cx + s * ex, ey, 18 * u, 10 * u, "#ffd25a", 4 * u); p.ell(cx + s * ex, ey, 9 * u, 5 * u, "#fff6c8", 0); }
    p.stroke([[cx - 50 * u, ey - 22 * u], [cx - 14 * u, ey - 10 * u]], 9 * u, INK);
    p.stroke([[cx + 50 * u, ey - 22 * u], [cx + 14 * u, ey - 10 * u]], 9 * u, INK);
    const my = hc + 42 * u, mw = 50 * u, mh = 22 * u + open * 30 * u;
    p.poly([[cx - mw, my - mh / 2], [cx + mw, my - mh / 2], [cx + mw * 0.9, my + mh / 2], [cx - mw * 0.9, my + mh / 2]], "#2b1418", 4 * u);
    for (let i = 0; i < 7; i++) { const x = cx - mw * 0.85 + i * (mw * 1.7 / 6); p.stroke([[x, my - mh / 2], [x, my + mh / 2]], 3 * u, "#e9dcc4"); }
  } else { // hero
    for (const s of [-1, 1]) {
      p.poly([[cx + s * 14 * u, ey - 6 * u], [cx + s * 54 * u, ey - 14 * u], [cx + s * 48 * u, ey + 8 * u], [cx + s * 18 * u, ey + 8 * u]], "#ffbf3a", 4 * u);
      p.dot(cx + s * 32 * u, ey, 5 * u, "#fff4c0");
      p.stroke([[cx + s * 10 * u, ey - 16 * u], [cx + s * 58 * u, ey - 30 * u]], 9 * u, INK);
    }
    const my = hc + 46 * u, mw = 38 * u + open * 10 * u, mh = 8 * u + open * 46 * u;
    const m = ellP(cx, my, mw, mh, 32);
    p.poly(m, "#4a1a22", 4 * u);
    if (open > 0.2) {
      p.clip(m, () => {
        p.poly([[cx - mw, my - mh], [cx + mw, my - mh], [cx + mw, my - mh + 12 * u], [cx - mw, my - mh + 12 * u]], "#f7f0e2", 2 * u);
        p.poly([[cx - mw, my + mh], [cx + mw, my + mh], [cx + mw, my + mh - 10 * u], [cx - mw, my + mh - 10 * u]], "#f7f0e2", 2 * u);
      });
      p.poly(m, null, 4 * u);
    }
    // cheek lines that read as fierce
    for (const s of [-1, 1]) p.stroke([[cx + s * 62 * u, hc + 6 * u], [cx + s * 52 * u, hc + 40 * u]], 4 * u, mix(skin, INK, 0.5));
  }
  if (heavy) for (const s of [-1, 1]) p.stroke([[cx + s * 22 * u, ey + 26 * u], [cx + s * 26 * u, ey + 40 * u]], 2 * u, INK);
};

// ---------------- effects ----------------
/** a giant hand reaching down (fingers toward the bottom), 600 x 700 canvas */
export const fxHand = (p: Pen, skin: string, curl = 0) => {
  const cx = 300, top = 20, pal = 330;
  p.line([[cx, top], [cx, pal - 40]], skin, 150); // forearm
  const palm = ellP(cx, pal + 20, 150, 120, 40);
  p.shadedFill(palm, skin, mul(skin, SH), rad(-120), 150, 0.4); p.poly(palm, null, 10);
  for (let i = 0; i < 4; i++) {
    const x = cx - 110 + i * 73, L = 200 - Math.abs(i - 1.5) * 26, a = rad(90 - (i - 1.5) * 7);
    const k: P2 = [x + Math.cos(a) * L * 0.5, pal + 90 + Math.sin(a) * L * 0.5];
    const b: P2 = [x + Math.cos(a) * L * (1 - 0.35 * curl) - (curl * 30), pal + 90 + Math.sin(a) * L * (1 - 0.45 * curl)];
    p.line([[x, pal + 70], k, b], skin, 52);
  }
  p.line([[cx + 140, pal - 10], [cx + 220, pal + 70], [cx + 200 - curl * 70, pal + 160]], skin, 56); // thumb
};

/** stone block chunk, 200 x 200 */
export const fxBlock = (p: Pen, k: number) => {
  const pts: P2[] = k % 2 ? [[20, 40], [170, 20], [185, 150], [40, 180]] : [[30, 30], [180, 50], [160, 170], [15, 140]];
  p.poly(pts, k % 3 ? "#b7a892" : "#a3957f", 12);
  p.stroke([[60, 60], [140, 70]], 6, "rgba(60,45,40,0.5)");
};

/** soft steam / smoke cloud, 300 x 300, see-through */
export const fxSteam = (p: Pen, t: number, col = "238,236,240") => {
  for (let i = 0; i < 6; i++) {
    const a = rad(i * 60 + 20), d = 50 + 40 * t, r = (60 + 18 * (i % 3)) * (0.7 + 0.4 * t);
    p.ell(150 + d * Math.cos(a) * 0.8, 160 + d * 0.6 * Math.sin(a), r * 0.75, r * 0.65, `rgba(${col},${(0.55 * (1 - t)).toFixed(3)})`, 0);
  }
  p.ell(150, 150, 80, 70, `rgba(${col},${(0.6 * (1 - t)).toFixed(3)})`, 0);
};

/** jagged golden lightning bolt, 300 x 1000 */
export const fxBolt = (p: Pen, seed: number) => {
  const pts: P2[] = [[150, 0]];
  let x = 150;
  for (let i = 1; i <= 10; i++) { x += (rnd(seed, i) - 0.5) * 120; pts.push([x, i * 100]); }
  p.stroke(pts, 46, "#ffcc33");
  p.stroke(pts, 18, "#fffbe0");
};

/** flame tongue, 200 x 300 */
export const fxFlame = (p: Pen, t: number) => {
  const w = 1 + 0.12 * Math.sin(t * 6.28);
  const outer: P2[] = [[30, 290], [10 * w, 180], [60, 120], [70, 40], [110, 110], [140, 10], [175, 140], [190 * w, 200], [170, 290]];
  p.poly(outer, "#ff8a2a", 8);
  p.poly([[60, 285], [55, 200], [90, 150], [110, 200], [130, 120], [150, 220], [140, 285]], "#ffd34d", 0);
};

/** blue teardrop, 60 x 90 */
export const fxTear = (p: Pen) => { p.poly([[30, 4], [52, 54], [30, 86], [8, 54]], "#7cc4ff", 5); };

/** clenched fist close to the lens, 300 x 300 (the boy's) */
export const fxFist = (p: Pen, skin: string, sleeve: string) => {
  p.line([[150, 300], [150, 210]], sleeve, 120);
  const f = ellP(150, 140, 100, 82, 36);
  p.shadedFill(f, skin, mul(skin, SH), rad(-120), 100, 0.4); p.poly(f, null, 9);
  for (let i = 0; i < 4; i++) p.stroke([[78 + i * 44, 92], [78 + i * 44, 130]], 6, INK);
  p.stroke([[60, 150], [150, 160], [220, 140]], 7, INK);
};

/** small bird, 120 x 60 */
export const fxBird = (p: Pen, flap: number) => {
  const y = 30 + 18 * flap;
  p.stroke([[6, y], [34, 26], [60, 36], [86, 26], [114, y]], 8, "#2d2533");
};

/** glowing streak behind a soldier on a rope, 200 x 40 */
export const fxStreak = (p: Pen) => {
  const g = p.g, gr = g.createLinearGradient(0, 0, 200, 0);
  gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(1, "rgba(255,255,255,0.7)");
  g.fillStyle = gr; g.fillRect(0, 12, 200, 16);
};

/** wall crack decal (transparent), 1024 x 2048, grows with k 0..1 */
export const fxCrack = (p: Pen, k: number) => {
  const branch = (x: number, y: number, a: number, len: number, w: number, depth: number, s: number) => {
    if (depth > 4 || len < 20) return;
    const pts: P2[] = [[x, y]];
    let cx = x, cy = y;
    const n = 8;
    for (let i = 1; i <= n; i++) {
      const aa = a + (rnd(s, i) - 0.5) * 0.9;
      cx += Math.cos(aa) * len / n; cy += Math.sin(aa) * len / n; pts.push([cx, cy]);
    }
    p.stroke(pts, w + 6, "rgba(255,240,220,0.35)");
    p.stroke(pts, w, "#1a1216");
    branch(cx, cy, a + 0.5 + rnd(s, 20) * 0.4, len * 0.62, w * 0.65, depth + 1, s * 3 + 1);
    branch(cx, cy, a - 0.5 - rnd(s, 21) * 0.4, len * 0.55, w * 0.6, depth + 1, s * 5 + 2);
  };
  const L = 300 + 900 * k;
  branch(512, 2048, rad(-90), L, 16 * (0.5 + 0.5 * k), 0, 7);
};
