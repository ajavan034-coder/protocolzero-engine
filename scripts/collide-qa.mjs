// Character <-> world collision QA (chars3d/colliders.ts). Numeric, no WebGL: builds the video's real World (canvas
// stubbed) in node, runs world.update() for every frame of every shot and measures, per visible character, how deep any
// body part (head incl. hair/hat, torso, pelvis/skirt, legs, feet, arms, hands) sits inside a world collider.
//   node scripts/collide-qa.mjs --video=minotaur [--every=1] [--shots=4,7,27] [--min=0.02] [--json=out/collide-qa/minotaur.json]
// Each frame is evaluated twice: BEFORE (world collision switched off, i.e. the raw staging) and AFTER (default on).
// pop = how much MORE a character moves per frame with collision than its raw staging (a snap / slide jump).
// A "hit" = one character in one frame with a part deeper than --min (default 2 cm). Classes:
//   body = head / torso / legs / feet in a wall or prop; limb = arm / hand; overhead = the head in a lintel / awning /
//   beam above the neck (the root is never shoved by those: reported only); opted = characters the stage opted out.
// Works for videos with world.ts {World} + story.ts {SHOTS, FPS}. Exit code 1 when AFTER still has body / limb hits.
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { execFileSync } from "node:child_process";

const args = process.argv.slice(2);
const flag = (k) => { const a = args.find((x) => x.startsWith(`--${k}=`)); return a ? a.split("=").slice(1).join("=") : undefined; };
const video = flag("video") ?? "minotaur", every = Number(flag("every") ?? 1), min = Number(flag("min") ?? 0.02);
const shots = flag("shots") ? flag("shots").split(",").map(Number) : null;
const json = flag("json") ?? `out/collide-qa/${video}.json`;
const World = video === "minotaur" || video === "bear" ? "World" : "World";

