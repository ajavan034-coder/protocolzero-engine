// Light presets per time of day. The sun is CAMERA-RELATIVE and frozen per shot (world.ts update()):
// az = degrees from the shot camera's forward axis (0 = sun straight ahead = backlight, +90 = screen right,
// 180 = behind camera), el = elevation. lit/shade/lift are LINEAR RGB multipliers for shade.ts (may exceed 1).
// Field names follow lighting.md 9.1 exactly (the CHAR and POST agents read them); values are tuned on renders.
type C3 = [number, number, number];
export type LightPreset = {
  az: number; el: number;
  lit: C3; shade: C3; lift: C3; lambert: number; sideK: number; term: number;      // world two-tone (shade.ts)
  charTint: C3; charShade: number; charGrad: number; bodyGrad: number; sideTint: C3; // character cards (cast.ts)
  blob: C3; actorShadow: boolean;                                                    // contact blobs / card shadows
  top: string; hor: string; skyCurve: C3; fog: string; fogNear: number; fogFar: number; sunDisc: string; // depth.md 6.5
  sunCol: string; sunI: number; sky: string; ground: string; hemiI: number;         // three lights (unpatched mats only)
  bias: number; normalBias: number;
  /** Berserk: overall character-card brightness (the card shader normalises the tint, so night needs a gain) */
  charGain?: number;
};
export type LightKey = "day" | "golden" | "eclipse" | "battle" | "dusk" | "night" | "prison" | "dawn" | "ruins" | "dark" | "morning" | "fest" | "school" | "homeN" | "kitchen";
const BASE: Record<"day" | "golden", LightPreset> = {
  day: {
    az: 75, el: 48,
    lit: [1.58, 1.5, 1.33], shade: [0.3, 0.29, 0.36], lift: [0.05, 0.06, 0.11], lambert: 0.35, sideK: 0.84, term: 0.2,
    charTint: [1.0, 0.94, 0.92], charShade: 0.86, charGrad: 0.07, bodyGrad: 0.2, sideTint: [0.92, 0.90, 0.96],
    blob: [0.62, 0.58, 0.58], actorShadow: false,
    top: "#3e7fd2", hor: "#b8d0ec", skyCurve: [0.0, 0.5, 0.6], fog: "#b8d0ec", fogNear: 25, fogFar: 300, sunDisc: "#000000",
    sunCol: "#fff3e0", sunI: 2.8, sky: "#dcecff", ground: "#b49a78", hemiI: 0.55,
    bias: -0.00025, normalBias: 0.015,
  },
  golden: {
    az: 6, el: 7,
    lit: [1.5, 0.68, 0.24], shade: [0.15, 0.15, 0.3], lift: [0.04, 0.06, 0.17], lambert: 0.35, sideK: 0.82, term: 0.07,
    charTint: [1.0, 0.78, 0.56], charShade: 0.88, charGrad: 0.1, bodyGrad: 0.25, sideTint: [0.85, 0.80, 0.95],
    blob: [0.75, 0.74, 0.9], actorShadow: true,
    top: "#6a4f8c", hor: "#ffd08a", skyCurve: [0.05, 0.6, 1.0], fog: "#efb489", fogNear: 50, fogFar: 380, sunDisc: "#ffcf9e",
    sunCol: "#ffab5e", sunI: 5.5, sky: "#d8b0b8", ground: "#8a6a60", hemiI: 0.5,
    bias: -0.0006, normalBias: 0.03,
  },
};

/** world-only look per light (sky stops by elevation in degrees, river colours, cloud palette). All colours are
 *  ON-SCREEN targets under the current PBR-Neutral tone map; world.ts pre-inverts the tone map (shade.ts untone). */
export type WorldLook = {
  sky: { c: string[]; e: number[] };                         // 5 stops: c[i] at elevation e[i] (deg), smoothstep between
  water: { near: string; mid: string; far: string; crest: string; trough: string; glint: string; shade: C3 };
  bounce: C3;                                                 // shade.ts uBounce: albedo x bounce on shaded faces turned to the lens
  sat: number;                                                // shade.ts uSat: world albedo saturation (1 = as painted)
  cloud: { lit: string; mid: string; shade: string };
};
const LOOK0: Record<"day" | "golden", WorldLook> = {
  day: {
    // depth.md 2.2: horizon #9fb6e6 just above the skyline, upper sky #5e93d9 at ~20 deg (grade: frame top #5997e2)
    sky: { c: ["#b8d0ec", "#9cbfea", "#6a9fe0", "#4f8cdb", "#3373cc"], e: [0, 3, 8, 16, 40] },
    water: { near: "#22a7b6", mid: "#167fb2", far: "#1a5596", crest: "#7ddfe8", trough: "#0e4a80", glint: "#ffffff", shade: [0.5, 0.56, 0.72] },
    cloud: { lit: "#fbf8f1", mid: "#e1e5f3", shade: "#c3cbe9" },
    bounce: [0, 0, 0],
    sat: 1.08,
  },
  golden: {
    // sunset, not dusk: #ffd08a horizon, peach/orange through ~10 deg, warm rose at 20, muted warm mauve only near the top
    // (the golden grade adds ~+11/255 blue to shadows/mids, so these lean warm)
    sky: { c: ["#ffc47c", "#f7ae78", "#e8967c", "#c4848e", "#8a6f8a"], e: [0, 4, 10, 20, 40] },
    water: { near: "#1e3a6e", mid: "#355f96", far: "#d4a48e", crest: "#d9a088", trough: "#16294f", glint: "#ffe2b0", shade: [0.42, 0.46, 0.72] },
    cloud: { lit: "#ffd2a8", mid: "#f2a08f", shade: "#a98fc4" },
    bounce: [0.04, 0.02, 0.0],
    sat: 1.1,
  },
};

