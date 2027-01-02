import { z } from "zod";
import { agrees, allowed, figured, limits, number, same } from "../engine/check.ts";
import { db } from "../server/db.ts";
import { Oops } from "../server/errors.ts";
import type { Workspace } from "../server/workspace.ts";
import { latest, standing } from "./jobs.ts";
import { signed } from "./people.ts";
import type { BoxRow, Code, Decision, Job, Run, Station, Version } from "./types.ts";

const id = z.string().min(8).max(64), who = z.object({ person: id, pin: z.string().max(12) }), t = z.string().max(120);
const WhyIn = z.object({ part: z.enum(["barcode", "label", "colour", "code", "view"]), kind: z.string().max(20), name: t.optional(), want: t.optional(), got: t.optional(), at: z.tuple([z.number(), z.number(), z.number(), z.number()]).optional() });
/** What the tablet read: the barcodes, and for each code every reading that was made. */
const ReadIn = z.object({ barcode: z.array(t).max(12), codes: z.array(z.array(t).max(4)).max(4), lines: z.array(z.number()).max(4).default([]), usual: z.array(z.number()).max(4).default([]),
  /** How certain each reading was, how far each O, 0, I and 1 is from the first box, and the figures read on the label itself. */
  sure: z.array(z.array(z.number()).max(4)).max(4).default([]), marks: z.array(z.array(z.number()).max(120)).max(4).default([]), figures: z.array(z.object({ want: z.string().max(400), got: z.array(z.object({ text: z.string().max(400), sure: z.number() })).max(4) })).max(400).default([]), soft: z.number().default(0), spot: z.number().default(0), hue: z.number().default(0) });
export type ReadIn = z.infer<typeof ReadIn>;
export const Start = z.object({ version: id, station: id, packer: id, first: ReadIn, a: who, b: who, practice: z.boolean().default(false) });
export const BoxIn = z.object({ id: z.uuid(), verdict: z.enum(["pass", "stop", "look"]), why: z.array(WhyIn).max(12), read: ReadIn, tries: z.number().int().min(1).max(999), at: z.iso.datetime() });
export const DecisionIn = z.object({ what: z.enum(["aside", "passed", "again", "repeat"]), person: id.optional(), pin: z.string().max(12).optional(), reason: z.string().trim().max(200).default("") });

const codesOf = (v: Version) => JSON.parse(v.codes) as Code[];
const read = (r: ReadIn, i: number) => (r.codes[i] ?? []).map((text, k) => ({ text, sure: r.sure[i]?.[k] ?? 0 }));
/** The server looks again at what the tablet read. A pass that doesn't follow from the readings isn't written down as one. */
export function follows(v: Version, r: ReadIn): string | null {
  if (!r.barcode.length || r.barcode.some((b) => number(b) !== number(v.barcode_value)) ) return `The barcode ${r.barcode.length ? `reads ${r.barcode.find((b) => number(b) !== number(v.barcode_value))}` : "wasn't read"}, and the job says ${v.barcode_value}.`;
  for (const [i, c] of codesOf(v).entries()) {
    const fit = read(r, i).filter((x) => agrees(x.text, c.text)); if (!fit.length) return `${c.name} reads ${r.codes[i]?.[0] || "nothing"}, and the job says ${c.text}.`;
    if (!fit.some((x) => x.sure >= limits.certain)) return `${c.name} can't be read for certain.`;
  }
  const line = r.figures.find((f) => !figured(f.want, f.got)); if (line) return `The figures on the label can't be read as ${line.want}, as on the artwork.`;
  return null;
}

/** The same for a box after the first: its shape was compared as well, so the measurements have to add up too. */
export function adds(v: Version, r: ReadIn): string | null {
  const list = codesOf(v), bare = follows({ ...v, codes: "[]" }, r); if (bare) return bare;
  return r.lines.length !== list.length || list.some((c, i) => !same(r.lines[i], r.usual[i] ?? 0, read(r, i), c.text, r.marks[i] ?? [])) || r.spot > allowed(r.soft) || r.hue > limits.hue ? (follows(v, r) ?? "The measurements don't add up to a pass.") : null;
}

