// Char3DRig: one procedural chibi character (head, face shell, hair, hat, torso, skirt, 4 stick-limb tubes, hands,
// feet, props, accessories) + its outline hulls. apply(state) poses it from a pure state (time, pose, expression,
// look-at): call it every frame from the render body; nothing depends on wall-clock time.
import * as THREE from "three";
import type { CharSpec, Dims, Expression, HandShape, Limb, Pose, PoseName, PropName, V3 } from "./types";
import { resolveDims } from "./dims";
import { headGeo, shellGeo, latheGeo, torsoProfile, LimbTube, headR, type HeadShape } from "./geo";
import { toonMat, limbMat, hullMats, addHull, type HullMats, type HullTag } from "./mat";
import { FACE_A, FACE_Y, faceTexture, blinkAt } from "./face";
import { torsoTex, skirtTex, armBands, legBands, limbPatternTex, isDress } from "./outfit";
import { buildHair, buildHat, buildGlasses, buildTorsoAcc, buildProp } from "./hair";
import { poseAt, type PoseOpts } from "./poses";
import { solvePose, mixSolved, applyLimits, collide, measure, ik2, limbQ, frames, volumes, armPole, LIMBS, boneLen, LIM, v3, eul, type Solved, type GuardHit, type LimbKey } from "./solve";
import { STK } from "../look/outline";
import { applyIdle, idleGlobal, IDLE_POSE, motionOf, staticBoost } from "./idle";
import { WorldColliders, worldCollideGlobal, resolveParts, partHits, freeSpot, warnOnce, isOverhead, type BodyPart, type CollideCtx, type Hit } from "./colliders";

/** world collision per character (see colliders.ts): false = off, or which layers + tags to ignore */
export type WorldCollideOpts = {
  /** push the root out of walls / props (horizontal, stays on the ground). Default true */ root?: boolean;
  /** pull hands / arms back out of walls with the arm IK (contact allowed). Default true */ limbs?: boolean;
  /** collider tags this character passes through this frame (e.g. ["breakwall"]) */ ignore?: string[];
  /** also push the root away from overhead pieces (lintels, awnings, beams) its head touches. Default false */ overhead?: boolean;
};
/** a walk path sampled in t: the rig marches it from t0 to t (fixed dt grid) and slides it along walls. Pure in t. */
export type WalkPath = { at: (t: number) => THREE.Vector3 | V3; t0: number; dt?: number };

export type CharState = {
  /** seconds (frame / fps). Drives procedural motion + auto blink. */
  t: number;
  pose?: PoseName | Pose; poseOpts?: PoseOpts;
  /** cross-fade to a second pose: w 0 = pose, 1 = blend.pose */
  blend?: { pose: PoseName | Pose; w: number; opts?: PoseOpts };
  expr?: Expression;
  /** "auto" (default) = deterministic blinks from t; a number 0..1 forces it */
  blink?: number | "auto";
  /** world-space point the head (and a little of the spine) turns toward; eyes take the rest */
  lookAt?: THREE.Vector3 | V3 | null;
  /** extra head rotation [pitch, yaw, roll] added after the pose */
  headTurn?: V3;
  gaze?: [number, number];
  /** placement (world / parent space): position, facing yaw (0 = facing +z), uniform scale */
  position?: THREE.Vector3 | V3; yaw?: number; scale?: number;
  /** override which prop is in hand (null = none); default: spec.acc.prop, or a hammer during "hammer" */
  prop?: PropName | null;
  visible?: boolean;
  // ---- hands, holding, motion (all optional; a state without them poses exactly as before) ----
  /** IK a hand (its palm centre) onto a point: a prop, a door handle, another character's shoulder */
  handTargets?: { L?: HandTarget; R?: HandTarget };
  /** put an object in a hand (or both): it is placed in the palm every frame, so it never floats or clips */
  hold?: HoldSpec | HoldSpec[] | null;
  /** timeline of named poses; each key blends in from the previous one over `blend` seconds (eased) */
  track?: PoseKey[];
  /** cross-fade easing for `blend` (default linear, as before) */
  blendEase?: Ease;
  /** 0..1 arm follow-through: the arms lag ~0.09 s behind body / pose changes (default 0; 0.5 inside a track) */
  secondary?: number;
  /** guards (default on, see CharSpec.rig): joint limits + self-collision. false = the raw pose */
  limits?: boolean; collide?: boolean;
  /** alive-idle layer (default on, see idle.ts): 0..1+ amplitude per frame (0 = deliberate freeze), false = off.
   *  Default 1, except 0 when `blink` is forced to 0 (eyes held open = a held / frozen moment) */
  idle?: number | boolean;
  /** 0..1 the character is talking: small speech-rhythm nods (idle layer) */
  talk?: number;
  /** world collision (default on when the rig has colliders, see colliders.ts): false = off for this frame */
  world?: boolean | WorldCollideOpts;
  /** walk path in t: position = this path marched from path.t0 to t and slid along walls (overrides `position`) */
  path?: WalkPath;
};

export type Ease = "linear" | "in" | "out" | "inOut" | "settle";
/** easing 0..1 -> 0..1 ("settle" overshoots ~4 % and comes back) */
export function ease(e: Ease | undefined, u: number) {
  const x = Math.min(1, Math.max(0, u));
  switch (e ?? "inOut") {
    case "linear": return x;
    case "in": return x * x * x;
    case "out": return 1 - Math.pow(1 - x, 3);
    case "settle": { const c = 0.9, y = x - 1; return 1 + (c + 1) * y * y * y + c * y * y; }
    default: return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  }
}
/** one key of a pose track: from `at` seconds the body is in `pose`, blended in over `blend` s (default 0.35) */
export type PoseKey = { at: number; pose: PoseName | Pose; opts?: PoseOpts; blend?: number; ease?: Ease };
/** the pose (and cross-fade) a track gives at time t: pure in t */
export function trackAt(track: PoseKey[], t: number): { pose: PoseName | Pose; opts?: PoseOpts; blend?: { pose: PoseName | Pose; w: number; opts?: PoseOpts }; inBlend: boolean } {
  const ks = [...track].sort((a, b) => a.at - b.at);
  let i = -1; for (let j = 0; j < ks.length; j++) if (ks[j].at <= t) i = j;
  if (i < 0) return { pose: ks[0]?.pose ?? "idle", opts: ks[0]?.opts, inBlend: false };
  const k = ks[i], dur = k.blend ?? 0.35;
  if (i === 0 || dur <= 0 || t - k.at >= dur) return { pose: k.pose, opts: k.opts, inBlend: false };
  const prev = ks[i - 1];
  return { pose: prev.pose, opts: prev.opts, blend: { pose: k.pose, opts: k.opts, w: ease(k.ease, (t - k.at) / dur) }, inBlend: true };
}
export type HandTarget = {
  /** the point the palm centre goes to */
  at: THREE.Vector3 | V3;
  /** "world" (default) or "body" (the character's body space, like PoseOpts.at) */
  space?: "world" | "body";
  /** where the elbow points, body space (default out / down / back) */
  pole?: V3;
  /** 0..1 blend from the pose's own hand position to the target (default 1) */
  w?: number;
  hand?: HandShape;
  /** the hand may touch its own body / face here (skips the self-collision guard for this arm) */
  touch?: boolean;
  /** the hand touches a WORLD surface on purpose (knock on a door, palm on a wall): it may rest on / press into it by
   *  up to 40 % of its radius instead of being held just off it. Never deeper. */
  contact?: boolean;
};
export type HoldSpec = {
  /** a built-in prop name, or any Object3D already in the scene (it is moved, never re-parented). May be left out for
   *  a two-handed hold whose object is made after apply(): give `size`, then call rig.placeHeld(obj) */
  obj?: PropName | THREE.Object3D;
  /** which hand, or "both" (two-handed: hugging a teddy, carrying a box). Default "R" */
  hand?: "L" | "R" | "both";
  /** two-handed: "chest" (hug it to the chest, default), "front" (carried out in front), or a body-space centre */
  at?: "chest" | "front" | V3;
  /** the point of the object that sits in the palm (one hand) / at the hold centre (both): its bounding-box
   *  "center" (default), "top" (hanging from the hand: a bag, a teddy by the ear), "bottom" (resting on the palm), or a local point */
  grip?: "center" | "top" | "bottom" | V3;
  /** extra rotation of the object [x, y, z] (YXZ), applied in the frame chosen by `align` */
  rot?: V3;
  /** "upright" (default for objects: stays level, turns with the body), "hand" (follows the hand: tools, flashlight) */
  align?: "upright" | "hand" | "body";
  /** object size override (metres, world): [width, height, depth]; default = its bounding box */
  size?: V3;
  /** 0..1 how much the hands go to the object (two-handed), default 1 */
  w?: number;
};

