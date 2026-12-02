// The sleeping dragon, built from primitives with painted textures (two-tone toon materials, world ink):
// a scaled body coil around the town that tapers into the tail wall, back spines, the neck (rebuilt when the head
// moves), the head (cranium, snout, jaw, nose + nostrils, brow ridges, horns, a huge fan ear, two house-sized eyes
// with lids that open), a foreleg with a four-talon claw that lifts and signs, and a chest swell before the fire.
import * as THREE from "three";
import { lam } from "./build";
import { ctex } from "./paint";
import { V3, RING, HeadPose, headPt, EYE_L } from "./story";

const BODY_COL = "#4f9a78", BELLY = "#ecd9a0", SPINE = "#dc8a36", MEMB = "#e98a68", HORN = "#f1e2b8";

/** scales: u along the body (one tile = 10 m), v around (0.25 = top, 0.75 = belly) */
const scaleTex = () => ctex("dragonScales", 1024, 1024, (g, r) => {
  const bg = g.createLinearGradient(0, 0, 0, 1024);
  bg.addColorStop(0, "#3f8a6c"); bg.addColorStop(0.25, "#5aa67e"); bg.addColorStop(0.5, "#438f70"); bg.addColorStop(0.62, "#3a8066");
  bg.addColorStop(0.66, BELLY); bg.addColorStop(0.84, BELLY); bg.addColorStop(0.88, "#3a8066"); bg.addColorStop(1, "#3f8a6c");
  g.fillStyle = bg; g.fillRect(0, 0, 1024, 1024);
  const rowH = 46, sw = 64;
  for (let row = 0; row * rowH < 1024 + rowH; row++) {
    const y = row * rowH, belly = y > 670 && y < 865;
    if (belly) continue;
    for (let k = -1; k < 1024 / sw + 1; k++) {
      const x = k * sw + (row % 2) * (sw / 2) + (r() - 0.5) * 4;
      const lit = 0.06 + 0.05 * r();
      g.fillStyle = `rgba(255,255,220,${lit.toFixed(3)})`;
      g.beginPath(); g.ellipse(x, y, sw * 0.5, rowH * 0.95, 0, 0, Math.PI); g.fill();
      g.strokeStyle = "rgba(18,46,38,0.55)"; g.lineWidth = 5;
      g.beginPath(); g.ellipse(x, y, sw * 0.5, rowH * 0.95, 0, 0.12, Math.PI - 0.12); g.stroke();
      g.strokeStyle = "rgba(220,255,210,0.18)"; g.lineWidth = 3;
      g.beginPath(); g.ellipse(x, y - 6, sw * 0.32, rowH * 0.55, 0, 0.5, Math.PI - 0.5); g.stroke();
    }
  }
  // belly plates
  for (let x = 0; x < 1024; x += 86) { g.strokeStyle = "rgba(150,110,60,0.55)"; g.lineWidth = 6; g.beginPath(); g.moveTo(x, 672); g.quadraticCurveTo(x + 18, 768, x, 862); g.stroke(); }
  for (const y of [668, 866]) { g.fillStyle = "rgba(24,50,40,0.6)"; g.fillRect(0, y - 3, 1024, 6); }
});
/** plain small scales for the head (no belly band) */
const headTex = () => ctex("dragonHead", 512, 512, (g, r) => {
  g.fillStyle = "#4f9a78"; g.fillRect(0, 0, 512, 512);
  for (let row = 0; row < 20; row++) for (let k = -1; k < 18; k++) {
    const x = k * 32 + (row % 2) * 16, y = row * 26;
    g.fillStyle = `rgba(255,255,220,${(0.05 + 0.05 * r()).toFixed(3)})`; g.beginPath(); g.ellipse(x, y, 16, 24, 0, 0, Math.PI); g.fill();
    g.strokeStyle = "rgba(18,46,38,0.45)"; g.lineWidth = 3; g.beginPath(); g.ellipse(x, y, 16, 24, 0, 0.15, Math.PI - 0.15); g.stroke();
  }
});
const bellyTex = () => ctex("dragonJaw", 256, 256, (g) => {
  g.fillStyle = BELLY; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) { g.strokeStyle = "rgba(150,110,60,0.45)"; g.lineWidth = 4; g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); }
});
/** iris cap texture (polar: u = angle, v = 0 centre .. 1 rim): amber iris, dark slit pupil, highlight */
const irisTex = () => ctex("dragonIris", 512, 256, (g) => {
  const W = 512, H = 256, img = g.createImageData(W, H), d = img.data;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const a = (x / W) * Math.PI * 2, rr = y / H, X = rr * Math.cos(a), Y = rr * Math.sin(a);
    let c: number[];
    const slit = Math.abs(X) < 0.13 * (1 - (Y / 0.78) ** 2) && Math.abs(Y) < 0.78;
    if (rr > 0.97) c = [30, 22, 26];
    else if (slit) c = [24, 16, 20];
    else {
      const k = rr / 0.97, ray = 0.5 + 0.5 * Math.sin(a * 22 + rr * 6);
      c = [250 - 40 * k + 10 * ray, 196 - 90 * k + 12 * ray, 60 - 30 * k];
      if (rr > 0.86) c = c.map((v) => v * 0.7);
    }
    const hx = X + 0.38, hy = Y + 0.42; if (hx * hx + hy * hy < 0.018) c = [255, 252, 236];
    const i = (y * W + x) * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
});

