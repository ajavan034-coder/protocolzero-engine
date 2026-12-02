// JonSnowSheet world: one snowy night clearing in a pine forest, built once.
//   ground  — a wide snow field with soft drifts (flat at the centre, rolling further out), painted sparkle texture
//   pines   — faceted toon pines (stacked cones with snow caps): a near ring around the clearing, then deep forest
//   rocks   — a few snow-capped boulders and drifts at the clearing edge
//   sky     — night gradient, a moon with a halo, stars; blue night fog
//   snow    — falling snowflakes (GPU points) around the camera, a pure function of the frame
// update(id, f, camera) poses everything for shot `id` at frame f (same lighting / tone / card pipeline as deathnote).
import * as THREE from "three";
import { Batch, lam, Kit, V } from "./build";
import { ctex, rep } from "./paint";
import { LIGHTS, LOOK } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { CARD_K } from "./cardshade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage, WIDE } from "./cast";
import { Particles, Glows, Pt, stars, hh } from "./fx3d";
import { Q } from "./quality";
import { FPS, SHOTS, camAt } from "./story";

let kitP: Promise<Kit> | null = null;
export const loadKit = () => { if (!kitP) kitP = Promise.resolve({} as Kit); return kitP; };

const SKY = { c: ["#3a4a7c", "#2a3866", "#1c2850", "#121a38", "#090e22"], e: [0, 4, 11, 24, 55] };
export const MOON_DIR = new THREE.Vector3(0.16, 0.43, -0.89).normalize();
const MOON_AZ = Math.atan2(MOON_DIR.z, MOON_DIR.x);
/** keep a gap in the trees toward the moon (seen from the clearing) */
const inMoonGap = (x: number, z: number, d: number) => d < 90 && Math.abs(((Math.atan2(z, x) - MOON_AZ + 3 * Math.PI) % (2 * Math.PI)) - Math.PI) < 0.2;
const rng = (seed: number) => { let s = seed % 2147483647 || 1; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; };