const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return ((h >>> 0) % 10000) / 10000; };

export class Char3DRig {
  readonly group = new THREE.Group();
  readonly body = new THREE.Group();
  readonly hips = new THREE.Group();
  readonly spine = new THREE.Group();
  readonly neck = new THREE.Group();
  readonly head = new THREE.Group();
  readonly dims: Dims;
  readonly shape: HeadShape;
  readonly seed: number;
  private torso: THREE.Mesh;
  private skirt: THREE.Mesh | null = null;
  private faceMat: THREE.MeshToonMaterial;
  private tubes = {} as Record<LimbKey, LimbTube>;
  private hands = {} as Record<"L" | "R", { g: THREE.Group; ball: THREE.Mesh; finger: THREE.Mesh; thumb: THREE.Mesh; prop: THREE.Group; socket: THREE.Object3D }>;
  /** the last frame's solved body + what the guards corrected (QA) */
  private last: Solved | null = null;
  lastHits: GuardHit[] = [];
  private lastFree: Partial<Record<LimbKey, "all" | "face">> = {};
  private feet = {} as Record<"L" | "R", THREE.Group>;
  private joints = {} as Record<LimbKey, THREE.Mesh>;
  private props = new Map<string, THREE.Group | null>();
  private hull: HullMats;
  private rims: THREE.Mesh[] = [];
  private rimWanted: boolean;
  private steps: number;
  private eyeY: number; private gap: number;
  /** world colliders this rig collides with (set by Char3DPool.collideWith / Char3D colliders prop) */
  world: WorldColliders | null = null;
  /** head volume (hair, hat, glasses included) in head space, measured once */
  private headBox = new THREE.Box3();
  /** what the world-collision layer did on the last apply(): root push (world m), path slide, limb fixes */
  lastWorld: { push: THREE.Vector3; slid: number; limbs: { limb: LimbKey; depth: number }[]; snapped: boolean } = { push: new THREE.Vector3(), slid: 0, limbs: [], snapped: false };
  private standProfile: BodyPart[] | null = null;
  /** the world-collision settings of the last apply (QA): the options, "off" (state/spec opt-out), "global" (switched off), null (no colliders) */
  lastWorldOpts: WorldCollideOpts | "off" | "global" | null = null;
  /** what the stage asked for on the last apply, whatever the global switch says (QA measures with its ignore list) */
  lastWorldReq: WorldCollideOpts | "off" = {};

