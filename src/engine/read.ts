import { blur, resize, type Gray } from "./image.ts";
import { ink, print } from "./compare.ts";

/** The characters the reader knows, in the order of its answers. Place 0 means "no character here". */
export const letters = ["", ..."0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_`abcdefghijklmnopqrstuvwxyz{|}~!\"#$%&'()*+,-./ ", " "];
const wanted = new Set([..."ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-/.: "]);
/** The line is read as it is, and once more a little wider when that differs from the job: in narrow print a B can look like an 8. Running the dots
 *  further together was tried too, but it turned B into 8 and D into 0, so it isn't used. */
export const ways = [1, 1.15], dots = 0.05;
/** `from` and `k` lead from a column of the tile back to the strip. `free`: any character may stand here, not only the ones that codes use. */
export type Tile = { w: number; h: 48; d: Float32Array; from: number; k: number; free?: boolean };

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
    return { w, h: 48, d, from, k: kx };
  });
}
/** The numbers the reader takes in: three equal layers, from -1 to 1. */
export function feed(t: Tile): Float32Array { const n = t.w * 48, x = new Float32Array(3 * n); for (let i = 0; i < n; i++) x[i] = x[i + n] = x[i + 2 * n] = t.d[i] * 2 - 1; return x; }
/** What a line says. `sure` is the least certain letter or digit: a stroke taken for a colon is no other code. `each`: for every character how certain it is, and where it stands, from 0 to 1 along the tile. */
export type Read = { text: string; sure: number; each?: { sure: number; at: number }[] };
/** Characters that look the same to the reader. What it gives to the one counts for the other; their shape decides, see `marks` in check.ts. */
const pairs: Record<string, string> = { "0": "Oo", O: "0", o: "0", "1": "Il", I: "1l", l: "1I" };
/** Turns the reader's answers into text. */
export function decode(out: Float32Array, steps: number, classes: number, chars: string[] = letters, free = false): Read {
  let text = "", last = 0; const each: { sure: number; at: number }[] = [], p = (i: number, c: number) => out[i * classes + c];
  for (let i = 0; i < steps; i++) {
    let b = 0, v = -1; for (let c = 0; c < classes; c++) if ((!c || free || wanted.has(chars[c])) && p(i, c) > v) { v = p(i, c); b = c; }
    if (b) { for (const o of pairs[chars[b]] ?? "") v += p(i, chars.indexOf(o)) || 0; const at = (i + 0.5) / steps; if (b !== last) { text += chars[b]; each.push({ sure: v, at }); } else if (v > each[each.length - 1].sure) each[each.length - 1] = { sure: v, at }; }
    last = b;
  }
  const a = text.length - text.trimStart().length, t = text.trim(), e = each.slice(a, a + t.length); const own = e.filter((_, i) => /[a-z0-9]/i.test(t[i]));
  return { text: t, sure: own.length ? Math.min(...own.map((x) => x.sure)) : 0, each: e };
}
