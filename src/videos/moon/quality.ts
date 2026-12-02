// Every quality knob of the Death Note short in one place. Defaults are HIGH (meant for a desktop GPU render at the full
// 1080 x 1920). Override any of them for a test still / low-power render with Remotion input props, e.g.
//   npx remotion still src/index.ts QuarryShort out/x.png --frame=300 --scale=0.33 --props='{"quality":{"preset":"low"}}'
//   npx remotion render ... --props='{"quality":{"dpr":0.75,"particles":0.5}}'
import { getInputProps } from "remotion";

export type Quality = {
  /** WebGL buffer scale relative to the 1080 x 1920 frame (1 = native; remotion --scale also multiplies the output) */
  dpr: number;
  /** MSAA samples in the post chain (0, 2, 4, 8) */
  msaa: number;
  /** sun shadow-map size (px) */
  shadowMap: number;
  /** particle count multiplier (embers, sparks, dust, vortex motes, stars) */
  particles: number;
  /** smoke / dust card count multiplier */
  smoke: number;
  /** post effects */
  bloom: boolean; bloomIntensity: number; ink: boolean; lens: boolean; grade: boolean; grain: boolean;
  /** largest character-card canvas tier (design-to-canvas scale; 1.1 ~ 660 x 1100 px per card) */
  maxCardTier: number;
  /** whip-pan motion smear (CSS blur px at 1080 wide) */
  whipBlur: number;
  /** camera shake strength on impacts (1 = house default) */
  shake: number;
};

const HIGH: Quality = {
  dpr: 1, msaa: 4, shadowMap: 4096, particles: 1, smoke: 1,
  bloom: true, bloomIntensity: 0.85, ink: true, lens: true, grade: true, grain: false,
  maxCardTier: 1.5, whipBlur: 16, shake: 1,
};
const LOW: Quality = { ...HIGH, dpr: 0.5, msaa: 0, shadowMap: 1024, particles: 0.5, smoke: 0.6, maxCardTier: 0.75 };

let cache: Quality | null = null;
export const Q = (): Quality => {
  if (cache) return cache;
  const ip = (getInputProps() as { quality?: Partial<Quality> & { preset?: "high" | "low" } }).quality ?? {};
  cache = { ...(ip.preset === "low" ? LOW : HIGH), ...ip };
  return cache;
};
