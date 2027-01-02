import { views } from "./bars.ts";
import { colours, hues, type Colours } from "./colour.ts";
import { label, line, marks, soften, type Ready, type Spot } from "./compare.ts";
import { ask, digits, rows, type Figure } from "./figures.ts";
import { apply, flat, gray, type Gray, type Rgba } from "./image.ts";
import { place, ready, type Art, type Code } from "./place.ts";
import { tiles, type Read, type Tile } from "./read.ts";

export type Box = [number, number, number, number];
export type Job = { barcode: { format: string; value: string }; codes: { name: string; text: string; box: Box }[] };
/** What the checker needs from outside: something that reads barcodes, and something that reads a line of print without knowing what it should say. */
export type Tools = { bars: (p: Rgba) => Promise<Code[]>; read: (t: Tile) => Promise<Read> };
export type Verdict = "pass" | "stop" | "look";
export type Why = { part: "barcode" | "label" | "colour" | "code" | "view"; kind: string; name?: string; want?: string; got?: string; at?: Box };
export type Result = { verdict: Verdict; why: Why[]; codes: string[]; numbers: { spot: number; hue: number; lines: number[]; usual: number[]; soft: number; noise: number; share: number; reads: Read[][]; marks: number[][]; figures: { text: string; want: string; got: { text: string; sure: number }[] }[] } };
export type Setup = { job: Job; art: Art; soft: Ready; also: string[]; figures: Figure[] };
export type First = { strips: Gray[]; soft: number; colours: Colours; at?: number[][] };

/** The limits. They were set on the tuning pictures and then left alone. */
export const limits = { spot: 0.18, unsure: 0.13, soft: 0.06, softest: 0.045, hue: 0.3, cells: 3, same: 0.15, rough: 0.27, times: 2.2, other: 0.2, share: 0.35, faint: 0.35, white: 249, near: 90, certain: 0.5, clear: 0.9, figure: 0.8, rim: 60,
  /** Each O, 0, I and 1 against the same one on the first box: in smooth print, in print that differs a little each time, and in rough dots. */
  round: [0.042, 0.08, 0.125], thin: [0.03, 0.05, 0.07], smooth: 0.025, even: 0.08 };

/** A twelve digit UPC and the same number written with thirteen digits are one number. */
export const number = (s: string) => (/^\d{12}$/.test(s) ? "0" + s : s);
/** Letters and digits only. O counts as 0 and I as 1 here; `marks` looks at the shape of each of them. */
export const plain = (s: string) => bare(s).replace(/O/g, "0").replace(/I/g, "1");
const bare = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, "");
/** Whether a reading is the job's code. A letter where the job has a zero or a one is not. The other way round the reader is often wrong, so that is left to the shape. */
export const agrees = (read: string, want: string) => plain(read) === plain(want) && ![...bare(want)].some((c, i) => (c === "0" || c === "1") && bare(read)[i] !== c);
/** The characters of a code that need a look at their shape, by their place among its letters and digits. */
export const alike = (want: string) => [...bare(want)].flatMap((c, i) => (/[O0I1]/.test(c) ? [{ i, c }] : []));
/** Whether one printed code is the job's code: the reader has to be sure of every character and agree, each O, 0, I and 1 has to have its own shape, and the line has to be the line on the first box. Dots of ink are never twice the same, so a line that is rough all along may differ more, but no character may stand out from the rest. */
export function same(worst: number, usual: number, read: { text: string; sure: number }[], want: string, mark: number[]): boolean {
  const near = alike(want), k = usual < limits.smooth ? 0 : usual < limits.even ? 1 : 2;
  return read.some((x) => agrees(x.text, want) && x.sure >= limits.certain) && near.length === mark.length && near.every(({ c }, i) => mark[i] <= (/[O0]/.test(c) ? limits.round : limits.thin)[k]) && worst <= Math.max(limits.same, Math.min(limits.rough, limits.times * usual));
}
/** Whether a line of figures on the label is the line on the artwork. */
export const figured = (want: string, got: { text: string; sure: number }[]) => got.some((g) => g.text === want && g.sure >= limits.figure);
/** The biggest difference between label and artwork that still counts as the same. In a soft picture one changed digit in small print looks like almost nothing, so there it has to be much smaller. */
export const allowed = (soft: number) => (soft >= 2 ? limits.softest : soft >= 1.6 ? limits.soft : limits.unsure);
/** Characters that a reader mixes up on rough print. When only these differ, the line can't be read for certain, and it isn't called wrong. */
const twin = (s: string) => plain(s).replace(/B/g, "8").replace(/S/g, "5").replace(/Z/g, "2").replace(/G/g, "6");
const inset = ([x, y, w, h]: Box): Box => [x + 5, y + 5, w - 10, h - 10];

