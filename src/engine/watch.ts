import type { Gray } from "./image.ts";
/** Decides when the box on the table is a new one. It works on small grey pictures of the whole view, a few each second. */
export type Look =
  | "table"    // only the table: ready for a box
  | "moving"   // something is moving
  | "take"     // a new box lies still: look at it now
  | "busy"     // a box is being looked at
  | "same"     // the box that has its answer is still there, or its place can't be seen to be empty
  | "frozen";  // the camera sends the same picture again and again

export const pace = { still: 0.012, calm: 350, frozen: 1200, part: 0.05, left: 0.8, off: 0.1 };

const middle = (v: number[]) => v.sort((a, b) => a - b)[v.length >> 1] ?? 1;
/** For each point, whether it looks like the empty table, whatever the light. */
function like(table: Gray, now: Gray): Uint8Array {
  const r: number[] = []; for (let i = 0; i < now.d.length; i += 3) r.push((now.d[i] + 4) / (table.d[i] + 4));
  // A box covers part of the view, so the light is judged by the ratio that most points share.
  const bins = new Map<number, number>(); let k = 1, n = 0; for (const v of r) { const b = Math.round(Math.log(v) * 12), c = (bins.get(b) ?? 0) + 1; bins.set(b, c); if (c > n) { n = c; k = b; } }
  const near = Math.abs(k) <= 4 ? middle(r.filter((v) => Math.abs(Math.round(Math.log(v) * 12) - k) <= 1)) : 1;
  return Uint8Array.from(now.d, (v, i) => (Math.abs((v + 4) / ((table.d[i] + 4) * near) - 1) < pace.off ? 1 : 0));
}

export class Watch {
  private table: Gray | null = null;
  private last: Gray | null = null;
  private calmSince = 0;
  private sameSince = 0;
  /** The points the last box covered. Until most of them show the table again, no other box counts. */
  private place: Uint8Array | null = null;
  private clear = 0;
  private open = false;
  private shot: Gray | null = null;

  /** Call this with a view of the empty table: when a job starts, and when the tablet was moved. */
  empty(view: Gray) { this.table = view; this.place = null; this.shot = null; this.open = true; this.clear = 0; }

  /** Somebody asked for another look at the box that is lying there. */
  again() { this.place = null; this.open = true; this.clear = 0; this.shot = null; }

  see(view: Gray, at: number): Look {
    const last = this.last; this.last = view;
    if (!this.table || !last) { this.calmSince = this.sameSince = at; return "moving"; }
    let d = 0, equal = true; for (let i = 0; i < view.d.length; i++) { const e = Math.abs(view.d[i] - last.d[i]); d += e; if (e) equal = false; }
    // Every camera has a little noise. Two pictures that are the same to the last point are one picture.
    if (!equal) this.sameSince = at; else if (at - this.sameSince >= pace.frozen) return "frozen";
    if (d / view.d.length / 255 > pace.still) this.calmSince = at;
    const calm = at - this.calmSince >= pace.calm, on = like(this.table, view); let covered = 0; for (const v of on) covered += 1 - v; covered /= on.length;
    if (this.shot) return "busy";
    if (!this.open && this.place) {
      let n = 0, free = 0; for (let i = 0; i < on.length; i++) if (this.place[i]) { n++; free += on[i]; }
      this.clear = free >= n * pace.left ? this.clear + 1 : 0; if (this.clear >= 2) { this.open = true; this.place = null; } else return "same";
    }
    if (covered < pace.part) { if (calm) this.follow(view); return "table"; }
    if (!calm || equal) return "moving";
    this.shot = view; return "take";
  }
  /** The light changes slowly over a shift. The picture of the table follows it while nothing is there. */
  private follow(view: Gray) { const t = this.table!; for (let i = 0; i < t.d.length; i++) t.d[i] += 0.05 * (view.d[i] - t.d[i]); }

  /** The answer for the box is ready. True when that box is still where it was. If it isn't, the answer can't be shown as a pass. */
  answer(): boolean {
    const s = this.shot, v = this.last; this.shot = null; if (!s || !v || !this.table) return false;
    const on = like(this.table, s); this.place = Uint8Array.from(on, (x) => 1 - x); this.open = false; this.clear = 0;
    let n = 0, d = 0; for (let i = 0; i < s.d.length; i++) if (this.place[i]) { n++; d += Math.abs(s.d[i] - v.d[i]); }
    return n > 0 && d / n / 255 < 0.05;
  }
}
