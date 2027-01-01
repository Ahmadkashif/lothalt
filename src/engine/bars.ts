import { blur, type Gray, type Rgba } from "./image.ts";
/** Ways to make a poor picture easier for a barcode reader. It never changes what the bars say, only the light and the sharpness. */
export function* views(g: Gray): Generator<Rgba> {
  yield out(g);
  // Even light: each point against the brightest and darkest near it.
  const { w, h } = g, base = blur(g, 24), e: Gray = { w, h, d: new Float32Array(g.d.length) };
  for (let i = 0; i < e.d.length; i++) e.d[i] = Math.min(255, (g.d[i] / Math.max(8, base.d[i])) * 150);
  for (const [s, k] of [[1.4, 2], [1.8, 4], [2.4, 6]]) { const b = blur(e, s), o: Gray = { w, h, d: new Float32Array(e.d.length) }; for (let i = 0; i < o.d.length; i++) o.d[i] = Math.min(255, Math.max(0, e.d[i] + k * (e.d[i] - b.d[i]))); yield out(o); if (k > 2) yield out(double(o)); }
}
function double(g: Gray): Gray {
  const w = g.w * 2, h = g.h * 2, o: Gray = { w, h, d: new Float32Array(w * h) };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const X = Math.min(g.w - 1.01, x / 2), Y = Math.min(g.h - 1.01, y / 2), i = X | 0, j = Y | 0, a = X - i, b = Y - j, p = j * g.w + i; o.d[y * w + x] = (g.d[p] * (1 - a) + g.d[p + 1] * a) * (1 - b) + (g.d[p + g.w] * (1 - a) + g.d[p + g.w + 1] * a) * b; }
  return o;
}
function out(g: Gray): Rgba { const data = new Uint8ClampedArray(g.d.length * 4); for (let i = 0, j = 0; i < g.d.length; i++, j += 4) { data[j] = data[j + 1] = data[j + 2] = g.d[i]; data[j + 3] = 255; } return { width: g.w, height: g.h, data }; }