/** Reads the approved artwork once for each job. It fails when the artwork's own barcode isn't the job's. */
export async function setup(job: Job, picture: Rgba, tools: Tools): Promise<Setup | { problem: "no barcode" | "other barcode" | "too plain"; got?: string }> {
  const g = gray(picture), all = await tools.bars(picture), code = all.find((c) => number(c.text) === number(job.barcode.value));
  if (!code) return all.length ? { problem: "other barcode", got: all[0].text } : { problem: "no barcode" };
  const art = ready(g, code, job.codes.map((c) => c.box)); if (art.spots.length < 24) return { problem: "too plain" };
  return { job, art, soft: soften(g), also: all.map((c) => number(c.text)), figures: await figures(g, code, job, tools) };
}
/** The lines on the artwork whose figures the reader is sure of. The number under the barcode is left out, because the bars themselves are read. */
async function figures(g: Gray, code: Code, job: Job, tools: Tools): Promise<Figure[]> {
  const xs = code.corners.map((c) => c[0]), ys = code.corners.map((c) => c[1]), n = limits.rim, x0 = Math.min(...xs), y0 = Math.min(...ys), x1 = Math.max(...xs), y1 = Math.max(...ys), out: Figure[] = [], flatly = [1, 0, 0, 0, 1, 0, 0, 0], own = job.barcode.value.replace(/\D/g, "");
  for (const r of rows(g, [...job.codes.map((c) => c.box), [Math.round(x0) - 6, Math.round(y0) - 6, Math.round(x1 - x0) + 12, Math.round(y1 - y0) + 12]])) {
    const got: ReturnType<typeof digits>[] = []; let text = ""; for (const t of ask(g, flatly, r)) { const a = await tools.read(t); text ||= a.text; got.push(digits(a)); if (!got[0].text) break; }
    if (!got[0].text || got.some((a) => a.text !== got[0].text || a.sure < limits.clear)) continue;
    const [x, y, w, h] = r.box, all = got[0].text.replace(/\D/g, ""); if (x < x1 + n && x + w > x0 - n && y < y1 + n && y + h > y0 - n && all.length > 1 && own.includes(all)) continue;
    out.push({ ...r, text, want: got[0].text });
  }
  return out;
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
/** Reads the figures on the label. Other figures than on the artwork are wrong, and figures that can't be read for certain are no pass. */
async function printed(s: Setup, seen: Seen, why: Why[], tools: Tools): Promise<Result["numbers"]["figures"]> {
  const out: Result["numbers"]["figures"] = []; if (why.some((w) => w.part === "label" && w.kind === "differs")) return out;
  for (const f of s.figures) {
    const got: { text: string; sure: number }[] = []; for (const t of ask(seen.g, seen.h, f)) { got.push(digits(await tools.read(t))); if (figured(f.want, got)) break; } out.push({ text: f.text, want: f.want, got }); if (figured(f.want, got)) continue;
    const sure = got.every((g) => g.text === got[0].text && g.text && g.sure >= limits.clear), kind = sure ? "differs" : away(seen, f.box) ? "cut" : shiny(seen.seen, f.box) ? "glare" : "unsure", i = why.findIndex((w) => w.part === "label"), one: Why = { part: "label", kind, at: f.box };
    if (i < 0) why.push(one); else if (kind === "differs") why[i] = one; if (kind === "differs") break;
  }
  return out;
}
/** Reads a line in up to two ways. The reader is never told what the line should say; the second way is left out when the first already agrees with the job. */
const reads = async (strip: Gray, want: string, tools: Tools) => { const o: Read[] = []; for (const t of tiles(strip)) { o.push(await tools.read(t)); if (right(o[o.length - 1], want)) break; } return o; };
const right = (r: Read, want: string) => agrees(r.text, want) && r.sure >= limits.certain;
/** Where each O, 0, I and 1 stands on the strip of the first box. */
const stand = (strip: Gray, r: Read[], want: string): number[] => { const i = r.findIndex((x) => right(x, want)), t = tiles(strip)[i], at = r[i]?.each?.filter((_, k) => /[A-Z0-9]/i.test(r[i].text[k])); return t && at ? alike(want).map((c) => (t.from + at[c.i].at * t.w) / t.k) : []; };
const best = (r: Read[]) => [...r].sort((a, b) => b.sure - a.sure)[0];
const result = (codes: string[], why: Why[], numbers: Partial<Result["numbers"]> = {}): Result => ({ codes, why, verdict: !why.length ? "pass" : why.some((w) => stops.has(w.kind)) ? "stop" : "look", numbers: { spot: 0, hue: 0, lines: [], usual: [], soft: 0, noise: 0, share: 0, reads: [], marks: [], figures: [], ...numbers } });
/** These are wrong. All other reasons mean "can't tell", and neither is ever a pass. */
const stops = new Set(["wrong", "differs", "missing", "colour", "other"]);

/** The first box of a job. The reader reads its codes without being told what the job says, and they have to be the same. */
export async function first(s: Setup, p: Rgba, tools: Tools): Promise<{ result: Result; first?: First }> {
  const { codes, why, seen } = await see(s, p, tools); if (!seen) return { result: result(codes, why) };
  why.push(...labels(seen)); const all: Read[][] = [], figures = await printed(s, seen, why, tools);
  for (const [i, c] of s.job.codes.entries()) { const r = await reads(seen.strips[i], c.text, tools); all.push(r); if (!r.some((x) => right(x, c.text))) { const b = best(r); why.push({ part: "code", kind: away(seen, c.box) ? "cut" : b.sure > 0.6 && !r.some((x) => twin(x.text) === twin(c.text)) ? "other" : "unsure", name: c.name, want: c.text, got: b.text, at: c.box }); } }
  const res = result(codes, why, { spot: seen.most, soft: seen.soft, noise: seen.noise, share: seen.share, reads: all, figures });
  return res.verdict === "pass" ? { result: res, first: { strips: seen.strips, soft: seen.soft, colours: colours(p, seen.h, s.art.g.w, s.art.g.h), at: s.job.codes.map((c, i) => stand(seen.strips[i], all[i], c.text)) } } : { result: res };
}

/** Every box after the first. It passes only when the barcode, the label, its colours, the shape of each code and the reading of each code all agree. */
export async function check(s: Setup, f: First, p: Rgba, tools: Tools): Promise<Result> {
  const { codes, why, seen } = await see(s, p, tools); if (!seen) return result(codes, why);
  why.push(...labels(seen)); const figures = await printed(s, seen, why, tools);
  const far = hues(f.colours, colours(p, seen.h, s.art.g.w, s.art.g.h)), hue = far[limits.cells - 1]?.d ?? 0;
  if (hue > limits.hue) { const at: Box = [far[0].x, far[0].y, 40, 40], dull = far.filter((c) => c.d > limits.hue && !shiny(seen.seen, [c.x, c.y, 40, 40])).length < limits.cells; if (!dull || !why.length) why.push({ part: "colour", kind: dull ? "glare" : "colour", at }); }
  if (!f.at) { f.at = []; for (const [i, c] of s.job.codes.entries()) f.at.push(stand(f.strips[i], await reads(f.strips[i], c.text, tools), c.text)); } // a run that began before these were kept
  const softer = Math.sign(seen.soft - f.soft) * Math.sqrt(Math.abs(seen.soft ** 2 - f.soft ** 2)) * 1.5, lines: number[] = [], usual: number[] = [], all: Read[][] = [], near: number[][] = [];
  for (const [i, c] of s.job.codes.entries()) {
    const l = line(f.strips[i], seen.strips[i], softer), r = await reads(seen.strips[i], c.text, tools), agree = r.some((x) => plain(x.text) === plain(c.text)), b = best(r), m = marks(f.strips[i], seen.strips[i], softer, l, f.at?.[i] ?? []); lines.push(l.worst); usual.push(l.usual); all.push(r); near.push(m);
    if (same(l.worst, l.usual, r, c.text, m)) continue;
    const kind = away(seen, c.box) ? "cut" : shiny(seen.seen, c.box) ? "glare" : l.ink < limits.faint ? "missing" : l.worst > (agree ? limits.rough : limits.other) ? "other" : "unsure";
    why.push({ part: "code", kind, name: c.name, want: c.text, got: kind === "missing" ? undefined : b.text, at: c.box });
  }
  return result(codes, why, { spot: seen.most, hue, lines, usual, soft: seen.soft, noise: seen.noise, share: seen.share, reads: all, marks: near, figures });
}
