/** Opens a set folder the way the app opens a job. */
import { readFileSync, readdirSync } from "node:fs";
import sharp from "sharp";
import { readBarcodes } from "zxing-wasm/reader";
import type { Rgba } from "../src/engine/image.ts";
import type { Code } from "../src/engine/place.ts";
export async function open(file: string): Promise<Rgba> { const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); return { width: info.width, height: info.height, data }; }
export async function codes(p: Rgba): Promise<Code[]> {
  const r = await readBarcodes({ width: p.width, height: p.height, data: new Uint8ClampedArray(p.data), colorSpace: "srgb" } as ImageData, { formats: ["UPCA", "UPCE", "EAN13", "EAN8", "Code128", "Code39", "ITF", "QRCode", "DataMatrix"], tryHarder: true, tryRotate: true, tryInvert: false, tryDownscale: true, maxNumberOfSymbols: 8 });
  return r.filter((b) => b.isValid).map((b) => { const q = b.position; return { format: b.format, text: b.text, corners: [[q.topLeft.x, q.topLeft.y], [q.topRight.x, q.topRight.y], [q.bottomRight.x, q.bottomRight.y], [q.bottomLeft.x, q.bottomLeft.y]] }; });
}
export const jobs = (dir: string) => readdirSync(dir).filter((f) => f.startsWith("job-")).sort();
export const jobOf = (dir: string) => JSON.parse(readFileSync(`${dir}/job.json`, "utf8")) as { name: string; artwork: string; first: string; barcode: { format: string; value: string }; codes: { name: string; text: string; box: [number, number, number, number] }[] };
