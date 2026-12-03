// CLEAN look preset (Hark, 2026-12-03): physically based world light + soft shadows + subtle AO + palette fog/haze +
// practical-only bloom + AgX + one palette per scene, PBR world materials with procedural detail, no grain / CA /
// hatching / world outlines. Characters (src/chars3d) keep their toon shading and outlines exactly.
//
// The switch, input props (NEW shorts default to "clean"; old shorts never read this and stay pixel-identical):
//   --props='{"look":"clean"}'                                   CLEAN (default for new shorts)
//   --props='{"look":"cinematic"}' / '{"look":"off"}'            the older chains (a new short decides what that means)
//   --props='{"look":{"preset":"clean","ao":{"intensity":3},"palette":"nightBlue"}}'   CLEAN + deep-merged overrides
// Old shorts call lookPreset() (preset.ts), which ignores "clean", so passing it to them changes nothing.
import { getInputProps } from "remotion";
import type { PaletteName, PaletteOverride } from "./palettes";
import type { ShadowKind } from "./worldrig";
import { deepMerge } from "./preset";

export type CleanPreset = {
  enabled: true;
  /** default palette when a scene names none */
  palette: PaletteName;
  /** per-render palette overrides (all scenes) */
  paletteOver?: PaletteOverride;
  ao: { enabled: boolean; radius: number; falloff: number; intensity: number; halfRes: boolean; quality: "Performance" | "Low" | "Medium" | "High" };
  shadows: { kind: ShadowKind; mapSize: number; softness: number; radius: number };
  atmos: { enabled: boolean };
  bloom: { enabled: boolean; mul: number };
  grade: { enabled: boolean };
  /** opt-in DOF (off by default: the clean reference is sharp). Faces stay sharp via the in-focus band. */
  dof: { enabled: boolean; cInf: number; maxCoC: number; band: number };
  /** world (non-character) materials: PBR conversion + procedural detail strength, and world outlines */
  world: { pbr: boolean; detail: number; outlines: boolean };
  env: { enabled: boolean };
  msaa: number;
  /** motion blur stays OFF (engine rule); documented here so nobody adds it to the chain */
  motionBlur: false;
};

export const CLEAN: CleanPreset = {
  enabled: true,
  palette: "snowDay",
  ao: { enabled: true, radius: 0.7, falloff: 1.0, intensity: 2.8, halfRes: true, quality: "Medium" },
  shadows: { kind: "pcf", mapSize: 4096, softness: 2.2, radius: 7 },
  atmos: { enabled: true },
  bloom: { enabled: true, mul: 1 },
  grade: { enabled: true },
  dof: { enabled: false, cInf: 6, maxCoC: 18, band: 0.35 },
  world: { pbr: true, detail: 1, outlines: false },
  env: { enabled: true },
  msaa: 4,
  motionBlur: false,
};

export type LookMode = "clean" | "cinematic" | "off";
/** which chain this render uses. fallback = what a short uses with no `look` prop ("clean" for new shorts). */
export function lookMode(fallback: LookMode = "clean"): LookMode {
  const ip = (getInputProps() as { look?: unknown }).look;
  if (ip === undefined || ip === null) return fallback;
  if (ip === "off" || ip === false) return "off";
  if (ip === "cinematic" || ip === true) return "cinematic";
  if (ip === "clean") return "clean";
  if (typeof ip === "object" && (ip as { preset?: string }).preset === "clean") return "clean";
  if (typeof ip === "object" && (ip as { preset?: string }).preset === "off") return "off";
  if (typeof ip === "object") return "cinematic"; // a bare override object is the cinematic preset's (preset.ts)
  return fallback;
}

let cache: CleanPreset | null = null;
/** the CLEAN preset with this render's overrides (`look: {preset:"clean", ...}` deep-merged) */
export function cleanPreset(): CleanPreset {
  if (cache) return cache;
  const ip = (getInputProps() as { look?: unknown }).look;
  cache = ip && typeof ip === "object" ? deepMerge(CLEAN, { ...(ip as Record<string, unknown>), preset: undefined }) : CLEAN;
  return cache;
}