/** swept tube with a varying radius: rings of `seg` vertices, frame from the world up; uv u = arc length / tile */
const sweep = (pts: THREE.Vector3[], rad: number[], seg = 28, tile = 10, geo?: THREE.BufferGeometry) => {
  const n = pts.length, pos = new Float32Array(n * (seg + 1) * 3), nor = new Float32Array(n * (seg + 1) * 3), uv = new Float32Array(n * (seg + 1) * 2);
  const up = new THREE.Vector3(0, 1, 0), T = new THREE.Vector3(), Sd = new THREE.Vector3(), U = new THREE.Vector3(), q = new THREE.Vector3();
  let s = 0;
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
    T.subVectors(b, a).normalize();
    Sd.crossVectors(T, up); if (Sd.lengthSq() < 1e-6) Sd.set(1, 0, 0); Sd.normalize(); U.crossVectors(Sd, T).normalize();
    if (i) s += pts[i].distanceTo(pts[i - 1]);
    for (let j = 0; j <= seg; j++) {
      const ph = (j / seg) * Math.PI * 2, o = (i * (seg + 1) + j);
      q.copy(Sd).multiplyScalar(Math.cos(ph)).addScaledVector(U, Math.sin(ph));
      pos[o * 3] = pts[i].x + q.x * rad[i]; pos[o * 3 + 1] = pts[i].y + q.y * rad[i]; pos[o * 3 + 2] = pts[i].z + q.z * rad[i];
      nor[o * 3] = q.x; nor[o * 3 + 1] = q.y; nor[o * 3 + 2] = q.z;
      uv[o * 2] = s / tile; uv[o * 2 + 1] = j / seg;
    }
  }
  const g = geo ?? new THREE.BufferGeometry();
  if (!geo) {
    const idx: number[] = [];
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + seg + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    g.setIndex(idx);
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.BufferAttribute(nor, 3)); g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  } else {
    (g.attributes.position as THREE.BufferAttribute).copyArray(pos).needsUpdate = true; (g.attributes.normal as THREE.BufferAttribute).copyArray(nor).needsUpdate = true;
    (g.attributes.uv as THREE.BufferAttribute).copyArray(uv).needsUpdate = true; g.computeBoundingSphere();
  }
  return g;
};
/** capsule cap on a tube end */
const capAt = (p: THREE.Vector3, r: number, mat: THREE.Material) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 14), mat); m.position.copy(p); return m; };

// ---------------- the body path ----------------
const TH0 = 25, TH1 = 300;
export const bodyRad = (deg: number) => deg < 200 ? 15 : 15 - 12.4 * Math.pow((deg - 200) / (TH1 - 200), 1.15);
export const bodyPt = (deg: number): THREE.Vector3 => {
  const a = THREE.MathUtils.degToRad(deg), R = RING + 5 * Math.sin(a * 2 + 0.6) + 2.5 * Math.sin(a * 5 + 1), r = bodyRad(deg);
  return new THREE.Vector3(R * Math.cos(a), 0.42 * r + 1.2 * Math.sin(a * 3), R * Math.sin(a));
};
/** inner face of the coil at an angle (for placing the wall houses) */
export const innerAt = (deg: number, gap = 2): V3 => { const p = bodyPt(deg), r = bodyRad(deg), a = THREE.MathUtils.degToRad(deg); return [p.x - Math.cos(a) * (r + gap), 0, p.z - Math.sin(a) * (r + gap)]; };

