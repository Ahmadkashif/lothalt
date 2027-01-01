import { Oops } from "../server/errors.ts";
/** The size of a PNG, JPEG or WebP picture, read from its first bytes. */
export function sizeOf(b: Uint8Array): { w: number; h: number } | null {
  const v = new DataView(b.buffer, b.byteOffset, b.length); if (b.length < 30) return null;
  if (v.getUint32(0) === 0x89504e47) return { w: v.getUint32(16), h: v.getUint32(20) };
  if (b[0] === 0xff && b[1] === 0xd8) { let i = 2; while (i + 9 < b.length) { if (b[i] !== 0xff) { i++; continue; } const m = b[i + 1]; if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return { h: v.getUint16(i + 5), w: v.getUint16(i + 7) }; i += m === 0xff ? 1 : 2 + v.getUint16(i + 2); } }
  return null;
}
export function assertArtwork(b: Uint8Array, codes: { name: string; box: number[] }[]) {
  const s = sizeOf(b); if (!s) throw new Oops(415, "The artwork has to be a PNG or a JPEG picture.");
  if (s.w < 600 || s.h < 300 || s.w > 2000 || s.h > 2000) throw new Oops(400, `The artwork is ${s.w} by ${s.h} points. It has to be between 600 and 2,000 points wide.`);
  for (const c of codes) if (c.box[0] + c.box[2] > s.w || c.box[1] + c.box[3] > s.h) throw new Oops(400, `The place for ${c.name} lies outside the artwork.`);
}
