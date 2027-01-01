import { views } from "./bars.ts";
import { colours, hues, type Colours } from "./colour.ts";
import { label, line, soften, type Ready, type Spot } from "./compare.ts";
import { apply, flat, gray, type Gray, type Rgba } from "./image.ts";
import { place, ready, type Art, type Code } from "./place.ts";
import { tiles, type Read, type Tile } from "./read.ts";

export type Box = [number, number, number, number];
export type Job = { barcode: { format: string; value: string }; codes: { name: string; text: string; box: Box }[] };
/** What the checker needs from outside: something that reads barcodes, and something that reads a line of print without knowing what it should say. */
export type Tools = { bars: (p: Rgba) => Promise<Code[]>; read: (t: Tile) => Promise<Read> };
export type Verdict = "pass" | "stop" | "look";
export type Why = { part: "barcode" | "label" | "colour" | "code" | "view"; kind: string; name?: string; want?: string; got?: string; at?: Box };
export type Result = { verdict: Verdict; why: Why[]; codes: string[]; numbers: { spot: number; hue: number; lines: number[]; usual: number[]; soft: number; noise: number; share: number; reads: Read[][] } };
export type Setup = { job: Job; art: Art; soft: Ready; also: string[] };
export type First = { strips: Gray[]; soft: number; colours: Colours };

/** The limits. They were set on the tuning pictures and then left alone. */
export const limits = { spot: 0.18, unsure: 0.13, soft: 0.06, softest: 0.045, hue: 0.3, cells: 3, same: 0.15, rough: 0.27, times: 2.2, other: 0.2, share: 0.35, faint: 0.35, sharp: 0.025, white: 249, near: 90 };

/** A twelve digit UPC and the same number written with thirteen digits are one number. */
export const number = (s: string) => (/^\d{12}$/.test(s) ? "0" + s : s);
/** Letters and digits only. The reader can't tell O from 0 or I from 1, so they count as one here; the comparison with the first box looks at the shape. */
export const plain = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, "").replace(/O/g, "0").replace(/I/g, "1");
/** Characters that a reader mixes up on rough print. They count as one only when the shape is almost the same as on the first box. */
const twin = (s: string) => plain(s).replace(/B/g, "8").replace(/S/g, "5").replace(/Z/g, "2").replace(/G/g, "6");
/** Whether one printed code is the job's code: the reader has to agree, and the shape has to be the shape on the first box. Dots of ink are never twice the same, so a line that is rough all along may differ more, but no character may stand out from the rest. */
export function same(worst: number, usual: number, read: string[], want: string): boolean {
  if (read.some((x) => plain(x) === plain(want))) return worst <= Math.max(limits.same, Math.min(limits.rough, limits.times * usual));
  return worst <= limits.sharp && read.some((x) => twin(x) === twin(want));
}
/** The biggest difference between label and artwork that still counts as the same. In a soft picture one changed digit in small print looks like almost nothing, so there it has to be much smaller. */
export const allowed = (soft: number) => (soft >= 2 ? limits.softest : soft >= 1.6 ? limits.soft : limits.unsure);
const inset = ([x, y, w, h]: Box): Box => [x + 5, y + 5, w - 10, h - 10];

/** Reads the approved artwork once for each job. It fails when the artwork's own barcode isn't the job's. */
export async function setup(job: Job, picture: Rgba, tools: Tools): Promise<Setup | { problem: "no barcode" | "other barcode" | "too plain"; got?: string }> {
  const g = gray(picture), all = await tools.bars(picture), code = all.find((c) => number(c.text) === number(job.barcode.value));
  if (!code) return all.length ? { problem: "other barcode", got: all[0].text } : { problem: "no barcode" };
  const art = ready(g, code, job.codes.map((c) => c.box)); if (art.spots.length < 24) return { problem: "too plain" };
  return { job, art, soft: soften(g), also: all.map((c) => number(c.text)) };
}

