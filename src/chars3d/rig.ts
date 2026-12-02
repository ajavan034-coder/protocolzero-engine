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
import { STK } from "../look/outline";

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
};

type Solved = {
  rootPos: THREE.Vector3; rootQ: THREE.Quaternion; hipsY: number; hipsQ: THREE.Quaternion; spineQ: THREE.Quaternion; headQ: THREE.Quaternion;
  breath: number; sway: number; gaze: [number, number];
  limbs: Record<"armL" | "armR" | "legL" | "legR", { S: THREE.Vector3; E: THREE.Vector3; W: THREE.Vector3; q: THREE.Quaternion; hand?: HandShape; foot: number }>;
  thighFwd: [number, number];
};
const LIMBS = ["armL", "armR", "legL", "legR"] as const;
type LimbKey = (typeof LIMBS)[number];
const DOWN = new THREE.Vector3(0, -1, 0);
const v3 = (a: V3 | THREE.Vector3) => (a instanceof THREE.Vector3 ? a.clone() : new THREE.Vector3(a[0], a[1], a[2]));
const eul = (r: V3, order: THREE.EulerOrder = "YXZ") => new THREE.Quaternion().setFromEuler(new THREE.Euler(r[0], r[1], r[2], order));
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
  private hands = {} as Record<"L" | "R", { g: THREE.Group; ball: THREE.Mesh; finger: THREE.Mesh; thumb: THREE.Mesh; prop: THREE.Group }>;
  private feet = {} as Record<"L" | "R", THREE.Group>;
  private joints = {} as Record<LimbKey, THREE.Mesh>;
  private props = new Map<string, THREE.Group | null>();
  private hull: HullMats;
  private rims: THREE.Mesh[] = [];
  private rimWanted: boolean;
  private steps: number;
  private eyeY: number; private gap: number;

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
      g.add(ball, finger, thumb, prop); this.body.add(g);
      this.hands[sd] = { g, ball, finger, thumb, prop };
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

  private solve(p: Pose): Solved {
    const d = this.dims, hipsY = p.hipsY ?? d.standHips;
    const hipsQ = eul(p.hips), spineQ = eul(p.spine), headQ = eul(p.head);
    const hipsPos = new THREE.Vector3(0, hipsY, 0);
    const spineW = hipsQ.clone().multiply(spineQ);
    const spinePos = hipsPos.clone().add(new THREE.Vector3(0, -d.torsoH * 0.04, 0).applyQuaternion(hipsQ));
    const br = 1 + 0.025 * (p.breath - 0.5);
    const limbs = {} as Solved["limbs"];
    const thighFwd: [number, number] = [0, 0];
    for (const k of LIMBS) {
      const arm = k.startsWith("arm"), s = k.endsWith("L") ? 1 : -1, L: Limb = p[k];
      const parentQ = arm ? spineW : hipsQ;
      const S = arm ? spinePos.clone().add(new THREE.Vector3(s * d.shoulderX, d.shoulderY * br, 0).applyQuaternion(spineW)) : hipsPos.clone().add(new THREE.Vector3(s * d.hipX, 0, 0).applyQuaternion(hipsQ));
      const L1 = arm ? d.upper : d.thigh, L2 = arm ? d.fore : d.shin;
      let E: THREE.Vector3, W: THREE.Vector3, q: THREE.Quaternion;
      if ("swing" in L) {
        const qU = parentQ.clone().multiply(eul([-L.swing[0], L.swing[1] * s, L.swing[2] * s], "XZY"));
        E = S.clone().add(DOWN.clone().multiplyScalar(L1).applyQuaternion(qU));
        q = qU.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), arm ? -L.bend : L.bend));
        W = E.clone().add(DOWN.clone().multiplyScalar(L2).applyQuaternion(q));
      } else {
        const T = v3(L.target), dv = T.clone().sub(S), dist = THREE.MathUtils.clamp(dv.length(), Math.abs(L1 - L2) + 1e-4, (L1 + L2) * 0.9995);
        const dir = dv.lengthSq() > 1e-10 ? dv.normalize() : new THREE.Vector3(0, -1, 0);
        const pole = L.pole ? v3(L.pole) : arm ? new THREE.Vector3(s * 0.5, -0.2, -1) : new THREE.Vector3(0, 0, 1);
        if (L.pole && arm === false) pole.x *= 1; // legs: pole as given
        const perp = pole.clone().sub(dir.clone().multiplyScalar(pole.dot(dir)));
        if (perp.lengthSq() < 1e-8) perp.set(0, 0, 1).sub(dir.clone().multiplyScalar(dir.z));
        perp.normalize();
        const ca = THREE.MathUtils.clamp((L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist), -1, 1), sa = Math.sqrt(1 - ca * ca);
        E = S.clone().add(dir.clone().multiplyScalar(ca * L1).add(perp.clone().multiplyScalar(sa * L1)));
        W = S.clone().add(dir.clone().multiplyScalar(dist));
        const fd = W.clone().sub(E).normalize(), ud = E.clone().sub(S).normalize();
        const x = new THREE.Vector3().crossVectors(fd, ud);
        if (x.lengthSq() < 1e-8) x.set(1, 0, 0).applyQuaternion(parentQ); x.normalize();
        const y = fd.clone().negate(), z = new THREE.Vector3().crossVectors(x, y).normalize();
        q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
      }
      if (!arm) { const u = E.clone().sub(S); thighFwd[s > 0 ? 0 : 1] = Math.atan2(u.z, -u.y); }
      limbs[k] = { S, E, W, q, hand: L.hand, foot: L.foot ?? 0 };
    }
    return {
      rootPos: v3(p.root.pos), rootQ: eul(p.root.rot), hipsY, hipsQ, spineQ, headQ, breath: p.breath, sway: p.sway ?? 0,
      gaze: p.gaze ?? [0, 0], limbs, thighFwd,
    };
  }

  private mix(a: Solved, b: Solved, w: number): Solved {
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
      thighFwd: [l(a.thighFwd[0], b.thighFwd[0]), l(a.thighFwd[1], b.thighFwd[1])],
    };
  }

  /** pose the character for this frame. Pure in `st` (safe to call several times per frame). */
  apply(st: CharState) {
    const d = this.dims;
    if (st.position) this.group.position.copy(v3(st.position));
    if (st.yaw !== undefined) this.group.rotation.set(0, st.yaw, 0);
    if (st.scale !== undefined) this.group.scale.setScalar(st.scale);
    this.group.visible = st.visible !== false;
    const poseName = st.pose ?? "idle";
    let pose = this.resolve(poseName, st.t, st.poseOpts);
    // look-at: head takes most of the yaw/pitch, the spine a little, the eyes the remainder
    let gaze: [number, number] = st.gaze ?? pose.gaze ?? [0, 0];
    if (st.lookAt || st.headTurn) {
      pose = { ...pose, head: [...pose.head] as V3, spine: [...pose.spine] as V3 };
      if (st.lookAt) {
        const tb = this.toPlace(st.lookAt);
        const s0 = this.solve(pose), base = new THREE.Vector3(0, s0.hipsY + d.torsoH * 0.9 + d.hh * 0.45, 0);
        // express in the body frame after the root offset (lying etc.)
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
    let S = this.solve(pose);
    if (st.blend && st.blend.w > 0) S = this.mix(S, this.solve(this.resolve(st.blend.pose, st.t, st.blend.opts)), Math.min(1, st.blend.w));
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
    const propName: PropName | null = st.prop !== undefined ? st.prop : this.spec.acc?.prop && this.spec.acc.prop !== "none" ? this.spec.acc.prop : pname === "hammer" ? "hammer" : null;
    const propHand = this.spec.acc?.propHand ?? (st.poseOpts?.side ?? "R");
    for (const k of LIMBS) {
      const l = S.limbs[k], arm = k.startsWith("arm"), sd = k.endsWith("L") ? "L" : "R";
      this.tubes[k].update(l.S, l.E, l.W); this.joints[k].position.copy(l.S);
      if (arm) {
        const h = this.hands[sd], fd = l.W.clone().sub(l.E).normalize();
        h.g.position.copy(l.W).addScaledVector(fd, d.handR * 0.55); h.g.quaternion.copy(l.q);
        const shape: HandShape = l.hand ?? (propName && propHand === sd ? "fist" : "relaxed");
        h.ball.scale.set(shape === "open" ? 1.12 : 1, shape === "open" ? 1.08 : 1, shape === "open" ? 0.72 : shape === "fist" ? 0.95 : 0.88);
        h.finger.visible = shape === "point"; h.thumb.visible = shape === "open" || shape === "point";
        this.setProp(sd, propName && propHand === sd ? propName : null);
      } else {
        const f = this.feet[sd], yaw = new THREE.Euler().setFromQuaternion(S.hipsQ, "YXZ").y;
        f.position.copy(l.W); f.quaternion.copy(eul([l.foot, yaw, 0]));
      }
    }
    // face
    const blink = st.blink === undefined || st.blink === "auto" ? blinkAt(st.t, this.seed * 100) : st.blink;
    const tex = faceTexture(this.spec.face, this.shape, { expr: st.expr ?? "neutral", blink, gaze });
    if (this.faceMat.map !== tex) { const had = !!this.faceMat.map; this.faceMat.map = tex; if (!had) this.faceMat.needsUpdate = true; }
    // outline rim only with the look's sticker rim on
    const rimOn = this.rimWanted && STK.uStkOn.value > 0.5 && STK.uStkRimPx.value > 0.01;
    for (const r of this.rims) r.visible = rimOn;
    return this;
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

/** head radius helper for shorts that want to place things on a face (e.g. a tear): world size of the head */
export const headSize = (r: Char3DRig) => ({ h: r.dims.hh, w: r.dims.hw * headR(0.5, r.shape), d: r.dims.hd });
