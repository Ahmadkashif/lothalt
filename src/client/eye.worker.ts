/** The checker, away from the screen's own thread. Pictures come in, answers go out, and nothing leaves the tablet from here. */
import * as ort from "onnxruntime-web/wasm";
import { prepareZXingModule, readBarcodes } from "zxing-wasm/reader";
import { check, first, setup, type First, type Job, type Setup, type Tools } from "../engine/check.ts";
import type { Rgba } from "../engine/image.ts";
import type { Code } from "../engine/place.ts";
import { decode, feed } from "../engine/read.ts";

prepareZXingModule({ overrides: { locateFile: (f: string) => `${self.location.origin}/reader/${f}` } });
ort.env.wasm.wasmPaths = `${self.location.origin}/reader/`; ort.env.wasm.numThreads = 1; ort.env.logLevel = "error";
let reader: Promise<ort.InferenceSession> | undefined;
const session = () => (reader ??= fetch("/reader/reader.onnx").then(async (r) => { if (!r.ok) throw new Error("The reader could not be loaded."); return ort.InferenceSession.create(new Uint8Array(await r.arrayBuffer())); }).catch((e) => { reader = undefined; throw e; }));
const tools: Tools = {
  bars: async (p) => {
    const r = await readBarcodes({ width: p.width, height: p.height, data: new Uint8ClampedArray(p.data), colorSpace: "srgb" } as ImageData, { formats: ["UPCA", "UPCE", "EAN13", "EAN8", "Code128", "Code39", "ITF", "QRCode", "DataMatrix"], tryHarder: true, tryRotate: true, tryInvert: false, tryDownscale: true, maxNumberOfSymbols: 8 });
    return r.filter((b) => b.isValid).map((b): Code => { const q = b.position; return { format: b.format, text: b.text, corners: [[q.topLeft.x, q.topLeft.y], [q.topRight.x, q.topRight.y], [q.bottomRight.x, q.bottomRight.y], [q.bottomLeft.x, q.bottomLeft.y]] }; });
  },
  read: async (t) => { const s = await session(), r = (await s.run({ [s.inputNames[0]]: new ort.Tensor("float32", feed(t), [1, 3, 48, t.w]) }))[s.outputNames[0]]; return decode(r.data as Float32Array, r.dims[1], r.dims[2], undefined, t.free); },
};
let job: Setup | null = null, start: First | null = null;
export type Ask = { do: "bars"; picture: Rgba } | { do: "setup"; job: Job; picture: Rgba } | { do: "first"; picture: Rgba } | { do: "resume"; first: First } | { do: "check"; picture: Rgba };
async function answer(a: Ask): Promise<unknown> {
  if (a.do === "bars") return tools.bars(a.picture);
  if (a.do === "setup") { start = null; job = null; const [s] = await Promise.all([setup(a.job, a.picture, tools), session()]); if ("problem" in s) return { problem: s.problem, got: s.got }; job = s; return {}; }
  if (!job) throw new Error("The job isn't loaded.");
  if (a.do === "first") { const f = await first(job, a.picture, tools); start = f.first ?? null; return f; }
  if (a.do === "resume") { start = a.first; return {}; }
  if (!start) throw new Error("The first box isn't confirmed.");
  return check(job, start, a.picture, tools);
}
let line = Promise.resolve();
self.onmessage = (e: MessageEvent<{ id: number; ask: Ask }>) => { const { id, ask } = e.data; line = line.then(async () => { try { self.postMessage({ id, ok: await answer(ask) }); } catch (x) { self.postMessage({ id, error: (x as Error).message }); } }); };
