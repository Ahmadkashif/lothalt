/** The figures printed on the label itself, such as a net weight. One changed digit is a small change in shape, and on a big label it can look like nothing, so these lines are read as well. */
import { print } from "./compare.ts";
import { blank, flat, type Gray, type H } from "./image.ts";
import { tiles, type Read, type Tile } from "./read.ts";
type Box = [number, number, number, number];
/** One line of print on the artwork. `light`: light print on a dark ground. */
export type Row = { box: Box; light: boolean };
/** A line whose figures can be read on the artwork, and what they are. */
export type Figure = Row & { text: string; want: string };
type Part = { x0: number; y0: number; x1: number; y1: number; n: number };

/** Pieces of print that hang together. */
function parts(p: Gray, sign: number, skip: Uint8Array): Part[] {
  const { w, h } = p, on = new Uint8Array(w * h), out: Part[] = [], stack: number[] = [];
  for (let i = 0; i < on.length; i++) on[i] = !skip[i] && sign * p.d[i] > 0.3 ? 1 : 0;
  for (let s = 0; s < on.length; s++) { if (!on[s]) continue; on[s] = 0; stack.push(s); const o = { x0: w, y0: h, x1: 0, y1: 0, n: 0 };
    while (stack.length) { const i = stack.pop()!, x = i % w, y = (i / w) | 0; o.n++; if (x < o.x0) o.x0 = x; if (x > o.x1) o.x1 = x; if (y < o.y0) o.y0 = y; if (y > o.y1) o.y1 = y;
      for (let b = Math.max(0, y - 1); b <= Math.min(h - 1, y + 1); b++) for (let a = Math.max(0, x - 1); a <= Math.min(w - 1, x + 1); a++) { const q = b * w + a; if (on[q]) { on[q] = 0; stack.push(q); } } }
    out.push(o); }
  return out;
}
/** Where the lines of print are. */
export function rows(g: Gray, leave: Box[]): Row[] {
  const skip = new Uint8Array(g.w * g.h), out: Row[] = [];
  for (const [a, b, c, d] of leave) for (let y = Math.max(0, b); y < Math.min(g.h, b + d); y++) skip.fill(1, y * g.w + Math.max(0, a), y * g.w + Math.min(g.w, a + c));
  const p = print(g, 24, 30);
  for (const sign of [-1, 1]) {
    const list = parts(p, sign, skip).filter((c) => { const h = c.y1 - c.y0 + 1, w = c.x1 - c.x0 + 1; return h >= 13 && h <= 90 && w <= h * 2.2 && w >= 2; }).sort((a, b) => a.x0 - b.x0), used = new Set<Part>();
    for (const c of list) { if (used.has(c)) continue; used.add(c); const l = [c]; let t = c;
      for (;;) { const H = t.y1 - t.y0 + 1, next = list.find((d) => !used.has(d) && d.x0 >= t.x0 && d.x0 - t.x1 < H * 1.1 && Math.min(d.y1, t.y1) - Math.max(d.y0, t.y0) > 0.5 * Math.min(H, d.y1 - d.y0 + 1) && (d.y1 - d.y0 + 1) / H < 2.2 && H / (d.y1 - d.y0 + 1) < 2.2); if (!next) break; used.add(next); l.push(next); t = next; }
      if (l.length < 2) continue; const x0 = Math.min(...l.map((c) => c.x0)), x1 = Math.max(...l.map((c) => c.x1)), y0 = Math.min(...l.map((c) => c.y0)), y1 = Math.max(...l.map((c) => c.y1)), m = Math.round((y1 - y0) * 0.3) + 3;
      out.push({ box: [x0 - m, y0 - m, x1 - x0 + 2 * m, y1 - y0 + 2 * m], light: sign > 0 }); }
  }
  return out;
}
/** The line as a strip that the reader can take: always dark print on a light ground. */
function strip(g: Gray, h: H, r: Row): Gray { const s = flat(g, h, ...r.box, 1.5); if (!r.light) return s; const o = blank(s.w, s.h); for (let i = 0; i < o.d.length; i++) o.d[i] = s.d[i] < 0 ? -1 : 255 - s.d[i]; return o; }
export const ask = (g: Gray, h: H, r: Row): Tile[] => tiles(strip(g, h, r)).map((t) => ({ ...t, free: true }));
/** The digits of a line, with the point, comma or stroke between two of them, and the least certain one. Letters are left out: a reader takes an l for an I, and that is no fault of the label. */
export function digits(r: Read): { text: string; sure: number } {
  let text = "", sure = 1; const s = r.text; for (let i = 0; i < s.length; i++) if (/\d/.test(s[i]) || (/[.,/]/.test(s[i]) && /\d/.test(s[i - 1] ?? "") && /\d/.test(s[i + 1] ?? ""))) { text += s[i]; sure = Math.min(sure, r.each?.[i]?.sure ?? r.sure); }
  return { text, sure: text ? sure : 0 };
}
