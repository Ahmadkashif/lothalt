/** Small picture tools. No library and no web code, so the same lines run in the browser, in the tests and in the study. */
export type Gray = { w: number; h: number; d: Float32Array };
export type Rgba = { width: number; height: number; data: Uint8ClampedArray | Uint8Array };
export type Pt = [number, number];
/** A flat picture seen at an angle: x' = (h0 x + h1 y + h2) / (h6 x + h7 y + 1). */
export type H = number[];

export const blank = (w: number, h: number): Gray => ({ w, h, d: new Float32Array(w * h) });
export function gray(p: Rgba): Gray {
  const g = blank(p.width, p.height);
  for (let i = 0, j = 0; i < g.d.length; i++, j += 4) g.d[i] = 0.299 * p.data[j] + 0.587 * p.data[j + 1] + 0.114 * p.data[j + 2];
  return g;
}
export const apply = (h: H, x: number, y: number): Pt => { const w = h[6] * x + h[7] * y + 1; return [(h[0] * x + h[1] * y + h[2]) / w, (h[3] * x + h[4] * y + h[5]) / w]; };
/** First a, then b. */
export function chain(a: H, b: H): H {
  const A = [...a, 1], B = [...b, 1], m = [0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => B[r * 3] * A[c] + B[r * 3 + 1] * A[3 + c] + B[r * 3 + 2] * A[6 + c]));
  return m.slice(0, 8).map((v) => v / m[8]);
}

/** Gauss, in one direction and then the other. */
export function blur(g: Gray, sigma: number): Gray {
  if (sigma < 0.25) return g;
  if (sigma >= 4) return wash(g, sigma);
  const r = Math.max(1, Math.ceil(sigma * 2.6)), k = new Float32Array(2 * r + 1), { w, h } = g, t = blank(w, h), o = blank(w, h), a = g.d, b = t.d, c = o.d; let s = 0;
  for (let i = -r; i <= r; i++) s += k[i + r] = Math.exp((-i * i) / (2 * sigma * sigma)); for (let i = 0; i < k.length; i++) k[i] /= s;
  for (let y = 0; y < h; y++) {
    const p = y * w, edge = (x: number) => { let v = 0; for (let i = -r; i <= r; i++) v += k[i + r] * a[p + Math.min(w - 1, Math.max(0, x + i))]; b[p + x] = v; };
    for (let x = 0; x < Math.min(r, w); x++) edge(x); for (let x = Math.max(r, w - r); x < w; x++) edge(x);
    for (let x = r; x < w - r; x++) { const q = p + x; let v = k[r] * a[q]; for (let i = 1; i <= r; i++) v += k[r + i] * (a[q - i] + a[q + i]); b[q] = v; }
  }
  // Row by row, so that the memory is read in order.
  for (let y = 0; y < h; y++) { const p = y * w; for (let i = -r; i <= r; i++) { const q = Math.min(h - 1, Math.max(0, y + i)) * w, f = k[i + r]; for (let x = 0; x < w; x++) c[p + x] += f * b[q + x]; } }
  return o;
}
/** A wide blur, as three running averages. As quick for a wide one as for a narrow one. */
function wash(g: Gray, sigma: number): Gray {
  const r = Math.max(1, Math.round(sigma * 0.98 - 0.5)), n = 2 * r + 1, { w, h } = g; let a = g;
  for (let k = 0; k < 3; k++) {
    const t = blank(w, h), o = blank(w, h), sum = new Float64Array(w);
    for (let y = 0; y < h; y++) { const p = y * w; let s = 0; for (let i = -r; i <= r; i++) s += a.d[p + Math.min(w - 1, Math.max(0, i))]; for (let x = 0; x < w; x++) { t.d[p + x] = s / n; s += a.d[p + Math.min(w - 1, x + r + 1)] - a.d[p + Math.max(0, x - r)]; } }
    for (let i = -r; i <= r; i++) { const p = Math.min(h - 1, Math.max(0, i)) * w; for (let x = 0; x < w; x++) sum[x] += t.d[p + x]; }
    for (let y = 0; y < h; y++) { const p = y * w, q = Math.min(h - 1, y + r + 1) * w, m = Math.max(0, y - r) * w; for (let x = 0; x < w; x++) { o.d[p + x] = sum[x] / n; sum[x] += t.d[q + x] - t.d[m + x]; } }
    a = o;
  }
  return a;
}
/** Makes a picture smaller by averaging, or larger by blending. */
export function resize(g: Gray, w: number, h: number): Gray {
  w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h));
  const sx = g.w / w, sy = g.h / h, s = sx > 1.2 || sy > 1.2 ? blur(g, 0.42 * Math.max(sx, sy)) : g, o = blank(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) o.d[y * w + x] = at(s, (x + 0.5) * sx - 0.5, (y + 0.5) * sy - 0.5);
  return o;
}
export function at(g: Gray, x: number, y: number): number {
  x = Math.min(g.w - 1.001, Math.max(0, x)); y = Math.min(g.h - 1.001, Math.max(0, y));
  const i = x | 0, j = y | 0, a = x - i, b = y - j, p = j * g.w + i, q = g.w > 1 ? 1 : 0, r = g.h > 1 ? g.w : 0;
  return (g.d[p] * (1 - a) + g.d[p + q] * a) * (1 - b) + (g.d[p + r] * (1 - a) + g.d[p + r + q] * a) * b;
}
/** The part x, y, w, h of the flat label, looked up in the picture. `up` is how many points of the answer cover one of the label. Outside the picture is -1. */
export function flat(p: Gray, h: H, x: number, y: number, w: number, hh: number, up = 1): Gray {
  const o = blank(Math.round(w * up), Math.round(hh * up)), [a, b, c, d, e, f, m, n] = h, W = p.w, X = p.w - 1, Y = p.h - 1, g = p.d;
  for (let j = 0; j < o.h; j++) { const t = y + (j + 0.5) / up - 0.5; for (let i = 0; i < o.w; i++) {
    const s = x + (i + 0.5) / up - 0.5, z = m * s + n * t + 1, u = (a * s + b * t + c) / z, v = (d * s + e * t + f) / z;
    if (!(u >= 0 && v >= 0 && u < X && v < Y)) { o.d[j * o.w + i] = -1; continue; }
    const U = u | 0, V = v | 0, k = u - U, l = v - V, q = V * W + U; o.d[j * o.w + i] = (g[q] * (1 - k) + g[q + 1] * k) * (1 - l) + (g[q + W] * (1 - k) + g[q + W + 1] * k) * l;
  } }
  return o;
}
export function crop(g: Gray, x: number, y: number, w: number, h: number): Gray {
  const o = blank(w, h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) o.d[j * w + i] = g.d[Math.min(g.h - 1, Math.max(0, y + j)) * g.w + Math.min(g.w - 1, Math.max(0, x + i))];
  return o;
}

