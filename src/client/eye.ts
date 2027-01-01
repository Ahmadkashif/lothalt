import type { First, Job, Result } from "../engine/check.ts";
import type { Rgba } from "../engine/image.ts";
import type { Code } from "../engine/place.ts";
import type { Ask } from "./eye.worker.ts";
/** Talks to the checker in its own thread. */
export class Eye {
  private w = new Worker(new URL("./eye.worker.ts", import.meta.url), { type: "module" });
  private n = 0;
  private open = new Map<number, [(v: unknown) => void, (e: Error) => void]>();
  constructor() {
    this.w.onmessage = (e) => { const p = this.open.get(e.data.id); this.open.delete(e.data.id); if (e.data.error) p?.[1](new Error(e.data.error)); else p?.[0](e.data.ok); };
    this.w.onerror = () => { for (const [, no] of this.open.values()) no(new Error("The checker stopped. Load the page again.")); this.open.clear(); };
  }
  private ask<T>(ask: Ask): Promise<T> { return new Promise<T>((yes, no) => { const id = ++this.n; this.open.set(id, [yes as (v: unknown) => void, no]); this.w.postMessage({ id, ask }); }); }
  bars = (picture: Rgba) => this.ask<Code[]>({ do: "bars", picture });
  setup = (job: Job, picture: Rgba) => this.ask<{ problem?: string; got?: string }>({ do: "setup", job, picture });
  first = (picture: Rgba) => this.ask<{ result: Result; first?: First }>({ do: "first", picture });
  resume = (first: First) => this.ask<object>({ do: "resume", first });
  check = (picture: Rgba) => this.ask<Result>({ do: "check", picture });
  close() { this.w.terminate(); }
}
/** A picture from an address or a file, as plain numbers. */
export async function pixels(from: string | Blob, max = 4096): Promise<ImageData> {
  const blob = typeof from === "string" ? await fetch(from).then((r) => { if (!r.ok) throw new Error("The picture could not be loaded."); return r.blob(); }) : from, b = await createImageBitmap(blob), k = Math.min(1, max / Math.max(b.width, b.height)), c = document.createElement("canvas"); c.width = Math.round(b.width * k); c.height = Math.round(b.height * k);
  const g = c.getContext("2d", { willReadFrequently: true })!; g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(b, 0, 0, c.width, c.height); b.close(); return g.getImageData(0, 0, c.width, c.height);
}
