import { expect, test } from "vitest";
import type { Gray } from "../../src/engine/image";
import { Watch, type Look } from "../../src/engine/watch";
const W = 80, H = 60; let seed = 1; const noise = () => { seed = (seed * 16807) % 2147483647; return (seed / 2147483647 - 0.5) * 3; };
type Box = { x: number; y: number; shade?: number; label?: number } | null;
/** A brown table, a lighter box with a white label and a dark band, and a hand when asked. */
function view(box: Box, o: { light?: number; hand?: number; still?: boolean } = {}): Gray {
  const d = new Float32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let v = 90 + 8 * Math.sin(x / 5); if (box && x >= box.x && x < box.x + 46 && y >= box.y && y < box.y + 34) { const u = x - box.x, w = y - box.y; v = u < 4 || w < 4 || u > 41 || w > 29 ? 150 : w < 12 ? 40 : 235; }
    if (o.hand !== undefined && Math.abs(x - o.hand) < 9 && y > 12) v = 180; d[y * W + x] = v * (o.light ?? 1) + (o.still ? 0 : noise());
  }
  return { w: W, h: H, d };
}
function run() { const w = new Watch(); let t = 0; w.see(view(null), t); w.empty(view(null)); return { w, for: (n: number, f: () => Gray): Look[] => Array.from({ length: n }, () => w.see(f(), (t += 100))) }; }
const A = { x: 16, y: 12 }, taken = (l: Look[]) => l.filter((x) => x === "take").length;

test("an empty table gives no result, and a box that lies still is taken once", () => {
  const r = run(); expect(new Set(r.for(20, () => view(null)))).toEqual(new Set(["table"]));
  const l = r.for(12, () => view(A)); expect(l[0]).toBe("moving"); expect(taken(l)).toBe(1); expect(l.at(-1)).toBe("busy"); expect(r.w.answer()).toBe(true);
});
test("the same box never counts twice, whatever a hand does over it", () => {
  const r = run(); expect(taken(r.for(8, () => view(A)))).toBe(1); r.w.answer();
  expect(taken(r.for(50, () => view(A)))).toBe(0);
  let x = 0; expect(taken(r.for(16, () => view(A, { hand: (x += 5) })))).toBe(0); expect(taken(r.for(20, () => view(A, { hand: 40 })))).toBe(0); expect(taken(r.for(20, () => view(A)))).toBe(0);
});
test("a box pushed a little to the side is still the same box", () => {
  const r = run(); r.for(8, () => view(A)); r.w.answer(); let x = 16; r.for(6, () => view({ x: (x += 1), y: 12 })); expect(taken(r.for(20, () => view({ x, y: 13 })))).toBe(0);
});
test("when the place was seen empty, the next box counts, even in exactly the same place", () => {
  const r = run(); r.for(8, () => view(A)); r.w.answer(); r.for(3, () => view(null)); expect(taken(r.for(10, () => view(A)))).toBe(1);
});
test("a box swapped without the table being seen waits, it doesn't take the old answer", () => {
  const r = run(); r.for(8, () => view(A)); r.w.answer(); const l = r.for(10, () => view({ x: 18, y: 10 })); expect(taken(l)).toBe(0); expect(l.at(-1)).toBe("same");
});
test("a box taken away before the answer is ready can't be shown as a pass", () => {
  const r = run(); r.for(8, () => view(A)); r.for(3, () => view(null)); expect(r.w.answer()).toBe(false);
});
test("a frozen camera is noticed, and gives nothing new", () => {
  const r = run(), f = view(A, { still: true }), l = r.for(30, () => ({ ...f, d: f.d.slice() })); expect(taken(l)).toBe(0); expect(l.at(-1)).toBe("frozen");
});
test("slow and sudden changes of light don't look like a box, and don't hide one", () => {
  const r = run(); let k = 1; expect(new Set(r.for(60, () => view(null, { light: (k -= 0.004) })))).toEqual(new Set(["table"])); expect(taken(r.for(10, () => view(null, { light: k * 1.2 })))).toBe(0);
  expect(taken(r.for(10, () => view(A, { light: k })))).toBe(1); r.w.answer(); r.for(4, () => view(null, { light: k * 0.85 })); expect(taken(r.for(10, () => view(A, { light: k * 0.85 })))).toBe(1);
});
test("until the bare table was seen, the answer is never that a box may come, also while something moves", () => {
  const r = run(); r.for(8, () => view(A)); r.w.answer(); let x = 0;
  expect(new Set(r.for(12, () => view(A, { hand: (x += 6) })))).toEqual(new Set(["same"]));
});
