import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { saveFile } from "../server/files.ts";
import type { Scoped } from "../server/scoped.ts";
import { hidePin } from "./people.ts";
import type { Why } from "./types.ts";

/** Shown to a visitor of the sample, who has to be able to play every person at the table. */
export const samplePins = "Dana 1111, Ines 2222, Theo 3333";
type Practice = { jobs: { name: string; client: string; artwork: string; barcode: { format: string; value: string }; codes: { name: string; text: string; box: number[] }[] }[] };
const day = 86400_000;

/** Invented clients, products and people. It fills every screen, and says that it is a sample. */
export async function seedSample({ id, data }: { id: string; data: Scoped }) {
  const from = `${process.cwd()}/public/practice`, { jobs: [trail, relish] } = JSON.parse(readFileSync(`${from}/practice.json`, "utf8")) as Practice, now = Date.now(), iso = (t: number) => new Date(t).toISOString();
  const file = async (name: string) => (await saveFile(id, null, { name, bytes: readFileSync(`${from}/${name}`) }, ["image/png"])).id, art = { trail: await file(trail.artwork), relish: await file(relish.artwork) };
  const [one, two] = ["Table 1", "Table 2"].map((name) => data.insert<{ id: string }>("station", { name }).id); for (const [name, pin, may] of [["Dana", "1111", 0], ["Ines", "2222", 1], ["Theo", "3333", 0]] as const) data.insert("person", { name, pin: hidePin(pin), may_pass: may });
  const audit = (who: string, action: string, subject: string, at: number, after?: string) => data.insert("audit", { id: undefined, user_name: who, action, subject, after: after ?? null, at: iso(at) });
  const job = (p: Practice["jobs"][0], name: string, made: number, closed: number | null = null) => { const j = data.insert<{ id: string }>("job", { name, client: p.client, closed_at: closed && iso(closed), created_at: iso(made) }); audit("Marta Velez", "job.added", `${name}, version 1`, made); return j.id; };
  const version = (p: Practice["jobs"][0], jobId: string, file: string, made: number, o: { ok?: number; rule: string; amount: number; practice?: string; name: string; codes?: Practice["jobs"][0]["codes"] }) => { if (o.ok) audit("Owen Pratt", "job.approved", `${o.name}, version 1`, o.ok); return data.insert<{ id: string }>("job_version", { job_id: jobId, n: 1, artwork: file, barcode_format: p.barcode.format, barcode_value: p.barcode.value, codes: o.codes ?? p.codes, rule: o.rule, amount: o.amount, practice: o.practice ?? null, made_by_name: "Marta Velez", ...(o.ok && { approved_by_name: "Owen Pratt", approved_at: iso(o.ok) }), created_at: iso(made) }).id; };
  type Held = { n: number; v: "stop" | "look"; why: Why; what: "aside" | "passed" | "again"; who: string; reason?: string };
  const work = (jobId: string, ver: string, codes: { text: string }[], bar: string, station: [string, string], packer: string, firstBy: [string, string], start: number, boxes: number, held: Held[], name: string) => {
    const read = { barcode: [bar], codes: codes.map((c) => [c.text]), lines: codes.map(() => 0.05), usual: codes.map(() => 0.01), soft: 1, spot: 0, hue: 0.04 }, run = data.insert<{ id: string }>("run", { job_id: jobId, version_id: ver, station_id: station[0], station_name: station[1], packer, first_a: firstBy[0], first_b: firstBy[1], first_read: read, created_at: iso(start), ended_at: iso(start + boxes * 21_000 + 60_000) }).id;
    audit("Marta Velez", "run.started", `${name}, version 1, ${station[1]}`, start, `First box confirmed by ${firstBy[0]} and ${firstBy[1]}`);
    let tries = 1; for (let n = 1; n <= boxes; n++) { const h = held.find((x) => x.n === n), at = iso(start + n * 21_000 + ((n * 7919) % 9) * 900), box = randomUUID(); data.insert("box", { id: box, run_id: run, job_id: jobId, version_id: ver, n, verdict: h?.v ?? "pass", why: h ? [h.why] : [], read: h ? { ...read, codes: read.codes.map((c, i) => (h.why.name && i === 0 && h.why.got ? [h.why.got] : c)) } : read, tries, packer, at }); tries = h?.what === "again" ? tries + 1 : 1; if (h) data.insert("decision", { box_id: box, what: h.what, person: h.who, reason: h.reason ?? "", created_at: at }); }
  };
  const lot = (w: string): Why => ({ part: "code", kind: "other", name: "Lot", want: trail.codes[0].text, got: w, at: trail.codes[0].box as Why["at"] }), shine: Why = { part: "code", kind: "glare", name: "Best by", want: trail.codes[1].text, at: trail.codes[1].box as Why["at"] };
  // An older order, finished and closed.
  const oldName = "Tomato relish, 6 jars, first order", oldCodes = [{ ...relish.codes[0], text: "LOT 60391" }, { ...relish.codes[1], text: "2028-01-12" }], t0 = now - 9 * day, j0 = job(relish, oldName, t0 - day, t0 + 0.4 * day), v0 = version(relish, j0, art.relish, t0 - day, { ok: t0 - 0.8 * day, rule: "24 months after the packing day", amount: 180, name: oldName, codes: oldCodes });
  work(j0, v0, oldCodes, relish.barcode.value, [two, "Table 2"], "Theo", ["Theo", "Ines"], t0, 184, [{ n: 37, v: "look", why: { part: "barcode", kind: "unread" }, what: "again", who: "Theo" }, { n: 92, v: "stop", why: { part: "code", kind: "missing", name: "Lot", want: "LOT 60391", at: relish.codes[0].box as Why["at"] }, what: "aside", who: "Theo" }, { n: 93, v: "stop", why: { part: "code", kind: "missing", name: "Lot", want: "LOT 60391", at: relish.codes[0].box as Why["at"] }, what: "aside", who: "Theo" }, { n: 141, v: "stop", why: { part: "label", kind: "differs", at: [60, 280, 300, 60] }, what: "passed", who: "Ines", reason: "Scuff on the label, all text can be read" }], oldName);
  // The job that is ready to run, with this morning's work.
  const t1 = now - 3 * 3600_000, j1 = job(trail, trail.name, now - 2 * day), v1 = version(trail, j1, art.trail, now - 2 * day, { ok: now - 1.7 * day, rule: "Best by is 12 months after the packing day", amount: 400, practice: "/practice/practice.json", name: trail.name });
  work(j1, v1, trail.codes, trail.barcode.value, [one, "Table 1"], "Dana", ["Dana", "Ines"], t1, 126, [{ n: 18, v: "stop", why: lot("L2719E"), what: "aside", who: "Dana" }, { n: 51, v: "look", why: shine, what: "again", who: "Dana" }, { n: 77, v: "stop", why: { part: "barcode", kind: "wrong", want: trail.barcode.value, got: "061414100045" }, what: "aside", who: "Dana" }, { n: 104, v: "look", why: shine, what: "passed", who: "Ines", reason: "Light on the date, read it by eye" }], trail.name);
  // The next order waits for a second person.
  const j2 = job(relish, relish.name, now - 5 * 3600_000); version(relish, j2, art.relish, now - 5 * 3600_000, { rule: "24 months after the packing day", amount: 240, name: relish.name });
}
