import { assertArtwork } from "@/product/artwork";
import { addVersion, Details, latest } from "@/product/jobs";
import type { Job } from "@/product/types";
import { api, form } from "@/server/api";
import { Oops } from "@/server/errors";
import { readFile, saveFile } from "@/server/files";
/** A correction, or the next lot. Without new artwork it keeps the artwork of the version before. */
export const POST = api(async ({ ws, req, params }) => {
  const job = ws.data.get<Job>("job", params.id, "That job"), f = await form(req), art = f.get("artwork"); let given: unknown; try { given = JSON.parse(String(f.get("job"))); } catch { throw new Oops(400, "The job's details are missing."); }
  const d = Details.parse(given), old = latest(ws, job.id), fresh = art instanceof File; if (job.closed_at) throw new Oops(409, "This job is closed. Open it again first.");
  assertArtwork(fresh ? new Uint8Array(await art.arrayBuffer()) : new Uint8Array(readFile(ws.id, old.artwork).data), d.codes);
  const v = addVersion(ws, job, d, fresh ? (await saveFile(ws.id, ws.userId, art, ["image/png", "image/jpeg"])).id : old.artwork, null); return { version: { id: v.id, n: v.n } };
});
