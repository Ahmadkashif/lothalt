import { blur, crop, flat, type Gray, type H } from "./image.ts";
import type { Art } from "./place.ts";
export type Spot = { x: number; y: number; w: number; h: number; d: number };

/** Print without the light: what stands out from its surroundings, as a share of the light that falls there. Shadows and dim rooms drop out. */
export function print(g: Gray, wide: number, dark = 8): Gray {
  const l: Gray = { w: g.w, h: g.h, d: new Float32Array(g.d.length) };
  for (let i = 0; i < l.d.length; i++) l.d[i] = Math.log(Math.max(0, g.d[i]) + dark);
  const b = blur(l, wide); for (let i = 0; i < l.d.length; i++) l.d[i] -= b.d[i];
  return l;
}
/** How far two pictures of print differ inside a window: 0 the same, about 1 when one side is empty, up to 2. `floor` keeps empty paper quiet. */
export function differ(a: Gray, b: Gray, x: number, y: number, w: number, h: number, dx: number, dy: number, k: number, floor: number, grain = 0): number {
  let r = 0, e = 0;
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) {
    const X = i + dx, Y = j + dy, p = a.d[j * a.w + i], q = X < 0 || Y < 0 || X >= b.w || Y >= b.h ? 0 : k * b.d[Y * b.w + X];
    r += (p - q) ** 2; e += p * p + q * q;
  }
  return Math.max(0, r - grain * grain * w * h) / (e + floor * floor * w * h);
}
const least = (a: Gray, b: Gray, x: number, y: number, w: number, h: number, k: number, floor: number, reach: number, grain = 0) => { let m = 9; for (let j = -reach; j <= reach; j++) for (let i = -reach; i <= reach; i++) m = Math.min(m, differ(a, b, x, y, w, h, i, j, k, floor, grain)); return m; };
const total = (a: Gray, b: Gray, skip?: Uint8Array, n = 1) => { let r = 0, ab = 0, bb = 0; for (let i = 0; i < a.d.length; i += n) if (!skip?.[i]) { ab += a.d[i] * b.d[i]; bb += b.d[i] ** 2; } const k = bb ? Math.min(2.2, Math.max(0.45, ab / bb)) : 1; for (let i = 0; i < a.d.length; i += n) if (!skip?.[i]) r += (a.d[i] - k * b.d[i]) ** 2; return { r, k }; };
const steps = [0, 0.6, 0.9, 1.2, 1.6, 2, 2.5, 3.1];

/** How much print there is on a strip: the darkest tenth against the paper. */
const spread = (g: Gray) => { const v = Array.from(g.d.filter((_, i) => i % 3 === 0)).sort((a, b) => a - b); return v[v.length >> 1] - v[Math.floor(v.length * 0.04)]; };
/** The outermost points of a label mix with the box behind it. They take the value just inside. */
export function rim(g: Gray, n = 4): Gray {
  const o: Gray = { w: g.w, h: g.h, d: g.d.slice() };
  for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) { const X = Math.min(g.w - 1 - n, Math.max(n, x)), Y = Math.min(g.h - 1 - n, Math.max(n, y)); if (X !== x || Y !== y) o.d[y * g.w + x] = g.d[Y * g.w + X]; }
  return o;
}
/** The usual size of a difference where there is nothing to see: the grain of the camera. */
function grain(a: Gray, b: Gray, k: number, skip?: Uint8Array): number {
  const v: number[] = []; for (let i = 0; i < a.d.length; i += 13) if (!skip?.[i]) v.push(Math.abs(a.d[i] - k * b.d[i])); v.sort((p, q) => p - q); return 1.48 * (v[v.length >> 1] ?? 0);
}

/** The artwork as print, at each softness a camera may give it. Made once for each job. */
export type Ready = { s: number; A: Gray }[];
export const soften = (g: Gray): Ready => steps.map((s) => ({ s, A: print(rim(blur(g, Math.hypot(s, 1))), 9, 30) }));

