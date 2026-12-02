// Every quality knob of the Berserk short in one place. Defaults are HIGH (meant for a desktop GPU render at the full
// 1080 x 1920). Override any of them for a test still / low-power render with Remotion input props, e.g.
//   npx remotion still src/index.ts BerserkShort out/x.png --frame=300 --scale=0.33 --props='{"quality":{"preset":"low"}}'
//   npx remotion render ... --props='{"quality":{"dpr":0.75,"particles":0.5}}'
//   motion blur on/off for one render:  --props='{"quality":{"motionBlur":{"enabled":true,"samples":12}}}'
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
  /** real motion blur (three.js sub-frame accumulation, see Berserk.tsx MotionBlurAccum): each output frame averages
   *  `samples` renders of the scene at fractional times spread over the shutter (180 deg = half a frame, centred).
   *  Costs up to (samples + 1) x the GPU time per frame. adaptive: fewer samples when the camera barely moves
   *  (never below minSamples; about one sample per 2 px of camera smear, up to `samples`). */
  motionBlur: { enabled: boolean; shutterAngle: number; samples: number; adaptive: boolean; minSamples: number; disabledInPreview: boolean };
};

/** the one switch: true = real motion blur on in every render (the Windows package sets this to true) */
export const MOTION_BLUR_DEFAULT = false;

const HIGH: Quality = {
  dpr: 1, msaa: 4, shadowMap: 4096, particles: 1, smoke: 1,
  bloom: true, bloomIntensity: 0.85, ink: true, lens: true, grade: true, grain: false,
  maxCardTier: 1.5, whipBlur: 16, shake: 1,
  motionBlur: { enabled: MOTION_BLUR_DEFAULT, shutterAngle: 180, samples: 12, adaptive: true, minSamples: 4, disabledInPreview: true },
};
const LOW: Quality = { ...HIGH, dpr: 0.5, msaa: 0, shadowMap: 1024, particles: 0.5, smoke: 0.6, maxCardTier: 0.75 };

let cache: Quality | null = null;
export const Q = (): Quality => {
  if (cache) return cache;
  const ip = (getInputProps() as { quality?: Partial<Quality> & { preset?: "high" | "low" } }).quality ?? {};
  const base = ip.preset === "low" ? LOW : HIGH;
  cache = { ...base, ...ip, motionBlur: { ...base.motionBlur, ...(ip.motionBlur ?? {}) } };
  return cache;
};
