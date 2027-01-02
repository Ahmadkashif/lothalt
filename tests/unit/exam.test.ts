import { expect, test } from "vitest";
import { exam } from "../../src/product/exam";

test("the published tables add up to the published totals", () => {
  expect([exam.slipped, exam.wrong, exam.held, exam.good]).toEqual([0, 2200, 96, 550]);
  expect([exam.far.slipped, exam.far.wrong, exam.far.held, exam.far.good]).toEqual([0, 110, 81, 110]);
  expect([exam.glare, exam.rest]).toEqual([{ held: 52, good: 55 }, { held: 44, good: 495 }]);
  expect(exam.wrong + exam.good + exam.far.wrong + exam.far.good + exam.idle.boxes).toBe(exam.pictures);
  expect(exam.close.o + exam.close.i + exam.close.figure).toBe(exam.close.wrong);
  for (const r of exam.faults) expect(r.n, r.name).toBe(275);
});