const banner = `const __U = new Proxy(function () {}, { get: (_t, k) => (k === "data" ? new Uint8ClampedArray(4) : k === Symbol.toPrimitive ? () => 0 : k === "length" ? 0 : k === "width" || k === "height" ? 4 : __U), apply: () => __U, construct: () => __U, set: () => true });
globalThis.document = { createElement: () => ({ width: 4, height: 4, getContext: () => __U, style: {}, addEventListener() {} }), createElementNS: () => ({ width: 4, height: 4, getContext: () => __U, style: {} }) };
globalThis.Image = function () { return { addEventListener() {} }; };`;
const entry = `
import * as THREE from "three";
import { setWorldCollideGlobal } from "./src/chars3d/colliders";
import * as S from "./src/videos/${video}/story";
import { ${World} as W } from "./src/videos/${video}/world";
const MIN = ${min}, EVERY = ${every}, ONLY = ${JSON.stringify(shots)};
const world = new W({}), scene = new THREE.Scene(); scene.add(world.root);
const pool = world.chars, cam = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.05, 9000);
console.log("colliders:", pool.colliders ? pool.colliders.size : 0);
const cls = (h) => (h.overhead ? "overhead" : h.part.startsWith("arm") ? "limb" : "body");
const res = { video: "${video}", min: MIN, shots: [], ms: { before: 0, after: 0 }, frames: 0 };
const snap = [];
const sig = (w = world) => { const o = []; for (const [k, r] of w.chars.rigs) if (w.chars.used.has(k) && r.group.visible) { const p = r.group.getWorldPosition(new THREE.Vector3()), h = r.handWorld("R"); o.push(k + ":" + [p.x, p.z, h.x, h.y, h.z].map((v) => v.toFixed(5)).join(",")); } return o.sort().join(" "); };
const evalFrame = (id, f, on) => {
  setWorldCollideGlobal(on);
  const t0 = performance.now(); world.update(id, f, cam, scene, 1920); const dt = performance.now() - t0;
  const rows = [];
  for (const [key, r] of pool.rigs) {
    if (!pool.used.has(key) || !r.group.visible) continue;
    const opted = r.lastWorldReq === "off";
    const hits = r.worldCheck(pool.colliders);
    const worst = {};
    for (const h of hits) { const c = opted ? "opted" : cls(h); if (!worst[c] || h.depth > worst[c].depth) worst[c] = { depth: h.depth, part: h.part, tag: h.col.tag }; }
    const g = r.group.getWorldPosition(new THREE.Vector3());
    rows.push({ key, worst, push: r.lastWorld.push.length(), slid: r.lastWorld.slid, limbs: r.lastWorld.limbs.length, snapped: r.lastWorld.snapped, pos: g });
  }
  return { rows, dt };
};
for (const s of S.SHOTS) {
  if (ONLY && !ONLY.includes(s.id)) continue;
  const sh = { id: s.id, frames: 0, before: { body: 0, limb: 0, overhead: 0, opted: 0 }, after: { body: 0, limb: 0, overhead: 0, opted: 0 }, worstBefore: null, worstAfter: null, maxPush: 0, maxSlide: 0, limbFix: 0, snapped: 0 };
  let prevOff = new Map(); sh.pop = 0;
  for (let f = s.a; f < s.b; f += EVERY) {
    sh.frames++; res.frames++;
    let rawPos = new Map();
    for (const on of [false, true]) {
      const { rows, dt } = evalFrame(s.id, f, on); res.ms[on ? "after" : "before"] += dt;
      if (!on) for (const r of rows) rawPos.set(r.key, r.pos.clone());
      else { const cur = new Map(); for (const r of rows) { const rp = rawPos.get(r.key); if (!rp) continue; const off = { a: r.pos.clone(), r: rp.clone() }; cur.set(r.key, off); const po = prevOff.get(r.key); if (po) { const j = Math.max(0, off.a.clone().sub(po.a).setY(0).length() - off.r.clone().sub(po.r).setY(0).length()) / EVERY; if (j > sh.pop) { sh.pop = j; sh.popAt = r.key + "@" + f; } } } prevOff = cur; }
      const tgt = on ? sh.after : sh.before;
      for (const r of rows) {
        for (const c in r.worst) {
          const w = r.worst[c]; if (w.depth <= MIN) continue; tgt[c]++;
          const key = on ? "worstAfter" : "worstBefore";
          if (c !== "overhead" && c !== "opted" && (!sh[key] || w.depth > sh[key].depth)) sh[key] = { f, char: r.key, ...w, cls: c };
        }
        if (on) { sh.maxPush = Math.max(sh.maxPush, r.push); if (r.slid > sh.maxSlide) { sh.maxSlide = r.slid; sh.slideAt = r.key + "@" + f; } sh.limbFix += r.limbs ? 1 : 0; sh.snapped += r.snapped ? 1 : 0; }
      }
      if (on === !process.env.DET_OFF && (f * 7919) % 97 === 0) snap.push({ id: s.id, f, sig: sig() });
    }
  }
  res.shots.push(sh);
  const fmt = (o) => "body " + String(o.body).padStart(4) + "  limb " + String(o.limb).padStart(4) + "  overhead " + String(o.overhead).padStart(3) + (o.opted ? "  opted " + o.opted : "");
  const ww = (w) => (w ? (w.depth * 100).toFixed(1) + "cm " + w.char + "." + w.part + " in " + w.tag + " f=" + w.f : "-");
  console.log(("shot " + s.id).padEnd(8) + " frames " + String(sh.frames).padStart(4) + " | BEFORE " + fmt(sh.before) + " | AFTER " + fmt(sh.after) + " | worst before " + ww(sh.worstBefore) + " | worst after " + ww(sh.worstAfter) + " | push<=" + (sh.maxPush * 100).toFixed(0) + "cm slide<=" + (sh.maxSlide * 100).toFixed(0) + "cm" + (sh.maxSlide > 0.3 ? "(" + sh.slideAt + ")" : "") + " pop<=" + (sh.pop * 100).toFixed(1) + "cm/f" + (sh.pop > 0.03 ? "(" + sh.popAt + ") POP" : "") + " limbFix " + sh.limbFix + (sh.snapped ? " snapped " + sh.snapped : ""));
}
// determinism: the sampled frames rendered alone in a FRESH world must match the sequential pass exactly
let det = 0;
for (const x of snap) { setWorldCollideGlobal(process.env.DET_OFF ? false : true); const w2 = new W({}), sc2 = new THREE.Scene(); sc2.add(w2.root); w2.update(x.id, x.f, new THREE.PerspectiveCamera(40, 1080 / 1920, 0.05, 9000), sc2, 1920); if (sig(w2) !== x.sig) { det++; console.log("NONDETERMINISTIC shot " + x.id + " f=" + x.f); } }
console.log("determinism: " + snap.length + " sampled frames re-rendered alone in a fresh world, " + det + " differ");
res.determinism = { sampled: snap.length, differ: det };
const tot = (k, c) => res.shots.reduce((a, s) => a + s[k][c], 0);
res.total = { before: { body: tot("before", "body"), limb: tot("before", "limb"), overhead: tot("before", "overhead"), opted: tot("before", "opted") }, after: { body: tot("after", "body"), limb: tot("after", "limb"), overhead: tot("after", "overhead"), opted: tot("after", "opted") } };
console.log("\\nTOTAL char-frames with penetration > " + (MIN * 100) + " cm over " + res.frames + " frames (every " + EVERY + "):");
console.log("  BEFORE body " + res.total.before.body + "  limb " + res.total.before.limb + "  overhead " + res.total.before.overhead + "  opted " + res.total.before.opted);
console.log("  AFTER  body " + res.total.after.body + "  limb " + res.total.after.limb + "  overhead " + res.total.after.overhead + "  opted " + res.total.after.opted);
console.log("  world.update cost: before " + (res.ms.before / res.frames).toFixed(2) + " ms/frame, after " + (res.ms.after / res.frames).toFixed(2) + " ms/frame");
require("fs").mkdirSync(require("path").dirname(${JSON.stringify(json)}), { recursive: true });
require("fs").writeFileSync(${JSON.stringify(json)}, JSON.stringify(res, null, 1));
process.exitCode = res.total.after.body + res.total.after.limb ? 1 : 0;
`;
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "colqa-")), out = path.join(tmp, "qa.cjs");
const esbuild = await import("esbuild");
await esbuild.build({ stdin: { contents: entry, resolveDir: process.cwd(), loader: "ts", sourcefile: "collide-qa-entry.ts" }, bundle: true, platform: "node", outfile: out, logLevel: "error", banner: { js: banner }, loader: { ".png": "empty", ".glb": "empty" } });
try { execFileSync(process.execPath, [out], { stdio: "inherit" }); } catch { process.exitCode = 1; }
fs.rmSync(tmp, { recursive: true, force: true });
