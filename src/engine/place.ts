import { alike, apply, at, blur, chain, flat, gray, homography, resize, type Gray, type H, type Pt } from "./image.ts";
/** A barcode as the barcode reader gives it: its text and its four corners, starting at the top left of the bars. */
export type Code = { format: string; text: string; corners: [Pt, Pt, Pt, Pt] };
/** The approved artwork, made ready once for each job. */
export type Art = { g: Gray; code: Code; spots: Pt[]; half: Gray; soft: Gray; levels: Record<number, Gray> };
export type Placed = { h: H; share: number; spots: number };

const R = 14;
/** Places on the artwork with corners in them, spread over the whole label: words, edges, the ends of the bars. */
export function ready(g: Gray, code: Code, leave: [number, number, number, number][]): Art {
  const s = blur(g, 1.2), cell = Math.max(28, Math.round(Math.sqrt((g.w * g.h) / 420))), spots: Pt[] = [];
  for (let cy = R + 2; cy < g.h - R - 2; cy += cell) for (let cx = R + 2; cx < g.w - R - 2; cx += cell) {
    let best = 0, p: Pt | null = null;
    for (let y = cy; y < Math.min(cy + cell, g.h - R - 2); y += 3) for (let x = cx; x < Math.min(cx + cell, g.w - R - 2); x += 3) {
      if (leave.some(([a, b, w, h]) => x > a - R && x < a + w + R && y > b - R && y < b + h + R)) continue;
      let xx = 0, yy = 0, xy = 0;
      for (let j = -6; j <= 6; j += 2) for (let i = -6; i <= 6; i += 2) { const q = (y + j) * g.w + x + i, dx = s.d[q + 1] - s.d[q - 1], dy = s.d[q + g.w] - s.d[q - g.w]; xx += dx * dx; yy += dy * dy; xy += dx * dy; }
      const low = (xx + yy) / 2 - Math.sqrt(((xx - yy) / 2) ** 2 + xy * xy);
      if (low > best) { best = low; p = [x, y]; }
    }
    if (p && best > 4000) spots.push(p);
  }
  const half = resize(g, g.w / 4, g.h / 4); return { g, code, spots, half, soft: blur(half, 1), levels: { 1: blur(g, 0.8), 2: resize(g, g.w / 2, g.h / 2), 4: half } };
}

const mid = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], dist = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);
/** Only turning, moving and growing: from two points to two points. `k` squeezes across the bars, `t` slides along them, `lean` tips them over. */
function from2(a: Pt, b: Pt, u: Pt, v: Pt, t: number, k: number, lean: number): H {
  const l = dist(a, b), ex: Pt = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], ey: Pt = [-ex[1], ex[0]], m = dist(u, v), fx: Pt = [(v[0] - u[0]) / m, (v[1] - u[1]) / m], fy: Pt = [-fx[1], fx[0]], s = m / l;
  const to = (x: number, y: number): Pt => { const p0 = (x - a[0]) * ex[0] + (y - a[1]) * ex[1], q = ((x - a[0]) * ey[0] + (y - a[1]) * ey[1] + t) * k, p = p0 + lean * q; return [u[0] + s * (p * fx[0] + q * fy[0]), u[1] + s * (p * fx[1] + q * fy[1])]; };
  const o = to(0, 0), x = to(1, 0), y = to(0, 1);
  return [x[0] - o[0], y[0] - o[0], o[0], x[1] - o[1], y[1] - o[1], o[1], 0, 0];
}

