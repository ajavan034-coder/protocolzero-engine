// chars3d outfits: painted torso texture (cloth colour, pattern, collar/buttons/zip/pocket/tie, belt + pants band),
// pattern textures for the limb tubes, and the limb colour bands (sleeves, cuffs, pants, shorts, socks, cast).
import * as THREE from "three";
import type { CharSpec, Pattern } from "./types";
import { canvasTex, shade } from "./mat";
import type { Band } from "./geo";

const INK = "#1a0f12";

export function paintPattern(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, base: string, p: Pattern | undefined, unit: number) {
  g.fillStyle = base; g.fillRect(x, y, w, h);
  if (!p || p.kind === "none") return;
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  const s = (p.size ?? 1) * unit;
  if (p.kind === "plaid") {
    g.globalAlpha = 0.42; g.fillStyle = p.line;
    for (let i = x - s; i < x + w + s; i += s * 2) g.fillRect(i, y, s * 0.7, h);
    for (let j = y - s; j < y + h + s; j += s * 2) g.fillRect(x, j, w, s * 0.7);
    g.globalAlpha = 0.85; g.fillStyle = p.line2 ?? shade(p.line, 0.7);
    for (let i = x - s; i < x + w + s; i += s * 2) g.fillRect(i + s * 1.25, y, s * 0.12, h);
    for (let j = y - s; j < y + h + s; j += s * 2) g.fillRect(x, j + s * 1.25, w, s * 0.12);
  } else if (p.kind === "stripes") {
    g.fillStyle = p.color;
    if (p.dir === "v") for (let i = x; i < x + w; i += s * 2) g.fillRect(i, y, s * 0.8, h);
    else for (let j = y; j < y + h; j += s * 2) g.fillRect(x, j, w, s * 0.8);
  } else if (p.kind === "dots") {
    g.fillStyle = p.color;
    for (let j = 0, yy = y; yy < y + h + s; yy += s * 1.4, j++) for (let xx = x + (j % 2) * s * 0.7; xx < x + w + s; xx += s * 1.4) { g.beginPath(); g.arc(xx, yy, s * 0.26, 0, Math.PI * 2); g.fill(); }
  } else if (p.kind === "stars") {
    g.fillStyle = p.color;
    for (let j = 0, yy = y; yy < y + h + s; yy += s * 2, j++) for (let xx = x + (j % 2) * s; xx < x + w + s; xx += s * 2) {
      g.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? s * 0.16 : s * 0.38, a = (k / 10) * Math.PI * 2 - Math.PI / 2; g.lineTo(xx + Math.cos(a) * r, yy + Math.sin(a) * r); } g.closePath(); g.fill();
    }
  }
  g.restore();
}

/** limb pattern texture (u around, v along, RepeatWrapping) */
export function limbPatternTex(base: string, p: Pattern | undefined) {
  if (!p || p.kind === "none") return null;
  return canvasTex(128, 128, (g) => paintPattern(g, 0, 0, 128, 128, base, p, 32), true);
}

export const isDress = (k: string) => k === "dress" || k === "nightgown";

