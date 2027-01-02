/** The two readers, as the study uses them. The app uses the same files in the browser. */
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import type { Tools } from "../src/engine/check.ts";
import { decode, feed } from "../src/engine/read.ts";
import { codes } from "./look.ts";
const ort = createRequire(import.meta.url)("onnxruntime-web") as typeof import("onnxruntime-web");
export async function tools(): Promise<Tools> {
  ort.env.wasm.numThreads = 1; ort.env.logLevel = "error";
  const s = await ort.InferenceSession.create(readFileSync(new URL("../models/reader.onnx", import.meta.url)));
  return { bars: codes, read: async (t) => { const r = (await s.run({ [s.inputNames[0]]: new ort.Tensor("float32", feed(t), [1, 3, 48, t.w]) }))[s.outputNames[0]]; return decode(r.data as Float32Array, r.dims[1], r.dims[2], undefined, t.free); } };
}
