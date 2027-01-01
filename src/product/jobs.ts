import { z } from "zod";
import { db } from "../server/db.ts";
import { Oops } from "../server/errors.ts";
import type { Workspace } from "../server/workspace.ts";
import type { Job, Version } from "./types.ts";

const text = (what: string, max: number) => z.string().trim().min(1, what).max(max), whole = z.number().int().min(0).max(4000);
/** The characters the checker has been measured on. */
const print = /^[A-Z0-9][A-Z0-9 /.:-]*$/;
const Code = z.object({ name: text("Name each code", 30), text: text("Type the code as it must be printed", 32).regex(print, "Use capital letters, figures, spaces and - / . : only"), box: z.tuple([whole, whole, whole.min(40), whole.min(20)]) });
export const Details = z.object({
  barcode: z.object({ format: z.enum(["UPCA", "EAN13", "Code128", "ITF", "QRCode", "DataMatrix"]), value: text("Type the barcode number", 80) }),
  codes: z.array(Code).min(1, "Mark at least one printed code").max(4),
  rule: z.string().trim().max(300).default(""), amount: z.number().int().min(1).max(10_000_000).nullable().default(null),
});
export const NewJob = Details.extend({ name: text("Give the product's name", 120), client: text("Give the client's name", 120) });
export type NewVersion = z.infer<typeof Details>;

export const latest = (ws: Workspace, jobId: string) => ws.data.list<Version>("job_version", { where: { job_id: jobId }, order: "n", desc: true, limit: 1 })[0];
export const versions = (ws: Workspace, jobId: string) => ws.data.list<Version>("job_version", { where: { job_id: jobId }, order: "n", desc: true });
export type Standing = "waiting" | "back" | "approved";
export const standing = (v: Version): Standing => (v.approved_at ? "approved" : v.back_by_name ? "back" : "waiting");

/** Adds what has to be on the box. It ends any work that is going on under the version before it. */
export function addVersion(ws: Workspace, job: Job, d: NewVersion, artwork: string, practice: string | null = null): Version {
  if (job.closed_at) throw new Oops(409, "This job is closed. Open it again first.");
  const old = latest(ws, job.id), n = (old?.n ?? 0) + 1;
  const v = ws.data.insert<Version>("job_version", { job_id: job.id, n, artwork, barcode_format: d.barcode.format, barcode_value: d.barcode.value, codes: d.codes, rule: d.rule, amount: d.amount, practice, made_by: ws.userId, made_by_name: ws.user.name });
  db().prepare("update run set ended_at = ? where workspace_id = ? and job_id = ? and ended_at is null").run(new Date().toISOString(), ws.id, job.id);
  ws.record(old ? "job.changed" : "job.added", `${job.name}, version ${n}`, old && brief(old), brief(v));
  return v;
}
const brief = (v: Version) => ({ barcode: v.barcode_value, codes: Object.fromEntries((JSON.parse(v.codes) as { name: string; text: string }[]).map((c) => [c.name, c.text])), rule: v.rule || undefined, artwork: v.artwork });

export const Answer = z.discriminatedUnion("ok", [z.object({ ok: z.literal(true) }), z.object({ ok: z.literal(false), why: text("Say what has to change", 300) })]);
/** The second person's answer. The one who made the version can't give it. */
export function answerVersion(ws: Workspace, id: string, a: z.infer<typeof Answer>): Version {
  const v = ws.data.get<Version>("job_version", id, "That version"), job = ws.data.get<Job>("job", v.job_id);
  if (latest(ws, v.job_id).id !== v.id) throw new Oops(409, "There is a newer version of this job. Look at that one.");
  if (standing(v) !== "waiting") throw new Oops(409, "This version already has an answer.");
  if (v.made_by === ws.userId) throw new Oops(403, "You made this version, so somebody else has to approve it.", "same_person");
  const now = new Date().toISOString(), out = ws.data.update<Version>("job_version", id, a.ok ? { approved_by: ws.userId, approved_by_name: ws.user.name, approved_at: now } : { back_by_name: ws.user.name, back_why: a.why });
  ws.record(a.ok ? "job.approved" : "job.sent back", `${job.name}, version ${v.n}`, undefined, a.ok ? undefined : a.why);
  return out;
}