type Seen = { g: Gray; h: number[]; share: number; strips: Gray[]; spots: Spot[]; most: number; soft: number; noise: number; seen: Gray };
/** Barcode, place and label: the part that is the same for the first box and every box after it. */
async function see(s: Setup, p: Rgba, tools: Tools): Promise<{ codes: string[]; why: Why[]; seen?: Seen }> {
  const g = gray(p), want = number(s.job.barcode.value); let hit: Code | undefined; const others = new Set<string>();
  for (const v of views(g)) {
    const all = (await tools.bars(v)).map((c) => sized(c, v.width / g.w)), mine = all.find((c) => number(c.text) === want), rest = all.filter((c) => number(c.text) !== want && !s.also.includes(number(c.text))); others.clear();
    hit = mine; for (const c of rest) others.add(c.text);
    // Two answers from the same bars: one of them is a misreading, so look again.
    if (rest.some((c) => all.some((o) => o !== c && o.text !== c.text && over(o, c)))) continue;
    if (hit || others.size) break;
  }
  const codes = [...(hit ? [hit.text] : []), ...others];
  if (!hit) return { codes, why: [others.size ? { part: "barcode", kind: "wrong", want: s.job.barcode.value, got: codes[0] } : { part: "barcode", kind: "unread" }] };
  const why: Why[] = others.size ? [{ part: "barcode", kind: "second", want: s.job.barcode.value, got: [...others][0] }] : [];
  const at = place(s.art, g, hit); if (!at || at.share < limits.share) return { codes, why: [...why, { part: "label", kind: "unplaced" }] };
  const l = label(s.art, s.soft, g, at.h, s.job.codes.map((c) => c.box));
  return { codes, why, seen: { g, h: at.h, share: at.share, strips: s.job.codes.map((c) => flat(g, at.h, ...inset(c.box), 1.5)), spots: l.spots, most: l.most, soft: l.soft, noise: l.noise, seen: l.seen } };
}
const sized = (c: Code, k: number): Code => (k === 1 ? c : { ...c, corners: c.corners.map(([x, y]) => [x / k, y / k]) as Code["corners"] });
/** Whether two barcodes were read from the same place. */
function over(a: Code, b: Code): boolean { const [p, q] = [a, b].map((c) => [0, 1].flatMap((k) => [Math.min(...c.corners.map((z) => z[k])), Math.max(...c.corners.map((z) => z[k]))])); return p[0] < q[1] && q[0] < p[1] && p[2] < q[3] + 30 && q[2] < p[3] + 30; }
/** Whether light bounces off the label so hard that the print near here is gone. */
function shiny(g: Gray, [x, y, w, h]: Box): boolean {
  const n = limits.near; let c = 0; for (let j = Math.max(0, y - n); j < Math.min(g.h, y + h + n); j += 4) for (let i = Math.max(0, x - n); i < Math.min(g.w, x + w + n); i += 4) if (g.d[j * g.w + i] >= limits.white) c++; return c > 12;
}
/** Whether this part of the label is past the edge of the picture. */
const outside = (s: Seen, p: { x: number; y: number; w: number; h: number }) => [[p.x, p.y], [p.x + p.w, p.y], [p.x, p.y + p.h], [p.x + p.w, p.y + p.h]].some(([x, y]) => { const [a, b] = apply(s.h, x, y); return a < 2 || b < 2 || a > s.g.w - 3 || b > s.g.h - 3; });
const away = (s: Seen, [x, y, w, h]: Box) => outside(s, { x, y, w, h });
function labels(s: Seen): Why[] {
  const some = s.spots.filter((p) => p.d > allowed(s.soft)), bad = some.filter((p) => p.d > limits.spot); if (!some.length) return [];
  if (!bad.length) { const p = some[0]; return [{ part: "label", kind: outside(s, p) ? "cut" : shiny(s.seen, [p.x, p.y, p.w, p.h]) ? "glare" : "unsure", at: [p.x, p.y, p.w, p.h] }]; }
  const cut = bad.find((p) => outside(s, p)); if (cut) return [{ part: "label", kind: "cut", at: [cut.x, cut.y, cut.w, cut.h] }];
  const real = bad.filter((p) => !shiny(s.seen, [p.x, p.y, p.w, p.h])), show = real[0] ?? bad[0]; return [{ part: "label", kind: real.length ? "differs" : "glare", at: [show.x, show.y, show.w, show.h] }];
}
/** Reads a line in up to two ways. The reader is never told what the line should say; the second way is left out when the first already agrees with the job. */
const reads = async (strip: Gray, want: string, tools: Tools) => { const o: Read[] = []; for (const t of tiles(strip)) { o.push(await tools.read(t)); if (plain(o[o.length - 1].text) === plain(want)) break; } return o; };
const best = (r: Read[]) => [...r].sort((a, b) => b.sure - a.sure)[0];
const result = (codes: string[], why: Why[], numbers: Partial<Result["numbers"]> = {}): Result => ({ codes, why, verdict: !why.length ? "pass" : why.some((w) => stops.has(w.kind)) ? "stop" : "look", numbers: { spot: 0, hue: 0, lines: [], usual: [], soft: 0, noise: 0, share: 0, reads: [], ...numbers } });
/** These are wrong. All other reasons mean "can't tell", and neither is ever a pass. */
const stops = new Set(["wrong", "differs", "missing", "colour", "other"]);

