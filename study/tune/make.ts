/** Makes the tuning pictures: invented labels, printed codes, and boxes with one fault each, seen by a poor camera. node study/tune/make.ts <folder> [jobs] [seed] */
import { chromium } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import sharp from "sharp";
import { bars, conditions, DOTS, from, paste, pick, png, rnd, shoot, start as seedWith, whole, type Cond, type Rgb } from "./camera.ts";
const [out = "study/tune/set", count = "16", start = "1"] = process.argv.slice(2); seedWith(Number(start));
type Label = { w: number; h: number; name: string; brand: string; size: string; colour: string; font: string; lines: string[]; barcode: string; bw: number; bh: number; bx: number; by: number; code: { x: number; y: number; w: number; h: number; size: number; kind: string; ink: string }; layout: number; claim: string; sort: string; note: string };
/** Runs in the browser. */
function draw({ l, codes, DOTS, jitter, faint }: { l: Label; codes: string[] | null; DOTS: Record<string, string>; jitter: number[]; faint: number }) {
  const c = document.createElement("canvas"); c.width = l.w; c.height = l.h; const g = c.getContext("2d")!;
  g.fillStyle = "#fff"; g.fillRect(0, 0, l.w, l.h);
  const band = l.layout % 3; g.fillStyle = l.colour;
  if (band === 0) g.fillRect(0, 0, l.w, l.h * 0.27); else if (band === 1) g.fillRect(0, 0, l.w * 0.3, l.h); else { g.beginPath(); g.ellipse(l.w * 0.2, l.h * 0.3, l.w * 0.17, l.h * 0.24, 0, 0, 7); g.fill(); }
  const tx = band === 0 ? l.w * 0.04 : l.w * 0.4;
  g.fillStyle = band === 0 ? "#fff" : "#1b1b1b"; g.font = `700 ${l.h * 0.12}px ${l.font}`; g.fillText(l.brand, tx, l.h * 0.13, l.w * 0.56);
  g.font = `400 ${l.h * 0.07}px ${l.font}`; g.fillText(l.name, tx, l.h * 0.23, l.w * 0.56);
  g.fillStyle = "#1b1b1b"; g.font = `700 ${l.h * 0.075}px ${l.font}`; g.fillText(l.size, tx, l.h * 0.36);
  g.font = `600 ${l.h * 0.04}px ${l.font}`; g.fillText(l.claim, tx, l.h * 0.42, l.w * 0.55);
  g.font = `400 ${l.h * 0.03}px ${l.font}`; l.lines.forEach((t, i) => g.fillText(band === 1 ? t.split(" ").slice(0, 3).join(" ") : t, band === 1 ? l.w * 0.33 : l.w * 0.04, l.h * (0.5 + i * 0.045), l.w * 0.44));
  g.font = `600 29px ${l.font}`; g.fillText(l.note, l.w * 0.74, l.h * 0.36);
  g.lineWidth = 2; g.strokeStyle = "#777"; g.strokeRect(l.code.x, l.code.y, l.code.w, l.code.h);
  const codesRough = l.layout % 2 === 0;
  if (codes) codes.forEach((t, i) => {
    const s = l.code.size, y = l.code.y + l.code.h * (i + 0.5) / 2 + jitter[1] * s, x = l.code.x + s * 0.6 + jitter[0] * s;
    g.fillStyle = l.code.ink; g.globalAlpha = faint;
    if (l.code.kind === "dots") { let n = 0; const climb = codesRough ? (Math.random() - 0.5) * 0.12 : 0, wander = () => (codesRough ? (Math.random() - 0.5) * 0.35 : 0); for (const ch of t) { const f = DOTS[ch] ?? DOTS["-"], u = s / 7; for (let r = 0; r < 7; r++) { const v = parseInt(f.slice(r * 2, r * 2 + 2), 16); for (let k = 0; k < 5; k++) if (v & (16 >> k)) { g.beginPath(); g.arc(x + (n * 6.1 + k + 0.5 + wander()) * u, y - s / 2 + (r + 0.5 + wander() + climb * n) * u, u * 0.47, 0, 7); g.fill(); } } n++; } }
    else { g.font = `600 ${s * 1.38}px ${l.code.kind}`; g.textBaseline = "alphabetic"; g.fillText(t, x, y + s / 2); }
    g.globalAlpha = 1;
  });
  return [...g.getImageData(0, 0, l.w, l.h).data].length ? c.toDataURL("image/png") : "";
}
const even = (n: string, first = 3) => { const s = [...n].reduce((a, d, i) => a + Number(d) * (i % 2 ? 4 - first : first), 0); return n + ((10 - (s % 10)) % 10); };
/** One barcode kind, its value, and its size on the label. */
const sorts: [string, () => string, number, number][] = [["UPCA", () => upc(), 380, 150], ["EAN13", () => even("5" + Array.from({ length: 11 }, () => whole(0, 9)).join(""), 1), 380, 150], ["Code128", () => `CASE-${whole(10000, 99999)}-${whole(10, 99)}`, 560, 150], ["ITF", () => even("1" + Array.from({ length: 12 }, () => whole(0, 9)).join("")), 480, 150], ["QRCode", () => `01${whole(1e6, 9e6)}${whole(1e6, 9e6)}`, 200, 200], ["DataMatrix", () => `01${whole(1e6, 9e6)}${whole(1e6, 9e6)}`, 180, 180]];
const upc = () => even("0" + Array.from({ length: 10 }, () => whole(0, 9)).join(""));


