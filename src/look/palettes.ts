// CLEAN look: ONE palette per scene (Hark, 2026-12-03). A palette drives everything that sets the mood of a shot:
// the gradient sky, the image-based light made from that sky, the key sun, the hemisphere bounce, the fog / height haze,
// exposure, tone mapping, saturation and the bloom of practical lights. Pick one per scene, override per shot:
//     const pal = palette("snowDay", { sun: { az: 40 } });
// All colours are sRGB hex. Sun az/el are CAMERA-RELATIVE like the cinematic KeyLight (0 = backlight, +90 = screen
// right, 180 = behind the camera), or world-fixed when `sun.world` is set.

export type Tonemap = "agx" | "aces" | "neutral";

export type ScenePalette = {
  name: string;
  sky: {
    /** zenith, upper sky, horizon band, below-horizon ground colour (the backdrop and the environment light) */
    top: string; mid: string; horizon: string; ground: string;
    /** 0..1 height of the horizon band (0.5 = sharp, 0 = whole sky is horizon colour); mid sits at `midAt` */
    band: number; midAt: number;
    /** sun disc + glow on the backdrop (0 = no disc) */
    sunDisc: number; sunGlow: number;
    /** soft painted cloud streaks (0..1) and stars (0..1, night) */
    clouds: number; cloudColor: string; stars: number;
    /** backdrop brightness multiplier (linear) */
    gain: number;
  };
  sun: {
    color: string; intensity: number;
    az: number; el: number;
    /** world direction TOWARD the sun instead of az/el (then the sun does not follow the camera) */
    world?: [number, number, number];
  };
  /** hemisphere bounce: sky colour from above, ground colour from below */
  hemi: { sky: string; ground: string; intensity: number };
  /** soft camera-side fill (no shadow): keeps faces readable on the shadow side; 0 = off */
  fill: { color: string; intensity: number };
  /** image-based light from the sky (scene.environment, PBR world materials only: toon characters ignore it) */
  env: { intensity: number };
  fog: {
    color: string;
    /** exp^2 distance density (1/m) */
    density: number;
    /** height haze: extra density at y <= base, falling off with `falloff` (1/m) above it */
    height: number; base: number; falloff: number;
    /** max fog amount (0..1): far objects keep a silhouette */
    max: number;
    /** warm forward scatter toward the sun (0..1) */
    sunScatter: number;
  };
  /** linear exposure before tone mapping */
  exposure: number;
  tonemap: Tonemap;
  /** display-referred grade after tone mapping */
  grade: { sat: number; contrast: number; warmth: number; vignette: number; lift: string; liftK: number };
  /** practical-light bloom (only HDR > threshold blooms; skin / snow / white walls stay under it) */
  bloom: { intensity: number; threshold: number; radius: number };
  /** shadow floor tint + strength (look/shadows.ts) and AO colour (dark, palette tinted) */
  shadow: { floor: string; floorK: number; ao: string };
};

const P = (p: ScenePalette) => p;

