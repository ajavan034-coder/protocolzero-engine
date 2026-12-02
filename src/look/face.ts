// Face acting helper: expression BEATS that snap (held poses, 2D timing), mapped onto the cast's own Expr presets.
// The toon.ts FACE table (dragon and later shorts) already drives brow angle [inner, outer], eye shape and mouth per
// Expr; these names are the reference-style acting vocabulary on top of it.
//   const ex = beatAt(t, [[0, "suspicious"], [1.4, "delight"], [3.0, "smug"]]);   -> an Expr key for faceFront
//   onTwos(t)  -> time quantised to 12 fps (limited animation for character poses; camera stays smooth)

/** acting vocabulary -> existing Expr keys (toon.ts FACE): brows in = suspicion, closed arcs = delight, lids = smug */
export const ACT = {
  suspicious: "stern",      // brows angled in, lidded eyes, flat frown
  scowl: "fierce",          // hard brows, slit eyes, teeth
  delight: "relief_open",   // eyes closed into arcs + open grin
  happy: "smile_closed",    // arcs + small smile
  smug: "calm",             // half-lidded, small smile, brows relaxed
  surprise: "whistle",      // small open 'o', brows up
  shock: "shock",           // big eyes, big O
  worried: "nervous",       // small eyes, brows up-in, wavy mouth
  sad: "sad",
  neutral: "neutral",
} as const;
export type Act = keyof typeof ACT;

/** pick the active beat at time t (seconds). Beats are [startTime, act-or-expr]. Snaps (no blending): that is the style. */
export function beatAt<E extends string>(t: number, beats: [number, Act | E][]): E {
  let cur = beats[0]?.[1] ?? "neutral";
  for (const [s, e] of beats) if (t >= s) cur = e;
  return ((ACT as Record<string, string>)[cur] ?? cur) as E;
}

/** limited-animation clock: character poses update on twos (12 fps) while the camera moves every frame */
export const onTwos = (t: number, fps = 12) => Math.floor(t * fps) / fps;

/** head tilt / lean do the acting: a small held tilt per beat (degrees), deterministic per beat index */
export function beatTilt(t: number, beats: [number, unknown][], amp = 6) {
  let i = 0; for (let k = 0; k < beats.length; k++) if (t >= beats[k][0]) i = k;
  const h = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return amp * ((h - Math.floor(h)) * 2 - 1);
}