/** snow: near-white with cool blue hollows, sparkles and wind ripples */
const snowTex = () => ctex("snowField", 1024, 1024, (g, r) => {
  g.fillStyle = "#eef2f8"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 90; i++) { g.fillStyle = r() > 0.5 ? "rgba(190,205,235,0.22)" : "rgba(255,255,255,0.5)"; g.beginPath(); g.ellipse(r() * 1024, r() * 1024, 40 + r() * 140, 14 + r() * 50, r() * 3, 0, 7); g.fill(); }
  g.strokeStyle = "rgba(170,188,225,0.35)"; g.lineWidth = 3;
  for (let i = 0; i < 40; i++) { const x = r() * 1024, y = r() * 1024, w = 60 + r() * 160; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + w / 2, y - 10 - r() * 12, x + w, y + 2); g.stroke(); }
  for (let i = 0; i < 1400; i++) { g.fillStyle = r() < 0.75 ? "rgba(255,255,255,0.9)" : "rgba(150,170,215,0.5)"; g.fillRect(r() * 1024, r() * 1024, 2, 2); }
});
const barkTex = () => ctex("pineBark", 128, 256, (g, r) => {
  g.fillStyle = "#4a3a34"; g.fillRect(0, 0, 128, 256);
  for (let i = 0; i < 30; i++) { g.fillStyle = r() > 0.5 ? "rgba(0,0,0,0.25)" : "rgba(255,255,255,0.06)"; g.fillRect(r() * 128, r() * 256, 4 + r() * 6, 20 + r() * 40); }
});
/** rolling height: 0 inside the clearing, soft drifts and hills further out */
const height = (x: number, z: number) => {
  const r = Math.hypot(x, z), k = THREE.MathUtils.smoothstep(r, 7, 36);
  return k * (1.4 * Math.sin(x * 0.045 + 1.3) + 1.1 * Math.cos(z * 0.052 - 0.4) + 0.6 * Math.sin((x + z) * 0.11)) + k * 2.2
    + 0.12 * Math.sin(x * 0.9) * Math.cos(z * 0.7) * (0.3 + 0.7 * k);
};

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = []; private wides: Actor[] = [];
  private fxs: Fx[] = [];
  private sun: THREE.DirectionalLight; private hemi: THREE.HemisphereLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#000", 25, 420);
  private add2: Particles; private snow: Particles; private starPts: Particles; private glows: Glows;
  private moon: THREE.Group;
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();
  private sunCache = new Map<number, THREE.Vector3>();
  constructor(kit: Kit) {
    void kit;
    const R = this.root;
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() },
        c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el));
          c = mix(c, c2, smoothstep(e.x, e.y, el)); c = mix(c, c3, smoothstep(e.y, e.z, el)); c = mix(c, c4, smoothstep(e.z, e.w, el));
          gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(4000, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK); R.add(this.sky);
    this.hemi = new THREE.HemisphereLight("#cfe0ff", "#5c6a9c", 0.3);
    this.sun = new THREE.DirectionalLight("#cfdcff", 1.6);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(Q().shadowMap, Q().shadowMap);
    R.add(this.hemi, this.sun, this.sun.target);
    const spr = (col: THREE.Color, tex: "radial" | "disc", order: number, addB = true) => {
      const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d")!;
      if (tex === "disc") { g.fillStyle = "#fff"; g.beginPath(); g.arc(128, 128, 124, 0, Math.PI * 2); g.fill(); g.fillStyle = "rgba(150,160,190,0.35)"; for (const [x, y, rr] of [[90, 100, 26], [160, 150, 18], [120, 175, 12]]) { g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill(); } }
      else { const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.3, "rgba(255,255,255,0.5)"); gr.addColorStop(0.6, "rgba(255,255,255,0.12)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, color: col, blending: addB ? THREE.AdditiveBlending : THREE.NormalBlending, transparent: true, depthWrite: false, depthTest: true, fog: false }));
      s.renderOrder = order; s.layers.set(NOINK); s.frustumCulled = false; return s;
    };
    this.moon = new THREE.Group();
    const mh = spr(new THREE.Color(0.45, 0.55, 0.95), "radial", -0.7); mh.scale.setScalar(380);
    const md = spr(new THREE.Color(2.2, 2.3, 2.6), "disc", -0.6, false); md.scale.setScalar(70);
    this.moon.add(mh, md); R.add(this.moon);
    const P = Q().particles;
    this.add2 = new Particles(R, Math.round(1200 * Math.max(1, P)), true);
    this.snow = new Particles(R, Math.round(4000 * Math.max(1, P)), false, 0.35);
    this.starPts = new Particles(R, 900, true, 0.8);
    this.glows = new Glows(R);
    // ---------------- the clearing ----------------
    const r = rng(7);
    const M = {
      snow: lam("jsSnow", () => ({ map: rep(snowTex(), 14, 14) })),
      cap: lam("jsCap", () => ({ color: "#eef3fb" })),
      pine: lam("jsPine", () => ({ color: "#1f3c38" })),
      pine2: lam("jsPine2", () => ({ color: "#26463e" })),
      bark: lam("jsBark", () => ({ map: barkTex() })),
      rock: lam("jsRock", () => ({ color: "#6a6e7c" })),
    };
    {
      const gnd = new THREE.PlaneGeometry(700, 700, 220, 220).rotateX(-Math.PI / 2);
      const pa = gnd.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < pa.count; i++) pa.setY(i, height(pa.getX(i), pa.getZ(i)));
      gnd.computeVertexNormals();
      const m = new THREE.Mesh(gnd, M.snow); m.receiveShadow = true; m.castShadow = false; this.root.add(m);
    }
    const near = new Batch(), far = new Batch();
    const pine = (b: Batch, x: number, z: number, h: number, seed: number) => {
      const y0 = height(x, z) - 0.2, rr = () => hh(seed, 9 + seed % 7);
      b.add(new THREE.CylinderGeometry(0.06 * h / 6, 0.12 * h / 6, 0.42 * h, 7).translate(x, y0 + 0.21 * h, z), M.bark);
      const tiers = 4 + (seed % 2), yaw = rr() * 6.28;
      for (let i = 0; i < tiers; i++) {
        const t = i / tiers, R0 = h * 0.27 * (1 - 0.78 * t) * (0.92 + 0.16 * hh(seed, i)), th = h * 0.3 * (1 - 0.35 * t), yb = y0 + h * (0.2 + 0.72 * t);
        const m = new THREE.Matrix4().makeRotationY(yaw + i * 0.7);
        b.add(new THREE.ConeGeometry(R0, th, 9, 1).translate(0, th / 2, 0).applyMatrix4(m).translate(x, yb, z), i % 2 ? M.pine2 : M.pine);
        const cs = 0.7, ch = th * 0.55; // snow cap over the upper part of each tier
        b.add(new THREE.ConeGeometry(R0 * cs, ch, 9, 1).translate(0, th - ch / 2 + 0.02 * h, 0).applyMatrix4(m).translate(x, yb, z), M.cap);
      }
    };
    let s = 1;
    for (let i = 0; i < 70; i++) { // near ring, leaving the clearing and the camera side open
      const a = r() * Math.PI * 2, d = 11 + r() * 26, x = Math.cos(a) * d, z = Math.sin(a) * d;
      if ((z > 0 && Math.abs(x) < 7 && d < 16) || inMoonGap(x, z, d)) continue;
      pine(near, x, z, 6 + r() * 7, s++);
    }
    for (let i = 0; i < 320; i++) { const a = r() * Math.PI * 2, d = 36 + r() * 170, x = Math.cos(a) * d, z = Math.sin(a) * d; if (inMoonGap(x, z, d)) continue; pine(far, x, z, 9 + r() * 12, s++); }
    // boulders + drifts at the clearing edge
    for (let i = 0; i < 9; i++) {
      const a = r() * Math.PI * 2, d = 5.5 + r() * 6, x = Math.cos(a) * d, z = Math.sin(a) * d, sc = 0.4 + r() * 0.8;
      if (z > 0 && Math.abs(x) < 4) continue;
      near.add(new THREE.DodecahedronGeometry(sc, 0).scale(1.3, 0.75, 1).translate(x, height(x, z) + sc * 0.3, z), M.rock);
      near.add(new THREE.SphereGeometry(sc * 0.95, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.25, 0.45, 0.95).translate(x, height(x, z) + sc * 0.62, z), M.cap);
    }
    for (let i = 0; i < 14; i++) {
      const a = r() * Math.PI * 2, d = 4 + r() * 12, x = Math.cos(a) * d, z = Math.sin(a) * d, sc = 0.6 + r() * 1.4;
      if (z > -1 && Math.abs(x) < 3.5) continue;
      near.add(new THREE.SphereGeometry(sc, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.6, 0.32, 1).translate(x, height(x, z) - 0.02, z), M.cap);
    }
    near.build(this.root, true); far.build(this.root, false);
    void V;
  }

  private shotSun(id: number): THREE.Vector3 {
    let v = this.sunCache.get(id);
    if (v) return v;
    const s = SHOTS[id - 1], c = camAt(id, s.a), fx0 = c.look[0] - c.pos[0], fz0 = c.look[2] - c.pos[2], n = Math.hypot(fx0, fz0) || 1;
    const fx = fx0 / n, fz = fz0 / n;
    // az measured from "behind the camera" (light along the view), + toward screen right
    const az = THREE.MathUtils.degToRad(s.sunAz), el = THREE.MathUtils.degToRad(s.sunEl);
    const rx = -fz, rz = fx; // screen-right on the ground
    const dx = -fx * Math.cos(az) + rx * Math.sin(az), dz = -fz * Math.cos(az) + rz * Math.sin(az);
    v = new THREE.Vector3(dx * Math.cos(el), Math.sin(el), dz * Math.cos(el)).normalize();
    this.sunCache.set(id, v);
    return v;
  }
  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private wide(i: number) { while (this.wides.length <= i) this.wides.push(new Actor(this.root, WIDE)); return this.wides[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene, renderH: number) {
    const t = f / FPS, s = SHOTS[id - 1], L = LIGHTS[s.light];
    const c = camAt(id, f, Q().shake);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.02; cam.far = 9000; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);
    const sunDir = this.shotSun(id);
    this.hemi.intensity = 0.3;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    const Rr = THREE.MathUtils.clamp(dist * 1.6 + 6, 10, 60);
    this.sun.position.copy(focus).addScaledVector(sunDir, 200); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 400; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...LOOK[s.light].bounce); TONE.uSat.value = LOOK[s.light].sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    CARD_K.uGain.value = 1.03 * (L.charGain ?? 1);
    const su = this.skyMat.uniforms;
    SKY.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = SKY.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(s.fog, this.fog.color); this.fog.near = s.fogNear; this.fog.far = s.fogFar;
    scene.fog = this.fog; scene.background = null;
    this.moon.position.copy(cam.position).addScaledVector(MOON_DIR, 1500);
    // falling snow around the camera (nothing closer than 1.1 m, so no giant blurred flakes)
    const flakes: Pt[] = [], NF = Math.round(3200 * Math.min(1, Q().particles)), cx = cam.position.x, cy = cam.position.y, cz = cam.position.z;
    for (let i = 0; i < NF; i++) {
      const far = i % 4 === 0, span = far ? 26 : 9, top = 9;
      const x = cx + (hh(i, 1) - 0.5) * 2 * span + 0.25 * Math.sin(t * 0.7 + i), z = cz + (hh(i, 2) - 0.5) * 2 * span + 0.2 * Math.cos(t * 0.6 + i * 1.3);
      const v = 0.55 + 0.4 * hh(i, 3), y = cy + 6 - ((t * v + hh(i, 4) * top) % top);
      const d = Math.hypot(x - cx, y - cy, z - cz); if (d < 1.1) continue;
      flakes.push({ x, y, z, s: (far ? 0.05 : 0.028) * (0.6 + 0.8 * hh(i, 5)), r: 0.95, g: 0.97, b: 1.05, a: 0.9 });
    }
    this.snow.set(flakes, cam, renderH);
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0), up = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 1);
    const st = stage(id, t, { pos: cam.position, right, up, fov: c.fov, sun: sunDir, renderH });
    this.add2.set(st.pts, cam, renderH);
    const sp: Pt[] = [];
    stars(sp, cam.position.x, cam.position.z, Math.round(500 * Math.min(1, Q().particles + 0.3)), t);
    this.starPts.set(sp, cam, renderH);
    this.glows.set(st.glows);
    // cards
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    let ai = 0, wi = 0;
    const used: Actor[] = [];
    for (const p of st.places) {
      const sc2 = p.scale ?? 1;
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y + 1.1 * sc2, p.z), 1.8 * sc2 + 1))) continue;
      const a = p.wide ? this.wide(wi++) : this.actor(ai++);
      const [w, h, k] = p.size ?? [300, 500, 0.5];
      a.r = this.pool.req(p.key, w, h, k, p.draw);
      a.mesh.visible = true;
      a.mesh.position.set(p.x, p.y, p.z);
      a.mesh.rotation.set(p.pitch ?? 0, p.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.roll ?? 0);
      a.mesh.scale.set(p.mirror ? -sc2 : sc2, sc2, sc2);
      a.mesh.castShadow = !!p.shadow || L.actorShadow;
      used.push(a);
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;
    for (let i = wi; i < this.wides.length; i++) this.wides[i].mesh.visible = false;
    let fi = 0;
    const fused: Fx[] = [];
    const lk = L.charTint, gain = (L.charGain ?? 1) * 0.92;
    for (const p of st.fx) {
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y, p.z), Math.max(Math.abs(p.w), p.h)))) continue;
      const ef = this.fx(fi++);
      const k = p.k ?? 1;
      ef.r = this.pool.req(p.key, Math.round(p.cw * k), Math.round(p.ch * k), k, p.draw);
      ef.use(!!p.soft);
      ef.mesh.visible = true;
      ef.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) ef.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      else if (p.yaw !== undefined) ef.mesh.rotation.set(0, p.yaw, p.rot ?? 0);
      else { ef.mesh.quaternion.copy(cam.quaternion); ef.mesh.rotateZ(p.rot ?? 0); }
      ef.mesh.scale.set(p.w, p.h, 1);
      if (p.hdr) ef.mat.color.setScalar(p.hdr);
      else if (p.lit) ef.mat.color.setRGB(lk[0] * gain * p.lit, lk[1] * gain * p.lit, lk[2] * gain * p.lit);
      else ef.mat.color.setScalar(1);
      ef.soft.color.copy(p.soft ? (p.hdr ? new THREE.Color(p.hdr, p.hdr, p.hdr) : new THREE.Color(1, 1, 1).multiplyScalar(Math.min(1, 0.5 + gain * 0.5) * (p.lit ?? 1))) : ef.mat.color);
      ef.soft.opacity = p.alpha ?? 1;
      ef.soft.blending = p.add ? THREE.AdditiveBlending : THREE.NormalBlending;
      fused.push(ef);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (const a of used) a.bind();
    for (const ef of fused) ef.bind();
    return focus;
  }
}
