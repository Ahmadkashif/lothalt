import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import type { ReadIn } from "@/product/runs";
import { join, type Person } from "./helpers";

export const details = { barcode: { format: "UPCA", value: "061414100038" }, codes: [{ name: "Lot", text: "L2719B", box: [640, 590, 520, 85] }, { name: "Best by", text: "BB 14AUG27", box: [640, 675, 520, 85] }], rule: "Best by is 12 months after packing", amount: 400 };
export const art = (name = "artwork.png") => new File([readFileSync("public/practice/trail.png")], name, { type: "image/png" });
export const jobForm = (job: object, file: File | null = art()) => { const f = new FormData(); f.set("job", JSON.stringify(job)); if (file) f.set("artwork", file); return f; };
export const read = (o: Partial<ReadIn> = {}): ReadIn => ({ barcode: ["061414100038"], codes: [["L2719B"], ["BB 14AUG27"]], lines: [0.05, 0.04], usual: [0.01, 0.01], sure: [[0.99, 0.99], [0.99, 0.99]], marks: [[0.01], [0.01]], figures: [{ want: "24", got: [{ text: "24", sure: 0.99 }] }], soft: 1, spot: 0, hue: 0.05, ...o });
export const addPerson = async (p: Person, name: string, pin: string, mayPass = false) => (await p.ok("POST", "/api/people", { name, pin, mayPass })).person.id as string;
export const addJob = async (p: Person, more: object = {}) => p.ok<{ job: { id: string }; version: { id: string } }>("POST", "/api/jobs", jobForm({ ...details, name: "Trail mix", client: "Fern Hollow Foods", ...more }));

/** A workspace with a table, three people, and a job that a second person approved. */
export async function line(owner: Person) {
  const second = await join(owner, "member"), { job, version } = await addJob(owner); await second.ok("POST", `/api/versions/${version.id}`, { ok: true });
  const station = (await owner.ok("POST", "/api/stations", { name: `Table ${randomUUID().slice(0, 4)}` })).station.id as string, packer = await addPerson(owner, "Dana", "1111"), lead = await addPerson(owner, "Ines", "2222", true), other = await addPerson(owner, "Theo", "3333");
  const start = (o: object = {}) => ({ version: version.id, station, packer, first: read(), a: { person: packer, pin: "1111" }, b: { person: lead, pin: "2222" }, ...o });
  return { owner, second, job: job.id, version: version.id, station, packer, lead, other, start, run: async () => (await owner.ok("POST", "/api/runs", start())).run.id as string };
}
export const box = (o: object = {}) => ({ id: randomUUID(), verdict: "pass", why: [], read: read(), tries: 1, at: new Date().toISOString(), ...o });
export const stopped = (o: object = {}) => box({ verdict: "stop", why: [{ part: "code", kind: "other", name: "Lot", want: "L2719B", got: "L2719E" }], read: read({ codes: [["L2719E"], ["BB 14AUG27"]], lines: [0.4, 0.04] }), ...o });