/** Looks for each spot near where it should be, and keeps the tilt that most spots agree on. */
function tighten(art: Art, pic: Gray, h: H, step: number, reach: number, min: number): Placed | null {
  const small = art.levels[step], aw = small.w, ah = small.h, up: H = [step, 0, (step - 1) / 2, 0, step, (step - 1) / 2, 0, 0];
  const look = chain(up, h), seen = flat(pic, look, 0, 0, aw, ah), r = step === 1 ? 12 : 10, A: Pt[] = [], B: Pt[] = [];
  let tried = 0;
  for (let n = 0; n < art.spots.length; n++) {
    const x = Math.round((art.spots[n][0] - (step - 1) / 2) / step), y = Math.round((art.spots[n][1] - (step - 1) / 2) / step);
    if (x < r || y < r || x >= aw - r || y >= ah - r) continue;
    tried++;
    let best = 0, bx = 0, by = 0; const row: number[][] = [];
    for (let j = -reach; j <= reach; j++) { row.push([]); for (let i = -reach; i <= reach; i++) {
      const X = x + i - r, Y = y + j - r, c = X < 0 || Y < 0 || X + 2 * r >= aw || Y + 2 * r >= ah ? 0 : alike(small, x - r, y - r, seen, X, Y, 2 * r + 1, 2 * r + 1);
      row[j + reach].push(c); if (c > best) { best = c; bx = i; by = j; }
    } }
    if (best < min || Math.abs(bx) === reach || Math.abs(by) === reach) continue;
    const peak = (a: number, b: number, c: number) => { const d = a - 2 * b + c; return d < -1e-6 ? Math.max(-0.5, Math.min(0.5, (0.5 * (a - c)) / d)) : 0; }, q = row[by + reach];
    const fx = x + bx + peak(q[bx + reach - 1], best, q[bx + reach + 1]), fy = y + by + peak(row[by + reach - 1][bx + reach], best, row[by + reach + 1][bx + reach]);
    A.push([x * step + (step - 1) / 2, y * step + (step - 1) / 2]); B.push(apply(look, fx, fy));
  }
  if (A.length < 8) return null;
  // The same numbers every time, so the same picture always gets the same answer.
  let s = 12345; const rnd = (n: number) => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s % n; };
  let good: number[] = []; const scale = dist(apply(h, 0, 0), apply(h, art.g.w, 0)) / art.g.w, near = Math.max(1.6, step * 1.3) * scale, off = (g: H, i: number) => dist(apply(g, A[i][0], A[i][1]), B[i]);
  for (let k = 0; k < 400; k++) {
    const p = [rnd(A.length), rnd(A.length), rnd(A.length), rnd(A.length)]; if (new Set(p).size < 4) continue;
    const g = homography(p.map((i) => A[i]), p.map((i) => B[i])); if (!g) continue;
    const ok: number[] = []; for (let i = 0; i < A.length; i++) if (off(g, i) < near) ok.push(i);
    if (ok.length > good.length) good = ok;
  }
  if (good.length < 8) return null;
  let g = homography(good.map((i) => A[i]), good.map((i) => B[i]));
  for (let k = 0; k < 3 && g; k++) { const ok = A.map((_, i) => i).filter((i) => off(g!, i) < near); if (ok.length < 8) return null; good = ok; g = homography(ok.map((i) => A[i]), ok.map((i) => B[i])); }
  return g && { h: g, share: good.length / Math.max(1, tried), spots: good.length };
}

/** Finds how the label lies in the picture, starting from its barcode. Null when the label around the barcode isn't the approved one, or can't be seen. */
export function place(art: Art, pic: Gray, code: Code): Placed | null {
  const [a0, a1, a2, a3] = art.code.corners, [p0, p1, p2, p3] = code.corners, a = mid(a0, a3), b = mid(a1, a2), u = mid(p0, p3), v = mid(p1, p2), high = Math.max(dist(a0, a3), 12), low = resize(pic, pic.w / 2, pic.h / 2), tries: { h: H; c: number }[] = [];
  const S = 4, q = art.half, up: H = [S, 0, (S - 1) / 2, 0, S, (S - 1) / 2, 0, 0], down: H = [0.5, 0, -0.25, 0, 0.5, -0.25, 0, 0], art2 = art.soft;
  const score = (h: H, n: number) => { const see = chain(chain(up, h), down); let c = 0, sa = 0, sb = 0, aa = 0, bb = 0, ab = 0; for (let y = 2; y < q.h - 2; y += n) for (let x = 2; x < q.w - 2; x += n) { const [X, Y] = apply(see, x, y); if (X < 0 || Y < 0 || X > low.w - 1 || Y > low.h - 1) continue; const m = art2.d[y * q.w + x], k = at(low, X, Y); c++; sa += m; sb += k; aa += m * m; bb += k * k; ab += m * k; } if (c < 50) return 0; const d = (aa - (sa * sa) / c) * (bb - (sb * sb) / c); return d > 0 ? (ab - (sa * sb) / c) / Math.sqrt(d) : 0; };
  // The bars say where left and right are, but not how far up or down we are, nor how much the label leans.
  for (const k of [0.8, 0.9, 1, 1.1, 1.22]) for (const lean of [-0.2, -0.1, 0, 0.1, 0.2]) for (let t = -high / 2; t <= high / 2; t += 12) { const h = from2(a, b, u, v, t, k, lean); tries.push({ h, c: score(h, 6) }); }
  tries.sort((x, y) => y.c - x.c);
  let best: Placed | null = null;
  for (const t of tries.slice(0, 5)) {
    let p = tighten(art, pic, t.h, 4, 9, 0.55); if (!p) continue;
    p = tighten(art, pic, p.h, 4, 4, 0.55) ?? p; const f = tighten(art, pic, p.h, 2, 6, 0.6); if (!f) continue;
    const e = tighten(art, pic, f.h, 1, 4, 0.6) ?? f;
    if (!best || e.spots > best.spots) best = e;
    if (best.share > 0.6) break;
  }
  return best;
}
export { gray };
