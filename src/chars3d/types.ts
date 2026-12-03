// chars3d: TRUE 3D chibi "bean-head" characters (procedural three.js, no external models). Types shared by every file.
// Units are metres. A character stands on y = 0 at its root, faces +z, its LEFT side is +x.

export type V3 = [number, number, number];

export type Expression =
  | "neutral" | "happy" | "grin" | "worried" | "scared" | "sad" | "angry" | "surprised" | "sleeping"
  | "creep" // cheek-to-cheek toothy grin (monster)
  | "smirk" | "shout";
export const EXPRESSIONS: Expression[] = ["neutral", "happy", "grin", "worried", "scared", "sad", "angry", "surprised", "sleeping", "creep", "smirk", "shout"];

export type HairStyle = "short" | "spiky" | "bob" | "long" | "ponytail" | "bald" | "stringy" | "curly" | "buzz";
export type TopKind = "tshirt" | "longsleeve" | "shirt" | "jacket" | "hoodie" | "suit" | "pajama" | "dress" | "nightgown" | "sweater";
export type BottomKind = "pants" | "shorts" | "none";
export type HatKind = "cap" | "hardhat" | "beanie" | "none";
export type BuildName = "toddler" | "kid" | "teen" | "adult" | "stout" | "tallThin";
export type HandShape = "relaxed" | "fist" | "open" | "point";
export type PropName = "hammer" | "flashlight" | "none";

export type Pattern =
  | { kind: "none" }
  | { kind: "plaid"; line: string; line2?: string; size?: number }
  | { kind: "stripes"; color: string; size?: number; dir?: "h" | "v" }
  | { kind: "dots"; color: string; size?: number }
  | { kind: "stars"; color: string; size?: number };

export type FaceSpec = {
  /** eye colour (small dark ovals) */ eyeColor?: string;
  /** eye size multiplier (1 = default) */ eyeSize?: number;
  /** eye half-gap in head units (1 hu = 1 % of head height), default 15 */ eyeGap?: number;
  /** eye line height as a fraction of the head height from the chin, default 0.44 */ eyeY?: number;
  /** brow colour (default near-black brown), thickness multiplier */ brow?: string; browW?: number;
  /** mouth width multiplier */ mouthW?: number;
  /** cheek blush colour or null */ blush?: string | null;
  lashes?: boolean; freckles?: boolean; moustache?: string; beard?: string;
  /** creep grin width multiplier (monster) */ grinW?: number;
  /** ink colour of face lines (default #1a0f12) */ ink?: string;
  /** blink short: red rims + veins around the eyes, 0..1 */ redEyes?: number;
  /** blink short: tear streaks under the eyes, 0..1 (length) */ tears?: number;
  /** blink short: the creep grin is red-lipped with a red mouth */ redGrin?: boolean;
  /** blink short: pale empty eyes (no highlight, light grey iris ring) */ emptyEyes?: boolean;
  /** blink short: strips of tape on the eyelids holding them open */ tape?: boolean;
};

export type CharSpec = {
  name?: string;
  skin: string;
  build?: BuildName;
  /** uniform size multiplier on top of the build (1 = build default) */
  height?: number;
  /** body tweaks: w = torso width, h = torso+leg length, limbs = limb thickness */
  body?: { w?: number; h?: number; limbs?: number; arms?: number };
  /** head tweaks: scale (all), width, depth, height multipliers; chin 0 round .. 1 narrow jaw; p shape exponent (lower = boxier) */
  head?: { scale?: number; w?: number; d?: number; h?: number; chin?: number; p?: number };
  hair: { style: HairStyle; color: string; color2?: string };
  top: { kind: TopKind; color: string; pattern?: Pattern; accent?: string; sleeve?: "short" | "long" | "none"; /** sleeve colour if different from the body (e.g. a varsity jacket) */ sleeveColor?: string };
  bottom?: { kind: BottomKind; color: string; pattern?: Pattern };
  /** shoe colour; "barefoot" = skin */
  shoes?: string;
  socks?: string;
  face?: FaceSpec;
  acc?: {
    glasses?: string | { color: string; round?: boolean };
    backpack?: string | { color: string; accent?: string };
    hat?: { kind: HatKind; color: string; accent?: string };
    cast?: "armL" | "armR" | "legL" | "legR";
    scarf?: string;
    /** prop held in the RIGHT hand by default (hammer pose shows it automatically) */
    prop?: PropName;
    propHand?: "L" | "R";
  };
  outline?: { scale?: number; rim?: boolean };
  /** rig guards (default on): joint limits and the self-collision guard (hands out of body / head / face) */
  rig?: { limits?: boolean; collide?: boolean; /** alive-idle layer (default on): false = off, a number scales it */ idle?: boolean | number; /** world collision (default on when the rig has colliders; colliders.ts) */ world?: boolean };
  /** cel bands (3 = shadow/mid/lit) */
  toonSteps?: number;
};

/** One limb: forward-kinematics swing (radians) or an IK target (body space, metres).
 *  swing = [fwd (+ = forward), twist, out (+ = away from the body)], bend = elbow/knee flex (+, the natural way). */
export type Limb =
  | { swing: V3; bend: number; foot?: number; hand?: HandShape }
  | { target: V3; pole?: V3; foot?: number; hand?: HandShape };

export type Pose = {
  /** extra offset/rotation of the whole body around its root (e.g. lying down); rot = [x, y, z] order YXZ */
  root: { pos: V3; rot: V3 };
  /** absolute hips height above the root (null = standing height for this build) */
  hipsY: number | null;
  /** hips rotation [pitch, yaw, roll] */
  hips: V3;
  /** spine rotation relative to the hips [lean fwd +, yaw (+ toward its left), roll] */
  spine: V3;
  /** head rotation relative to the spine [pitch (+ = look down), yaw (+ = toward its left), roll] */
  head: V3;
  armL: Limb; armR: Limb; legL: Limb; legR: Limb;
  /** 0..1 chest breath scale */
  breath: number;
  /** eye gaze offset [-1..1, -1..1] (x + = its left / screen right on a front view, y + = up) */
  gaze?: [number, number];
  /** hair / skirt sway, -1..1 */
  sway?: number;
  /** what the self-collision guard allows: face = hands on / in front of the face (cower, eating, shush), body = hands touching the torso */
  contact?: { face?: boolean; body?: boolean };
  /** alive-idle amplitude for this (custom) pose: 0 = a deliberate freeze, 1 = default (see idle.ts) */
  idle?: number;
};

export type PoseName = "stand" | "idle" | "walk" | "run" | "sit" | "lie" | "kneel" | "point" | "wave" | "hammer" | "crawl" | "cower" | "reach" | "creepWalk" | "hug" | "carry";
export const POSES: PoseName[] = ["stand", "idle", "walk", "run", "sit", "lie", "kneel", "point", "wave", "hammer", "crawl", "cower", "reach", "creepWalk", "hug", "carry"];

/** resolved body dimensions (metres) */
export type Dims = {
  hh: number; hw: number; hd: number; // head height / width / depth
  torsoH: number; torsoW: number; torsoD: number;
  thigh: number; shin: number; upper: number; fore: number;
  limbR: number; handR: number; footR: number; footL: number; ankleH: number;
  hipX: number; shoulderX: number; shoulderY: number;
  standHips: number; total: number; scale: number;
};
