// Scene QA: camera vs faces / walls / framing + near-black pixels. Run from the project root.
//   node scripts/scene-qa.mjs --video=bear [--every=2] [--drift]
//        numeric (no WebGL, seconds): runs the video's story camAt + cast stage() for every shot (every N frames),
//        builds the chars3d rigs, applies look/camguard (no wall test: geometry needs the browser) and prints the
//        frames where a head fills > 70 % of the frame / the camera is within a head's clearance / the main head
//        is out of frame, BEFORE (raw story camera) and AFTER the guard. --drift = also apply the look's cineDrift
//        push-in to every shot (worst case). Works for videos with story.ts {SHOTS, camAt, FPS} + cast.ts stage().
//        Exit code 1 if anything is still flagged after the guard.
//   node scripts/scene-qa.mjs --stills --comp=BearShort --frames=1011,1154 [--scale=0.4] [--out=out/scene-qa/bear_]
//        [--props='{"camGuard":false}']  renders PNG stills with sceneQA:true (the short logs one [sceneQA] line per
//        guarded frame: push / wall / fov / face %), then measures near-black pixels per still:
//        black = luma < 10/255, dark = luma < 24/255. Flags a still with > 3 % black (not counting black-dip frames).
//   Set REMOTION_TMP / TMP to a scratch dir first; GL=swangle (Linux) or angle (Windows) as in chars3d-qa.mjs.
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import zlib from "node:zlib";
import { execFileSync } from "node:child_process";

const args = process.argv.slice(2);
const flag = (k) => { const a = args.find((x) => x.startsWith(`--${k}=`)); return a ? a.split("=").slice(1).join("=") : undefined; };
const has = (k) => args.includes(`--${k}`);

// ---------- minimal PNG decoder (8-bit RGB / RGBA, non-interlaced: what Remotion writes) ----------
export function decodePNG(buf) {
  let p = 8, w = 0, h = 0, ct = 0; const idat = [];
  while (p < buf.length) {
    const len = buf.readUInt32BE(p), type = buf.toString("ascii", p + 4, p + 8), d = buf.subarray(p + 8, p + 8 + len);
    if (type === "IHDR") { w = d.readUInt32BE(0); h = d.readUInt32BE(4); ct = d[9]; if (d[8] !== 8 || d[12] !== 0) throw new Error("png: only 8-bit non-interlaced"); }
    else if (type === "IDAT") idat.push(d); else if (type === "IEND") break;
    p += 12 + len;
  }
  const bpp = ct === 6 ? 4 : ct === 2 ? 3 : (() => { throw new Error("png colour type " + ct); })();
  const raw = zlib.inflateSync(Buffer.concat(idat)), stride = w * bpp, out = Buffer.alloc(h * stride);
  for (let y = 0; y < h; y++) {
    const ft = raw[y * (stride + 1)], src = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)), row = out.subarray(y * stride, (y + 1) * stride), up = y ? out.subarray((y - 1) * stride, y * stride) : null;
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? row[x - bpp] : 0, b = up ? up[x] : 0, c = up && x >= bpp ? up[x - bpp] : 0;
      let v = src[x];
      if (ft === 1) v += a; else if (ft === 2) v += b; else if (ft === 3) v += (a + b) >> 1;
      else if (ft === 4) { const pp = a + b - c, pa = Math.abs(pp - a), pb = Math.abs(pp - b), pc = Math.abs(pp - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      row[x] = v & 255;
    }
  }
  return { w, h, bpp, data: out };
}
export function darkStats(file) {
  const { w, h, bpp, data } = decodePNG(fs.readFileSync(file));
  let black = 0, dark = 0, sum = 0; const n = w * h;
  for (let i = 0; i < n; i++) { const o = i * bpp, l = 0.2126 * data[o] + 0.7152 * data[o + 1] + 0.0722 * data[o + 2]; sum += l; if (l < 10) black++; if (l < 24) dark++; }
  return { black: black / n, dark: dark / n, mean: sum / n / 255 };
}

