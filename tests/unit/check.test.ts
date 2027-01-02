import { readFileSync } from "node:fs";
import { beforeAll, describe, expect, test } from "vitest";
import { agrees, alike, allowed, check, figured, limits, first, number, plain, same, setup, type First, type Job, type Setup, type Tools } from "@/engine/check";
import stored from "@/product/practice-answers.json";
import { open } from "../../study/look";
import { tools } from "../../study/tools";

const answers = stored as unknown as { verdict: string; why: { part: string; kind: string; name?: string }[] }[];
const dir = "public/practice", p = JSON.parse(readFileSync(`${dir}/practice.json`, "utf8")) as { jobs: (Job & { artwork: string })[]; first: string; boxes: { file: string; what: string }[] }, job = p.jobs[0];
let t: Tools, s: Setup, f: First; const pic = (n: string) => open(`${dir}/${n}`);
beforeAll(async () => { t = await tools(); s = await setup(job, await pic(job.artwork), t) as Setup; f = (await first(s, await pic(p.first), t)).first!; }, 120_000);

test("a UPC is the same number with twelve or thirteen digits, and only the letters and digits of a code count", () => { expect(number("061414100038")).toBe(number("0061414100038")); expect(number("061414100038")).not.toBe(number("061414100045")); expect(plain("LOT 1O-1")).toBe(plain("L0T 101")); expect(plain("L2719B")).not.toBe(plain("L2719E")); });

test("rough print may differ evenly, but one character may not stand out, and the reader has to agree", () => {
  const s = (worst: number, usual: number, text: string, sure = 0.99, mark = [0.01]) => same(worst, usual, [{ text, sure }], "L2719B", mark);
  expect(s(0.2, 0.1, "L2719B")).toBe(true); expect(s(0.2, 0.01, "L2719B")).toBe(false); expect(s(0.3, 0.2, "L2719B")).toBe(false); expect(s(0.2, 0.1, "L2719E")).toBe(false);
  // A reading that is unsure, or that takes the B for an 8, is never a pass, however alike the shape is.
  expect(s(0.01, 0.01, "L27198")).toBe(false); expect(s(0.01, 0.01, "L2719B", 0.45)).toBe(false); expect(s(0.01, 0.01, "L2719B", 0.55)).toBe(true); expect(allowed(2)).toBeLessThan(allowed(1));
});

test("a letter O is not a zero and a letter I is not a one", () => {
  expect(agrees("L27O9B", "L2709B")).toBe(false); expect(agrees("L27I9B", "L2719B")).toBe(false); expect(agrees("L2709B", "L2709B")).toBe(true); expect(agrees("22 0CT 28", "22 OCT 28")).toBe(true); expect(agrees("BB 1O-01", "BB 10-01")).toBe(false); expect(alike("L-2O 1B")).toEqual([{ i: 2, c: "O" }, { i: 3, c: "1" }]);
  const s = (usual: number, text: string, mark: number[]) => same(0.03, usual, [{ text, sure: 0.99 }], "L2709B", mark);
  // The reader calls a letter O a zero, but its shape stands off from the zero on the first box.
  expect(s(0.006, "L2709B", [0.01])).toBe(true); expect(s(0.006, "L2709B", [limits.round[0]])).toBe(true); expect(s(0.006, "L2709B", [limits.round[0] + 0.001])).toBe(false); expect(s(0.006, "L27O9B", [0.01])).toBe(false);
  // A shape that wasn't compared is no pass either.
  expect(s(0.006, "L2709B", [])).toBe(false);
});
test("figures on the label count only when all of them are certain", () => { expect(figured("96", [{ text: "96", sure: 0.99 }])).toBe(true); expect(figured("96", [{ text: "98", sure: 0.99 }])).toBe(false); expect(figured("96", [{ text: "96", sure: limits.figure - 0.01 }])).toBe(false); expect(figured("96", [])).toBe(false); });

