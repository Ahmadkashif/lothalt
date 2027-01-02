/** The score on the examination pictures. The checker was changed once after its first score, and these are the numbers of the second. A row is a kind of fault, or a condition of the picture. */
export type Row = { name: string; n: number; passed: number; stopped: number; unread: number };
const row = (name: string, passed: number, stopped: number, unread: number): Row => ({ name, n: passed + stopped + unread, passed, stopped, unread });
const held = (rows: Row[]) => rows.reduce((n, r) => n + r.stopped + r.unread, 0), boxes = (rows: Row[]) => rows.reduce((n, r) => n + r.n, 0), slipped = (rows: Row[]) => rows.reduce((n, r) => n + r.passed, 0);

/** Inside the stated limits. */
const faults = [row("Wrong barcode", 0, 275, 0), row("Wrong product", 0, 275, 0), row("Old label", 0, 257, 18), row("Wrong date", 0, 183, 92), row("No lot code", 0, 181, 94), row("One wrong character in the lot code", 0, 177, 98), row("No date", 0, 168, 107), row("No label", 0, 0, 275)];
const glare = row("Light shining back from the label", 3, 0, 52);
const goods = [glare, row("Blurred", 45, 1, 9), row("Tilted", 48, 5, 2), row("Turned", 49, 2, 4), row("In shadow", 50, 3, 2), row("Poor light", 51, 1, 3), row("Far away", 52, 0, 3), row("Several of these at once", 51, 0, 4), row("Plain picture", 105, 2, 3)];
/** Worse than the checker is made for. */
const farGoods = [row("Part of the label cut off", 0, 7, 15), row("Light shining back from a code", 0, 0, 22), row("Very blurred", 0, 0, 22), row("Very dark", 8, 1, 13), row("Steep angle", 21, 0, 1)];
const farFaults = [row("Old label", 0, 26, 18), row("One wrong character in the lot code", 0, 8, 27), row("Wrong date", 0, 8, 23)];

/** `idle`: jobs that could not start because the first box or the artwork was refused, and the pictures in them. They are in no other number. */
export const exam = {
  pictures: 3240, jobs: 12, idle: { jobs: 1, boxes: 270 },
  slipped: slipped(faults), wrong: boxes(faults), held: held(goods), good: boxes(goods), faults, goods,
  glare: { held: held([glare]), good: glare.n }, rest: { held: held(goods) - held([glare]), good: boxes(goods) - glare.n },
  far: { slipped: slipped(farFaults), wrong: boxes(farFaults), held: held(farGoods), good: boxes(farGoods), faults: farFaults, goods: farGoods },
  barcode: { slipped: 1374, held: 0 }, text: { slipped: 267, held: 12 },
  seconds: { middle: 1.2, slowest: 6.9 }, first: { slipped: 0, held: 88 },
  /** A smaller set with the faults that the first version let through. Drawn after the limits were set, and scored once with each version. */
  close: { jobs: 11, wrong: 117, slipped: 0, before: 13, o: 44, i: 40, figure: 33, good: 154, held: 19 },
};