/** The tilt that sends each `a` to its `b`, by least squares over four or more pairs. */
export function homography(a: Pt[], b: Pt[]): H | null {
  const norm = (p: Pt[]) => { const mx = p.reduce((s, q) => s + q[0], 0) / p.length, my = p.reduce((s, q) => s + q[1], 0) / p.length, d = p.reduce((s, q) => s + Math.hypot(q[0] - mx, q[1] - my), 0) / p.length || 1, k = Math.SQRT2 / d; return { mx, my, k, p: p.map((q): Pt => [(q[0] - mx) * k, (q[1] - my) * k]) }; };
  const A = norm(a), B = norm(b), M = Array.from({ length: 8 }, () => new Float64Array(9));
  for (let i = 0; i < a.length; i++) {
    const [x, y] = A.p[i], [u, v] = B.p[i];
    for (const [r, t] of [[[x, y, 1, 0, 0, 0, -u * x, -u * y], u], [[0, 0, 0, x, y, 1, -v * x, -v * y], v]] as [number[], number][])
      for (let j = 0; j < 8; j++) { for (let k = 0; k < 8; k++) M[j][k] += r[j] * r[k]; M[j][8] += r[j] * t; }
  }
  for (let c = 0; c < 8; c++) {
    let p = c; for (let r = c + 1; r < 8; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    if (Math.abs(M[p][c]) < 1e-10) return null;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = 0; r < 8; r++) if (r !== c) { const f = M[r][c] / M[c][c]; for (let k = c; k < 9; k++) M[r][k] -= f * M[c][k]; }
  }
  const h = M.map((r, i) => r[8] / r[i]), T: H = [A.k, 0, -A.k * A.mx, 0, A.k, -A.k * A.my, 0, 0], U: H = [1 / B.k, 0, B.mx, 0, 1 / B.k, B.my, 0, 0];
  const out = chain(chain(T, h), U);
  return out.every(Number.isFinite) ? out : null;
}

/** How alike two patches are, whatever the light: 1 is the same, 0 is nothing in common. The patch at (ax, ay) in a, and at (bx, by) in b. */
export function alike(a: Gray, ax: number, ay: number, b: Gray, bx: number, by: number, w: number, h: number): number {
  let n = 0, sa = 0, sb = 0, aa = 0, bb = 0, ab = 0;
  for (let j = 0; j < h; j++) {
    const p = (ay + j) * a.w + ax, q = (by + j) * b.w + bx;
    for (let i = 0; i < w; i++) { const u = a.d[p + i], v = b.d[q + i]; if (v < 0 || u < 0) continue; n++; sa += u; sb += v; aa += u * u; bb += v * v; ab += u * v; }
  }
  if (n < w * h * 0.6) return 0;
  const va = aa - (sa * sa) / n, vb = bb - (sb * sb) / n;
  return va < n * 2 || vb < n * 2 ? 0 : (ab - (sa * sb) / n) / Math.sqrt(va * vb);
}
