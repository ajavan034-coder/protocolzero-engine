// chars3d hair + headwear + face accessories, all built on the head profile (geo.ts) so they hug any head shape.
// Everything returns meshes in HEAD space (y = 0 at the chin, +z = face).
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/** many small pieces -> one geometry (one draw call + one hull instead of N) */
const merged = (base: THREE.BufferGeometry, xf: THREE.Object3D[]) => mergeGeometries(xf.map((o) => { o.updateMatrix(); return base.clone().applyMatrix4(o.matrix); }), false)!;
import type { CharSpec, Dims } from "./types";
import { shellGeo, headPoint, headNormal, headR, sstep, type HeadShape } from "./geo";
import { toonMat, shade } from "./mat";

export type Part = { mesh: THREE.Mesh; hull: boolean };
const wrapA = (a: number) => Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); // 0 front .. PI back
/** piecewise hairline: front value up to aF, sides from aS, back at PI */
const line3 = (yF: number, ySide: number, yBack: number, aF = 0.85, aS = 1.25) => (a: number) => {
  const x = wrapA(a);
  if (x <= aF) return yF;
  if (x <= aS) return yF + (ySide - yF) * sstep(aF, aS, x);
  return ySide + (yBack - ySide) * sstep(aS, Math.PI, x);
};
const full = { aMin: -Math.PI, aMax: Math.PI };

