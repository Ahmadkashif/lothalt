/** Copies the barcode and print readers to public/reader, so that a tablet loads them from our own address. Runs before dev and build. */
import { cpSync, mkdirSync } from "node:fs";
const to = "public/reader"; mkdirSync(to, { recursive: true });
for (const [a, b] of [["models/reader.onnx", "reader.onnx"], ["models/LICENSE", "LICENSE-reader.txt"], ["models/LICENSE-onnxruntime.txt", "LICENSE-onnxruntime.txt"], ["node_modules/zxing-wasm/dist/reader/zxing_reader.wasm", "zxing_reader.wasm"], ["node_modules/zxing-wasm/LICENSE", "LICENSE-zxing-wasm.txt"],
  ["node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.wasm", "ort-wasm-simd-threaded.wasm"], ["node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.mjs", "ort-wasm-simd-threaded.mjs"], ["node_modules/pdfjs-dist/build/pdf.worker.min.mjs", "pdf.worker.min.mjs"], ["node_modules/pdfjs-dist/LICENSE", "LICENSE-pdfjs.txt"]]) cpSync(a, `${to}/${b}`);