/** Compares the label in the picture with the artwork, window by window. The grain of the camera counts for more where the label is dark, so it's taken off by how much light there is. */
export function label(art: Art, soft: Ready, pic: Gray, h: H, leave: [number, number, number, number][]): { spots: Spot[]; most: number; soft: number; contrast: number; noise: number; seen: Gray } {
  const { w, h: hh } = art.g, seen = flat(pic, h, 0, 0, w, hh), skip = new Uint8Array(w * hh), n = w * hh;
  for (const [a, b, c, d] of leave) for (let y = Math.max(0, b); y < Math.min(hh, b + d); y++) skip.fill(1, y * w + Math.max(0, a), y * w + Math.min(w, a + c));
  const near = rim(blur(seen, 1)), S = print(near, 9), fits = soft.map(({ s, A }) => ({ s, A, ...total(S, A, skip, 17) })).sort((a, b) => a.r - b.r)[0], spots: Spot[] = [], t = 30, k = fits.k, light = blur(near, 5);
  const v: number[] = []; for (let i = 0; i < n; i += 13) if (!skip[i]) v.push(Math.abs(S.d[i] - k * fits.A.d[i]) * (light.d[i] + 8)); v.sort((p, q) => p - q); const grey = 1.48 * (v[v.length >> 1] ?? 0);
  // Running sums, so that each window costs the same few steps.
  const W = w + 1, R = new Float64Array(W * (hh + 1)), E = new Float64Array(W * (hh + 1)), N = new Int32Array(W * (hh + 1)), G = new Float64Array(W * (hh + 1));
  for (let y = 0; y < hh; y++) { let r = 0, e = 0, m = 0, g = 0; for (let x = 0; x < w; x++) { const i = y * w + x, p = S.d[i], q = k * fits.A.d[i]; r += (p - q) ** 2; e += p * p + q * q; m += skip[i]; g += (grey / (light.d[i] + 8)) ** 2; const o = (y + 1) * W + x + 1; R[o] = R[o - W] + r; E[o] = E[o - W] + e; N[o] = N[o - W] + m; G[o] = G[o - W] + g; } }
  let most = 0; const box = (T: Float64Array | Int32Array, x: number, y: number) => T[(y + t) * W + x + t] - T[y * W + x + t] - T[(y + t) * W + x] + T[y * W + x];
  for (let y = 4; y + t < hh - 3; y += 10) for (let x = 4; x + t < w - 3; x += 10) {
    if (box(N, x, y)) continue;
    const g = Math.sqrt(box(G, x, y) / (t * t)), floor = Math.max(0.07, 2.2 * g); let d = Math.max(0, box(R, x, y) - 1.3 * g * g * t * t) / (box(E, x, y) + floor * floor * t * t); if (d > 0.12) d = least(S, fits.A, x, y, t, t, k, floor, 2, 1.14 * g);
    most = Math.max(most, d); if (d > 0.04) spots.push({ x, y, w: t, h: t, d });
  }
  return { spots: spots.sort((a, b) => b.d - a.d), most, soft: fits.s, contrast: k, noise: grey, seen };
}