export function buildHair(spec: CharSpec, s: HeadShape, steps: number, hatOn: boolean): Part[] {
  const st = spec.hair.style, col = spec.hair.color, mat = toonMat(col, { side: THREE.DoubleSide, steps });
  const parts: Part[] = [];
  const add = (g: THREE.BufferGeometry, m: THREE.Material = mat, hull = true) => { const me = new THREE.Mesh(g, m); parts.push({ mesh: me, hull }); return me; };
  const top = () => 0.999;
  const scallop = (f: (a: number) => number, amp: number, n: number) => (a: number) => f(a) + (wrapA(a) < 0.95 ? amp * Math.sin(a * n) : 0);
  if (st === "bald") return parts;
  if (st === "short" || st === "spiky" || st === "buzz") {
    const inf = st === "buzz" ? 1.025 : 1.06;
    add(shellGeo(s, { ...full, yTop: top, yBot: scallop(line3(st === "buzz" ? 0.74 : 0.70, 0.5, 0.3), 0.018, 13), inflate: (y) => inf + 0.04 * y * (st === "buzz" ? 0 : 1) }));
    if (st === "spiky" && !hatOn) {
      const cone = new THREE.ConeGeometry(s.h * 0.085, s.h * 0.26, 7); cone.translate(0, s.h * 0.11, 0);
      const spots: [number, number][] = [[0, 0.93], [0.45, 0.9], [-0.45, 0.9], [0.9, 0.84], [-0.9, 0.84], [0.2, 0.8], [-0.25, 0.8], [1.5, 0.82], [-1.5, 0.82], [2.4, 0.8], [-2.4, 0.8], [3.14, 0.82], [0.0, 0.76]];
      const xf = spots.map(([a, y]) => {
        const m = new THREE.Object3D(); headPoint(s, a, y, 1.02, m.position);
        const n = headNormal(s, a, y); n.y += 0.55; n.normalize();
        m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n); return m;
      });
      add(merged(cone, xf));
    }
  } else if (st === "bob" || st === "long" || st === "stringy") {
    const side = st === "bob" ? 0.2 : st === "long" ? 0.12 : 0.22, back = st === "bob" ? 0.14 : 0.06, front = st === "stringy" ? 0.74 : 0.66;
    add(shellGeo(s, { ...full, yTop: top, yBot: scallop(line3(front, side, back, 0.95, 1.18), st === "bob" ? 0.022 : 0.012, 15), inflate: (y) => 1.1 + 0.03 * y - 0.05 * sstep(0.4, 0, y), segA: 48 }));
    if (st !== "bob") {
      const len = st === "long" ? s.h * 0.85 : s.h * 1.05;
      const g = new THREE.CylinderGeometry(s.d * 0.47, s.d * 0.58, len, 20, 4, true, 1.75, Math.PI * 2 - 3.5);
      g.translate(0, s.h * 0.42 - len / 2, 0); g.scale(s.w / s.d, 1, 1);
      add(g);
    }
    if (st === "stringy") {
      const cap = new THREE.CapsuleGeometry(s.h * 0.022, s.h * 0.75, 3, 6); cap.translate(0, -s.h * 0.375, 0);
      const xf: THREE.Object3D[] = [];
      for (let i = 0; i < 12; i++) {
        const a = (i < 6 ? 1 : -1) * (1.05 + (i % 6) * 0.32), y = 0.5;
        const m = new THREE.Object3D(); headPoint(s, a, y, 1.12, m.position);
        m.rotation.set(0.08 * Math.sin(i * 1.7), 0, (a > 0 ? 1 : -1) * (0.06 + 0.04 * Math.cos(i * 2.3))); xf.push(m);
      }
      add(merged(cap, xf));
    }
  } else if (st === "ponytail") {
    add(shellGeo(s, { ...full, yTop: top, yBot: line3(0.76, 0.5, 0.32), inflate: (y) => 1.05 + 0.02 * y }));
    const tie = add(new THREE.SphereGeometry(s.h * 0.075, 12, 10), toonMat(spec.hair.color2 ?? "#d84a6a", { steps }));
    headPoint(s, Math.PI, 0.66, 1.1, tie.position);
    const tail = new THREE.CapsuleGeometry(s.h * 0.085, s.h * 0.36, 4, 10); tail.translate(0, -s.h * 0.22, 0);
    const tm = add(tail); tm.position.copy(tie.position); tm.position.z -= s.h * 0.04; tm.rotation.x = -0.55;
  } else if (st === "curly") {
    add(shellGeo(s, { ...full, yTop: top, yBot: line3(0.72, 0.46, 0.3), inflate: (y) => 1.08 + 0.03 * y }));
    if (!hatOn) {
      const ball = new THREE.SphereGeometry(s.h * 0.085, 10, 8);
      const xf: THREE.Object3D[] = [];
      for (let j = 0; j < 4; j++) for (let i = 0; i < 9; i++) {
        const y = 0.94 - j * 0.11, a = -Math.PI + (i + (j % 2) * 0.5) * (Math.PI * 2 / 9);
        if (wrapA(a) < 0.7 && y < 0.8) continue;
        const m = new THREE.Object3D(); headPoint(s, a, y, 1.1, m.position); xf.push(m);
      }
      add(merged(ball, xf));
    }
  }
  return parts;
}

