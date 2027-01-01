import { blur, resize, type Gray } from "./image.ts";
import { ink, print } from "./compare.ts";

/** The characters the reader knows, in the order of its answers. Place 0 means "no character here". */
export const letters = ["", ..."0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_`abcdefghijklmnopqrstuvwxyz{|}~!\"#$%&'()*+,-./ ", " "];
const wanted = new Set([..."ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-/.: "]);
/** The line is read as it is, and once more a little wider when that differs from the job: in narrow print a B can look like an 8. Running the dots
 *  further together was tried too, but it turned B into 8 and D into 0, so it isn't used. */
export const ways = [1, 1.15], dots = 0.05;
export type Tile = { w: number; h: 48; d: Float32Array };

/** The columns that hold print. Specks past the end of the line are left out. */
function span(p: Gray, y0: number, y1: number): [number, number] {
  const tall = y1 - y0, col = new Float32Array(p.w); for (let x = 0; x < p.w; x++) for (let y = Math.max(0, y0); y < Math.min(p.h, y1); y++) col[x] += Math.max(0, -p.d[y * p.w + x]);
  const top = [...col].sort((a, b) => b - a)[Math.floor(p.w * 0.1)], on = (x: number) => col[x] > top * 0.12; let a = 0, b = p.w - 1;
  // An end counts only where print goes on for a while. A 1 or a 7 at the end is thin, so little is asked for.
  const solid = (x: number, s: 1 | -1) => { let n = 0; for (let i = 0; i < tall * 0.5; i++) if (on(Math.min(p.w - 1, Math.max(0, x + s * i)))) n++; return n > tall * 0.06; };
  while (a < b && !(on(a) && solid(a, 1))) a++; while (b > a && !(on(b) && solid(b, -1))) b--; return [a, b + 1];
}
/** Makes a straightened strip with one line of print ready for the reader. */
export function tiles(raw: Gray): Tile[] {
  const p = print(raw, Math.max(8, raw.h * 0.22)), [y0, y1] = ink(p), tall = Math.max(4, y1 - y0), q = blur(p, tall * dots), [x0, x1] = span(q, y0, y1), k = 34 / tall;
  return ways.map((way) => {
    const z = resize(q, Math.max(1, Math.round(q.w * k * way)), Math.max(1, Math.round(q.h * k))), kx = z.w / q.w, ky = z.h / q.h, from = Math.floor(x0 * kx) - 8, w = Math.max(48, Math.ceil((Math.ceil(x1 * kx) + 8 - from) / 8) * 8), end = Math.ceil(x1 * kx) + 4, top = Math.round(((y0 + y1) / 2) * ky - 24);
    let lo = -1e-3; for (const v of z.d) lo = Math.min(lo, v);
    const d = new Float32Array(w * 48).fill(1); for (let y = 0; y < 48; y++) { const Y = y + top; if (Y < 0 || Y >= z.h) continue; for (let x = 0; x < w; x++) { const X = x + from; if (X >= Math.max(0, from + 4) && X < Math.min(z.w, end)) d[y * w + x] = Math.max(0, Math.min(1, 1 - (z.d[Y * z.w + X] / lo) * 1.15)); } }
    return { w, h: 48, d };
  });
}
/** The numbers the reader takes in: three equal layers, from -1 to 1. */
export function feed(t: Tile): Float32Array { const n = t.w * 48, x = new Float32Array(3 * n); for (let i = 0; i < n; i++) x[i] = x[i + n] = x[i + 2 * n] = t.d[i] * 2 - 1; return x; }
export type Read = { text: string; sure: number };
/** Turns the reader's answers into text. `sure` is the least certain character. */
export function decode(out: Float32Array, steps: number, classes: number, chars: string[] = letters): Read {
  let text = "", last = 0, sure = 1, top = 0;
  for (let i = 0; i < steps; i++) {
    let b = 0, v = -1; for (let c = 0; c < classes; c++) if ((!c || wanted.has(chars[c])) && out[i * classes + c] > v) { v = out[i * classes + c]; b = c; }
    if (b && b !== last) { text += chars[b]; top = v; sure = Math.min(sure, v); } else if (b && v > top) { if (sure === top) sure = v; top = v; }
    last = b;
  }
  return { text: text.trim(), sure: text ? sure : 0 };
}
