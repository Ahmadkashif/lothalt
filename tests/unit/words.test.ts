import { expect, test } from "vitest";
import { figures, warn } from "@/product/words";
test("a person is told about O and zero, I and one, and only then", () => {
  expect(warn([{ name: "Lot", text: "L2738B" }])).toBeNull(); expect(warn([{ name: "Lot", text: "L20" }, { name: "Date", text: "2.8" }])).toContain("Lot L20 has a zero");
  expect(warn([{ name: "Lot", text: "L20" }])).toContain("On every box after this one they have to have the same shape");
});
test("two people see which figures on the label are read, and when none are", () => { expect(figures(["24 bags,", "net wt 96 oz"])).toContain('read on every box: "24 bags", "net wt 96 oz".'); expect(figures([])).toContain("one changed figure may not be noticed"); });
