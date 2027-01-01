import { db } from "../server/db.ts";
import { zoneOf } from "../server/zone.ts";
import type { Code, Job, Run, Version, Why } from "./types.ts";
import { done, say, title } from "./words.ts";

export type Line = { id: string; n: number; verdict: "pass" | "stop" | "look"; why: Why[]; tries: number; packer: string; at: string; version: number; table: string; what: string | null; person: string | null; reason: string | null; picture: string | null };
export type Counts = { looked: number; passed: number; firstLook: number; stopped: number; unread: number; aside: number; byPerson: number; again: number; repeat: number; open: number; left: number };
export type Report = { job: Job; versions: (Version & { list: Code[] })[]; runs: Run[]; counts: Counts; held: Line[]; from: string | null; to: string | null; /** The plant's time zone, for every time in the report. */ zone: string };

const lines = `select b.id, b.n, b.verdict, b.why, b.tries, b.packer, b.at, v.n version, r.station_name "table", d.what, d.person, d.reason, p.file picture, b.job_id, j.name job, j.client
  from box b join run r on r.id = b.run_id join job_version v on v.id = b.version_id join job j on j.id = b.job_id left join decision d on d.box_id = b.id left join box_picture p on p.box_id = b.id where b.workspace_id = ?`;
type Raw = Omit<Line, "why"> & { why: string; job_id: string; job: string; client: string };
const read = (r: Raw) => ({ ...r, why: JSON.parse(r.why) as Why[] });

/** The log, newest first. */
export function log(wsId: string, { job, show, before, limit = 100 }: { job?: string; show?: string; before?: string; limit?: number } = {}) {
  const w: string[] = [], v: (string | number)[] = [wsId];
  if (job) { w.push("b.job_id = ?"); v.push(job); } if (before) { w.push("b.at < ?"); v.push(before); }
  if (show === "held") w.push("b.verdict <> 'pass'"); if (show === "person") w.push("d.what = 'passed'"); if (show === "open") w.push("b.verdict <> 'pass' and d.id is null");
  return (db().prepare(`${lines}${w.map((x) => ` and ${x}`).join("")} order by b.at desc, b.n desc limit ?`).all(...v, limit) as Raw[]).map(read);
}
/** Boxes passed by the checker and boxes let through by a person are never added together. */
export function count(wsId: string, jobId?: string, since?: string): Counts {
  const r = db().prepare(`select count(*) looked, sum(b.verdict = 'pass' and d.id is null) passed, sum(b.verdict = 'pass' and d.id is null and b.tries = 1) firstLook, sum(b.verdict = 'stop') stopped, sum(b.verdict = 'look') unread,
    sum(d.what = 'aside') aside, sum(d.what = 'passed') byPerson, sum(d.what = 'again') again, sum(d.what = 'repeat') repeat, sum(b.verdict <> 'pass' and d.id is null) open
    from box b left join decision d on d.box_id = b.id where b.workspace_id = ?${jobId ? " and b.job_id = ?" : ""}${since ? " and b.at >= ?" : ""}`).get(...[wsId, jobId, since].filter((x) => x !== undefined) as string[]) as Record<string, number | null>;
  const c = Object.fromEntries(Object.entries(r).map(([k, v]) => [k, v ?? 0])) as Counts; return { ...c, left: c.passed + c.byPerson };
}
export function report(wsId: string, jobId: string): Report {
  const all = <T>(sql: string) => db().prepare(sql).all(wsId, jobId) as T[], job = all<Job>("select * from job where workspace_id = ? and id = ?")[0];
  const versions = all<Version>("select * from job_version where workspace_id = ? and job_id = ? order by n").map((v) => ({ ...v, list: JSON.parse(v.codes) as Code[] })), runs = all<Run>("select * from run where workspace_id = ? and job_id = ? order by created_at");
  const span = all<{ a: string | null; z: string | null }>("select min(at) a, max(at) z from box where workspace_id = ? and job_id = ?")[0];
  return { job, versions, runs, counts: count(wsId, jobId), held: (db().prepare(`${lines} and b.job_id = ? and (b.verdict <> 'pass' or d.id is not null) order by b.at, b.n`).all(wsId, jobId) as Raw[]).map(read), from: span.a, to: span.z, zone: zoneOf({ id: wsId }).zone };
}
export const fate = (l: Pick<Line, "what" | "person" | "reason">) => (l.what ? `${done[l.what]}, ${l.person}${l.reason ? `: ${l.reason}` : ""}` : "No decision yet");
export const reasons = (l: Pick<Line, "why">) => l.why.map(say).join(" ");
export { title };
/** What a report never claims. It stands on every report. */
export const limitsOf = "This report is about the label and its printed codes only. It doesn't cover contents, allergens, weight or seals, and it doesn't say that a product is safe. The plant's own checks stay in place.";
