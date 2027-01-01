/** A made-up camera over a made-up packing table: turns a flat label into a picture of a box, with tilt, blur, glare, shadow and grain. */
import sharp from "sharp";
import { writeBarcode } from "zxing-wasm/writer";
import { homography, type Pt } from "../../src/engine/image.ts";
let seed = 7919; export const start = (n: number) => { seed = n * 7919; };
export const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
export const pick = <T,>(a: readonly T[]) => a[Math.floor(rnd() * a.length)], from = (a: number, b: number) => a + rnd() * (b - a), whole = (a: number, b: number) => Math.floor(from(a, b + 1));
export const DOTS: Record<string, string> = { "0": "0E11131519110E", "1": "040C040404040E", "2": "0E11010204081F", "3": "1F02040201110E", "4": "02060A121F0202", "5": "1F101E0101110E", "6": "0608101E11110E", "7": "1F010204080808", "8": "0E11110E11110E", "9": "0E11110F01020C", A: "0E11111F111111", B: "1E11111E11111E", C: "0E11101010110E", D: "1C12111111121C", E: "1F10101E10101F", F: "1F10101E101010", G: "0E11101711110F", H: "1111111F111111", I: "0E04040404040E", J: "0702020202120C", K: "11121418141211", L: "1010101010101F", M: "111B1515111111", N: "11111915131111", O: "0E11111111110E", P: "1E11111E101010", Q: "0E11111115120D", R: "1E11111E141211", S: "0F10100E01011E", T: "1F040404040404", U: "1111111111110E", V: "11111111110A04", W: "11111115151B11", X: "11110A040A1111", Y: "1111110A040404", Z: "1F01020408101F", "/": "00010204081000", "-": "0000001F000000", ".": "00000000000C0C", ":": "000C0C000C0C00", " ": "00000000000000" };
export const png = async (url: string) => { const { data, info } = await sharp(Buffer.from(url.split(",")[1], "base64")).removeAlpha().raw().toBuffer({ resolveWithObject: true }); return { w: info.width, h: info.height, d: data }; };
export type Rgb = Awaited<ReturnType<typeof png>>;
export async function bars(kind: string, text: string, w: number, h: number): Promise<Rgb> {
  const r = await writeBarcode(text, { format: kind as "UPCA", scale: 8, addHRT: false } as never), blob = (r as { image: Blob }).image;
  const { data, info } = await sharp(Buffer.from(await blob.arrayBuffer())).trim().resize(Math.round(w), Math.round(h), { fit: "fill", kernel: "cubic" }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  return { w: info.width, h: info.height, d: data };
}
export const paste = (a: Rgb, b: Rgb, x: number, y: number) => { for (let j = 0; j < b.h; j++) b.d.copy(a.d, ((y + j) * a.w + x) * 3, j * b.w * 3, (j + 1) * b.w * 3); };
export const conditions = ["plain", "blur", "glare", "tilt", "shadow", "dim", "far", "mixed"] as const;
export type Cond = (typeof conditions)[number];
/** The box on the table, as the tablet sees it. */
export async function shoot(label: Rgb | null, cond: Cond, file: string, hard = false) {
  const W = 1600, HH = 1200, share = cond === "far" ? from(0.5, 0.56) : from(0.62, 0.8), lw = label ? label.w : 1200, lh = label ? label.h : 800, s = Math.min((W * share) / lw, (HH * 0.86) / lh);
  const tilt = (cond === "tilt" ? from(12, 24) : cond === "mixed" ? from(6, 14) : from(0, 6)) * (hard ? 1.6 : 1) * Math.PI / 180, way = from(0, 6.28), spin = (cond === "tilt" ? from(-14, 14) : from(-7, 7)) * Math.PI / 180;
  const f = 1500, ax = Math.cos(way), ay = Math.sin(way), place = ([x, y]: Pt): Pt => { let X = (x - lw / 2) * s, Y = (y - lh / 2) * s; [X, Y] = [X * Math.cos(spin) - Y * Math.sin(spin), X * Math.sin(spin) + Y * Math.cos(spin)]; const along = X * ax + Y * ay, across = -X * ay + Y * ax, u = along * Math.cos(tilt), z = f + along * Math.sin(tilt); const px = (u * ax - across * ay) * f / z, py = (u * ay + across * ax) * f / z; return [W / 2 + px + dx, HH / 2 + py + dy]; };
  const dx = from(-50, 50), dy = from(-30, 30), corners: Pt[] = [[0, 0], [lw, 0], [lw, lh], [0, lh]], back = homography(corners.map(place), corners)!;
  const box = [from(165, 200), from(125, 155), from(85, 115)], over = 2, big = new Float32Array(W * HH * 3), wave = from(0.004, 0.012), wa = from(0, 6);
  for (let y = 0; y < HH; y++) for (let x = 0; x < W; x++) {
    const p = (y * W + x) * 3, grain = 6 * Math.sin((x * Math.cos(wa) + y * Math.sin(wa)) * wave * 8) + (rnd() - 0.5) * 10; let r = 0, g = 0, b = 0;
    for (let i = 0; i < over * over; i++) {
      const X = x + ((i % over) + 0.5) / over - 0.5, Y = y + (Math.floor(i / over) + 0.5) / over - 0.5, w = back[6] * X + back[7] * Y + 1, u = (back[0] * X + back[1] * Y + back[2]) / w, v = (back[3] * X + back[4] * Y + back[5]) / w;
      if (label && u >= 0 && v >= 0 && u < lw - 1 && v < lh - 1) { const i0 = u | 0, j0 = v | 0, a = u - i0, c = v - j0, q = (j0 * lw + i0) * 3, L = label.d; const m = (k: number) => (L[q + k] * (1 - a) + L[q + 3 + k] * a) * (1 - c) + (L[q + lw * 3 + k] * (1 - a) + L[q + lw * 3 + 3 + k] * a) * c; r += m(0); g += m(1); b += m(2); }
      else { r += box[0] + grain; g += box[1] + grain; b += box[2] + grain; }
    }
    big[p] = r / 4; big[p + 1] = g / 4; big[p + 2] = b / 4;
  }
  const la = from(0, 6.28), lk = from(0.05, 0.25), level = cond === "dim" ? from(0.35, 0.5) : cond === "mixed" ? from(0.55, 0.75) : from(0.75, 0.95), cast = [from(0.94, 1.03), 1, from(0.88, 1.05)];
  const sh = cond === "shadow" || cond === "mixed" ? { a: from(0, 6.28), at: from(-250, 250), k: from(0.45, 0.7), soft: from(8, 60) } : null;
  const gl = cond === "glare" ? { x: W / 2 + from(-450, 450), y: HH / 2 + from(-280, 280), a: from(60, 170) * (hard ? 1.5 : 1), b: from(40, 90) * (hard ? 1.5 : 1), t: from(0, 3), k: from(180, 420) } : null, noise = cond === "dim" ? from(4, 7) : from(1.5, 3.5);
  const b3 = new Uint8ClampedArray(W * HH * 3), sig = (cond === "blur" ? from(1.3, 2.1) : cond === "mixed" ? from(0.9, 1.4) : from(0.5, 0.9)) * (hard ? 1.7 : 1), soft = await sharp(Buffer.from(Uint8ClampedArray.from(big).buffer), { raw: { width: W, height: HH, channels: 3 } }).blur(Math.max(0.3, sig)).raw().toBuffer();
  for (let y = 0; y < HH; y++) for (let x = 0; x < W; x++) {
    let k = level * (1 - lk * ((x - W / 2) * Math.cos(la) + (y - HH / 2) * Math.sin(la)) / 1000), add = 0;
    if (sh) k *= 1 - (1 - sh.k) / (1 + Math.exp(-((x - W / 2) * Math.cos(sh.a) + (y - HH / 2) * Math.sin(sh.a) - sh.at) / sh.soft));
    if (gl) { const X = (x - gl.x) * Math.cos(gl.t) + (y - gl.y) * Math.sin(gl.t), Y = -(x - gl.x) * Math.sin(gl.t) + (y - gl.y) * Math.cos(gl.t); add = gl.k * Math.exp(-((X / gl.a) ** 2 + (Y / gl.b) ** 2)); }
    const n = (rnd() + rnd() + rnd() - 1.5) * 2 * noise, p = (y * W + x) * 3; for (let c = 0; c < 3; c++) b3[p + c] = soft[p + c] * k * cast[c] + add + n;
  }
  await sharp(Buffer.from(b3.buffer), { raw: { width: W, height: HH, channels: 3 } }).jpeg({ quality: whole(78, 92) }).toFile(file);
}
