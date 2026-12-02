// Remotion CLI config (picked up automatically by `npx remotion ...`).
// Render flags are passed on the command line on purpose (see GEMINI.md "Rendering"), e.g. on Windows:
//   npx remotion render src/index.ts BearShort out\render.mp4 --gl=angle --concurrency=4 --crf 16 --timeout=400000 --ipv4 --port=8765
// Keep this file minimal so the same project renders on Windows (ANGLE) and Linux (swangle).
import { Config } from "@remotion/cli/config";

Config.setOverwriteOutput(true);
