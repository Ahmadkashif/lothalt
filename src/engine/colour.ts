import { flat, resize, type Gray, type H, type Rgba } from "./image.ts";
/** The colours of a label in cells of 40 points. */
export type Colours = { w: number; h: number; rgb: [Float32Array, Float32Array, Float32Array] };
const cell = 40;
export function colours(p: Rgba, h: H, w: number, hh: number): Colours {
  const small = 4, W = Math.floor(p.width / small), Hh = Math.floor(p.height / small), cw = Math.floor(w / cell), ch = Math.floor(hh / cell), up: H = [10, 0, 4.5, 0, 10, 4.5, 0, 0];
  const at: H = [up[0] * h[0], up[4] * h[1], h[0] * 4.5 + h[1] * 4.5 + h[2], up[0] * h[3], up[4] * h[4], h[3] * 4.5 + h[4] * 4.5 + h[5], up[0] * h[6], up[4] * h[7]], k = 4.5 * h[6] + 4.5 * h[7] + 1; for (let i = 0; i < 8; i++) at[i] /= k;
  // The picture is four times smaller here.
  for (let i = 0; i < 6; i++) at[i] = i < 3 ? (at[i] - (i === 2 ? 1.5 : 0) * 1) / small : (at[i] - (i === 5 ? 1.5 : 0) * 1) / small;
  const parts: Gray[] = [0, 1, 2].map((c) => { const g: Gray = { w: W, h: Hh, d: new Float32Array(W * Hh) }; for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) { let s = 0; for (let j = 0; j < small; j++) for (let i = 0; i < small; i++) s += p.data[((y * small + j) * p.width + x * small + i) * 4 + c]; g.d[y * W + x] = s / 16; } return resize(flat(g, at, 0, 0, cw * 4, ch * 4), cw, ch); });
  return { w: cw, h: ch, rgb: parts.map((q) => q.d) as Colours["rgb"] };
}
const middle = (v: number[]) => v.sort((a, b) => a - b)[v.length >> 1] || 1;
/** The cells whose colour isn't the colour on the first box, once the light of the room and shadows are taken off. */
export function hues(first: Colours, now: Colours): { x: number; y: number; d: number }[] {
  const all = [...first.rgb[0].keys()], gain = first.rgb.map((c, k) => middle(all.map((i) => (c[i] + 1) / (now.rgb[k][i] + 1)))), pad = 14;
  return all.map((i) => {
    const a = first.rgb.map((c) => c[i]), n = now.rgb.map((c, k) => c[i] * gain[k]), same = (a[0] + a[1] + a[2] + 3) / (n[0] + n[1] + n[2] + 3), b = n.map((v) => v * same), tone = (v: number[], k: number) => Math.log((v[k] + pad) / (v[1] + pad));
    return { x: (i % first.w) * cell, y: Math.floor(i / first.w) * cell, d: Math.hypot(tone(a, 0) - tone(b, 0), tone(a, 2) - tone(b, 2)) };
  }).sort((a, b) => b.d - a.d);
}