export function startRun(ws: Workspace, s: z.infer<typeof Start>): Run {
  const v = ws.data.get<Version>("job_version", s.version, "That job"), job = ws.data.get<Job>("job", v.job_id), station = ws.data.get<Station>("station", s.station, "That table"), packer = ws.data.get<{ name: string; left_at: string | null }>("person", s.packer, "That packer");
  if (job.closed_at) throw new Oops(409, "This job is closed.");
  if (latest(ws, job.id).id !== v.id) throw new Oops(409, "This job was changed. Load it again.", "job_changed");
  if (standing(v) !== "approved") throw new Oops(409, "A second person has to approve this job before it can run.", "not_approved");
  if (packer.left_at) throw new Oops(409, `${packer.name} doesn't work here any more.`);
  if (s.a.person === s.b.person) throw new Oops(400, "Two different people have to confirm the first box.");
  const a = signed(ws, s.a), b = signed(ws, s.b), wrong = follows(v, s.first);
  if (wrong) { ws.record("first box.refused", `${job.name}, version ${v.n}`, undefined, `${wrong} Confirmed by ${a.name} and ${b.name}.`); throw new Oops(409, `This box can't be the first one, even with two names on it. ${wrong}`, "first_differs"); }
  if (s.practice && !v.practice) throw new Oops(400, "This job has no practice boxes.");
  db().prepare("update run set ended_at = ? where workspace_id = ? and station_id = ? and ended_at is null").run(new Date().toISOString(), ws.id, station.id);
  const run = ws.data.insert<Run>("run", { job_id: job.id, version_id: v.id, station_id: station.id, station_name: station.name, packer: packer.name, first_a: a.name, first_b: b.name, first_read: s.first, practice: s.practice });
  ws.record("run.started", `${job.name}, version ${v.n}, ${station.name}`, undefined, `First box confirmed by ${a.name} and ${b.name}`);
  return run;
}

const undecided = (runId: string, wsId: string) => db().prepare("select b.* from box b left join decision d on d.box_id = b.id where b.run_id = ? and b.workspace_id = ? and b.verdict <> 'pass' and d.id is null order by b.n limit 1").get(runId, wsId) as BoxRow | undefined;

/** Writes one box in the log. Sending the same box again changes nothing, so a tablet with poor Wi-Fi can try again. */
export function addBox(ws: Workspace, runId: string, b: z.infer<typeof BoxIn>): BoxRow {
  const run = ws.data.get<Run>("run", runId, "That run"), there = ws.data.find<BoxRow>("box", b.id); if (there) { if (there.run_id !== run.id) throw new Oops(409, "That box belongs to another run."); return there; }
  const v = ws.data.get<Version>("job_version", run.version_id);
  if (run.ended_at && b.at > run.ended_at) throw new Oops(409, "This run has ended, or the job was changed. Start again at the table.", "run_ended");
  if (undecided(run.id, ws.id)) throw new Oops(409, "The box before this one still needs a decision.", "undecided");
  if ((b.verdict === "pass") !== !b.why.length) throw new Oops(400, "A pass has no reasons, and everything else has one.");
  if (b.verdict === "pass") { const wrong = adds(v, b.read); if (wrong) throw new Oops(409, wrong, "not_a_pass"); }
  const n = ((db().prepare("select max(n) n from box where run_id = ?").get(run.id) as { n: number | null }).n ?? 0) + 1;
  return ws.data.insert<BoxRow>("box", { id: b.id, run_id: run.id, job_id: run.job_id, version_id: run.version_id, n, verdict: b.verdict, why: b.why, read: b.read, tries: b.tries, packer: run.packer, at: b.at });
}

export function decide(ws: Workspace, boxId: string, d: z.infer<typeof DecisionIn>): Decision {
  const box = ws.data.get<BoxRow>("box", boxId, "That box"), run = ws.data.get<Run>("run", box.run_id);
  if (db().prepare("select 1 from decision where box_id = ?").get(box.id)) throw new Oops(409, "This box already has a decision.");
  if (box.verdict === "pass" && d.what !== "repeat") throw new Oops(400, "This box passed. Only a box that was counted twice can be marked.");
  if (d.what === "passed" || d.what === "repeat") { if (!d.reason) throw new Oops(400, "Give a reason."); }
  let person = run.packer;
  if (d.what === "passed") {
    if (!d.person || !d.pin) throw new Oops(400, "Choose who lets this box through, and type their PIN.");
    const p = signed(ws, { person: d.person, pin: d.pin }); if (!p.may_pass) throw new Oops(403, `${p.name} may not let boxes through.`, "may_not"); person = p.name;
  }
  return ws.data.insert<Decision>("decision", { box_id: box.id, what: d.what, person, reason: d.reason });
}