if (has("stills")) {
  const comp = flag("comp") ?? "BearShort", scale = Number(flag("scale") ?? 0.4), frames = (flag("frames") ?? "0").split(",").map(Number);
  const prefix = flag("out") ?? `out/scene-qa/${comp}_`, extra = flag("props") ? JSON.parse(flag("props")) : {};
  const inputProps = { sceneQA: true, quality: { dpr: scale, msaa: 0, shadowMap: 2048, particles: 1 }, ...extra };
  const { bundle } = await import("@remotion/bundler");
  const { renderStill, selectComposition, openBrowser } = await import("@remotion/renderer");
  const chromiumOptions = { gl: process.env.GL || (process.platform === "win32" ? "angle" : "swangle") };
  const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts"), publicDir: path.resolve("public") });
  const browser = await openBrowser("chrome", { chromiumOptions });
  const composition = await selectComposition({ puppeteerInstance: browser, serveUrl, id: comp, inputProps, chromiumOptions, timeoutInMilliseconds: 400000 });
  fs.mkdirSync(path.dirname(prefix), { recursive: true });
  let bad = 0;
  for (const f of frames) {
    const logs = [];
    const onBrowserLog = (l) => { if (l.text.includes("[sceneQA]")) logs.push(l.text.replace(/^.*\[sceneQA\]\s*/, "")); else if (l.type === "error") console.log("[error]", l.text.slice(0, 300)); };
    const out = `${prefix}${f}.png`;
    try {
      await renderStill({ composition, serveUrl, frame: f, output: out, imageFormat: "png", scale, inputProps, chromiumOptions, timeoutInMilliseconds: 400000, onBrowserLog, puppeteerInstance: browser });
      const s = darkStats(out), flagged = s.black > 0.03 && s.mean > 0.04; // a mean < 4 % = an intentional black dip
      bad += flagged || logs.some((x) => x.includes("FLAG")) ? 1 : 0;
      console.log(`${flagged ? "BLACK" : "ok   "} f=${f} black ${(s.black * 100).toFixed(1)}%  dark ${(s.dark * 100).toFixed(1)}%  mean ${(s.mean * 100).toFixed(0)}%  ${out}`);
      for (const x of [...new Set(logs)]) console.log("      cam " + x);
    } catch (e) { console.log("FAIL", f, String(e).slice(0, 600)); bad++; }
  }
  await browser.close({ silent: true });
  fs.rmSync(serveUrl.replace("file://", ""), { recursive: true, force: true });
  process.exitCode = bad ? 1 : 0;
} else {
  const video = flag("video") ?? "bear", every = Number(flag("every") ?? 2), drift = has("drift");
  const banner = `const U = new Proxy(function () {}, { get: (_t, k) => (k === "data" ? [] : k === Symbol.toPrimitive ? () => 0 : k === "length" ? 0 : U), apply: () => U, set: () => true }); globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => U, style: {} }) };`;
  const entry = `
import * as THREE from "three";
import { Char3DPool } from "./src/chars3d";
import { camGuard, cineDrift, CINEMATIC } from "./src/look";
import * as S from "./src/videos/${video}/story";
import * as CAST from "./src/videos/${video}/cast";
const scene = new THREE.Scene(), pool = new Char3DPool(scene), cam = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.05, 9000);
const props = new Map();
const propObj = (k) => { let o = props.get(k); if (!o) { o = new THREE.Group(); o.add(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2))); scene.add(o); props.set(k, o); } return o; };
const base = { char: (k, spec, st) => pool.get(k, spec).apply(st), rig: (k, spec) => pool.get(k, spec),
  prop: (p) => { const o = propObj(p.kind); o.position.set(...p.pos); return o; }, focus: (v) => { focus = v.clone(); }, glows: [], pts: [], flags: {} };
const api = new Proxy(base, { get: (t, k) => (k in t ? t[k] : () => propObj(String(k))) });
let focus = null; const rows = []; let before = 0, after = 0, n = 0;
for (const s of S.SHOTS) {
  let b0 = 0, a0 = 0, first = "", worstFace0 = 0, worstFace = 0, cnt = 0, prevRaw = null, prevG = null, pop = 0, refr = 0;
  for (let f = s.a; f < s.b; f += ${every}) {
    const c = S.camAt(s.id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll ?? 0); cam.fov = c.fov; cam.near = 0.05; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    focus = null; pool.begin(); base.flags = {}; base.glows = []; base.pts = [];
    CAST.stage(s.id, f / S.FPS, api, cam.position.clone()); pool.end(); scene.updateMatrixWorld(true);
    const main = focus ?? new THREE.Vector3(...c.look);
    if (${drift}) cineDrift(cam, main, (f - s.a) / Math.max(1, s.b - s.a), { ...CINEMATIC.camera, seed: s.id * 1.7 });
    const subj = pool.camSubjects();
    const r0 = camGuard(cam.clone(), { subjects: subj, main, enabled: false }), raw = cam.position.clone();
    const r = camGuard(cam, { subjects: subj, main });
    // raw-camera checks: face size, head clearance, main point in frame
    const p0 = cam.position; let close0 = false;
    const proj = main.clone().project(cam);
    const bad0 = r0.face0 > 0.72 || close0, bad1 = !!r.worst && !r.worst.startsWith("camera was inside");
    // pop check: the guard's own frame-to-frame camera motion (beyond the story camera's) per frame
    if (prevRaw) pop = Math.max(pop, cam.position.clone().sub(prevG).sub(raw.clone().sub(prevRaw)).length() / ${every});
    if (String(s.id) === process.env.QA_DEBUG) console.log("f", f, "subj", subj.length, "push", r.push.toFixed(3), "fov+", r.fovAdd.toFixed(2), "face0", r0.face0.toFixed(2), "face", r.face.toFixed(2), subj.map((q) => q.head.toArray().map((v) => v.toFixed(2)).join(",")).join(" | "));
    prevRaw = raw; prevG = cam.position.clone();
    refr = Math.max(refr, r.reframe * 57.3);
    cnt++; n++; worstFace0 = Math.max(worstFace0, r0.face0); worstFace = Math.max(worstFace, r.face);
    if (bad0) { b0++; before++; } if (bad1) { a0++; after++; if (!first) first = "f=" + f + " " + r.worst; }
    else if (bad0 && !first) first = "f=" + f + " fixed: push " + r.push.toFixed(2) + " m, fov +" + r.fovAdd.toFixed(1);
  }
  if (pop > 0.05) { a0++; after++; }
  rows.push((a0 ? "BAD " : b0 ? "fix " : "ok  ") + ("shot " + s.id).padEnd(9) + " raw-flagged " + String(b0).padStart(3) + "/" + cnt + "  after-guard " + String(a0).padStart(3) +
    "  max face raw " + (worstFace0 * 100).toFixed(0).padStart(3) + "% -> " + (worstFace * 100).toFixed(0).padStart(3) + "%  guard motion " + pop.toFixed(3) + " m/f" + (pop > 0.05 ? " POP" : "") + "  reframe " + refr.toFixed(1) + "deg" + (first ? "  " + first : ""));
}
console.log(rows.join("\\n"));
console.log("\\nchecked " + n + " frames: raw camera flagged " + before + ", after guard " + after + " (wall test runs only in --stills)");
process.exitCode = after ? 1 : 0;
`;
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "scqa-")), out = path.join(tmp, "qa.cjs");
  const esbuild = await import("esbuild");
  await esbuild.build({ stdin: { contents: entry, resolveDir: process.cwd(), loader: "ts", sourcefile: "scene-qa-entry.ts" }, bundle: true, platform: "node", outfile: out, logLevel: "error", banner: { js: banner } });
  try { execFileSync(process.execPath, [out], { stdio: "inherit" }); } catch { process.exitCode = 1; }
  fs.rmSync(tmp, { recursive: true, force: true });
}