/** The first box of a job. The reader reads its codes without being told what the job says, and they have to be the same. */
export async function first(s: Setup, p: Rgba, tools: Tools): Promise<{ result: Result; first?: First }> {
  const { codes, why, seen } = await see(s, p, tools); if (!seen) return { result: result(codes, why) };
  why.push(...labels(seen)); const all: Read[][] = [];
  for (const [i, c] of s.job.codes.entries()) { const r = await reads(seen.strips[i], c.text, tools); all.push(r); if (!r.some((x) => plain(x.text) === plain(c.text))) { const b = best(r); why.push({ part: "code", kind: away(seen, c.box) ? "cut" : b.sure > 0.6 && !r.some((x) => twin(x.text) === twin(c.text)) ? "other" : "unsure", name: c.name, want: c.text, got: b.text, at: c.box }); } }
  const res = result(codes, why, { spot: seen.most, soft: seen.soft, noise: seen.noise, share: seen.share, reads: all });
  return res.verdict === "pass" ? { result: res, first: { strips: seen.strips, soft: seen.soft, colours: colours(p, seen.h, s.art.g.w, s.art.g.h) } } : { result: res };
}

/** Every box after the first. It passes only when the barcode, the label, its colours, the shape of each code and the reading of each code all agree. */
export async function check(s: Setup, f: First, p: Rgba, tools: Tools): Promise<Result> {
  const { codes, why, seen } = await see(s, p, tools); if (!seen) return result(codes, why);
  why.push(...labels(seen));
  const far = hues(f.colours, colours(p, seen.h, s.art.g.w, s.art.g.h)), hue = far[limits.cells - 1]?.d ?? 0;
  if (hue > limits.hue) { const at: Box = [far[0].x, far[0].y, 40, 40], dull = far.filter((c) => c.d > limits.hue && !shiny(seen.seen, [c.x, c.y, 40, 40])).length < limits.cells; if (!dull || !why.length) why.push({ part: "colour", kind: dull ? "glare" : "colour", at }); }
  const softer = Math.sign(seen.soft - f.soft) * Math.sqrt(Math.abs(seen.soft ** 2 - f.soft ** 2)) * 1.5, lines: number[] = [], usual: number[] = [], all: Read[][] = [];
  for (const [i, c] of s.job.codes.entries()) {
    const l = line(f.strips[i], seen.strips[i], softer), r = await reads(seen.strips[i], c.text, tools), agree = r.some((x) => plain(x.text) === plain(c.text)), b = best(r); lines.push(l.worst); usual.push(l.usual); all.push(r);
    if (same(l.worst, l.usual, r.map((x) => x.text), c.text)) continue;
    const kind = away(seen, c.box) ? "cut" : shiny(seen.seen, c.box) ? "glare" : l.ink < limits.faint ? "missing" : l.worst > (agree ? limits.rough : limits.other) ? "other" : "unsure";
    why.push({ part: "code", kind, name: c.name, want: c.text, got: kind === "missing" ? undefined : b.text, at: c.box });
  }
  return result(codes, why, { spot: seen.most, hue, lines, usual, soft: seen.soft, noise: seen.noise, share: seen.share, reads: all });
}