export class Dragon {
  root = new THREE.Group();
  body = new THREE.Group();
  head = new THREE.Group();
  private neck: THREE.Mesh; private neckGeo: THREE.BufferGeometry | null = null; private neckKey = "";
  private lids: { up: THREE.Object3D; lo: THREE.Object3D }[] = [];
  private arm: { up: THREE.Mesh; fo: THREE.Mesh; hand: THREE.Group; fingers: THREE.Group[]; elbow: THREE.Mesh; shoulder: THREE.Mesh };
  private scaleM: THREE.MeshLambertMaterial; private neckCap: THREE.Mesh;
  constructor(parent: THREE.Object3D) {
    const R = this.root; parent.add(R); R.add(this.body, this.head);
    const sm = this.scaleM = lam("dgScales", () => ({ map: scaleTex() }));
    const headM = lam("dgHead", () => ({ map: (() => { const t = headTex().clone(); t.repeat.set(3, 2); t.needsUpdate = true; return t; })() }));
    const bellyM = lam("dgBelly", () => ({ map: bellyTex() }));
    const spineM = lam("dgSpine", () => ({ color: SPINE })), hornM = lam("dgHorn", () => ({ color: HORN })), membM = lam("dgMemb", () => ({ color: MEMB, side: THREE.DoubleSide }));
    const darkM = lam("dgDark", () => ({ color: "#2a1c22" })), lidM = lam("dgLid", () => ({ color: "#5aa47f", side: THREE.DoubleSide })), eyeM = lam("dgEyeball", () => ({ color: "#f3c450" }));
    const toothM = lam("dgTooth", () => ({ color: "#f6f0dc" }));
    // ---- body coil + spines ----
    const pts: THREE.Vector3[] = [], rad: number[] = [];
    for (let d = TH0; d <= TH1; d += 2) { pts.push(bodyPt(d)); rad.push(bodyRad(d)); }
    const bm = new THREE.Mesh(sweep(pts, rad, 36, 10), sm); bm.castShadow = true; bm.receiveShadow = true; this.body.add(bm);
    this.body.add(capAt(pts[pts.length - 1], rad[rad.length - 1], sm));
    const cone = new THREE.ConeGeometry(1, 1, 10);
    for (let d = TH0 + 6; d < TH1 - 4; d += 5.5) {
      const p = bodyPt(d), r = bodyRad(d), h = 0.36 * r + 1.0, s = new THREE.Mesh(cone, spineM);
      const a = THREE.MathUtils.degToRad(d), tang = new THREE.Vector3(-Math.sin(a), 0, Math.cos(a));
      s.position.set(p.x, p.y + r + h * 0.38, p.z); s.scale.set(0.2 * r + 0.3, h, 0.2 * r + 0.3);
      s.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 1, 0).addScaledVector(tang, 0.45).normalize());
      s.castShadow = true; this.body.add(s);
    }
    // ---- neck (rebuilt per pose) ----
    this.neck = new THREE.Mesh(new THREE.BufferGeometry(), sm); this.neck.castShadow = true; this.neck.receiveShadow = true; this.neck.frustumCulled = false; R.add(this.neck);
    this.neckCap = capAt(new THREE.Vector3(), 1, sm); R.add(this.neckCap);
    // ---- head (local: +x snout, +y up, -z = the town-side when resting) ----
    const H = this.head;
    const ell = (m: THREE.Material, c: V3, s: V3, seg = 32) => { const x = new THREE.Mesh(new THREE.SphereGeometry(1, seg, Math.round(seg * 0.6)), m); x.position.set(...c); x.scale.set(...s); x.castShadow = true; x.receiveShadow = true; H.add(x); return x; };
    ell(headM, [0, 0, 0], [16, 11, 12.5]);
    ell(headM, [19, -2.2, 0], [17, 7.2, 8.6]);
    ell(headM, [35, -2.2, 0], [4.6, 4.6, 6.2]);
    ell(bellyM, [16, -7.2, 0], [20, 4.4, 8.3]);
    for (const s of [-1, 1]) {
      ell(darkM, [38.4, -0.6, s * 2.6], [0.9, 1.3, 1.25], 16);
      ell(headM, [10, 8.4, s * 9.4], [6.5, 2.0, 2.8]);           // brow ridge
      ell(headM, [26, 2.6, s * 6.2], [7, 1.6, 2.2], 20);          // snout ridge
      const horn = new THREE.Mesh(new THREE.ConeGeometry(2.1, 13, 14), hornM); horn.position.set(-9, 10, s * 5.5); horn.rotation.set(s * -0.25, 0, 1.15); horn.castShadow = true; H.add(horn);
      const fang = new THREE.Mesh(new THREE.ConeGeometry(0.75, 2.6, 10), toothM); fang.position.set(30, -6.6, s * 4.4); fang.rotation.x = Math.PI; H.add(fang);
      const fang2 = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.8, 10), toothM); fang2.position.set(24, -6.4, s * 6.2); fang2.rotation.x = Math.PI; H.add(fang2);
      // the eye: amber ball + iris cap + two lids (closed = caps meet)
      const c = new THREE.Vector3(EYE_L[0], EYE_L[1], s * -EYE_L[2] * -1 * (s < 0 ? 1 : -1));
      c.set(EYE_L[0], EYE_L[1], s * Math.abs(EYE_L[2]));
      const out = new THREE.Vector3(0.28, 0.12, s).normalize();
      const eg = new THREE.Group(); eg.position.copy(c); eg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), out); H.add(eg);
      const ball = new THREE.Mesh(new THREE.SphereGeometry(4, 32, 20), eyeM); eg.add(ball);
      const iris = new THREE.Mesh(new THREE.SphereGeometry(4.04, 48, 12, 0, Math.PI * 2, 0, 0.95), lam("dgIris", () => ({ map: irisTex() })));
      iris.rotation.x = Math.PI / 2; eg.add(iris);
      const lidG = new THREE.SphereGeometry(4.5, 36, 14, 0, Math.PI * 2, 0, Math.PI / 2 + 0.14);
      const up = new THREE.Group(), lo = new THREE.Group();
      const um = new THREE.Mesh(lidG, lidM), lm = new THREE.Mesh(lidG, lidM); lm.rotation.x = Math.PI; um.castShadow = lm.castShadow = true;
      up.add(um); lo.add(lm); eg.add(up, lo); this.lids.push({ up, lo });
      // the ear: a big fan of membrane on five ribs, at the back of the head
      const ear = new THREE.Group(); ear.position.set(-6, 8, s * 10); ear.rotation.set(s * 0.32, s * 0.25, 0.35); ear.scale.setScalar(1.25); H.add(ear);
      const sh = new THREE.Shape(); sh.moveTo(0, 0);
      const tips: [number, number][] = [[-6, 10], [-12, 15.5], [-17, 12.5], [-20, 6.5], [-18, 0.5]];
      sh.lineTo(-1.5, 4); for (let i = 0; i < tips.length; i++) { const [x, y] = tips[i]; sh.quadraticCurveTo(x + 2.5, y + 1.5, x, y); if (i < tips.length - 1) { const [x2, y2] = tips[i + 1]; sh.quadraticCurveTo((x + x2) / 2 + 1.5, (y + y2) / 2 - 1.5, (x + x2) / 2 + 2, (y + y2) / 2 - 2.5); } }
      sh.quadraticCurveTo(-10, -1, 0, 0);
      const em = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.5, bevelEnabled: false, curveSegments: 8 }), membM); em.castShadow = true; ear.add(em);
      for (const [x, y] of tips) { const L = Math.hypot(x, y), rib = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.6, L, 8), spineM); rib.position.set(x / 2, y / 2, 0.55); rib.rotation.z = Math.atan2(y, x) - Math.PI / 2; ear.add(rib); }
    }
    for (let k = 0; k < 6; k++) { const s2 = new THREE.Mesh(cone, spineM); s2.position.set(-2 - k * 3.4, 11 - k * 0.6, 0); s2.scale.set(1.3, 3.6 - k * 0.25, 1.3); s2.rotation.z = 0.5; s2.castShadow = true; H.add(s2); }
    H.rotation.order = "YZX";
    // ---- foreleg + claw ----
    const cyl = new THREE.CylinderGeometry(1, 1, 1, 18);
    const up = new THREE.Mesh(cyl, sm), fo = new THREE.Mesh(cyl, sm), elbow = capAt(new THREE.Vector3(), 1, sm), shoulder = capAt(new THREE.Vector3(), 1, sm);
    [up, fo].forEach((m) => { m.castShadow = true; m.receiveShadow = true; });
    const hand = new THREE.Group(), palmM = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), sm); palmM.scale.set(2.9, 3.0, 1.5); palmM.castShadow = true; hand.add(palmM);
    const fingers: THREE.Group[] = [];
    for (let i = 0; i < 4; i++) {
      const fg = new THREE.Group(), seg = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.95, 3.2, 14).translate(0, 1.6, 0), sm), tal = new THREE.Mesh(new THREE.ConeGeometry(0.72, 2.4, 14).translate(0, 4.3, 0), hornM);
      seg.castShadow = tal.castShadow = true; fg.add(seg, tal);
      if (i < 3) { fg.position.set((i - 1) * 1.55, 2.2, 0); fg.rotation.set(0, 0, (i - 1) * -0.22); } else { fg.position.set(-2.4, 0.2, 0); fg.rotation.set(0, 0, 1.0); }
      hand.add(fg); fingers.push(fg);
    }
    hand.scale.setScalar(1.25);
    R.add(up, fo, elbow, shoulder, hand);
    this.arm = { up, fo, hand, fingers, elbow, shoulder };
  }
  private limb(m: THREE.Mesh, a: THREE.Vector3, b: THREE.Vector3, r: number) {
    m.position.addVectors(a, b).multiplyScalar(0.5); m.scale.set(r, a.distanceTo(b), r);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3().subVectors(b, a).normalize());
  }
  /** pose for a story time: head transform, lids, neck, claw, chest swell, the tail slide */
  update(hp: HeadPose, t: number) {
    this.body.rotation.y = -hp.slide;
    this.body.scale.set(1, 1 + 0.008 * Math.sin(t * 0.8), 1);
    this.head.position.set(...hp.p); this.head.rotation.set(0, hp.yaw, -hp.pitch, "YZX");
    const open = 1 - hp.lid;
    for (const l of this.lids) { l.up.rotation.x = -1.3 * open; l.lo.rotation.x = 0.5 * open; }
    // neck: back of the cranium -> the coil start (follows the tail slide)
    const back = new THREE.Vector3(...headPt(hp, [-11, -1, 0])), bdir = new THREE.Vector3(...headPt(hp, [-21, -1, 0])).sub(back).normalize();
    const a0 = THREE.MathUtils.degToRad(TH0) - hp.slide, c0 = bodyPt(TH0); c0.set(Math.cos(a0) * Math.hypot(c0.x, c0.z), c0.y, Math.sin(a0) * Math.hypot(c0.x, c0.z));
    const tg = new THREE.Vector3(-Math.sin(a0), 0, Math.cos(a0));
    const key = [back.x, back.y, back.z, hp.swell, hp.slide].map((v) => v.toFixed(2)).join(",");
    if (key !== this.neckKey) {
      this.neckKey = key;
      const p1 = back.clone().addScaledVector(bdir, 16), p2 = c0.clone().addScaledVector(tg, -18), pts: THREE.Vector3[] = [], rad: number[] = [];
      const N = 40;
      for (let i = 0; i <= N; i++) {
        const u = i / N, s = 1 - u;
        pts.push(new THREE.Vector3().addScaledVector(back, s * s * s).addScaledVector(p1, 3 * s * s * u).addScaledVector(p2, 3 * s * u * u).addScaledVector(c0, u * u * u));
        rad.push((8.5 + 6.5 * u) * (1 + 0.32 * hp.swell * Math.sin(Math.PI * Math.min(1, u * 1.3))));
      }
      if (!this.neckGeo) { this.neckGeo = sweep(pts, rad, 32, 10); this.neck.geometry = this.neckGeo; } else sweep(pts, rad, 32, 10, this.neckGeo);
    }
    this.neckCap.position.copy(back); this.neckCap.scale.setScalar(8.4);
    // foreleg: shoulder beside the neck root, hand lifted by `claw`
    const A = this.arm, k = hp.claw;
    const sh = new THREE.Vector3(49, 3, 21), rest = new THREE.Vector3(43, 0.8, 15), lift = new THREE.Vector3(27.5, 9.5 + 0.6 * hp.clawSign, 8.5);
    const hand = rest.clone().lerp(lift, k);
    const mid = sh.clone().lerp(hand, 0.5).add(new THREE.Vector3(3 * k, 4 + 5 * k, 3));
    this.limb(A.up, sh, mid, 3.2); this.limb(A.fo, mid, hand.clone().add(new THREE.Vector3(0, -2.5, 0)), 2.7);
    A.shoulder.position.copy(sh); A.shoulder.scale.setScalar(3.6); A.elbow.position.copy(mid); A.elbow.scale.setScalar(2.9);
    A.hand.position.copy(hand);
    // palm faces the children (-x) when raised; fingers up; a slow side-to-side 'hello' wave; the answer: palm up, open
    const wave = 0.38 * hp.clawWave, sign = hp.clawSign;
    A.hand.rotation.set((1 - k) * 1.3 - 0.95 * sign, -Math.PI / 2 + 0.25 * (1 - k), wave, "YXZ");
    A.fingers.forEach((fg, i) => { fg.rotation.x = (1 - k) * 0.9 + 0.25 * sign * (i < 3 ? 1 : 0); });
    A.hand.visible = A.up.visible = A.fo.visible = A.elbow.visible = A.shoulder.visible = true;
    void this.scaleM; void t;
  }
}