const G = BASE.golden, D = BASE.day;
/** Berserk moods: red eclipse, smoky battle, dusk campfire, cold night, cold prison, dawn road, smouldering ruins */
export const LIGHTS: Record<LightKey, LightPreset> = {
  ...BASE,
  eclipse: { ...G, az: 0, el: 22, lit: [1.35, 0.32, 0.28], shade: [0.1, 0.04, 0.08], lift: [0.04, 0.0, 0.03], charTint: [1.0, 0.5, 0.46], charGain: 0.78,
    sunCol: "#ff4a3a", sunI: 4, actorShadow: true },
  battle: { ...D, az: 70, el: 26, lit: [1.3, 1.08, 0.86], shade: [0.27, 0.25, 0.32], lift: [0.05, 0.04, 0.07], charTint: [1.0, 0.9, 0.8], charGain: 0.95,
    actorShadow: true, sunCol: "#ffd9b0" },
  dusk: { ...G, az: 25, el: 7, lit: [1.55, 0.6, 0.22], shade: [0.13, 0.09, 0.22], charTint: [1.0, 0.72, 0.5], charGain: 0.95 },
  // JonSnowSheet: moonlit snow (brighter than the city night so a black-clad figure still reads against the snow)
  night: { ...D, az: 120, el: 34, lit: [0.78, 0.9, 1.25], shade: [0.2, 0.25, 0.42], lift: [0.04, 0.05, 0.11], charTint: [0.78, 0.86, 1.0], charGain: 0.95,
    sunCol: "#c4d4ff", sunI: 1.6, actorShadow: true },
  prison: { ...D, az: 165, el: 55, lit: [0.85, 1.0, 1.35], shade: [0.08, 0.1, 0.18], lift: [0.025, 0.03, 0.07], charTint: [0.62, 0.74, 1.0], charGain: 0.6,
    sunCol: "#bcd2ff", sunI: 1.5, actorShadow: true, lambert: 0.5 },
  dawn: { ...G, az: 10, el: 9, lit: [1.6, 1.0, 0.68], shade: [0.22, 0.2, 0.36], lift: [0.05, 0.05, 0.12], charTint: [1.0, 0.86, 0.74], charGain: 0.98 },
  ruins: { ...G, az: 35, el: 12, lit: [1.1, 0.48, 0.32], shade: [0.09, 0.07, 0.11], lift: [0.03, 0.02, 0.04], charTint: [0.92, 0.6, 0.5], charGain: 0.78 },
  // Quarry moods: lamp-lit night (night), lights-out moonlight (dark), grey fog morning, warm lantern night, school day,
  // warm lamp-lit hallway, cool morning kitchen
  dark: { ...D, az: 135, el: 32, lit: [0.36, 0.46, 0.86], shade: [0.045, 0.055, 0.13], lift: [0.018, 0.024, 0.07], charTint: [0.56, 0.68, 1.0], charGain: 0.58,
    sunCol: "#8aa0e0", sunI: 1.0, actorShadow: true },
  morning: { ...D, az: 60, el: 16, lit: [1.02, 1.03, 1.08], shade: [0.34, 0.35, 0.41], lift: [0.08, 0.085, 0.1], charTint: [0.92, 0.94, 1.0], charGain: 0.92,
    sunCol: "#e8ecf0", sunI: 1.6, actorShadow: false },
  fest: { ...G, az: 40, el: 22, lit: [1.05, 0.66, 0.38], shade: [0.11, 0.08, 0.15], lift: [0.04, 0.028, 0.05], charTint: [1.0, 0.76, 0.54], charGain: 0.84 },
  school: { ...D, az: 100, el: 40, lit: [1.32, 1.3, 1.24], shade: [0.42, 0.42, 0.5], lift: [0.07, 0.07, 0.09], charTint: [1.0, 0.97, 0.94], charGain: 1.0, actorShadow: false },
  homeN: { ...G, az: 65, el: 38, lit: [1.12, 0.78, 0.48], shade: [0.13, 0.1, 0.13], lift: [0.04, 0.03, 0.04], charTint: [1.0, 0.8, 0.62], charGain: 0.86, actorShadow: false },
  kitchen: { ...D, az: 75, el: 24, lit: [1.12, 1.1, 1.08], shade: [0.3, 0.31, 0.37], lift: [0.06, 0.06, 0.08], charTint: [0.96, 0.95, 0.98], charGain: 0.95, actorShadow: false },
};
export const LOOK: Record<LightKey, WorldLook> = {
  ...LOOK0,
  eclipse: { ...LOOK0.golden, bounce: [0.05, 0, 0], sat: 1.05 },
  battle: { ...LOOK0.day, sat: 0.82 },
  dusk: { ...LOOK0.golden, sat: 1.1 },
  night: { ...LOOK0.day, sat: 0.8, bounce: [0, 0, 0] },
  prison: { ...LOOK0.day, sat: 0.7, bounce: [0, 0, 0] },
  dawn: { ...LOOK0.golden, sat: 1.0 },
  ruins: { ...LOOK0.golden, sat: 0.78, bounce: [0.03, 0.01, 0] },
  dark: { ...LOOK0.day, sat: 0.7, bounce: [0, 0, 0] },
  morning: { ...LOOK0.day, sat: 0.62, bounce: [0.02, 0.02, 0.03] },
  fest: { ...LOOK0.golden, sat: 1.0, bounce: [0.03, 0.015, 0] },
  school: { ...LOOK0.day, sat: 0.95 },
  homeN: { ...LOOK0.golden, sat: 0.9, bounce: [0.03, 0.02, 0] },
  kitchen: { ...LOOK0.day, sat: 0.8 },
};
