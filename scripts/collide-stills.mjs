// Before / after stills for the world-collision layer (chars3d/colliders.ts): renders each frame twice, with
// --props chars3dCollide:false (BEFORE) and default (AFTER), and prints the render time of each still.
//   REMOTION_TMP=... node scripts/collide-stills.mjs --comp=MinotaurShort --frames=852,2021 [--scale=0.5] [--out=out/collide/mino_]
// Writes <out><frame>_before.jpg / <out><frame>_after.jpg. GL: swangle (Linux) / angle (Windows), override with GL=.
import fs from "node:fs";
import path from "node:path";
const args = process.argv.slice(2);
const flag = (k) => { const a = args.find((x) => x.startsWith(`--${k}=`)); return a ? a.split("=").slice(1).join("=") : undefined; };
const comp = flag("comp") ?? "MinotaurShort", frames = (flag("frames") ?? "0").split(",").map(Number), scale = Number(flag("scale") ?? 0.5);
const prefix = flag("out") ?? `out/collide/${comp}_`;
const { bundle } = await import("@remotion/bundler");
const { renderStill, selectComposition, openBrowser } = await import("@remotion/renderer");
const chromiumOptions = { gl: process.env.GL || (process.platform === "win32" ? "angle" : "swangle") };
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts"), publicDir: path.resolve("public") });
const browser = await openBrowser("chrome", { chromiumOptions });
fs.mkdirSync(path.dirname(prefix), { recursive: true });
const base = { quality: { dpr: scale, msaa: 0, shadowMap: 2048, particles: 1 } };
for (const f of frames) for (const [tag, extra] of [["before", { chars3dCollide: false }], ["after", {}]]) {
  const inputProps = { ...base, ...extra };
  const composition = await selectComposition({ puppeteerInstance: browser, serveUrl, id: comp, inputProps, chromiumOptions, timeoutInMilliseconds: 400000 });
  const out = `${prefix}${f}_${tag}.jpg`, t0 = Date.now();
  try {
    await renderStill({ composition, serveUrl, frame: f, output: out, imageFormat: "jpeg", jpegQuality: 90, scale, inputProps, chromiumOptions, timeoutInMilliseconds: 400000, puppeteerInstance: browser,
      onBrowserLog: (l) => { if (l.text.includes("[chars3d]") || l.type === "error") console.log(`  [${l.type}]`, l.text.slice(0, 240)); } });
    console.log(`still ${comp} f=${f} ${tag} ${((Date.now() - t0) / 1000).toFixed(1)}s ${out}`);
  } catch (e) { console.log("FAIL", f, tag, String(e).slice(0, 600)); }
}
await browser.close({ silent: true });
fs.rmSync(serveUrl.replace("file://", ""), { recursive: true, force: true });