export function buildHat(spec: CharSpec, s: HeadShape, steps: number): Part[] {
  const h = spec.acc?.hat;
  if (!h || h.kind === "none") return [];
  const mat = toonMat(h.color, { side: THREE.DoubleSide, steps }), acc = toonMat(h.accent ?? shade(h.color, 0.7), { steps });
  const parts: Part[] = [], add = (g: THREE.BufferGeometry, m: THREE.Material = mat, hull = true) => { const me = new THREE.Mesh(g, m); parts.push({ mesh: me, hull }); return me; };
  const ring = (y: number, inf: number, height: number, m: THREE.Material) => {
    const r = headR(y, s) * inf, g = new THREE.CylinderGeometry(r, r, height, 32, 1, false);
    g.scale(s.w * 0.5, 1, s.d * 0.5); g.translate(0, (0.5 + (y - 0.5) * inf) * s.h, 0); return add(g, m);
  };
  const brim = (y: number, inf: number, ext: number, full: boolean, m: THREE.Material) => {
    const r = headR(y, s) * inf, g = new THREE.CylinderGeometry(r + ext, r + ext, s.h * 0.025, 32, 1, false, full ? 0 : -Math.PI / 2, full ? Math.PI * 2 : Math.PI);
    g.scale(s.w * 0.5, 1, s.d * 0.5); g.translate(0, (0.5 + (y - 0.5) * inf) * s.h, 0); return add(g, m);
  };
  if (h.kind === "cap") {
    add(shellGeo(s, { ...full, yTop: () => 0.999, yBot: () => 0.7, inflate: () => 1.17 }));
    const b = brim(0.7, 1.17, 0.5, false, acc); b.rotation.x = 0.12; b.scale.z = 1.25;
    const btn = add(new THREE.SphereGeometry(s.h * 0.04, 8, 6), acc, false); btn.position.set(0, s.h * 1.08, 0);
  } else if (h.kind === "hardhat") {
    add(shellGeo(s, { ...full, yTop: () => 0.999, yBot: () => 0.66, inflate: () => 1.2 }));
    brim(0.665, 1.2, 0.16, true, mat);
    const ridge = add(new RoundedBoxGeometry(s.h * 0.08, s.h * 0.08, s.d * 0.95, 2, s.h * 0.03), mat); ridge.position.set(0, s.h * 1.07, 0);
  } else if (h.kind === "beanie") {
    add(shellGeo(s, { ...full, yTop: () => 0.999, yBot: () => 0.64, inflate: (y) => 1.16 + 0.04 * y }));
    ring(0.67, 1.2, s.h * 0.09, acc);
    const pom = add(new THREE.SphereGeometry(s.h * 0.1, 12, 10), acc); pom.position.set(0, s.h * 1.16, 0);
  }
  return parts;
}

export function buildGlasses(spec: CharSpec, s: HeadShape, eyeY: number, gap: number, steps: number): Part[] {
  const gl = spec.acc?.glasses; if (!gl) return [];
  const col = typeof gl === "string" ? gl : gl.color, round = typeof gl === "string" ? true : gl.round !== false;
  const mat = toonMat(col, { steps }), parts: Part[] = [];
  const rEye = headR(eyeY, s) * s.w * 0.5, ae = (gap * s.h / 100) / rEye;
  const torus = new THREE.TorusGeometry(s.h * 0.072, s.h * 0.011, 6, round ? 20 : 4);
  if (!round) torus.rotateZ(Math.PI / 4);
  const pts: THREE.Vector3[] = [];
  for (const sd of [-1, 1]) {
    const m = new THREE.Mesh(torus, mat); headPoint(s, sd * ae, eyeY, 1.09, m.position);
    const n = headNormal(s, sd * ae, eyeY); m.lookAt(m.position.clone().add(n.multiplyScalar(0.3).add(new THREE.Vector3(0, 0, 0.7))));
    parts.push({ mesh: m, hull: false }); pts.push(m.position.clone());
    // temple arm back to the ear
    const ear = headPoint(s, sd * 1.55, eyeY + 0.02, 1.03), from = headPoint(s, sd * (ae + 0.32), eyeY, 1.08);
    const L = ear.distanceTo(from), arm = new THREE.CylinderGeometry(s.h * 0.008, s.h * 0.008, L, 5); arm.rotateX(Math.PI / 2);
    const am = new THREE.Mesh(arm, mat); am.position.copy(from).add(ear).multiplyScalar(0.5); am.lookAt(ear); parts.push({ mesh: am, hull: false });
  }
  const br = new THREE.CylinderGeometry(s.h * 0.009, s.h * 0.009, pts[0].distanceTo(pts[1]) * 0.45, 5); br.rotateZ(Math.PI / 2);
  const bm = new THREE.Mesh(br, mat); bm.position.copy(headPoint(s, 0, eyeY + 0.015, 1.1)); parts.push({ mesh: bm, hull: false });
  return parts;
}

