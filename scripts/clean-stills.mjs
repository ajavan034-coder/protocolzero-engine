// CLEAN look stills + timing. Run from the project root (set REMOTION_TMP / TMP to a scratch dir first):
//   node scripts/clean-stills.mjs [--comp=CleanLookTest] [--frames=30,90,150,210] [--scale=0.5] [--looks=clean,cinematic]
//        [--out=out/clean/] [--props='{"look":{"preset":"clean","ao":{"enabled":false}}}'] [--gl=swangle]
// Writes <out><look>_<frame>.png and prints seconds per still (bundle excluded).
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition, openBrowser } from "@remotion/renderer";
import path from "node:path";
import fs from "node:fs";
const args = process.argv.slice(2);
const flag = (k, d) => { const a = args.find((x) => x.startsWith(`--${k}=`)); return a ? a.split("=").slice(1).join("=") : d; };
const comp = flag("comp", "CleanLookTest"), frames = flag("frames", "30,90,150,210").split(",").map(Number), scale = Number(flag("scale", "0.5"));
const looks = flag("looks", "clean,cinematic").split(","), out = flag("out", "out/clean/"), gl = flag("gl", process.platform === "win32" ? "angle" : "swangle");
const extra = JSON.parse(flag("props", "{}"));
fs.mkdirSync(out, { recursive: true });
const t0 = Date.now();
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts"), publicDir: path.resolve("public") });
console.log("bundle", ((Date.now() - t0) / 1000).toFixed(1), "s");
const chromiumOptions = { gl };
const browser = await openBrowser("chrome", { chromiumOptions });
for (const look of looks) {
  const inputProps = { ...extra, look: extra.look && look === "clean" ? extra.look : look };
  const composition = await selectComposition({ puppeteerInstance: browser, serveUrl, id: comp, inputProps, chromiumOptions, timeoutInMilliseconds: 400000 });
  for (const f of frames) {
    const t = Date.now();
    await renderStill({ puppeteerInstance: browser, serveUrl, composition, frame: f, scale, output: `${out}${look}_${f}.png`, inputProps, chromiumOptions, timeoutInMilliseconds: 400000,
      onBrowserLog: (l) => { if (l.type === "error" || /THREE|WebGL|shader|cleanDebug/i.test(l.text)) console.log(`[${l.type}]`, l.text.slice(0, 300)); } });
    console.log("still", look, f, ((Date.now() - t) / 1000).toFixed(1), "s");
  }
}
await browser.close({ silent: true });