export type Line = { worst: number; usual: number; at: number; dx: number; dy: number; k: number; noise: number; ink: number };
/** Compares one printed code with the same code on the first good box, piece by piece along the line. `softer`: how much blur the new picture has over the first one, or less than none. */
export function line(first: Gray, now: Gray, softer: number): Line {
  const wide = Math.max(8, first.h * 0.22), F = blur(first, Math.hypot(1.2, Math.max(0, softer))), M = blur(now, Math.hypot(1.2, Math.max(0, -softer))), A = print(F, wide), raw = print(M, wide), my = Math.round(first.h * 0.3), mx = Math.round(first.h * 0.75);
  // Where the line stands this time: the printer isn't always in the same place.
  const fs = blur(A, 1.5), ns = blur(raw, 1.5); let best = -9, dx = 0, dy = 0;
  const hit = (i: number, j: number, n: number) => { let ab = 0, bb = 1e-6, aa = 1e-6; for (let y = 0; y < fs.h; y += n) for (let x = 0; x < fs.w; x += n) { const X = x + i, Y = y + j; if (X < 0 || Y < 0 || X >= ns.w || Y >= ns.h) continue; const p = fs.d[y * fs.w + x], q = ns.d[Y * ns.w + X]; ab += p * q; aa += p * p; bb += q * q; } return ab / Math.sqrt(aa * bb); };
  for (let j = -my; j <= my; j += 3) for (let i = -mx; i <= mx; i += 3) { const c = hit(i, j, 5); if (c > best) { best = c; dx = i; dy = j; } }
  best = -9; const [cx, cy] = [dx, dy]; for (let j = cy - 3; j <= cy + 3; j++) for (let i = cx - 3; i <= cx + 3; i++) { const c = hit(i, j, 2); if (c > best) { best = c; dx = i; dy = j; } }
  const B = print(crop(M, dx, dy, first.w, first.h), wide), { k } = total(A, B), noise = grain(A, B, k), floor = Math.max(0.09, 2.5 * noise);
  // Dots of ink never land twice in the same place. `usual` is the difference that most of the line has, so that one wrong character stands out from it.
  let worst = 0, where = 0; const all: number[] = [], rows = ink(A), t = Math.max(8, Math.round((rows[1] - rows[0]) * 0.62)), y0 = Math.max(2, rows[0] - 2), hh = Math.min(A.h - 2, rows[1] + 2) - y0;
  for (let x = 2; x + t < A.w - 2; x += 3) { let d = differ(A, B, x, y0, t, hh, 0, 0, k, floor), e = 0; for (let y = y0; y < y0 + hh; y += 2) for (let i = x; i < x + t; i += 2) e += A.d[y * A.w + i] ** 2; if (e * 4 > floor * floor * t * hh * 2) { d = least(A, B, x, y0, t, hh, k, floor, 2); all.push(d); } else if (d > worst) d = least(A, B, x, y0, t, hh, k, floor, 2); if (d > worst) { worst = d; where = x; } }
  return { worst, usual: all.sort((a, b) => a - b)[all.length >> 1] ?? 0, at: where, dx, dy, k, noise, ink: spread(B) / Math.max(1e-6, spread(A)) };
}
/** How far single characters are from the same ones on the first box. `xs`: their middles on the first strip. Print is softened a little, because dots of ink never land twice in the same place. */
export function marks(first: Gray, now: Gray, softer: number, l: Line, xs: number[]): number[] {
  const wide = Math.max(8, first.h * 0.22), e = first.h * 0.03, A = print(blur(first, Math.hypot(1.2, Math.max(0, softer), e)), wide), B = print(blur(crop(now, l.dx, l.dy, first.w, first.h), Math.hypot(1.2, Math.max(0, -softer), e)), wide), [a, b] = ink(print(first, wide)), t = Math.round((b - a) * 0.72), y0 = Math.max(4, a - 2), y1 = Math.min(A.h - 4, b + 2);
  return xs.map((x) => {
    const x0 = Math.max(4, Math.min(A.w - t - 4, Math.round(x - t / 2))); let best = 2;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -4; dx <= 4; dx++) {
      let ab = 0, aa = 0, bb = 0, sa = 0, sb = 0, n = 0;
      for (let y = y0; y < y1; y++) for (let q = x0; q < x0 + t; q++) { const X = q + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= B.w || Y >= B.h) continue; const p = A.d[y * A.w + q], r = B.d[Y * B.w + X]; ab += p * r; aa += p * p; bb += r * r; sa += p; sb += r; n++; }
      best = Math.min(best, 1 - (ab - (sa * sb) / n) / Math.sqrt((aa - (sa * sa) / n) * (bb - (sb * sb) / n) + 1e-9));
    }
    return best;
  });
}
/** The rows where a line of print starts and ends. */
export function ink(p: Gray): [number, number] {
  const r = Array.from({ length: p.h }, (_, y) => { let s = 0; for (let x = 0; x < p.w; x++) s += p.d[y * p.w + x] ** 2; return s; }), top = Math.max(...r) * 0.12; let a = r.findIndex((v) => v > top), b = r.findLastIndex((v) => v > top); if (a < 0) { a = 0; b = p.h - 1; } return [a, b + 1];
}
