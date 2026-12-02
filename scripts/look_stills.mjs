// node scripts/look_stills.mjs <Comp> <outPrefix> <frame,frame> [propsJSON] [gl]
// Bundles once, renders stills, prints per-frame seconds.
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import path from "node:path";
const [comp, prefix, frames, props = "{}", gl = "swangle"] = process.argv.slice(2);
const inputProps = JSON.parse(props);
const t0 = Date.now();
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts") });
console.log("bundle", ((Date.now() - t0) / 1000).toFixed(1), "s");
const composition = await selectComposition({ serveUrl, id: comp, inputProps, chromiumOptions: { gl }, timeoutInMilliseconds: 400000 });
for (const f of frames.split(",").map(Number)) {
  const t = Date.now();
  await renderStill({ serveUrl, composition, frame: f, output: `${prefix}_${f}.png`, inputProps, chromiumOptions: { gl }, timeoutInMilliseconds: 400000 });
  console.log("still", f, ((Date.now() - t) / 1000).toFixed(1), "s");
}
