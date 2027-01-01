import { expect, test } from "vitest";
import { swapped, warn } from "@/product/words";
test("a person is told about O and zero, I and one, and only then", () => {
  expect(warn([{ name: "Lot", text: "L2738B" }])).toBeNull(); expect(warn([{ name: "Lot", text: "L20" }, { name: "Date", text: "2.8" }])).toContain("Lot L20 has a zero");
  expect(swapped("Lot", "L20", ["L2O"])).toContain("reads L2O, and the job says L20"); expect(swapped("Lot", "L 20", ["L20"])).toBeNull(); expect(swapped("Lot", "L20", ["L2O", "L20"])).toBeNull(); expect(swapped("Lot", "L20", ["L28"])).toBeNull();
});