  constructor(readonly spec: CharSpec) {
    const d = (this.dims = resolveDims(spec)), steps = (this.steps = spec.toonSteps ?? 3);
    this.seed = hash(spec.name ?? JSON.stringify(spec));
    const hs: HeadShape = (this.shape = { w: d.hw, h: d.hh, d: d.hd, chin: spec.head?.chin ?? 0.35, p: spec.head?.p ?? 0.82 });
    this.hull = hullMats(spec.outline?.scale ?? 1, Math.max(0.3, d.hd * 0.9 + d.torsoD * 0.5));
    this.rimWanted = spec.outline?.rim !== false;
    this.eyeY = spec.face?.eyeY ?? 0.44; this.gap = spec.face?.eyeGap ?? 15;
    const skin = toonMat(spec.skin, { steps });
    const out: THREE.Mesh[] = [];
    const reg = (m: THREE.Mesh, hull = true) => { m.castShadow = true; m.receiveShadow = true; if (hull) out.push(m); return m; };

    this.group.add(this.body); this.body.add(this.hips); this.hips.add(this.spine); this.spine.add(this.neck); this.neck.add(this.head);
    this.group.name = spec.name ?? "char3d";
    // torso + skirt
    this.torso = reg(new THREE.Mesh(latheGeo(torsoProfile(d.torsoH, spec.build === "tallThin" ? 2.6 : 3, spec.build === "stout" ? 0.16 : 0.1), d.torsoW * 0.5, d.torsoD * 0.5), toonMat("#ffffff", { map: torsoTex(spec), steps })));
    this.spine.add(this.torso); this.spine.position.y = -d.torsoH * 0.04;
    if (isDress(spec.top.kind)) {
      const len = spec.top.kind === "nightgown" ? (d.thigh + d.shin) * 0.9 : d.thigh * 1.15, wr = (d.torsoW * 0.5) * 1.02, hem = wr * (spec.top.kind === "nightgown" ? 1.75 : 1.5);
      const prof: [number, number][] = []; for (let i = 0; i <= 8; i++) { const u = 1 - i / 8; prof.push([wr + (hem - wr) * Math.pow(u, 1.3), -len * u]); }
      const g = latheGeo(prof, 1, d.torsoD / d.torsoW, 28);
      this.skirt = reg(new THREE.Mesh(g, toonMat("#ffffff", { map: skirtTex(spec), side: THREE.DoubleSide, steps })));
      this.skirt.position.y = d.torsoH * 0.2; this.hips.add(this.skirt);
    }
    for (const p of buildTorsoAcc(spec, d, steps)) { this.torso.add(reg(p.mesh, p.hull)); }
    // head + face + hair + hat + glasses
    this.neck.position.y = d.torsoH * 0.9;
    const headMesh = reg(new THREE.Mesh(headGeo(hs), skin)); headMesh.position.y = -d.hh * 0.04; this.head.add(headMesh);
    this.faceMat = toonMat("#ffffff", { transparent: true, steps });
    this.faceMat.polygonOffset = true; this.faceMat.polygonOffsetFactor = -2; this.faceMat.polygonOffsetUnits = -2;
    const faceMesh = new THREE.Mesh(shellGeo(hs, { aMin: -FACE_A, aMax: FACE_A, yTop: () => FACE_Y[1], yBot: () => FACE_Y[0], inflate: () => 1.006, segA: 36, segY: 24 }), this.faceMat);
    faceMesh.receiveShadow = true; faceMesh.renderOrder = 2; headMesh.add(faceMesh);
    const hatOn = !!spec.acc?.hat && spec.acc.hat.kind !== "none";
    for (const p of [...buildHair(spec, hs, steps, hatOn), ...buildHat(spec, hs, steps), ...buildGlasses(spec, hs, this.eyeY, this.gap, steps)]) headMesh.add(reg(p.mesh, p.hull));
    { // head volume for world collision: every head mesh (skin, hair, hat, glasses) in head space
      this.head.updateWorldMatrix(true, true); const inv = this.head.matrixWorld.clone().invert(), tb = new THREE.Box3();
      this.head.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh || !m.geometry || m === faceMesh) return; if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); tb.copy(m.geometry.boundingBox!).applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld)); this.headBox.union(tb); });
      if (this.headBox.isEmpty()) this.headBox.set(new THREE.Vector3(-d.hw / 2, 0, -d.hd / 2), new THREE.Vector3(d.hw / 2, d.hh, d.hd / 2));
    }
    // limbs
    for (const k of LIMBS) {
      const side = k.endsWith("L") ? "L" : "R", arm = k.startsWith("arm");
      const { bands, patBase } = arm ? armBands(spec, side, d.limbR) : legBands(spec, side, d.limbR * 1.08);
      const pat = patBase ? limbPatternTex(patBase, arm ? spec.top.pattern : spec.bottom?.pattern) : null;
      const tube = (this.tubes[k] = new LimbTube(bands, 12, 1 / (0.06 * d.scale)));
      const m = reg(new THREE.Mesh(tube.geo, limbMat(pat, steps))); m.frustumCulled = false; this.body.add(m);
      // joint ball caps the tube's open top end (shoulder / hip) in the sleeve / pants colour
      const b0 = bands[0], jc = patBase ? new THREE.Color(patBase) : b0.color.clone();
      const ball = reg(new THREE.Mesh(new THREE.SphereGeometry(b0.r * (arm ? 1.08 : 1.12), 12, 8), toonMat(jc, { steps })));
      this.body.add(ball); this.joints[k] = ball;
    }
    // hands + feet
    const shoe = spec.shoes === "barefoot" || !spec.shoes ? (spec.shoes === "barefoot" ? spec.skin : "#4a3428") : spec.shoes;
    for (const sd of ["L", "R"] as const) {
      const g = new THREE.Group(), ball = reg(new THREE.Mesh(new THREE.SphereGeometry(d.handR, 14, 10), skin));
      const finger = reg(new THREE.Mesh(new THREE.CapsuleGeometry(d.handR * 0.3, d.handR * 0.9, 3, 8), skin)); finger.rotation.x = Math.PI / 2; finger.position.set(0, -d.handR * 0.2, d.handR * 1.0);
      const thumb = reg(new THREE.Mesh(new THREE.SphereGeometry(d.handR * 0.42, 8, 6), skin)); thumb.position.set((sd === "L" ? -1 : 1) * d.handR * 0.75, d.handR * 0.1, d.handR * 0.35);
      const prop = new THREE.Group(); prop.position.set(0, -d.handR * 0.3, 0);
      // socket = the palm/grip point: origin inside the fist, -y along the forearm (toward the fingers), +z = the grip axis
      const socket = new THREE.Object3D(); socket.name = "handSocket" + sd; socket.position.set(0, -d.handR * 0.3, 0);
      g.add(ball, finger, thumb, prop, socket); this.body.add(g);
      this.hands[sd] = { g, ball, finger, thumb, prop, socket };
      const fg = new THREE.Group(), foot = reg(new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), toonMat(shoe, { steps })));
      foot.scale.set(d.footR * 1.05, d.footR * 0.8, d.footL); foot.position.set(0, -d.footR * 0.2, d.footL * 0.38);
      fg.add(foot); this.body.add(fg); this.feet[sd] = fg;
    }
    for (const m of out) addHull(m, this.hull, true);
    this.group.traverse((o) => { if ((o as unknown as HullTag)._c3hull === "rim") this.rims.push(o as THREE.Mesh); });
    this.apply({ t: 0, pose: "stand" });
  }

  /** put every mesh on one render layer (e.g. NOINK in the moon-style worlds so the screen-space ink pass skips it) */
  setLayer(n: number) { this.group.traverse((o) => o.layers.set(n)); return this; }
  setShadows(cast: boolean, receive = true) { this.group.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && !(o as unknown as HullTag)._c3hull) { m.castShadow = cast; m.receiveShadow = receive; } }); return this; }
  /** world point -> this character's BODY space (for PoseOpts.at) */
  toBody(p: THREE.Vector3 | V3): V3 { this.group.updateWorldMatrix(true, false); this.body.updateMatrix(); const w = v3(p); const m = new THREE.Matrix4().multiplyMatrices(this.group.matrixWorld, this.body.matrix).invert(); w.applyMatrix4(m); return [w.x, w.y, w.z]; }
  /** world point -> placement space (the group, before the pose's root offset) */
  private toPlace(p: THREE.Vector3 | V3) { this.group.updateWorldMatrix(true, false); return v3(p).applyMatrix4(this.group.matrixWorld.clone().invert()); }
  /** world position of the head centre (for DOF focus / look-at by others) */
  headWorld(out = new THREE.Vector3()) { this.head.updateWorldMatrix(true, false); return out.set(0, this.dims.hh * 0.45, 0).applyMatrix4(this.head.matrixWorld); }
  dispose() { this.group.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && !(o as unknown as HullTag)._c3hull) { m.geometry.dispose(); } }); }

  private resolve(p: PoseName | Pose, t: number, o?: PoseOpts): Pose {
    return typeof p === "string" ? poseAt(p, t, this.dims, { seed: this.seed * 10, ...(o ?? {}) }) : p;
  }

  /** the palm socket of a hand (child of the hand; parent small props to it, or read its world matrix) */
  handSocket(sd: "L" | "R"): THREE.Object3D { return this.hands[sd].socket; }
  /** world position of a palm (after apply) */
  handWorld(sd: "L" | "R", out = new THREE.Vector3()) { return this.hands[sd].socket.getWorldPosition(out); }
  /** QA of the last apply(): what the guards corrected (`fixed`) and what is still wrong after them (`left`) */
  check(): { fixed: GuardHit[]; left: GuardHit[] } { return { fixed: this.lastHits, left: this.last ? measure(this.last, this.dims, this.lastFree) : [] }; }

  private bothPlan: { c: THREE.Vector3; q: THREE.Quaternion } | null = null;
  /** place an object in a hand (or between both hands, after a two-handed `hold`) for the last apply(). Use it for
   *  props created after the character was posed. Moves obj inside its current parent; never re-parents it. */
  placeHeld(obj: THREE.Object3D, h: Omit<HoldSpec, "obj"> = {}) {
    this.group.updateWorldMatrix(true, true);
    const hand = h.hand ?? "R", box = localBox(obj, h.size);
    if (hand === "both") {
      if (!this.bothPlan) return obj;
      const bodyQ = this.body.getWorldQuaternion(new THREE.Quaternion());
      placeObj(obj, this.bothPlan.c.clone().applyMatrix4(this.body.matrixWorld), bodyQ.multiply(this.bothPlan.q), gripPoint(box, h.grip ?? "center"));
      return obj;
    }
    const sock = this.hands[hand].socket, pw = sock.getWorldPosition(new THREE.Vector3()), align = h.align ?? "upright";
    let qw: THREE.Quaternion;
    if (align === "hand") qw = sock.getWorldQuaternion(new THREE.Quaternion());
    else { const sq = this.spine.getWorldQuaternion(new THREE.Quaternion()); qw = align === "body" ? sq : new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), new THREE.Euler().setFromQuaternion(sq, "YXZ").y); }
    if (h.rot) qw.multiply(eul(h.rot));
    placeObj(obj, pw, qw, gripPoint(box, h.grip ?? "center"));
    return obj;
  }

  private limitsOn(st: CharState) { return st.limits ?? this.spec.rig?.limits ?? true; }
  private collideOn(st: CharState) { return st.collide ?? this.spec.rig?.collide ?? true; }

  /** pose + look-at + blend -> solved body at time t (no hand targets, no guards beyond FK clamps) */
  private solveAt(st: CharState, t: number, limits: boolean): { S: Solved; gaze: [number, number]; poseName: PoseName | Pose } {
    const d = this.dims;
    let poseName: PoseName | Pose = st.pose ?? "idle", opts = st.poseOpts, blend = st.blend, bw = blend?.w ?? 0;
    if (st.track && st.track.length) { const tr = trackAt(st.track, t); poseName = tr.pose; opts = tr.opts ?? opts; if (tr.blend) { blend = tr.blend; bw = tr.blend.w; } else if (!st.blend) blend = undefined; }
    else if (blend && st.blendEase) bw = ease(st.blendEase, blend.w);
    let pose = this.resolve(poseName, t, opts);
    let gaze: [number, number] = st.gaze ?? pose.gaze ?? [0, 0];
    if (st.lookAt || st.headTurn) {
      pose = { ...pose, head: [...pose.head] as V3, spine: [...pose.spine] as V3 };
      if (st.lookAt) {
        const tb = this.toPlace(st.lookAt);
        const s0 = solvePose(pose, d, false), base = new THREE.Vector3(0, s0.hipsY + d.torsoH * 0.9 + d.hh * 0.45, 0);
        const tv = tb.sub(s0.rootPos).applyQuaternion(s0.rootQ.clone().invert()).sub(base);
        const yaw = Math.atan2(tv.x, tv.z) - pose.hips[1] - pose.spine[1];
        const pitch = -Math.atan2(tv.y, Math.hypot(tv.x, tv.z)) - pose.spine[0];
        const yw = THREE.MathUtils.clamp(yaw, -1.6, 1.6), hy = THREE.MathUtils.clamp(yw * 0.78, -1.05, 1.05), sy = THREE.MathUtils.clamp(yw - hy, -0.35, 0.35);
        const hp = THREE.MathUtils.clamp(pitch * 0.85, -0.55, 0.6);
        pose.head[1] += hy; pose.spine[1] += sy; pose.head[0] += hp;
        if (!st.gaze) gaze = [THREE.MathUtils.clamp((yaw - hy - sy) * 1.5, -1, 1), THREE.MathUtils.clamp(-(pitch - hp) * 1.5, -1, 1)];
      }
      if (st.headTurn) { pose.head[0] += st.headTurn[0]; pose.head[1] += st.headTurn[1]; pose.head[2] += st.headTurn[2]; }
    }
    const SA = solvePose(pose, d, limits);
    let S = SA, B: Solved | null = null;
    if (blend && bw > 0) {
      B = solvePose(this.resolve(blend.pose, t, blend.opts), d, limits); const w = Math.min(1.1, bw);
      // the old rig lerped joints without re-seating them; keep that exact path when the guards are off
      S = limits ? mixSolved(S, B, w, d) : mixRaw(S, B, Math.min(1, w));
    }
    // alive idle (breathing, weight shift, head sway / saccades, micro-gestures): on the solved body, before hand targets / guards
    const k = this.idleK(st);
    if (k > 0) {
      const a = this.idleOf(poseName, SA), b = blend && B ? this.idleOf(blend.pose, B) : a, w = Math.min(1, Math.max(0, bw));
      const mix = (x: number, y: number) => x + (y - x) * w;
      const amp = mix(a.amp, b.amp) * k * this.staticK(st, t, poseName, opts);
      const asleep = st.blink === 1 || st.expr === "sleeping";
      const g = applyIdle(S, d, { t, seed: this.seed, amp, stand: mix(a.stand, b.stand), breath: mix(a.breath, b.breath), look: !!st.lookAt, talk: st.talk ?? 0, asleep, eyes: !st.lookAt && !st.gaze });
      if (g[0] || g[1]) gaze = [THREE.MathUtils.clamp(gaze[0] + g[0], -1, 1), THREE.MathUtils.clamp(gaze[1] + g[1], -1, 1)];
    }
    return { S, gaze, poseName };
  }

  /** idle multiplier from the state, the spec and the input props (0 = off) */
  private idleK(st: CharState) {
    const sv = this.spec.rig?.idle, k0 = sv === false ? 0 : typeof sv === "number" ? sv : 1;
    const s = st.idle === undefined ? (st.blink === 0 ? 0 : 1) : st.idle === false ? 0 : st.idle === true ? 1 : st.idle;
    return Math.max(0, k0 * s * idleGlobal());
  }
  /** idle settings of a pose (named: IDLE_POSE table; custom: Pose.idle, locomotion / standing read from the solved body) */
  private idleOf(p: PoseName | Pose, S: Solved) {
    if (typeof p === "string") return IDLE_POSE[p] ?? { amp: 1, stand: 0, breath: 0.5 };
    const d = this.dims, loco = !!(S.limbs.legL.ik || S.limbs.legR.ik);
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(S.rootQ).y, sst = (a: number, b: number, x: number) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
    const standing = sst(0.8, 0.93, S.hipsY / d.standHips) * sst(0.9, 0.98, up);
    return { amp: (p.idle ?? 1) * (loco ? 0.4 : 1), stand: loco ? 0 : standing, breath: 0.5 };
  }
  /** static segments (named poses / tracks only): the pose barely moves over t +- 0.5 s -> the idle rises up to 1.3x */
  private staticK(st: CharState, t: number, p: PoseName | Pose, o?: PoseOpts) {
    if (typeof p !== "string" && !(st.track && st.track.length)) return 1;
    const at = (tt: number) => { if (st.track && st.track.length) { const tr = trackAt(st.track, tt); return solvePose(this.resolve(tr.pose, tt, tr.opts), this.dims, false); } return solvePose(this.resolve(p, tt, o), this.dims, false); };
    return staticBoost(motionOf(at(t - 0.5), at(t + 0.5), this.dims));
  }

  /** placement-space point -> body space of a solved body */
  private placeToBody(p: THREE.Vector3, S: Solved) { return p.clone().sub(S.rootPos).applyQuaternion(S.rootQ.clone().invert()); }

  /** IK one arm so its palm centre lands on T (body space) */
  private reachArm(S: Solved, k: "armL" | "armR", T: THREE.Vector3, pole?: THREE.Vector3, limits = true) {
    const d = this.dims, l = S.limbs[k], s = k === "armL" ? 1 : -1, { spineW } = frames(S, d), [L1, L2] = boneLen(d, k);
    const P = pole ?? new THREE.Vector3(s * 0.8, -0.6, -0.5);
    const mb = limits ? LIM.armBend : Math.PI - 1e-3;
    let r = ik2(l.S, T, L1, L2, P, spineW, mb, armPole(s));
    const fd = r.W.clone().sub(r.E).normalize();
    r = ik2(l.S, T.clone().addScaledVector(fd, -d.handR * 0.55), L1, L2, P, spineW, mb, armPole(s));
    l.E = r.E; l.W = r.W; l.q = r.q;
    return r.short;
  }

  /** pose the character for this frame. Pure in `st` (safe to call several times per frame). */
  apply(st: CharState) {
    const d = this.dims;
    if (st.position) this.group.position.copy(v3(st.position));
    if (st.yaw !== undefined) this.group.rotation.set(0, st.yaw, 0);
    if (st.scale !== undefined) this.group.scale.setScalar(st.scale);
    this.group.visible = st.visible !== false;
    const limits = this.limitsOn(st), coll = this.collideOn(st);
    const wo = this.worldOpts(st);
    this.lastWorldOpts = wo ?? (!this.world ? null : !worldCollideGlobal() ? "global" : "off");
    this.lastWorldReq = st.world === false || this.spec.rig?.world === false ? "off" : typeof st.world === "object" ? st.world : {};
    this.lastWorld = { push: new THREE.Vector3(), slid: 0, limbs: [], snapped: false };
    if (wo && wo.root !== false && st.path) { const p = this.marchPath(st.path, st.t, wo); this.lastWorld.slid = p.slid; this.setWorldPos(p.pos); }
    else if (st.path) this.group.position.copy(v3(st.path.at(st.t)));
    const { S, gaze, poseName } = this.solveAt(st, st.t, limits);
    if (wo && wo.root !== false) this.resolveRoot(S, wo, !st.path);
    const hits: GuardHit[] = [];
    // secondary motion: the arms follow ~0.09 s behind (shoulder-relative, in the spine frame), re-seated on their bones
    const sec = st.secondary ?? (st.track && st.track.length ? 0.5 : 0);
    if (sec > 0) {
      const lag = this.solveAt(st, st.t - 0.09, limits).S, fN = frames(S, d), fL = frames(lag, d), iN = fN.spineW.clone().invert(), iL = fL.spineW.clone().invert();
      for (const k of ["armL", "armR"] as const) {
        const l = S.limbs[k], m = lag.limbs[k];
        const a = l.W.clone().sub(l.S).applyQuaternion(iN), b = m.W.clone().sub(m.S).applyQuaternion(iL);
        const Wt = l.S.clone().add(a.lerp(b, Math.min(1, sec) * 0.6).applyQuaternion(fN.spineW));
        const pole = l.E.clone().sub(l.S.clone().add(l.W).multiplyScalar(0.5));
        const [L1, L2] = boneLen(d, k), r = ik2(l.S, Wt, L1, L2, pole.lengthSq() > 1e-10 ? pole : armPole(k === "armL" ? 1 : -1), fN.spineW, limits ? LIM.armBend : Math.PI - 1e-3);
        l.E = r.E; l.W = r.W; l.q = limbQ(l.S, r.E, r.W, fN.spineW, l.q);
      }
    }
    // hand targets: explicit ones, then the two-handed hold
    const holds = st.hold ? (Array.isArray(st.hold) ? st.hold : [st.hold]) : [];
    const free: Partial<Record<LimbKey, "all" | "face">> = {};
    const shapes: Partial<Record<"L" | "R", HandShape>> = {};
    const both = holds.find((h) => h.hand === "both" && typeof h.obj !== "string");
    this.bothPlan = null;
    if (both) {
      const obj = both.obj as THREE.Object3D | undefined, f = frames(S, d), sc = this.group.getWorldScale(new THREE.Vector3()).x || 1;
      const box = obj ? localBox(obj, both.size) : sizedBox(both.size ?? [d.torsoW * 0.9 * sc, d.torsoH * 0.8 * sc, d.torsoD * 0.9 * sc]);
      const hx = box.size.x / 2 / sc, hy = box.size.y / 2 / sc, hz = box.size.z / 2 / sc;
      const at = both.at ?? "chest", hug = at === "chest";
      let c: THREE.Vector3;
      if (Array.isArray(at)) c = v3(at);
      else {
        const y = d.torsoH * (hug ? 0.5 : 0.36), z = d.torsoD * 0.5 + hz * (hug ? 0.92 : 1) + (hug ? 0 : d.upper * 0.45);
        c = f.spinePos.clone().add(new THREE.Vector3(0, y, z).applyQuaternion(f.spineW));
        // keep its top clear of the (big, forward) head: slide it forward / down until it is outside the head volume
        const { head } = volumes(S, d);
        for (let i = 0; i < 12; i++) {
          const top = c.clone().add(new THREE.Vector3(0, hy, -hz * 0.7).applyQuaternion(f.spineW));
          const l = top.sub(head.c).applyQuaternion(head.qi), k = Math.hypot(l.x / head.r.x, l.y / head.r.y, l.z / head.r.z);
          if (k >= 1) break;
          c.add(new THREE.Vector3(0, -hy * 0.06, hz * 0.06).applyQuaternion(f.spineW));
        }
      }
      const w = both.w ?? 1;
      for (const sd of [1, -1] as const) {
        const k = sd > 0 ? "armL" : "armR", l = S.limbs[k];
        const off = hug ? new THREE.Vector3(sd * (hx * 0.78 + d.handR * 0.2), hy * 0.05, hz * 0.55) : new THREE.Vector3(sd * (hx + d.handR * 0.45), -hy * 0.1, 0);
        const T = c.clone().add(off.applyQuaternion(f.spineW));
        const cur = l.W.clone().add(l.W.clone().sub(l.E).normalize().multiplyScalar(d.handR * 0.55));
        const short = this.reachArm(S, k, cur.lerp(T, w), new THREE.Vector3(sd * 1, -0.7, -0.35), limits);
        if (short > d.handR * 0.5) hits.push({ kind: "reach", limb: k, amount: short });
        free[k] = "all"; shapes[sd > 0 ? "L" : "R"] = "open";
      }
      const align = both.align ?? "body";
      const q = align === "upright" ? new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), new THREE.Euler().setFromQuaternion(f.spineW, "YXZ").y) : f.spineW.clone();
      if (both.rot) q.multiply(eul(both.rot));
      this.bothPlan = { c, q };
    }
    for (const sd of ["L", "R"] as const) {
      const ht = st.handTargets?.[sd]; if (!ht) continue;
      const k = sd === "L" ? "armL" : "armR", l = S.limbs[k];
      let T = ht.space === "body" ? v3(ht.at) : this.placeToBody(this.toPlace(ht.at), S);
      const w = ht.w ?? 1;
      if (w < 1) { const cur = l.W.clone().add(l.W.clone().sub(l.E).normalize().multiplyScalar(d.handR * 0.55)); T = cur.lerp(T, Math.max(0, w)); }
      const short = this.reachArm(S, k, T, ht.pole ? v3(ht.pole) : undefined, limits);
      if (short > d.handR * 0.5) hits.push({ kind: "reach", limb: k, amount: short });
      free[k] = ht.touch ? "all" : "face";
      if (ht.hand) shapes[sd] = ht.hand;
    }
    // one-handed holds: lift the hand (elbow bends forward) when the object would otherwise reach into the floor (y = 0 of the placement space)
    for (const h of holds) {
      if (h.hand === "both" || !h.obj || typeof h.obj === "string" || (h.align ?? "upright") === "hand") continue;
      const sd = h.hand === "L" ? "L" : "R", k = sd === "L" ? "armL" : "armR";
      if (st.handTargets?.[sd] && (st.handTargets[sd]!.w ?? 1) >= 1) continue;
      const box = localBox(h.obj, h.size), g = gripPoint(box, h.grip ?? "center"), gs = this.group.getWorldScale(new THREE.Vector3()).y || 1;
      const drop = ((g.y - box.min.y) / Math.max(1e-6, box.max.y - box.min.y)) * box.size.y / gs; // grip -> object bottom, body units
      const l = S.limbs[k], cur = l.W.clone().add(l.W.clone().sub(l.E).normalize().multiplyScalar(d.handR * 0.55));
      const yPlace = cur.clone().applyQuaternion(S.rootQ).add(S.rootPos).y - d.handR * 0.3, need = 0.012 * d.scale - (yPlace - drop);
      if (need > 0) { const short = this.reachArm(S, k, cur.add(new THREE.Vector3(0, need, need * 0.5)), undefined, limits); if (short > d.handR * 0.5) hits.push({ kind: "reach", limb: k, amount: short }); }
    }
    // guards: joint limits -> self-collision -> limits again (a push can re-bend an elbow)
    if (limits) applyLimits(S, d, hits);
    if (coll) { collide(S, d, hits, free); if (limits) applyLimits(S, d, []); }
    if (wo && wo.limbs !== false) { this.clampArms(S, wo, st, limits); if (limits) applyLimits(S, d, []); }
    this.last = S; this.lastHits = hits; this.lastFree = free;
    // write the skeleton
    this.body.position.copy(S.rootPos); this.body.quaternion.copy(S.rootQ);
    this.hips.position.set(0, S.hipsY, 0); this.hips.quaternion.copy(S.hipsQ);
    this.spine.quaternion.copy(S.spineQ);
    const br = S.breath - 0.5;
    this.torso.scale.set(1 + 0.012 * br, 1 + 0.025 * br, 1 + 0.018 * br);
    this.neck.position.y = d.torsoH * 0.9 * (1 + 0.025 * br);
    this.head.quaternion.copy(S.headQ);
    if (this.skirt) {
      const avg = (S.thighFwd[0] + S.thighFwd[1]) / 2, spread = Math.abs(S.thighFwd[0] - S.thighFwd[1]);
      this.skirt.rotation.set(-avg * 0.55, 0, 0.05 * S.sway);
      this.skirt.scale.set(1 + 0.25 * spread, 1 - 0.2 * Math.min(1, Math.abs(avg)), 1 + 0.25 * spread + 0.3 * Math.min(1, Math.abs(avg)));
    }
    const pname = typeof poseName === "string" ? poseName : "";
    // built-in props: st.prop / spec.acc.prop / hammer pose, or a hold with a prop name
    const holdProp = holds.find((h) => typeof h.obj === "string" && h.obj !== "none");
    let propName: PropName | null = st.prop !== undefined ? st.prop : this.spec.acc?.prop && this.spec.acc.prop !== "none" ? this.spec.acc.prop : pname === "hammer" ? "hammer" : null;
    let propHand: "L" | "R" = this.spec.acc?.propHand ?? (st.poseOpts?.side ?? "R");
    if (holdProp) { propName = holdProp.obj as PropName; propHand = holdProp.hand === "L" ? "L" : "R"; }
    const oneHand = holds.filter((h) => h.hand !== "both" && typeof h.obj !== "string");
    for (const h of oneHand) shapes[h.hand === "L" ? "L" : "R"] ??= "fist";
    for (const k of LIMBS) {
      const l = S.limbs[k], arm = k.startsWith("arm"), sd = k.endsWith("L") ? "L" : "R";
      this.tubes[k].update(l.S, l.E, l.W); this.joints[k].position.copy(l.S);
      if (arm) {
        const h = this.hands[sd], fd = l.W.clone().sub(l.E).normalize();
        h.g.position.copy(l.W).addScaledVector(fd, d.handR * 0.55); h.g.quaternion.copy(l.q);
        const shape: HandShape = shapes[sd] ?? l.hand ?? (propName && propHand === sd ? "fist" : "relaxed");
        h.ball.scale.set(shape === "open" ? 1.12 : 1, shape === "open" ? 1.08 : 1, shape === "open" ? 0.72 : shape === "fist" ? 0.95 : 0.88);
        h.finger.visible = shape === "point"; h.thumb.visible = shape === "open" || shape === "point";
        this.setProp(sd, propName && propHand === sd ? propName : null);
      } else {
        const f = this.feet[sd], yaw = new THREE.Euler().setFromQuaternion(S.hipsQ, "YXZ").y;
        f.position.copy(l.W); f.quaternion.copy(eul([l.foot, yaw, 0]));
      }
    }
    // held objects (after the skeleton is written)
    if (both?.obj && typeof both.obj !== "string") this.placeHeld(both.obj, both);
    for (const h of holds) if (h.hand !== "both" && h.obj && typeof h.obj !== "string") this.placeHeld(h.obj, h);
    // face
    const blink = st.blink === undefined || st.blink === "auto" ? blinkAt(st.t, this.seed * 100) : st.blink;
    const tex = faceTexture(this.spec.face, this.shape, { expr: st.expr ?? "neutral", blink, gaze });
    if (this.faceMat.map !== tex) { const had = !!this.faceMat.map; this.faceMat.map = tex; if (!had) this.faceMat.needsUpdate = true; }
    // outline rim only with the look's sticker rim on
    const rimOn = this.rimWanted && STK.uStkOn.value > 0.5 && STK.uStkRimPx.value > 0.01;
    for (const r of this.rims) r.visible = rimOn;
    return this;
  }

  // ---------------- world collision (colliders.ts) ----------------
  /** the world-collision settings for this state, or null when off (no colliders, global/spec/state switch) */
  private worldOpts(st: CharState): WorldCollideOpts | null {
    if (!this.world || st.world === false || this.spec.rig?.world === false || !worldCollideGlobal()) return null;
    return typeof st.world === "object" ? st.world : {};
  }
  /** body space -> world matrix of the current placement + solved root */
  private bodyMatrix(S: Solved) {
    this.group.updateWorldMatrix(true, false);
    return new THREE.Matrix4().multiplyMatrices(this.group.matrixWorld, new THREE.Matrix4().compose(S.rootPos, S.rootQ, new THREE.Vector3(1, 1, 1)));
  }
  private worldScale() { return this.group.getWorldScale(new THREE.Vector3()).x || 1; }
  /** the body as world-space parts: head (hair/hat bbox), torso, pelvis / skirt, legs, feet; arms + hands when `arms` */
  worldParts(S: Solved | null = this.last, arms = true): BodyPart[] {
    if (!S) return [];
    const d = this.dims, Mb = this.bodyMatrix(S), sc = this.worldScale();
    const Qb = this.group.getWorldQuaternion(new THREE.Quaternion()).multiply(S.rootQ);
    const out: BodyPart[] = [];
    const ell = (c: THREE.Vector3, q: THREE.Quaternion, r: THREE.Vector3, part: string, limb = false) => out.push({ c: c.clone().applyMatrix4(Mb), q: Qb.clone().multiply(q), r: r.clone().multiplyScalar(sc), part, limb });
    const sph = (c: THREE.Vector3, r: number, part: string, limb = false) => out.push({ c: c.clone().applyMatrix4(Mb), q: new THREE.Quaternion(), r: new THREE.Vector3(r * sc, r * sc, r * sc), part, limb, sphere: true });
    const { torso, f } = volumes(S, d);
    const hb = this.headBox, hc = hb.getCenter(new THREE.Vector3()), hr = hb.getSize(new THREE.Vector3()).multiplyScalar(0.5 * 0.97);
    ell(f.neckPos.clone().add(hc.applyQuaternion(f.headW)), f.headW, hr, "head");
    ell(torso.c, torso.q, torso.r, "torso");
    if (this.skirt) { const wr = d.torsoW * 0.5, len = this.spec.top.kind === "nightgown" ? (d.thigh + d.shin) * 0.9 : d.thigh * 1.15, k = this.spec.top.kind === "nightgown" ? 1.6 : 1.35;
      ell(new THREE.Vector3(0, S.hipsY + d.torsoH * 0.2 - len * 0.5, 0), S.hipsQ, new THREE.Vector3(wr * k, len * 0.55, wr * k * d.torsoD / d.torsoW), "skirt"); }
    else ell(new THREE.Vector3(0, S.hipsY, 0), S.hipsQ, new THREE.Vector3(d.torsoW * 0.46, Math.max(d.thigh * 0.3, d.torsoH * 0.15), d.torsoD * 0.5), "pelvis");
    const yaw = new THREE.Euler().setFromQuaternion(S.hipsQ, "YXZ").y;
    for (const k of LIMBS) {
      const l = S.limbs[k], arm = k.startsWith("arm"), r = d.limbR * (arm ? 1.1 : 1.2);
      if (arm && !arms) continue;
      for (const u of [0.35, 0.75]) sph(l.S.clone().lerp(l.E, u), r, k + ".upper", arm);
      for (const u of [0, 0.5, 1]) sph(l.E.clone().lerp(l.W, u), r, k + ".lower", arm);
      if (arm) { const fd = l.W.clone().sub(l.E).normalize(); sph(l.W.clone().addScaledVector(fd, d.handR * 0.55), d.handR * 1.05, k + ".hand", true); }
      else { const fq = eul([l.foot, yaw, 0]); ell(l.W.clone().add(new THREE.Vector3(0, -d.footR * 0.2, d.footL * 0.38).applyQuaternion(fq)), fq, new THREE.Vector3(d.footR * 1.05, d.footR * 0.8, d.footL), k + ".foot"); }
    }
    return out;
  }
  /** what this character stands on / sits on this frame (support + seat rules of WorldColliders.skip) */
  private ctxOf(S: Solved, wo: WorldCollideOpts): CollideCtx {
    const Mb = this.bodyMatrix(S), sc = this.worldScale(), g = this.group.getWorldPosition(new THREE.Vector3());
    const hips = new THREE.Vector3(0, S.hipsY, 0).applyMatrix4(Mb), f = frames(S, this.dims);
    const head = f.neckPos.clone().add(this.headBox.getCenter(new THREE.Vector3()).applyQuaternion(f.headW)).applyMatrix4(Mb);
    return { feetY: g.y, hipsY: hips.y, hips, neckY: head.y, scale: sc, ignore: wo.ignore, overhead: wo.overhead, seated: hips.y - g.y < this.dims.standHips * sc * 0.75 };
  }
  /** move the placement by a world-space offset (the group may sit under a transformed parent) */
  private nudge(off: THREE.Vector3) {
    const par = this.group.parent; if (!par) { this.group.position.add(off); return; }
    par.updateWorldMatrix(true, false);
    const w = this.group.getWorldPosition(new THREE.Vector3()), a = par.worldToLocal(w.clone()), b = par.worldToLocal(w.add(off));
    this.group.position.add(b.sub(a));
  }
  private setWorldPos(p: THREE.Vector3) { const par = this.group.parent; if (par) { par.updateWorldMatrix(true, false); this.group.position.copy(par.worldToLocal(p.clone())); } else this.group.position.copy(p); }
  /** root depenetration: push the whole character out horizontally (feet stay on the ground). `place` = a static
   *  placement (no path): when it was inside something, warn once and, if the push cannot free it, snap to the nearest free spot */
  private resolveRoot(S: Solved, wo: WorldCollideOpts, place: boolean) {
    const W = this.world!, parts = this.worldParts(S, false), k = this.ctxOf(S, wo);
    const push = resolveParts(W, parts, k);
    let snapped = false;
    if (push.lengthSq() > 1e-10) {
      const moved = parts.map((p) => ({ ...p, c: p.c.clone().add(push) })), mk = { ...k, hips: k.hips.clone().add(push) };
      const left = partHits(W, moved, mk, true).filter((h) => h.depth > 0.06);
      if (left.length && place) { const off = freeSpot(W, moved, mk, 1.6); if (off) { push.add(off); snapped = true; } }
      this.nudge(push);
      if (place && push.length() > 0.02) {
        const g = this.group.getWorldPosition(new THREE.Vector3()), o = g.clone().sub(push), nm = this.spec.name ?? "char";
        warnOnce(W, `${nm}@${Math.round(o.x)},${Math.round(o.z)}`, `[chars3d] ${nm} placed inside the world at (${o.x.toFixed(2)}, ${o.z.toFixed(2)}): moved ${(push.length() * 100).toFixed(0)} cm to a free spot (${g.x.toFixed(2)}, ${g.z.toFixed(2)})${snapped ? " [snapped]" : ""}`);
      }
    }
    this.lastWorld.push.copy(push); this.lastWorld.snapped = snapped;
  }
  /** stand-pose profile (rotation-free spheres around the root axis, world units at scale 1) for path marching */
  private profile(): BodyPart[] {
    if (this.standProfile) return this.standProfile;
    const d = this.dims, hb = this.headBox, S = solvePose(poseAt("stand", 0, d, {}), d, true), { torso, f } = volumes(S, d);
    const hy = f.neckPos.y + hb.getCenter(new THREE.Vector3()).y, hs = hb.getSize(new THREE.Vector3());
    const sp = (y: number, r: number, part: string): BodyPart => ({ c: new THREE.Vector3(0, y, 0), q: new THREE.Quaternion(), r: new THREE.Vector3(r, r, r), part, sphere: true });
    this.standProfile = [sp(hy, Math.max(hs.x, hs.z) * 0.5 * 0.97, "head"), sp(torso.c.y, Math.max(torso.r.x, torso.r.z), "torso"), sp(S.hipsY, d.torsoW * 0.46, "pelvis"), sp(d.standHips * 0.45, d.hipX + d.limbR * 1.2, "legs"), sp(d.footR, d.hipX + d.footR, "feet")];
    return this.standProfile;
  }
  /** march a walk path from t0 to t on a fixed dt grid, sliding along walls (pure in t: no state between frames).
   *  Head-on obstacles are walked around (side chosen by probing both sides), and once clear the walker drifts back
   *  onto its path line. If it ends up more than 2.5 m off its path it gives up (per-frame push of the raw path). */
  private marchPath(path: WalkPath, t: number, wo: WorldCollideOpts) {
    const W = this.world!, sc = this.worldScale(), prof = this.profile(), dt = path.dt ?? 1 / 15, d = this.dims;
    const at = (tt: number) => v3(path.at(tt));
    const pushAt = (p: THREE.Vector3) => {
      const parts = prof.map((q) => ({ ...q, c: q.c.clone().multiplyScalar(sc).add(p), r: q.r.clone().multiplyScalar(sc) }));
      const k: CollideCtx = { feetY: p.y, hipsY: p.y + d.standHips * sc, hips: new THREE.Vector3(p.x, p.y + d.standHips * sc, p.z), neckY: p.y + prof[0].c.y * sc, scale: sc, ignore: wo.ignore, overhead: wo.overhead };
      return resolveParts(W, parts, k, 0.002, 2);
    };
    const t1 = Math.max(path.t0, t), n = Math.min(3000, Math.floor((t1 - path.t0) / dt + 1e-9));
    let raw = at(path.t0), p = raw.clone(), side = 0; p.add(pushAt(p));
    const step = (tt: number) => {
      const r = at(tt), dx = r.x - raw.x, dz = r.z - raw.z, len = Math.hypot(dx, dz); raw = r;
      p.x += dx; p.z += dz; p.y = r.y;
      let push = pushAt(p);
      const pl = Math.hypot(push.x, push.z);
      if (len > 1e-6 && pl > 1e-6 && (push.x * dx + push.z * dz) / (pl * len) < -0.7) {
        // head-on: step sideways instead of forward (the side that is freer 0.4 m ahead)
        const lx = -dz / len, lz = dx / len, ax = dx / len * 0.4, az = dz / len * 0.4;
        const probe = (sg: number) => pushAt(new THREE.Vector3(p.x + push.x + ax + sg * lx * 0.4, p.y, p.z + push.z + az + sg * lz * 0.4)).length();
        // the side is chosen once per obstacle and kept until clear (no left/right dithering); a wall (no free side): stop
        if (!side) { const pa = probe(1), pb = probe(-1); side = Math.min(pa, pb) < 0.01 ? (pa <= pb ? 1 : -1) : 0; }
        if (side) { p.add(push); p.x += side * lx * len; p.z += side * lz * len; push = pushAt(p); }
      }
      p.add(push);
      if (pl < 1e-6) { side = 0; // clear: drift back toward the path line (only if the drift stays clear)
        // sideways only (toward the path LINE): the walker keeps its own pace, so its feet never skate to catch up
        const ux = dx / Math.max(len, 1e-9), uz = dz / Math.max(len, 1e-9), o0x = r.x - p.x, o0z = r.z - p.z, al = o0x * ux + o0z * uz;
        const ox = o0x - ux * al, oz = o0z - uz * al, ol = Math.hypot(ox, oz);
        if (ol > 1e-4 && len > 1e-6) { const k = Math.min(1, (len * 0.5) / ol), c = new THREE.Vector3(p.x + ox * k, p.y, p.z + oz * k); if (pushAt(c).lengthSq() < 1e-8) p.copy(c); }
      }
    };
    for (let i = 1; i <= n; i++) step(path.t0 + i * dt);
    if (t1 - (path.t0 + n * dt) > 1e-6) step(t1);
    if (t < path.t0) { raw = at(t); p = raw.clone(); p.add(pushAt(p)); }
    if (p.clone().sub(raw).setY(0).length() > 2.5) { p = raw.clone(); p.add(pushAt(p)); }
    return { pos: p, slid: p.clone().sub(raw).setY(0).length() };
  }
  /** limb clamp: hands / forearms / elbows that sink into a collider are pulled back with the arm IK. Contact is fine:
   *  the hand rests on the surface (a `contact` hand target may press in by 40 % of the hand radius, never deeper) */
  private clampArms(S: Solved, wo: WorldCollideOpts, st: CharState, limits: boolean) {
    const W = this.world!, d = this.dims, sc = this.worldScale(), k = this.ctxOf(S, wo);
    for (const key of ["armL", "armR"] as const) {
      const sd = key === "armL" ? "L" : "R", contact = !!st.handTargets?.[sd]?.contact, allowHand = contact ? d.handR * 0.4 * sc : 0.002;
      let worst = 0;
      for (let it = 0; it < 4; it++) {
        const parts = this.worldParts(S, true).filter((p) => p.part.startsWith(key));
        const hits = partHits(W, parts, k, false);
        let best: Hit | null = null, bestX = 0;
        for (const h of hits) { const ex = h.depth - (h.part.endsWith("hand") ? allowHand : 0.002); if (ex > bestX) { bestX = ex; best = h; } }
        if (!best) break;
        if (it === 0) worst = best.depth;
        const Mb = this.bodyMatrix(S), inv = Mb.clone().invert(), l = S.limbs[key];
        const pushB = best.n.clone().multiplyScalar(bestX + 0.002).transformDirection(inv).multiplyScalar((bestX + 0.002) / sc);
        const fd = l.W.clone().sub(l.E).normalize(), hand = l.W.clone().addScaledVector(fd, d.handR * 0.55);
        const lower = best.part.endsWith("upper") ? 0.5 : 1;
        const T = hand.add(pushB.clone().multiplyScalar(lower));
        const pole = l.E.clone().sub(l.S.clone().add(l.W).multiplyScalar(0.5)).add(pushB.multiplyScalar(4));
        this.reachArm(S, key, T, pole.lengthSq() > 1e-10 ? pole : undefined, limits);
      }
      if (worst > 0) this.lastWorld.limbs.push({ limb: key, depth: worst });
    }
  }
  /** world-collision QA of the last apply(): deepest penetration (world metres) per part, after every fix. Root rules
   *  (support / seat / ignore) apply; overhead pieces are reported with `overhead: true`. */
  worldCheck(W: WorldColliders | null = this.world, wo: WorldCollideOpts = this.lastWorldReq === "off" ? {} : this.lastWorldReq) {
    if (!W || !this.last || !this.group.visible) return [] as (Hit & { overhead: boolean })[];
    const k = this.ctxOf(this.last, wo), parts = this.worldParts(this.last, true);
    return partHits(W, parts, k, false).map((h) => ({ ...h, overhead: isOverhead(h.col, k) && !h.part.startsWith("arm") }));
  }

  private setProp(sd: "L" | "R", name: PropName | null) {
    const holder = this.hands[sd].prop;
    const want = name ?? "none";
    if ((holder.userData.name ?? "none") === want) return;
    holder.clear(); holder.userData.name = want;
    if (want === "none") return;
    const key = sd + want;
    let g = this.props.get(key);
    if (g === undefined) {
      g = buildProp(want, this.dims, this.steps);
      if (g) { g.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.castShadow = true; if ((m.material as THREE.Material).type === "MeshToonMaterial") addHull(m, this.hull, true); } }); g.traverse((o) => { if ((o as unknown as HullTag)._c3hull === "rim") this.rims.push(o as THREE.Mesh); }); g.traverse((o) => o.layers.mask = this.group.layers.mask); }
      this.props.set(key, g);
    }
    if (g) holder.add(g);
  }
}

