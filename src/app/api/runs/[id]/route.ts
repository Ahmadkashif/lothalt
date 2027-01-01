import type { Run } from "@/product/types";
import { api } from "@/server/api";
import { db } from "@/server/db";
/** Whether the run still goes on. The tablet asks every so often, because a change to the job ends it. */
export const GET = api(({ ws, params }) => { const r = ws.data.get<Run>("run", params.id, "That run"); return { run: { id: r.id, ended: !!r.ended_at }, boxes: (db().prepare("select count(*) n from box where run_id = ?").get(r.id) as { n: number }).n }; });
export const PATCH = api(({ ws, params }) => { const r = ws.data.get<Run>("run", params.id, "That run"); if (!r.ended_at) { ws.data.update("run", r.id, { ended_at: new Date().toISOString() }); ws.record("run.ended", r.station_name); } return { ok: true }; });