describe("pictures of the faults that once slipped through", () => {
  const at = "tests/fixtures/labels", box = (n: string) => open(`${at}/${n}.jpg`), j = JSON.parse(readFileSync(`${at}/job.json`, "utf8")) as Job, name = (r: { verdict: string; why: { part: string; kind: string }[] }) => [r.verdict, ...r.why.map((w) => `${w.part} ${w.kind}`)].join(" ");
  let set: Setup, start: First;
  beforeAll(async () => { set = await setup(j, await open(`${at}/artwork.png`), t) as Setup; const r = await first(set, await box("first"), t); expect(r.result.why).toEqual([]); start = r.first!; }, 120_000);
  test("the lines with figures are found on the artwork", () => { expect(set.figures.map((x) => x.text)).toEqual(expect.arrayContaining(["net wt 96 oz", "24 bags,"])); });
  test("the right box passes", async () => { expect(name(await check(set, start, await box("good"), t))).toBe("pass"); }, 60_000);
  test.each(["98-oz", "86-oz", "9.6-oz", "21-bags"])("a label with %s on it is stopped", async (f) => { expect(name(await check(set, start, await box(f), t))).toBe("stop label differs"); }, 60_000);
  test.each(["L27O9B", "L2709E"])("the lot %s never passes for L2709B", async (f) => { const r = await check(set, start, await box(f), t); expect(r.verdict).not.toBe("pass"); expect(r.why.every((w) => w.part === "code" && w.name === "Lot")).toBe(true); }, 60_000);
  test.each([["L1038A", "LI038A"], ["LI038A", "L1038A"], ["L0719B", "LO719B"], ["LO719B", "L0719B"]])("with %s in the job, %s never passes", async (right, wrong) => {
    const x = { ...set, job: { ...j, codes: [{ ...j.codes[0], text: right }, j.codes[1]] } }, r = await first(x, await box(right), t); if (!r.first) throw new Error(JSON.stringify(r.result));
    expect(name(await check(x, r.first, await box(right), t))).toBe("pass"); expect((await check(x, r.first, await box(wrong), t)).verdict).not.toBe("pass");
  }, 120_000);
  test("a first box with another weight on its label is refused", async () => { const r = await first(set, await box("98-oz"), t); expect(r.first).toBeUndefined(); expect(name(r.result)).toBe("stop label differs"); }, 60_000);
  test("a run that began before the places of zeros were kept goes on", async () => { const { at: _, ...old } = start; expect(name(await check(set, old, await box("good"), t))).toBe("pass"); }, 60_000);
});

describe("the practice boxes", () => {
  test.each(p.boxes.map((b, i) => [b.what, b.file, i] as const))("%s", async (_, file, i) => { const r = await check(s, f, await pic(file), t), a = answers[i]; expect({ verdict: r.verdict, why: r.why.map((w) => [w.part, w.kind, w.name]) }).toEqual({ verdict: a.verdict, why: a.why.map((w) => [w.part, w.kind, w.name]) }); }, 60_000);
  test("no wrong box passes", () => { for (const [i, b] of p.boxes.entries()) if (!/^Good box/.test(b.what)) expect([b.what, answers[i].verdict]).not.toEqual([b.what, "pass"]); });
});

test("a first box with another lot than the job is refused, and the reader is never told the answer", async () => {
  const other = { ...job, codes: [{ ...job.codes[0], text: "L2719E" }, job.codes[1]] }, asked: number[] = [], spy: Tools = { bars: t.bars, read: (...a) => { asked.push(a.length); return t.read(...a); } }, x = await setup(other, await pic(job.artwork), spy) as Setup, r = await first(x, await pic(p.first), spy);
  expect(r.first).toBeUndefined(); expect(r.result.verdict).not.toBe("pass"); expect(r.result.why[0]).toMatchObject({ part: "code", name: "Lot", want: "L2719E", got: expect.stringMatching(/^L2719[B8]$/) }); expect(new Set(asked)).toEqual(new Set([1]));
}, 60_000);
test("a first box with another date or another barcode is refused", async () => {
  for (const other of [{ ...job, codes: [job.codes[0], { ...job.codes[1], text: "BB 14AUG28" }] }]) { const x = await setup(other, await pic(job.artwork), t) as Setup; expect((await first(x, await pic(p.first), t)).first).toBeUndefined(); }
  expect((await first(s, await pic(p.boxes.find((b) => b.what.includes("wrong barcode"))!.file), t)).result.verdict).toBe("stop");
}, 60_000);
test("artwork whose barcode isn't the job's can't be used", async () => { expect(await setup({ ...job, barcode: { ...job.barcode, value: "061414100045" } }, await pic(job.artwork), t)).toEqual({ problem: "other barcode", got: expect.stringContaining("61414100038") }); expect(await setup(job, { width: 900, height: 600, data: new Uint8ClampedArray(900 * 600 * 4).fill(255) }, t)).toEqual({ problem: "no barcode" }); }, 60_000);
test("a reader that finds nothing gives no pass", async () => { const blind: Tools = { bars: t.bars, read: async () => ({ text: "", sure: 0 }) }, r = await check(s, f, await pic("01.jpg"), blind); expect(r.verdict).not.toBe("pass"); }, 60_000);