/** the old (pre-guard) blend: joints lerped without re-seating (used only with limits: false) */
function mixRaw(a: Solved, b: Solved, w: number): Solved {
  const L = {} as Solved["limbs"];
  for (const k of LIMBS) {
    const x = a.limbs[k], y = b.limbs[k];
    L[k] = { S: x.S.clone().lerp(y.S, w), E: x.E.clone().lerp(y.E, w), W: x.W.clone().lerp(y.W, w), q: x.q.clone().slerp(y.q, w), hand: w < 0.5 ? x.hand : y.hand, foot: x.foot + (y.foot - x.foot) * w };
  }
  const l = (p: number, q: number) => p + (q - p) * w;
  return {
    rootPos: a.rootPos.clone().lerp(b.rootPos, w), rootQ: a.rootQ.clone().slerp(b.rootQ, w), hipsY: l(a.hipsY, b.hipsY),
    hipsQ: a.hipsQ.clone().slerp(b.hipsQ, w), spineQ: a.spineQ.clone().slerp(b.spineQ, w), headQ: a.headQ.clone().slerp(b.headQ, w),
    breath: l(a.breath, b.breath), sway: l(a.sway, b.sway), gaze: [l(a.gaze[0], b.gaze[0]), l(a.gaze[1], b.gaze[1])], limbs: L,
    thighFwd: [l(a.thighFwd[0], b.thighFwd[0]), l(a.thighFwd[1], b.thighFwd[1])], contact: w < 0.5 ? a.contact : b.contact,
  };
}

