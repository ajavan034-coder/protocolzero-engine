// Cinematic 2.5D look: ONE preset object + ONE toggle for every short (Hark, 2026-11-28).
// Visual techniques only (warm motivated key vs teal fill, sticker outlines, cel + paper/hatch, haze, bloom, god rays,
// shallow DOF, slow camera drift); no characters / frames / story from any reference.
//
// Toggle per render with Remotion input props:
//   --props='{"look":"off"}'                       -> the short's own old chain (pixel-identical to before)
//   --props='{"look":"cinematic"}'                 -> default
//   --props='{"look":{"bloom":{"intensity":0.8},"hatch":{"amount":0}}}'  -> cinematic with overrides (deep-merged)
import { getInputProps } from "remotion";

export type RGB = string; // sRGB hex

export type KeyLight = {
  /** warm motivated key (lamp, window, sunset) */
  color: RGB; intensity: number;
  /** camera-relative azimuth (deg, 0 = straight ahead = backlight, +90 = screen right, 180 = behind camera) + elevation */
  az: number; el: number;
  /** teal-blue shadow / ambient fill colour and its strength (0..1 of the key) */
  fill: RGB; fillK: number;
  /** 0..1: how crushed the shadows are (higher = more contrast) */
  contrast: number;
};

export type LookPreset = {
  enabled: boolean;
  key: KeyLight;
  outline: { enabled: boolean; ink: RGB; inkPx: number; rim: boolean; rimColor: RGB; rimPx: number };
  toon: { enabled: boolean; steps: number; hatch: boolean };
  hatch: { amount: number; periodPx: number; paper: number };
  bloom: { intensity: number; threshold: number; smoothing: number; radius: number };
  haze: { amount: number; density: number; max: number; glow: number; glowRadius: number };
  godRays: { enabled: boolean; amount: number; length: number; threshold: number; taps: number };
  vignette: { amount: number; start: number };
  grain: { amount: number; cellPx: number };
  chroma: { amount: number }; // px at the frame corner (1080x1920)
  grade: { amount: number; shadowTint: RGB; highTint: RGB; split: number; sat: number; lift: number; shortGrade: number };
  dof: { cInf: number; maxCoC: number; nearScale: number };
  camera: { push: number; sway: number; bob: number; roll: number };
};

export const CINEMATIC: LookPreset = {
  enabled: true,
  key: { color: "#ffae5c", intensity: 1.55, az: 55, el: 24, fill: "#3d7f9e", fillK: 0.34, contrast: 0.55 },
  outline: { enabled: true, ink: "#140c12", inkPx: 3.2, rim: true, rimColor: "#fff6ea", rimPx: 3.0 },
  toon: { enabled: true, steps: 3, hatch: true },
  hatch: { amount: 0.06, periodPx: 9, paper: 0.028 },
  bloom: { intensity: 1.25, threshold: 0.72, smoothing: 0.3, radius: 0.78 },
  haze: { amount: 0.5, density: 0.02, max: 0.34, glow: 0.26, glowRadius: 0.42 },
  godRays: { enabled: true, amount: 0.42, length: 0.55, threshold: 0.62, taps: 28 },
  vignette: { amount: 0.42, start: 0.32 },
  grain: { amount: 0.03, cellPx: 1.4 },
  chroma: { amount: 2.2 },
  grade: { amount: 1, shadowTint: "#0e4a5e", highTint: "#ffb066", split: 0.34, sat: 1.0, lift: 0.012, shortGrade: 0.0 },
  dof: { cInf: 15, maxCoC: 30, nearScale: 1.35 },
  camera: { push: 0.07, sway: 0.035, bob: 0.012, roll: 0.004 },
};

/** handy per-shot key colours (all warm / motivated) */
export const KEYS = {
  lamp: { color: "#ffa04a", intensity: 1.7, fill: "#2d6a8a", fillK: 0.28, contrast: 0.65 },
  window: { color: "#ffc27a", intensity: 1.6, fill: "#3b7fa8", fillK: 0.34, contrast: 0.55 },
  sunset: { color: "#ff9a4e", intensity: 1.6, fill: "#3e7c9c", fillK: 0.36, contrast: 0.5 },
  neon: { color: "#ff7a9a", intensity: 1.4, fill: "#2a6f9a", fillK: 0.3, contrast: 0.6 },
  fire: { color: "#ff8a3a", intensity: 1.8, fill: "#24586f", fillK: 0.25, contrast: 0.7 },
} satisfies Record<string, Partial<KeyLight>>;

export const OFF: LookPreset = { ...CINEMATIC, enabled: false };

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
export function deepMerge<T>(base: T, over: unknown): T {
  if (!isObj(over)) return base;
  const out: Record<string, unknown> = { ...(base as Record<string, unknown>) };
  for (const [k, v] of Object.entries(over)) out[k] = isObj(v) && isObj(out[k]) ? deepMerge(out[k], v) : v;
  return out as T;
}

/** The ONE switch. NEW SHORTS: default = cinematic. Pass `fallback="off"` only for old shorts. */
let cache: LookPreset | null = null;
export const lookPreset = (fallback: "cinematic" | "off" = "cinematic"): LookPreset => {
  if (cache) return cache;
  const ip = (getInputProps() as { look?: unknown }).look ?? fallback;
  if (ip === "off" || ip === false) cache = OFF;
  else if (ip === "cinematic" || ip === true) cache = CINEMATIC;
  else cache = deepMerge(CINEMATIC, ip);
  return cache;
};

/** per-shot key: preset key + shot overrides */
export const shotKey = (L: LookPreset, k?: Partial<KeyLight>): KeyLight => ({ ...L.key, ...(k ?? {}) });
