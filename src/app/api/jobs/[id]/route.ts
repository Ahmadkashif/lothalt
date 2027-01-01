import { z } from "zod";
import { latest, standing } from "@/product/jobs";
import type { Job, Run } from "@/product/types";
import { api } from "@/server/api";
import { db } from "@/server/db";
export const GET = api(({ ws, params }) => { const { workspace_id: _, ...job } = ws.data.get<Job>("job", params.id, "That job"), v = latest(ws, job.id); return { job, version: { ...v, codes: JSON.parse(v.codes), standing: standing(v) }, runs: ws.data.list<Run>("run", { where: { job_id: job.id } }).length }; });
export const PATCH = api(async ({ ws, params, body }) => {
  const { closed } = await body(z.object({ closed: z.boolean() })), now = new Date().toISOString(), job = ws.data.update<Job>("job", params.id, { closed_at: closed ? now : null }, "That job");
  if (closed) db().prepare("update run set ended_at = ? where workspace_id = ? and job_id = ? and ended_at is null").run(now, ws.id, job.id);
  ws.record(closed ? "job.closed" : "job.opened again", job.name); return { ok: true };
});