type LocalBox = { min: THREE.Vector3; max: THREE.Vector3; size: THREE.Vector3 /* world metres */ };
/** an object's bounding box in its OWN space (cached on the object: geometry is static) + its world size */
function localBox(obj: THREE.Object3D, size?: V3): LocalBox {
  const ud = obj.userData as { _c3box?: THREE.Box3 };
  if (!ud._c3box) {
    obj.updateWorldMatrix(true, true);
    const inv = obj.matrixWorld.clone().invert(), box = new THREE.Box3(), tmp = new THREE.Box3();
    obj.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh || !m.geometry || (o as unknown as HullTag)._c3hull) return; if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); tmp.copy(m.geometry.boundingBox!).applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld)); box.union(tmp); });
    if (box.isEmpty()) box.set(new THREE.Vector3(-0.05, -0.05, -0.05), new THREE.Vector3(0.05, 0.05, 0.05));
    ud._c3box = box;
  }
  const b = ud._c3box, ws = obj.getWorldScale(new THREE.Vector3());
  const sz = size ? v3(size) : b.getSize(new THREE.Vector3()).multiply(ws);
  return { min: b.min, max: b.max, size: sz };
}
function sizedBox(sz: V3): LocalBox { const h = new THREE.Vector3(sz[0] / 2, sz[1] / 2, sz[2] / 2); return { min: h.clone().negate(), max: h, size: v3(sz) }; }
function gripPoint(b: LocalBox, g: "center" | "top" | "bottom" | V3) {
  if (Array.isArray(g)) return v3(g);
  const c = b.min.clone().add(b.max).multiplyScalar(0.5);
  if (g === "top") c.y = b.max.y; else if (g === "bottom") c.y = b.min.y;
  return c;
}
/** move obj (in its current parent) so its local point `grip` lands on world `pw`, with world rotation `qw` */
function placeObj(obj: THREE.Object3D, pw: THREE.Vector3, qw: THREE.Quaternion, grip: THREE.Vector3) {
  const par = obj.parent;
  const ps = par ? par.getWorldScale(new THREE.Vector3()) : new THREE.Vector3(1, 1, 1);
  const off = grip.clone().multiply(obj.scale).multiply(ps).applyQuaternion(qw);
  const wp = pw.clone().sub(off);
  if (par) { par.updateWorldMatrix(true, false); wp.applyMatrix4(par.matrixWorld.clone().invert()); const pq = par.getWorldQuaternion(new THREE.Quaternion()).invert(); obj.quaternion.copy(pq.multiply(qw)); }
  else obj.quaternion.copy(qw);
  obj.position.copy(wp); obj.updateMatrixWorld(true);
}

/** head radius helper for shorts that want to place things on a face (e.g. a tear): world size of the head */
export const headSize = (r: Char3DRig) => ({ h: r.dims.hh, w: r.dims.hw * headR(0.5, r.shape), d: r.dims.hd });