/** torso texture 512 x 256: u around (front at the centre), v up (canvas top = shoulders). `pantsFrom` = v below which pants show */
export function torsoTex(spec: CharSpec) {
  const t = spec.top, b = spec.bottom ?? { kind: isDress(t.kind) ? "none" : "pants", color: "#3b4a6a" };
  const acc = t.accent ?? shade(t.color, 0.6);
  return canvasTex(512, 256, (g) => {
    const W = 512, H = 256, cx = W / 2;
    paintPattern(g, 0, 0, W, H, t.color, t.pattern, 26);
    const line = (pts: [number, number][], w = 3, c = INK) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = "round"; g.lineJoin = "round"; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
    const buttons = (n: number, y0: number, y1: number, c: string) => { for (let i = 0; i < n; i++) { const y = y0 + ((y1 - y0) * i) / Math.max(1, n - 1); g.fillStyle = c; g.beginPath(); g.arc(cx, y, 5, 0, Math.PI * 2); g.fill(); g.strokeStyle = INK; g.lineWidth = 1.5; g.stroke(); } };
    switch (t.kind) {
      case "tshirt": case "sweater": line([[cx - 34, 6], [cx, 30], [cx + 34, 6]], 9, acc); if (t.kind === "sweater") { g.fillStyle = acc; g.fillRect(0, 178, W, 14); } break;
      case "longsleeve": line([[cx - 30, 6], [cx, 24], [cx + 30, 6]], 7, acc); break;
      case "shirt": case "pajama":
        g.fillStyle = t.kind === "pajama" ? acc : t.color; g.beginPath(); g.moveTo(cx - 44, 0); g.lineTo(cx, 40); g.lineTo(cx - 8, 6); g.closePath(); g.fill(); g.beginPath(); g.moveTo(cx + 44, 0); g.lineTo(cx, 40); g.lineTo(cx + 8, 6); g.closePath(); g.fill();
        line([[cx - 44, 0], [cx, 40], [cx + 44, 0]], 2.5); line([[cx, 40], [cx, 200]], 2, shade(t.color, 0.55));
        buttons(4, 60, 170, acc === t.color ? "#f4ecd8" : acc); break;
      case "jacket":
        g.fillStyle = shade(t.color, 0.85); g.fillRect(cx - 60, 0, 120, 26);
        line([[cx, 18], [cx, 205]], 4, acc); for (let y = 28; y < 200; y += 12) line([[cx - 4, y], [cx + 4, y]], 2, shade(acc, 0.7));
        line([[cx - 64, 4], [cx - 14, 30], [cx - 6, 4]], 3); line([[cx + 64, 4], [cx + 14, 30], [cx + 6, 4]], 3);
        g.strokeStyle = INK; g.lineWidth = 2.5; g.strokeRect(cx - 70, 130, 36, 30); g.strokeRect(cx + 34, 130, 36, 30);
        g.fillStyle = acc; g.fillRect(0, 196, W, 12); break;
      case "hoodie":
        line([[cx - 30, 8], [cx, 26], [cx + 30, 8]], 7, acc); line([[cx - 12, 22], [cx - 14, 80]], 3, "#f4ecd8"); line([[cx + 12, 22], [cx + 14, 80]], 3, "#f4ecd8");
        g.fillStyle = shade(t.color, 0.82); g.beginPath(); g.moveTo(cx - 60, 200); g.lineTo(cx - 46, 140); g.lineTo(cx + 46, 140); g.lineTo(cx + 60, 200); g.closePath(); g.fill();
        g.strokeStyle = INK; g.lineWidth = 2.5; g.stroke(); g.fillStyle = acc; g.fillRect(0, 200, W, 12); break;
      case "suit":
        g.fillStyle = "#f4f1ea"; g.beginPath(); g.moveTo(cx - 40, 0); g.lineTo(cx, 120); g.lineTo(cx + 40, 0); g.closePath(); g.fill();
        g.fillStyle = acc; g.beginPath(); g.moveTo(cx - 8, 10); g.lineTo(cx + 8, 10); g.lineTo(cx + 12, 100); g.lineTo(cx, 116); g.lineTo(cx - 12, 100); g.closePath(); g.fill();
        line([[cx - 40, 0], [cx, 120], [cx + 40, 0]], 3); line([[cx - 56, 0], [cx - 24, 70]], 3); line([[cx + 56, 0], [cx + 24, 70]], 3);
        buttons(2, 150, 180, shade(t.color, 0.6)); break;
      case "dress": case "nightgown":
        g.fillStyle = shade(t.color, 0.88); g.beginPath(); g.ellipse(cx, 0, 46, 24, 0, 0, Math.PI); g.fill(); line([[cx - 46, 0], [cx - 30, 18], [cx, 24], [cx + 30, 18], [cx + 46, 0]], 3, acc);
        if (t.kind === "nightgown") { for (let x = cx - 40; x <= cx + 40; x += 16) { g.fillStyle = acc; g.beginPath(); g.arc(x, 34, 3, 0, Math.PI * 2); g.fill(); } }
        break;
    }
    if (b.kind !== "none" && !isDress(t.kind)) {
      const yb = 214;
      if (t.kind !== "jacket" && t.kind !== "hoodie") { g.fillStyle = shade(t.color, 0.8); g.fillRect(0, yb - 6, W, 6); }
      paintPattern(g, 0, yb, W, H - yb, b.color, b.pattern, 26);
      if (t.kind !== "pajama") { g.fillStyle = shade(b.color, 0.6); g.fillRect(0, yb, W, 7); }
    }
    void H;
  });
}

