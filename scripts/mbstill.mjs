// usage: node mbstill.mjs <entry> <compId> <outDir> <jobsJson> [scale]
//   jobsJson: [{"name":"x","frame":10,"props":{...}}, ...]   bundles once, swangle, PNG
import fs from "node:fs";
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
const [entry, id, outDir, jobsJson, scale = "1"] = process.argv.slice(2);
const jobs = JSON.parse(jobsJson);
const chromiumOptions = { gl: process.env.GL || (process.platform === "win32" ? "angle" : "swangle") }; // Windows GPU: angle; Linux sandbox: swangle (override with GL=...)
const t0 = Date.now();
const serveUrl = await bundle({ entryPoint: path.resolve(entry), publicDir: path.resolve("public") });
console.log("bundled", ((Date.now() - t0) / 1000).toFixed(1) + "s");
fs.mkdirSync(outDir, { recursive: true });
const onBrowserLog = (l) => { if (l.type === "error" || l.type === "warning") console.log(`[${l.type}]`, l.text.slice(0, 400)); };
for (const j of jobs) {
  const t1 = Date.now();
  try {
    const composition = await selectComposition({ serveUrl, id, inputProps: j.props, chromiumOptions, timeoutInMilliseconds: Number(process.env.MB_TIMEOUT || 400000) });
    await renderStill({ composition, serveUrl, frame: j.frame, output: path.join(outDir, j.name + ".png"), imageFormat: "png", scale: Number(scale),
      inputProps: j.props, chromiumOptions, timeoutInMilliseconds: Number(process.env.MB_TIMEOUT || 400000), onBrowserLog });
    console.log("still", j.name, ((Date.now() - t1) / 1000).toFixed(1) + "s");
  } catch (e) { console.log("FAIL", j.name, String(e).slice(0, 1500)); }
}
fs.rmSync(serveUrl.replace("file://", ""), { recursive: true, force: true });
console.log("ALLDONE");
