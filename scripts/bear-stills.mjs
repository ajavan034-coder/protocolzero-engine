// usage: node scripts/berserk-stills.mjs <outPrefix> <frame,frame,...> [scale]   (bundles once, swangle, low-quality props)
import fs from "node:fs";
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition, openBrowser } from "@remotion/renderer";
const [prefix, frames, scale = "0.33"] = process.argv.slice(2);
const chromiumOptions = { gl: process.env.GL || (process.platform === "win32" ? "angle" : "swangle") }; // Windows GPU: angle; Linux sandbox: swangle (override with GL=...)
const inputProps = { quality: { dpr: Number(scale), msaa: 0, shadowMap: 2048, particles: 1 } };
const t0 = Date.now();
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts"), publicDir: path.resolve("public") });
console.log("bundled", ((Date.now() - t0) / 1000).toFixed(1) + "s");
const browser = await openBrowser("chrome", { chromiumOptions });
const composition = await selectComposition({ puppeteerInstance: browser, serveUrl, id: process.env.COMP || "BearShort", inputProps, chromiumOptions, timeoutInMilliseconds: 400000 });
const onBrowserLog = (l) => { if (l.type === "error" || l.type === "warning") console.log(`[${l.type}]`, l.text.slice(0, 400)); };
fs.mkdirSync(path.dirname(prefix), { recursive: true });
for (const f of frames.split(",").map(Number)) {
  const t1 = Date.now();
  try {
    await renderStill({ composition, serveUrl, frame: f, output: `${prefix}${f}.jpg`, imageFormat: "jpeg", jpegQuality: 90, scale: Number(scale),
      inputProps, chromiumOptions, timeoutInMilliseconds: 400000, onBrowserLog, puppeteerInstance: browser });
    console.log("still", f, ((Date.now() - t1) / 1000).toFixed(1) + "s");
  } catch (e) { console.log("FAIL", f, String(e).slice(0, 800)); }
}
await browser.close({ silent: true });
fs.rmSync(serveUrl.replace("file://", ""), { recursive: true, force: true });
