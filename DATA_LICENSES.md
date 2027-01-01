# Data, fonts and code we use

| What | Where | Licence | Notes |
|---|---|---|---|
| Printed character reader: the English PP-OCRv4 recognition model of PaddleOCR, as an ONNX file | `models/reader.onnx` | Apache License 2.0, in `models/LICENSE` | From the npm package `paddle-ocr-onnx-models` 0.2.0, used unchanged. SHA-256 `870d81b658bb0ba59ae4a2aecf21f879e4921002be29d208cdcdb977af6e0959`. We trained nothing |
| zxing-wasm, the barcode reader | Copied into `public/reader/` on build | MIT, with ZXing-C++ under Apache License 2.0 | Licence copied beside it |
| onnxruntime-web | Copied into `public/reader/` on build | MIT | Licence copied beside it |
| pdf.js worker | Copied into `public/reader/` on build | Apache License 2.0 | Licence copied beside it |
| Archivo font | `public/fonts/` | SIL Open Font License 1.1 | Full text in the same folder |
| Labels, boxes, products, clients, people and codes in samples, tests, study and pictures | `public/practice/`, `public/demo/`, `study/`, `src/product/seed.ts`, `tests/` | Made up for this product | Any likeness to a real product or person is by chance. The sample barcode numbers use a prefix kept for examples |

No photo of a real product, plant or person is in this repository, and no dataset by others was used to set or test the checker.

**Code packages.** Production packages are listed with their licences in `package-lock.json`. No package is limited to non-commercial use.
