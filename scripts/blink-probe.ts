import "./blink-stub";
import * as THREE from "three";
import { Char3DRig } from "../src/chars3d/index";
import { stage, type Api } from "../src/videos/blink/cast";
import { SHOTS, camAt, FPS } from "../src/videos/blink/story";
const rigs = new Map<string, Char3DRig>();
const ids = process.argv[2] ? process.argv[2].split(",").map(Number) : SHOTS.map((s) => s.id);
const fr = process.argv[3] ? process.argv[3].split(",").map(Number) : [0.15, 0.55, 0.9];
for (const id of ids) {
  const s = SHOTS[id - 1];
  for (const k of fr) {
    const f = Math.round(s.a + (s.b - s.a - 1) * k), t = f / FPS, c = camAt(id, f);
    const cam = new THREE.PerspectiveCamera(c.fov, 16 / 9, 0.05, 1000); cam.position.set(...c.pos); cam.lookAt(...c.look); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
    const used: { key: string; r: Char3DRig }[] = [];
    const api: Api = {
      char: (key, spec, st) => { let r = rigs.get(key + spec.name); if (!r) { r = new Char3DRig(spec); rigs.set(key + spec.name, r); } r.apply(st); r.group.updateMatrixWorld(true); if (!used.find((u) => u.key === key)) used.push({ key, r }); else used.find((u) => u.key === key)!.r = r; return r; },
      mirror: () => {}, fly: () => {}, focus: () => {}, lamp: () => {}, glows: [], pts: [], flags: {},
    };
    stage(id, t, api, cam.position);
    const out: string[] = [];
    for (const { key, r } of used) {
      const h = r.headWorld(); const ndc = h.clone().project(cam);
      const inF = Math.abs(ndc.x) < 1 && Math.abs(ndc.y) < 1 && ndc.z < 1;
      r.head.updateWorldMatrix(true, false);
      const fwd = new THREE.Vector3(0, 0, 1).transformDirection(r.head.matrixWorld);
      const toCam = cam.position.clone().sub(h).normalize();
      const ang = Math.round(THREE.MathUtils.radToDeg(Math.acos(Math.max(-1, Math.min(1, fwd.dot(toCam))))));
      const dist = h.distanceTo(cam.position);
      // blocked by another head (sphere r ~ 0.55 * head width)?
      let blk = "";
      for (const o of used) { if (o.key === key) continue; const oh = o.r.headWorld(), rad = o.r.dims.hw * 0.55 * (o.r.group.scale.x || 1);
        const ray = new THREE.Ray(cam.position.clone(), h.clone().sub(cam.position).normalize()); const dOh = oh.distanceTo(cam.position);
        if (dOh < dist - 0.05 && ray.distanceToPoint(oh) < rad) blk += o.key + " "; }
      out.push(`${key}:${inF ? "IN" : "out"} h(${h.x.toFixed(2)},${h.y.toFixed(2)},${h.z.toFixed(2)}) f(${fwd.x.toFixed(2)},${fwd.y.toFixed(2)},${fwd.z.toFixed(2)}) d${dist.toFixed(2)} face${ang}${blk ? " BLOCK(" + blk.trim() + ")" : ""} ndc(${ndc.x.toFixed(2)},${ndc.y.toFixed(2)})`);
    }
    console.log(`S${id} f${f} k${k}: ` + (out.join(" | ") || "(nobody)"));
  }
}