/** skirt texture (dress / nightgown): pattern + hem trim */
export function skirtTex(spec: CharSpec) {
  const t = spec.top, acc = t.accent ?? shade(t.color, 0.6);
  return canvasTex(512, 128, (g) => {
    paintPattern(g, 0, 0, 512, 128, t.color, t.pattern, 26);
    g.fillStyle = shade(t.color, 0.82); g.fillRect(0, 108, 512, 20);
    g.strokeStyle = acc; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 104); for (let x = 0; x <= 512; x += 16) g.quadraticCurveTo(x + 8, 112, x + 16, 104); g.stroke();
  });
}

const C = (h: string) => new THREE.Color(h);
/** arm bands from shoulder (0) to wrist (1) */
export function armBands(spec: CharSpec, side: "L" | "R", r: number): { bands: Band[]; patBase: string | null } {
  const t = spec.top, skin = C(spec.skin), cloth = C(t.sleeveColor ?? t.color), pat = t.pattern && t.pattern.kind !== "none" ? 1 : 0;
  const sleeve = t.sleeve ?? (t.kind === "tshirt" || t.kind === "dress" ? "short" : t.kind === "nightgown" ? "long" : "long");
  const bands: Band[] = [];
  const cuff = t.kind === "jacket" || t.kind === "hoodie" || t.kind === "sweater";
  if (sleeve === "short") bands.push({ from: 0, to: 0.36, r: r * 1.55, color: pat ? C("#ffffff") : cloth, pat: pat as 0 | 1 }, { from: 0.36, to: 1, r, color: skin, pat: 0 });
  else if (sleeve === "long") {
    const end = cuff ? 0.86 : 0.93;
    bands.push({ from: 0, to: end, r: r * 1.3, color: pat ? C("#ffffff") : cloth, pat: pat as 0 | 1 });
    if (cuff) bands.push({ from: end, to: 0.95, r: r * 1.42, color: C(t.accent ?? shade(t.color, 0.7)), pat: 0 });
    bands.push({ from: cuff ? 0.95 : end, to: 1, r, color: skin, pat: 0 });
  } else bands.push({ from: 0, to: 1, r, color: skin, pat: 0 });
  if (spec.acc?.cast === "arm" + side) overlay(bands, 0.5, 0.97, r * 2.0, C("#f6f4ee"));
  return { bands, patBase: pat ? t.color : null };
}
/** leg bands from hip (0) to ankle (1) */
export function legBands(spec: CharSpec, side: "L" | "R", r: number): { bands: Band[]; patBase: string | null } {
  const skin = C(spec.skin), b = spec.bottom ?? { kind: isDress(spec.top.kind) ? "none" : "pants", color: "#3b4a6a" };
  const pat = b.pattern && b.pattern.kind !== "none" ? 1 : 0, cloth = pat ? C("#ffffff") : C(b.color);
  const bands: Band[] = [];
  if (b.kind === "pants") bands.push({ from: 0, to: 0.96, r: r * 1.38, color: cloth, pat: pat as 0 | 1 }, { from: 0.96, to: 1, r, color: spec.socks ? C(spec.socks) : skin, pat: 0 });
  else if (b.kind === "shorts") bands.push({ from: 0, to: 0.42, r: r * 1.7, color: cloth, pat: pat as 0 | 1 }, { from: 0.42, to: 1, r, color: skin, pat: 0 });
  else bands.push({ from: 0, to: 1, r, color: skin, pat: 0 });
  if (spec.socks && b.kind !== "pants") overlay(bands, 0.72, 1, r * 1.12, C(spec.socks));
  if (spec.acc?.cast === "leg" + side) overlay(bands, 0.48, 0.97, r * 2.0, C("#f6f4ee"));
  return { bands, patBase: pat ? b.color : null };
}
/** paint a band over [from, to) (splits what is there) */
function overlay(bands: Band[], from: number, to: number, r: number, color: THREE.Color) {
  const out: Band[] = [];
  for (const b of bands) {
    if (b.to <= from || b.from >= to) { out.push(b); continue; }
    if (b.from < from) out.push({ ...b, to: from });
    if (b.to > to) out.push({ ...b, from: to });
  }
  out.push({ from, to, r, color, pat: 0 });
  out.sort((a, b) => a.from - b.from);
  bands.splice(0, bands.length, ...out);
}
