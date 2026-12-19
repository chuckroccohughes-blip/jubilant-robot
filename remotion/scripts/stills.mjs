// Render a handful of stills after a single bundle (much faster than `remotion still` per frame).
// usage: node scripts/stills.mjs <outPrefix> <frame,frame,...|name:frame,...> [scale=0.5] [--no-blur] [--no-captions] [--comp=AirportShort]
// env:   CHROME=/path/to/chrome   GL=angle|swangle (default angle)
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import path from "node:path";
import fs from "node:fs";

const [prefix, list, scaleArg] = process.argv.slice(2);
if (!prefix || !list) { console.error("usage: node scripts/stills.mjs out/x_ 100,400 [0.5]"); process.exit(1); }
const flags = new Set(process.argv.slice(2).filter((a) => a.startsWith("--")));
const compId = [...flags].find((f) => f.startsWith("--comp="))?.slice(7) ?? "AirportShort";
const scale = parseFloat(scaleArg && !scaleArg.startsWith("--") ? scaleArg : "0.5");
const items = list.split(",").map((s) => { const [a, b] = s.includes(":") ? s.split(":") : [s, s]; return { name: a, frame: parseInt(b, 10) }; });

const serveUrl = await bundle({ entryPoint: path.resolve(process.env.ENTRY ?? "src/index.ts") });
const inputProps = { captions: !flags.has("--no-captions"), motionBlur: !flags.has("--no-blur") };
const chromiumOptions = { gl: process.env.GL ?? "angle" };
const browserExecutable = process.env.CHROME ?? null;
const composition = await selectComposition({ serveUrl, id: compId, inputProps, chromiumOptions, browserExecutable });
fs.mkdirSync(path.dirname(prefix), { recursive: true });
for (const it of items) {
  const output = `${prefix}${it.name}.jpg`;
  const t = Date.now();
  await renderStill({ serveUrl, composition, frame: it.frame, output, inputProps, scale, imageFormat: "jpeg", jpegQuality: 88, chromiumOptions, browserExecutable });
  console.log(`${output}  frame ${it.frame}  ${((Date.now() - t) / 1000).toFixed(1)} s`);
}
