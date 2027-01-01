import { readFileSync } from "node:fs";
import { beforeAll, describe, expect, test } from "vitest";
import { allowed, check, first, number, plain, same, setup, type First, type Job, type Setup, type Tools } from "@/engine/check";
import stored from "@/product/practice-answers.json";
import { open } from "../../study/look";
import { tools } from "../../study/tools";

const answers = stored as unknown as { verdict: string; why: { part: string; kind: string; name?: string }[] }[];
const dir = "public/practice", p = JSON.parse(readFileSync(`${dir}/practice.json`, "utf8")) as { jobs: (Job & { artwork: string })[]; first: string; boxes: { file: string; what: string }[] }, job = p.jobs[0];
let t: Tools, s: Setup, f: First; const pic = (n: string) => open(`${dir}/${n}`);
beforeAll(async () => { t = await tools(); s = await setup(job, await pic(job.artwork), t) as Setup; f = (await first(s, await pic(p.first), t)).first!; }, 120_000);

test("a UPC is the same number with twelve or thirteen digits, and only the letters and digits of a code count", () => { expect(number("061414100038")).toBe(number("0061414100038")); expect(number("061414100038")).not.toBe(number("061414100045")); expect(plain("LOT 1O-1")).toBe(plain("L0T 101")); expect(plain("L2719B")).not.toBe(plain("L2719E")); });

test("rough print may differ evenly, but one character may not stand out, and the reader has to agree", () => {
  expect(same(0.2, 0.1, ["L2719B"], "L2719B")).toBe(true); expect(same(0.2, 0.01, ["L2719B"], "L2719B")).toBe(false); expect(same(0.3, 0.2, ["L2719B"], "L2719B")).toBe(false); expect(same(0.2, 0.1, ["L2719E"], "L2719B")).toBe(false);
  expect(same(0.01, 0.01, ["L27198"], "L2719B")).toBe(true); expect(same(0.05, 0.03, ["L27198"], "L2719B")).toBe(false); expect(allowed(2)).toBeLessThan(allowed(1));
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
