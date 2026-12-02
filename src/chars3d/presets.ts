// Sample cast (ORIGINAL designs) used by the Chars3DSheet test composition and as starting points for new shorts.
// Copy one and change hair / clothes / props: identity is carried by those, the faces stay minimal.
import type { CharSpec } from "./types";

export const BLONDE_BOY_PJ: CharSpec = {
  name: "blondeBoyPJ", skin: "#f6d8bc", build: "kid",
  hair: { style: "short", color: "#f2d26a" },
  top: { kind: "pajama", color: "#7fa8d8", accent: "#f4f1ea", pattern: { kind: "stripes", color: "#c4d8f0", size: 0.7 } },
  bottom: { kind: "pants", color: "#7fa8d8", pattern: { kind: "stripes", color: "#c4d8f0", size: 0.7 } },
  shoes: "barefoot", face: { blush: "rgba(240,120,120,0.35)" },
};
export const RED_BOY_JACKET: CharSpec = {
  name: "redBoyJacket", skin: "#f6d8bc", build: "kid",
  hair: { style: "spiky", color: "#d8582a" },
  top: { kind: "jacket", color: "#f2c21a", accent: "#b88a10" },
  bottom: { kind: "pants", color: "#3b5b9a" }, shoes: "#f4f1ea",
  face: { freckles: true }, acc: { backpack: { color: "#3f8a6a", accent: "#2a5e48" } },
};
export const MOTHER_NIGHTGOWN: CharSpec = {
  name: "motherNightgown", skin: "#f3cfae", build: "adult", body: { w: 0.92 },
  hair: { style: "long", color: "#6a3e22" },
  top: { kind: "nightgown", color: "#dfe4ee", accent: "#b8c0d0" },
  shoes: "barefoot", face: { lashes: true, blush: "rgba(235,120,120,0.3)", mouthW: 0.9 },
};
export const FATHER_CAP: CharSpec = {
  name: "fatherCap", skin: "#f0c09c", build: "stout",
  hair: { style: "short", color: "#5a3a22" },
  top: { kind: "shirt", color: "#c8323a", pattern: { kind: "plaid", line: "#5a1420", size: 0.9 }, accent: "#f4e6d0" },
  bottom: { kind: "pants", color: "#5a4a38" }, shoes: "#3a2a20",
  face: { moustache: "#5a3a22", blush: null }, acc: { hat: { kind: "cap", color: "#2f5a8a", accent: "#24476e" } },
};
export const GIRL_BOB: CharSpec = {
  name: "girlBob", skin: "#f6d8bc", build: "kid", height: 0.95,
  hair: { style: "bob", color: "#6a3e22" },
  top: { kind: "dress", color: "#e88aa8", accent: "#fff2f6", pattern: { kind: "dots", color: "#fff2f6", size: 0.8 } },
  socks: "#f4f1ea", shoes: "#c84a6a", face: { lashes: true },
};
export const TALL_MONSTER: CharSpec = {
  name: "tallMonster", skin: "#d6d2c4", build: "tallThin",
  head: { h: 1.12, w: 0.9, chin: 0.75, p: 0.95 },
  hair: { style: "stringy", color: "#4a2e1e" },
  top: { kind: "nightgown", color: "#dfe4ee", accent: "#b8c0d0" },
  shoes: "barefoot", face: { eyeSize: 0.85, eyeGap: 14, blush: null, grinW: 1.15, brow: "#3a2418" },
  outline: { rim: true },
};
export const SAMPLE_CAST = [BLONDE_BOY_PJ, RED_BOY_JACKET, MOTHER_NIGHTGOWN, FATHER_CAP, GIRL_BOB, TALL_MONSTER];
