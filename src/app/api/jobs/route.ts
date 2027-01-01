import { assertArtwork } from "@/product/artwork";
import { addVersion, latest, NewJob, standing } from "@/product/jobs";
import type { Job } from "@/product/types";
import { api, form } from "@/server/api";
import { Oops } from "@/server/errors";
import { saveFile } from "@/server/files";
export const GET = api(({ ws }) => ({ jobs: ws.data.list<Job>("job", { desc: true }).map((j) => { const v = latest(ws, j.id); return { id: j.id, name: j.name, client: j.client, closed: !!j.closed_at, version: v.n, standing: standing(v) }; }) }));
export const POST = api(async ({ ws, req }) => {
  const f = await form(req), art = f.get("artwork"); let given: unknown; try { given = JSON.parse(String(f.get("job"))); } catch { throw new Oops(400, "The job's details are missing."); }
  const d = NewJob.parse(given); if (!(art instanceof File)) throw new Oops(400, "Add the approved artwork first."); assertArtwork(new Uint8Array(await art.arrayBuffer()), d.codes);
  const file = await saveFile(ws.id, ws.userId, art, ["image/png", "image/jpeg"]), job = ws.data.insert<Job>("job", { name: d.name, client: d.client }), v = addVersion(ws, job, d, file.id);
  return { job: { id: job.id }, version: { id: v.id } };
});