const brands = ["Alder & Moss", "Harbour Lane", "Tinfield", "Copper Kettle", "North Quay", "Fern Hollow", "Brightmill", "Oxbow Farm"], goods = ["Oat Bar Variety Case", "Roasted Pepper Dip", "Lavender Hand Soap", "Dog Biscuit Sampler", "Trail Mix Party Box", "Tomato Relish", "Laundry Sheets", "Green Tea Selection", "Beard Balm Duo", "Maple Granola"];
const fonts = ["Liberation Sans", "DejaVu Sans", "DejaVu Serif", "Liberation Serif", "Ubuntu"], kinds = ["dots", "dots", "Liberation Mono", "DejaVu Sans Mono", "Ubuntu Mono", "Liberation Sans"], colours = ["#7a1f2b", "#1d4f7c", "#2d6a3a", "#d98a1f", "#4b2e83", "#0f6b6b"];
const words = "Keep in a cool dry place away from sunlight Packed for the client named on the case Handle with care Do not stack more than six high Contents may settle Recycle this carton where you can".split(" ");
const months = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const browser = await chromium.launch({ channel: "chrome" }), page = await browser.newPage(), answers: Record<string, unknown>[] = [];
async function render(l: Label, codes: string[] | null, tidy = false): Promise<Rgb> {
  const a = await png(await page.evaluate(draw, { l, codes, DOTS, jitter: tidy ? [0, 0] : [from(-0.35, 0.35), from(-0.18, 0.18)], faint: tidy ? 1 : from(0.72, 1) }));
  paste(a, await bars(l.sort, l.barcode, l.bw, l.bh), l.bx, l.by); return a;
}
const digit = (t: string) => { const at = [...t].map((c, i) => (/\d/.test(c) ? i : -1)).filter((i) => i >= 0), i = pick(at), near: Record<string, string> = { "8": "3690", "3": "8592", "6": "5880", "5": "6399", "0": "8690", "9": "0835", "1": "7424", "7": "1112", "4": "1911", "2": "7311" }; return t.slice(0, i) + (rnd() < 0.6 ? pick([...near[t[i]]].filter((c) => c !== t[i])) : String((Number(t[i]) + whole(1, 9)) % 10)) + t.slice(i + 1); };
let last: Label | null = null;
for (let j = 1; j <= Number(count); j++) {
  const [sort, value, bw, bh] = sorts[(j - 1 + Number(start)) % sorts.length], w = 1200, h = whole(640, 860), layout = whole(0, 11), size = whole(34, 52), l: Label = { w, h, layout, name: pick(goods), brand: pick(brands), size: pick(["12 x 40 g", "NET WT 14 OZ", "6 x 250 ml", "24 COUNT", "1.5 kg"]), colour: pick(colours), font: `"${pick(fonts)}"`, claim: pick(["New recipe", "Made with whole oats", "Store upright", "Gift set"]), lines: Array.from({ length: 5 }, () => Array.from({ length: 6 }, () => pick(words)).join(" ")), barcode: value(), sort, note: `Pack ${whole(100, 999)} rev ${whole(2, 9)}`, bw, bh, bx: 0, by: 0, code: { x: 640, y: h - size * 4 - 30, w: 530, h: size * 4, size, kind: pick(kinds), ink: pick(["#111", "#222", "#1a1a3a"]) } };
  l.bx = 60; l.by = h - l.bh - 36;
  if (l.layout % 3 === 1) { l.bx = l.bw > 480 ? 620 : 700; l.by = Math.round(h * 0.45); } // under the size, right of the band
  const y = whole(26, 28), date = new Date(Date.UTC(2000 + y, whole(0, 11), whole(1, 28))), dd = String(date.getUTCDate()).padStart(2, "0"), mm = String(date.getUTCMonth() + 1).padStart(2, "0"), style = whole(0, 3);
  const fmt = (d: Date) => { const D = String(d.getUTCDate()).padStart(2, "0"), M = d.getUTCMonth(), Y = String(d.getUTCFullYear()); return style === 0 ? `${D} ${months[M]} ${Y}` : style === 1 ? `${Y}-${String(M + 1).padStart(2, "0")}-${D}` : style === 2 ? `${String(M + 1).padStart(2, "0")}/${D}/${Y.slice(2)}` : `BB ${D}${months[M]}${Y.slice(2)}`; }; void dd; void mm;
  const lot = pick([() => `L${whole(1000, 9999)}`, () => `LOT ${whole(10000, 99999)}${pick([..."ABCDEFGH"])}`, () => `${pick([..."ABCDEFGHK"])}${whole(100, 999)}-${whole(10, 99)}`, () => `L${y}${whole(100, 365)}${pick([..."ABC"])}`])(), bb = fmt(date);
  const dir = `${out}/job-${String(j).padStart(2, "0")}`; mkdirSync(`${dir}/boxes`, { recursive: true });
  const save = async (r: Rgb, f: string) => sharp(r.d, { raw: { width: r.w, height: r.h, channels: 3 } }).png().toFile(f);
  await save(await render(l, null, true), `${dir}/artwork.png`);
  const half = l.code.h / 2; writeFileSync(`${dir}/job.json`, JSON.stringify({ name: `${l.brand} ${l.name}`, artwork: "artwork.png", first: "first.jpg", barcode: { format: sort, value: l.barcode }, codes: [{ name: "Lot", text: lot, box: [l.code.x, l.code.y, l.code.w, half] }, { name: "Date", text: bb, box: [l.code.x, l.code.y + half, l.code.w, half] }] }, null, 1));
  await shoot(await render(l, [lot, bb]), "plain", `${dir}/first.jpg`);
  let n = 0; const add = async (r: Rgb | null, fault: string, cond: Cond, more = {}, hard = false) => { const f = `${String(++n).padStart(3, "0")}.jpg`; await shoot(r, cond, `${dir}/boxes/${f}`, hard); answers.push({ job: `job-${String(j).padStart(2, "0")}`, file: f, fault, condition: cond, hard, kind: l.code.kind, ...more }); };
  for (const c of conditions) for (let i = 0; i < (c === "plain" ? 3 : 2); i++) await add(await render(l, [lot, bb]), "good", c);
  const any = () => pick(conditions);
  for (let i = 0; i < 5; i++) { const t = digit(lot); await add(await render(l, [t, bb]), "lot digit", any(), { printed: t, job_says: lot }); }
  // Letters that look like a digit or like each other are the hardest to tell apart.
  const twins: Record<string, string> = { B: "8", G: "6", E: "F", F: "E", C: "G", A: "4", H: "N", K: "X" }, k = [...lot].findLastIndex((c) => twins[c]);
  if (k >= 0) for (let i = 0; i < 3; i++) { const t = lot.slice(0, k) + twins[lot[k]] + lot.slice(k + 1); await add(await render(l, [t, bb]), "lot letter", any(), { printed: t, job_says: lot }); }
  for (let i = 0; i < 4; i++) { const t = i % 2 ? digit(bb) : fmt(new Date(+date + 864e5 * pick([1, -1, 30, 365]))); await add(await render(l, [lot, t]), "date", any(), { printed: t, job_says: bb }); }
  for (let i = 0; i < 2; i++) await add(await render({ ...l, barcode: sort === "UPCA" || sort === "ITF" ? even(digit(l.barcode.slice(0, -1))) : sort === "EAN13" ? even(digit(l.barcode.slice(0, -1)), 1) : digit(l.barcode) }, [lot, bb]), "barcode", any());
  const olds: [string, Partial<Label>][] = [["size", { size: digit(l.size) }], ["claim", { claim: "Improved recipe" }], ["line", { lines: l.lines.map((t, i) => (i === 2 ? "Keep frozen until the day of use and stir" : t)) }], ["name", { name: pick(goods.filter((g) => g !== l.name)) }], ["colour", { colour: pick(colours.filter((c) => c !== l.colour)) }], ["line gone", { lines: l.lines.slice(0, 4) }], ["one digit", { note: digit(l.note) }]];
  for (const [what, o] of olds) await add(await render({ ...l, ...o }, [lot, bb]), "old label", any(), { what });
  await add(null, "no label", any()); await add(await render(l, ["", bb]), "no lot", any()); await add(await render(l, [lot, ""]), "no date", any()); await add(await render(l, null), "no codes", any());
  if (last) { await add(await render(last, [lot, bb]), "wrong product", any()); await add(await render({ ...last, barcode: l.barcode, sort: l.sort, bw: l.bw, bh: l.bh }, [lot, bb]), "wrong product", any(), { what: "with this barcode" }); }
  for (const c of ["blur", "glare", "tilt"] as const) await add(await render(l, [lot, bb]), "good", c, {}, true);
  last = l; console.log(dir, l.code.kind, lot, bb);
}
writeFileSync(`${out}/answers.json`, JSON.stringify(answers)); await browser.close();