export const PALETTES = {
  /** bright overcast-sun snow day: blue sky, white ground, cool bounce, warm-white sun */
  snowDay: P({
    name: "snowDay",
    sky: { top: "#3d78c8", mid: "#78a6dc", horizon: "#dfe8f2", ground: "#e8eef4", band: 0.18, midAt: 0.45, sunDisc: 0, sunGlow: 0.25, clouds: 0.55, cloudColor: "#f4f7fb", stars: 0, gain: 1.0 },
    sun: { color: "#fff3e2", intensity: 2.7, az: 145, el: 24 },
    hemi: { sky: "#b8d0ee", ground: "#eef2f6", intensity: 1.0 },
    fill: { color: "#dce8ff", intensity: 0.75 },
    env: { intensity: 0.65 },
    fog: { color: "#d4e0ee", density: 0.012, height: 0.012, base: 0.0, falloff: 0.35, max: 0.75, sunScatter: 0.1 },
    exposure: 0.92, tonemap: "neutral",
    grade: { sat: 1.2, contrast: 0.14, warmth: 0.0, vignette: 0.12, lift: "#20304a", liftK: 0.0 },
    bloom: { intensity: 0.8, threshold: 1.6, radius: 0.6 },
    shadow: { floor: "#7090c0", floorK: 0.3, ao: "#1c2a44" },
  }),
  /** sunny forest: deep green, warm sun shafts, green bounce, soft blue haze between trunks */
  forestDay: P({
    name: "forestDay",
    sky: { top: "#2f6fc8", mid: "#6fa6e0", horizon: "#cfe2ee", ground: "#5d7a3e", band: 0.2, midAt: 0.5, sunDisc: 0.6, sunGlow: 0.35, clouds: 0.25, cloudColor: "#f6f8fb", stars: 0, gain: 1.0 },
    sun: { color: "#ffe9c2", intensity: 3.0, az: 125, el: 48 },
    hemi: { sky: "#a8c8ec", ground: "#6a7a3a", intensity: 0.7 },
    fill: { color: "#e8f0e0", intensity: 0.5 },
    env: { intensity: 0.6 },
    fog: { color: "#b8d0d8", density: 0.022, height: 0.015, base: 0.0, falloff: 0.4, max: 0.7, sunScatter: 0.25 },
    exposure: 0.95, tonemap: "neutral",
    grade: { sat: 1.22, contrast: 0.14, warmth: 0.02, vignette: 0.14, lift: "#1a2a20", liftK: 0.0 },
    bloom: { intensity: 0.8, threshold: 1.6, radius: 0.6 },
    shadow: { floor: "#5a7a6a", floorK: 0.28, ao: "#142218" },
  }),
  /** sunset / dusk: violet top, orange horizon, low warm sun, cool violet fill */
  sunsetDusk: P({
    name: "sunsetDusk",
    sky: { top: "#3a3a8c", mid: "#8a5a9e", horizon: "#ff9a5a", ground: "#4a3a48", band: 0.22, midAt: 0.32, sunDisc: 0.9, sunGlow: 0.7, clouds: 0.25, cloudColor: "#ffb48a", stars: 0.25, gain: 0.95 },
    sun: { color: "#ffa868", intensity: 2.4, az: 110, el: 9 },
    hemi: { sky: "#6a6aa8", ground: "#5a3a32", intensity: 0.65 },
    fill: { color: "#b0a0e0", intensity: 0.5 },
    env: { intensity: 0.5 },
    fog: { color: "#a07090", density: 0.02, height: 0.014, base: 0.0, falloff: 0.3, max: 0.7, sunScatter: 0.45 },
    exposure: 1.0, tonemap: "neutral",
    grade: { sat: 1.15, contrast: 0.14, warmth: 0.04, vignette: 0.16, lift: "#2a1a3a", liftK: 0.015 },
    bloom: { intensity: 1.0, threshold: 1.5, radius: 0.65 },
    shadow: { floor: "#6a5a9a", floorK: 0.3, ao: "#1e1430" },
  }),
  /** blue night: deep blue sky with stars, cold moon key, warm practicals (lanterns / windows) bloom */
  nightBlue: P({
    name: "nightBlue",
    sky: { top: "#0a1440", mid: "#16286a", horizon: "#3a5a9a", ground: "#141c34", band: 0.2, midAt: 0.4, sunDisc: 0, sunGlow: 0.1, clouds: 0.1, cloudColor: "#3a4a7a", stars: 0.9, gain: 1.0 },
    sun: { color: "#9ab4ff", intensity: 1.3, az: 150, el: 40 },
    hemi: { sky: "#3a56a8", ground: "#1a2040", intensity: 0.75 },
    fill: { color: "#8aa8ff", intensity: 0.45 },
    env: { intensity: 0.55 },
    fog: { color: "#1e3266", density: 0.03, height: 0.015, base: 0.0, falloff: 0.35, max: 0.75, sunScatter: 0.0 },
    exposure: 1.15, tonemap: "neutral",
    grade: { sat: 1.12, contrast: 0.1, warmth: -0.02, vignette: 0.2, lift: "#0a1838", liftK: 0.02 },
    bloom: { intensity: 1.2, threshold: 1.3, radius: 0.7 },
    shadow: { floor: "#4a64b0", floorK: 0.32, ao: "#060c24" },
  }),
  /** blue studio / exploded-diagram space: saturated blue void, white key, glossy floor feel */
  studioBlue: P({
    name: "studioBlue",
    sky: { top: "#0a3aa0", mid: "#1a66d8", horizon: "#4aa8f0", ground: "#1a5ac8", band: 0.3, midAt: 0.5, sunDisc: 0, sunGlow: 0, clouds: 0, cloudColor: "#ffffff", stars: 0, gain: 1.0 },
    sun: { color: "#ffffff", intensity: 2.6, az: 150, el: 50 },
    hemi: { sky: "#8ac0ff", ground: "#2050a0", intensity: 0.9 },
    fill: { color: "#c8dcff", intensity: 0.55 },
    env: { intensity: 0.8 },
    fog: { color: "#2a7ae0", density: 0.03, height: 0.0, base: 0.0, falloff: 0.3, max: 0.8, sunScatter: 0.0 },
    exposure: 0.95, tonemap: "neutral",
    grade: { sat: 1.1, contrast: 0.1, warmth: -0.02, vignette: 0.18, lift: "#001030", liftK: 0.0 },
    bloom: { intensity: 0.9, threshold: 1.5, radius: 0.6 },
    shadow: { floor: "#4a7ad8", floorK: 0.32, ao: "#04123a" },
  }),
  /** hot desert / quarry noon: pale sky, high white sun, warm sandy bounce, dusty haze */
  desertNoon: P({
    name: "desertNoon",
    sky: { top: "#3a7ad0", mid: "#86b4e4", horizon: "#e8dcc8", ground: "#c8a878", band: 0.2, midAt: 0.5, sunDisc: 0.5, sunGlow: 0.3, clouds: 0.2, cloudColor: "#fbf6ee", stars: 0, gain: 1.0 },
    sun: { color: "#fff0d8", intensity: 3.2, az: 140, el: 58 },
    hemi: { sky: "#a8c4e8", ground: "#c8a070", intensity: 0.7 },
    fill: { color: "#fff0e0", intensity: 0.45 },
    env: { intensity: 0.6 },
    fog: { color: "#e0d0b8", density: 0.016, height: 0.015, base: 0.0, falloff: 0.3, max: 0.7, sunScatter: 0.15 },
    exposure: 0.88, tonemap: "neutral",
    grade: { sat: 1.1, contrast: 0.12, warmth: 0.03, vignette: 0.12, lift: "#3a2a18", liftK: 0.0 },
    bloom: { intensity: 0.8, threshold: 1.7, radius: 0.6 },
    shadow: { floor: "#9a8a7a", floorK: 0.28, ao: "#2a1c10" },
  }),
  /** warm interior: amber lamps, brown wood, dim window blue; no sky visible, strong practicals */
  interiorWarm: P({
    name: "interiorWarm",
    sky: { top: "#3a2a1e", mid: "#5a3e28", horizon: "#8a6040", ground: "#2a1e16", band: 0.3, midAt: 0.5, sunDisc: 0, sunGlow: 0, clouds: 0, cloudColor: "#ffffff", stars: 0, gain: 0.8 },
    sun: { color: "#ffc080", intensity: 2.2, az: 120, el: 30 },
    hemi: { sky: "#e0a870", ground: "#4a3020", intensity: 0.55 },
    fill: { color: "#ffd0a0", intensity: 0.45 },
    env: { intensity: 0.45 },
    fog: { color: "#6a4a30", density: 0.02, height: 0.0, base: 0.0, falloff: 0.3, max: 0.5, sunScatter: 0.0 },
    exposure: 1.05, tonemap: "neutral",
    grade: { sat: 1.08, contrast: 0.12, warmth: 0.05, vignette: 0.22, lift: "#1a1008", liftK: 0.01 },
    bloom: { intensity: 1.1, threshold: 1.4, radius: 0.7 },
    shadow: { floor: "#a07a5a", floorK: 0.3, ao: "#1a0e06" },
  }),
};
export type PaletteName = keyof typeof PALETTES;
export const PALETTE_NAMES = Object.keys(PALETTES) as PaletteName[];

type DeepPartial<T> = { [K in keyof T]?: T[K] extends object ? DeepPartial<T[K]> : T[K] };
export type PaletteOverride = DeepPartial<ScenePalette>;
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const merge = <T,>(b: T, o: unknown): T => {
  if (!isObj(o)) return b;
  const out: Record<string, unknown> = { ...(b as Record<string, unknown>) };
  for (const [k, v] of Object.entries(o)) out[k] = isObj(v) && isObj(out[k]) ? merge(out[k], v) : v;
  return out as T;
};
/** a named palette with per-shot overrides (deep-merged; returns a fresh object) */
export function palette(name: PaletteName | ScenePalette, over?: PaletteOverride): ScenePalette {
  const base = typeof name === "string" ? PALETTES[name] : name;
  return merge(base, over ?? {});
}
/** stable key of a palette's sky (environment maps are cached by it) */
export const skyKey = (p: ScenePalette) => JSON.stringify(p.sky);
