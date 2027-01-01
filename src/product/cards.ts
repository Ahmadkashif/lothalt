import type { Workspace } from "../server/workspace.ts";
import { readFile } from "../server/files.ts";
import { sizeOf } from "./artwork.ts";
import { latest, standing } from "./jobs.ts";
import type { Code, Job } from "./types.ts";
/** The jobs that may run now: open, and with their newest version approved. */
export const ready = (ws: Workspace) => ws.data.list<Job>("job", { where: { closed_at: null }, desc: true }).flatMap((j) => { const v = latest(ws, j.id); if (standing(v) !== "approved") return []; const s = sizeOf(new Uint8Array(readFile(ws.id, v.artwork).data))!; return [{ job: j.id, name: j.name, client: j.client, version: v.id, n: v.n, art: `/api/files/${v.artwork}?view`, w: s.w, h: s.h, barcode: { format: v.barcode_format, value: v.barcode_value }, codes: JSON.parse(v.codes) as Code[], amount: v.amount, practice: v.practice }]; });