/** backpack + scarf + hood (TORSO space: y = 0 at the torso bottom, +z = front) */
export function buildTorsoAcc(spec: CharSpec, d: Dims, steps: number): Part[] {
  const parts: Part[] = [];
  const bp = spec.acc?.backpack;
  if (bp) {
    const col = typeof bp === "string" ? bp : bp.color, ac = typeof bp === "string" ? shade(bp, 0.65) : bp.accent ?? shade(bp.color, 0.65);
    const w = d.torsoW * 0.8, h = d.torsoH * 0.78, dp = d.torsoD * 0.55;
    const bag = new THREE.Mesh(new RoundedBoxGeometry(w, h, dp, 3, Math.min(w, h, dp) * 0.3), toonMat(col, { steps }));
    bag.position.set(0, d.torsoH * 0.5, -d.torsoD * 0.5 - dp * 0.32); parts.push({ mesh: bag, hull: true });
    const pocket = new THREE.Mesh(new RoundedBoxGeometry(w * 0.7, h * 0.4, dp * 0.3, 2, dp * 0.1), toonMat(ac, { steps }));
    pocket.position.set(0, d.torsoH * 0.36, -d.torsoD * 0.5 - dp * 0.78); parts.push({ mesh: pocket, hull: true });
    for (const sd of [-1, 1]) {
      const st = new THREE.Mesh(new THREE.BoxGeometry(d.torsoW * 0.09, d.torsoH * 0.72, d.limbR * 0.7), toonMat(ac, { steps }));
      st.position.set(sd * d.torsoW * 0.24, d.torsoH * 0.52, d.torsoD * 0.5 * 0.97); st.rotation.x = -0.12; parts.push({ mesh: st, hull: false });
    }
  }
  if (spec.acc?.scarf) {
    const sc = new THREE.Mesh(new THREE.TorusGeometry(d.torsoW * 0.3, d.torsoW * 0.09, 8, 20), toonMat(spec.acc.scarf, { steps }));
    sc.rotation.x = Math.PI / 2; sc.scale.set(1, d.torsoD / d.torsoW, 1); sc.position.set(0, d.torsoH * 0.9, 0); parts.push({ mesh: sc, hull: true });
    const tail = new THREE.Mesh(new RoundedBoxGeometry(d.torsoW * 0.16, d.torsoH * 0.45, d.torsoW * 0.06, 2, d.torsoW * 0.02), toonMat(spec.acc.scarf, { steps }));
    tail.position.set(d.torsoW * 0.15, d.torsoH * 0.62, d.torsoD * 0.52); tail.rotation.z = 0.12; parts.push({ mesh: tail, hull: true });
  }
  if (spec.top.kind === "hoodie") {
    const hood = new THREE.Mesh(new THREE.TorusGeometry(d.torsoW * 0.3, d.torsoW * 0.11, 8, 16, Math.PI), toonMat(shade(spec.top.color, 0.9), { steps }));
    hood.rotation.x = -Math.PI / 2; hood.position.set(0, d.torsoH * 0.9, -d.torsoD * 0.08); hood.scale.set(1, 1.2, 1); parts.push({ mesh: hood, hull: true });
  }
  return parts;
}

/** hand props (HAND space: forearm along -y, palm forward +z) */
export function buildProp(name: string, d: Dims, steps: number): THREE.Group | null {
  const g = new THREE.Group(), s = d.scale;
  if (name === "hammer") {
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.011 * s, 0.013 * s, 0.24 * s, 8), toonMat("#a8743e", { steps }));
    handle.rotation.x = Math.PI / 2; handle.position.z = 0.08 * s;
    const head = new THREE.Mesh(new RoundedBoxGeometry(0.035 * s, 0.11 * s, 0.04 * s, 2, 0.008 * s), toonMat("#5a6070", { steps }));
    head.position.set(0, 0.0, 0.2 * s);
    g.add(handle, head);
  } else if (name === "flashlight") {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.018 * s, 0.016 * s, 0.13 * s, 10), toonMat("#30343c", { steps }));
    body.rotation.x = Math.PI / 2; body.position.z = 0.04 * s;
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.019 * s, 14), new THREE.MeshBasicMaterial({ color: "#fff4cc", toneMapped: false }));
    lens.position.z = 0.106 * s;
    g.add(body, lens);
  } else return null;
  return g;
}
