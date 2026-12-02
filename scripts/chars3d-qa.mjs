// chars3d QA. Three modes (run from the project root):
//   node scripts/chars3d-qa.mjs                      numeric check (no WebGL, ~seconds): every QA scene (src/chars3d/qaScenes.ts)
//                                                     and every named pose x the sample cast, sampled over time; prints the
//                                                     frames where a hand/forearm is inside the body/head, a hand covers the
//                                                     face, or a guard had to correct something hard. Exit code 1 if any.
//   node scripts/chars3d-qa.mjs --stills [frames] [scale]
//                                                     renders the Chars3DQA contact sheet (default frames 12,42,72, scale 0.5; GL=angle on Windows by default)
//                                                     to out/chars3d-qa/qa_<frame>.jpg (swangle; set REMOTION_TMP/TMP first)
//   node scripts/chars3d-qa.mjs --comp=BearShort --frames=100,400 [--scale=0.33] [--out=out/qa/bear_]
//                                                     renders frames of ANY composition with --props chars3dQA:true: the
//                                                     Char3DPool of the short logs [chars3dQA] lines for flagged rigs.
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { execFileSync } from "node:child_process";

const args = process.argv.slice(2);
const flag = (k) => { const a = args.find((x) => x.startsWith(`--${k}=`)); return a ? a.split("=").slice(1).join("=") : undefined; };

async function renderFrames(comp, frames, scale, prefix, inputProps) {
  const { bundle } = await import("@remotion/bundler");
  const { renderStill, selectComposition, openBrowser } = await import("@remotion/renderer");
  const chromiumOptions = { gl: process.env.GL || (process.platform === "win32" ? "angle" : "swangle") }; // Windows GPU: angle; Linux sandbox: swangle (override with GL=...)
  const t0 = Date.now();
  const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts"), publicDir: path.resolve("public") });
  console.log("bundled", ((Date.now() - t0) / 1000).toFixed(1) + "s");
  const browser = await openBrowser("chrome", { chromiumOptions });
  const composition = await selectComposition({ puppeteerInstance: browser, serveUrl, id: comp, inputProps, chromiumOptions, timeoutInMilliseconds: 400000 });
  const onBrowserLog = (l) => { if (l.text.includes("[chars3dQA]") || l.type === "error") console.log(`[${l.type}]`, l.text.slice(0, 400)); };
  fs.mkdirSync(path.dirname(prefix), { recursive: true });
  for (const f of frames) {
    const t1 = Date.now();
    try {
      await renderStill({ composition, serveUrl, frame: f, output: `${prefix}${f}.jpg`, imageFormat: "jpeg", jpegQuality: 90, scale, inputProps, chromiumOptions, timeoutInMilliseconds: 400000, onBrowserLog, puppeteerInstance: browser });
      console.log("still", f, `${prefix}${f}.jpg`, ((Date.now() - t1) / 1000).toFixed(1) + "s");
    } catch (e) { console.log("FAIL", f, String(e).slice(0, 800)); }
  }
  await browser.close({ silent: true });
  fs.rmSync(serveUrl.replace("file://", ""), { recursive: true, force: true });
}

if (args[0] === "--stills") {
  const frames = (args[1] && !args[1].startsWith("--") ? args[1] : "12,42,72").split(",").map(Number);
  const scale = Number(args[2] ?? 0.5);
  await renderFrames("Chars3DQA", frames, scale, "out/chars3d-qa/qa_", { quality: { dpr: scale, msaa: 0, shadowMap: 2048, particles: 1 } });
} else if (flag("comp")) {
  const scale = Number(flag("scale") ?? 0.33);
  await renderFrames(flag("comp"), (flag("frames") ?? "0").split(",").map(Number), scale, flag("out") ?? `out/chars3d-qa/${flag("comp")}_`, { chars3dQA: true, quality: { dpr: scale, msaa: 0, shadowMap: 2048, particles: 1 } });
} else {
  // numeric: bundle a tiny node entry with esbuild (canvas stubbed: the rigs build, nothing renders)
  const entry = `
const ctx = new Proxy({}, { get: (_t, k) => (k === "canvas" ? {} : () => ({ data: [] })), set: () => true });
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx, style: {} }) };
import * as THREE from "three";
import { Char3DRig } from "./src/chars3d/rig";
import { SAMPLE_CAST } from "./src/chars3d/presets";
import { POSES } from "./src/chars3d/types";
import { QA_SCENES, makeQAProps } from "./src/chars3d/qaScenes";
import { checkRig } from "./src/chars3d/qa";
const scene = new THREE.Scene(), P = makeQAProps(); for (const k in P) scene.add(P[k]);
const rigs = new Map(); const rig = (key, spec) => { let r = rigs.get(key); if (!r) { r = new Char3DRig(spec); scene.add(r.group); rigs.set(key, r); } return r; };
const ts = []; for (let i = 0; i < 45; i++) ts.push(i / 15);
let bad = 0, total = 0; const rows = [];
for (const sc of QA_SCENES) {
  const o = new THREE.Vector3(0, 0, 0); let worst = null, n = 0, fixedN = 0;
  for (const t of ts) for (const c of sc.chars(t, o, P)) {
    const r = rig(c.key, c.spec); r.apply(c.st); const q = checkRig(r); total++; fixedN += q.fixed.length ? 1 : 0;
    if (q.bad) { n++; if (!worst) worst = "t=" + t.toFixed(2) + " " + q.worst; }
  }
  bad += n; rows.push((n ? "BAD " : "ok  ") + sc.name.padEnd(52) + " flagged " + String(n).padStart(2) + "/" + ts.length + "  guard-corrected " + String(fixedN).padStart(2) + (worst ? "  first: " + worst : ""));
}
for (const spec of SAMPLE_CAST) for (const p of POSES) {
  const r = rig("pose" + spec.name, spec); let n = 0, worst = null, fixedN = 0;
  for (const t of ts) { r.apply({ t, pose: p }); const q = checkRig(r); total++; fixedN += q.fixed.length ? 1 : 0; if (q.bad) { n++; if (!worst) worst = "t=" + t.toFixed(2) + " " + q.worst; } }
  bad += n; if (n || fixedN) rows.push((n ? "BAD " : "ok  ") + (spec.name + " / " + p).padEnd(52) + " flagged " + String(n).padStart(2) + "/" + ts.length + "  guard-corrected " + String(fixedN).padStart(2) + (worst ? "  first: " + worst : ""));
}
console.log(rows.join("\\n"));
console.log("\\nchecked " + total + " rig-frames, flagged " + bad);
process.exitCode = bad ? 1 : 0;
`;
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "c3qa-")), out = path.join(tmp, "qa.cjs");
  const esbuild = await import("esbuild"); // esbuild's JS API (works on Windows too; it ships with Remotion)
  await esbuild.build({ stdin: { contents: entry, resolveDir: process.cwd(), loader: "ts", sourcefile: "qa-entry.ts" }, bundle: true, platform: "node", outfile: out, logLevel: "error" });
  try { execFileSync(process.execPath, [out], { stdio: "inherit" }); } catch { process.exitCode = 1; }
  fs.rmSync(tmp, { recursive: true, force: true });
}
