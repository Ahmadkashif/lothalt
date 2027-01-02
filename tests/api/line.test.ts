import { beforeAll, expect, test } from "vitest";
import { db } from "@/server/db";
import { count, report } from "@/product/report";
import { signUp, upload } from "./helpers";
import { addJob, art, box, details, jobForm, line, read, stopped } from "./line";

let l: Awaited<ReturnType<typeof line>>;
beforeAll(async () => { l = await line(await signUp("Kestrel Packing")); });
const say = async (r: Response) => [r.status, (await r.json()).error] as [number, string];

test("the maker can't approve their own job, and an unapproved job can't start", async () => {
  const { version } = await addJob(l.owner);
  expect(await say(await l.owner.post(`/api/versions/${version.id}`, { ok: true }))).toEqual([403, expect.stringContaining("somebody else has to approve")]);
  expect(await say(await l.owner.post("/api/runs", l.start({ version: version.id })))).toEqual([409, expect.stringContaining("second person")]);
  await l.second.ok("POST", `/api/versions/${version.id}`, { ok: false, why: "The lot is last month's" });
  expect((await l.second.post(`/api/versions/${version.id}`, { ok: true })).status).toBe(409);
  expect((await l.owner.post("/api/runs", l.start({ version: version.id }))).status).toBe(409);
});
test("two people can't confirm a first box that differs from the job", async () => {
  expect(await say(await l.owner.post("/api/runs", l.start({ first: read({ codes: [["L2719E"], ["BB 14AUG27"]] }) })))).toEqual([409, expect.stringContaining("Lot reads L2719E, and the job says L2719B")]);
  expect(await say(await l.owner.post("/api/runs", l.start({ first: read({ barcode: ["061414100045"] }) })))).toEqual([409, expect.stringContaining("061414100045")]);
  expect((await l.owner.post("/api/runs", l.start({ first: read({ barcode: [] }) }))).status).toBe(409);
  expect((await l.owner.post("/api/runs", l.start({ first: read({ codes: [["L2719B"]] }) }))).status).toBe(409);
  expect(await say(await l.owner.post("/api/runs", l.start({ first: read({ codes: [["L27I9B"], ["BB 14AUG27"]] }) })))).toEqual([409, expect.stringContaining("Lot reads L27I9B, and the job says L2719B")]);
  expect(await say(await l.owner.post("/api/runs", l.start({ first: read({ figures: [{ want: "96", got: [{ text: "98", sure: 0.99 }] }] }) })))).toEqual([409, expect.stringContaining("figures on the label can't be read as 96")]);
  expect(db().prepare("select user_name, after from audit where workspace_id = ? and action = 'first box.refused' order by id limit 1").get(l.owner.ws)).toEqual(expect.objectContaining({ after: expect.stringContaining("Confirmed by Dana and Ines") }));
});
test("the first box needs two different people with their own PINs", async () => {
  expect((await l.owner.post("/api/runs", l.start({ b: { person: l.packer, pin: "1111" } }))).status).toBe(400);
  expect((await l.owner.post("/api/runs", l.start({ b: { person: l.lead, pin: "9999" } }))).status).toBe(403);
});
test("a pass that doesn't follow from the readings is refused", async () => {
  const run = await l.run(), url = `/api/runs/${run}/boxes`;
  for (const bad of [read({ codes: [["L2719E"], ["BB 14AUG27"]] }), read({ barcode: ["061414100045"] }), read({ barcode: ["061414100038", "061414100045"] }), read({ lines: [0.3, 0.02] }), read({ lines: [] }), read({ spot: 0.6 }), read({ spot: 0.08, soft: 2 }), read({ lines: [0.2, 0.02] }), read({ hue: 1.3 }),
    // another net weight, a net weight that is unsure, an unsure code, a letter for a one, a shape that stands off, a shape that was not compared
    read({ figures: [{ want: "24", got: [{ text: "21", sure: 0.99 }] }] }), read({ figures: [{ want: "24", got: [{ text: "24", sure: 0.5 }] }] }), read({ sure: [[0.4], [0.99]] }), read({ sure: [] }), read({ codes: [["L27I9B"], ["BB 14AUG27"]] }), read({ marks: [[0.09], [0.01]] }), read({ marks: [] })]) expect((await l.owner.post(url, box({ read: bad }))).status).toBe(409);
  expect((await l.owner.post(url, box({ why: [{ part: "label", kind: "differs" }] }))).status).toBe(400);
  await l.owner.ok("POST", url, box());
  // A line of rough dots differs a little everywhere.
  await l.owner.ok("POST", url, box({ read: read({ lines: [0.2, 0.02], usual: [0.11, 0.01] }) }));
});
test("a stop has to be answered before the next box, and only somebody allowed lets it through", async () => {
  const run = await l.run(), url = `/api/runs/${run}/boxes`, s = stopped(); await l.owner.ok("POST", url, s); const to = `/api/boxes/${s.id}/decision`;
  expect(await say(await l.owner.post(url, box()))).toEqual([409, expect.stringContaining("still needs a decision")]);
  expect((await l.owner.post(to, { what: "passed", reason: "Looks fine" })).status).toBe(400);
  expect((await l.owner.post(to, { what: "passed", person: l.lead, pin: "2222" })).status).toBe(400);
  expect((await l.owner.post(to, { what: "passed", person: l.other, pin: "3333", reason: "Looks fine" })).status).toBe(403);
  expect((await l.owner.post(to, { what: "passed", person: l.lead, pin: "0000", reason: "Looks fine" })).status).toBe(403);
  await l.owner.ok("POST", to, { what: "passed", person: l.lead, pin: "2222", reason: "Smudge, checked by eye" });
  expect((await l.owner.post(to, { what: "aside" })).status).toBe(409); await l.owner.ok("POST", url, box());
  const r = report(l.owner.ws, l.job); expect(r.held.find((h) => h.id === s.id)).toMatchObject({ what: "passed", person: "Ines", reason: "Smudge, checked by eye" });
});
test("boxes passed by a person are never counted with the checker's", async () => {
  const x = await line(await signUp()), run = await x.run(), url = `/api/runs/${run}/boxes`; await x.owner.ok("POST", url, box()); const twice = box(); await x.owner.ok("POST", url, twice); await x.owner.ok("POST", `/api/boxes/${twice.id}/decision`, { what: "repeat", reason: "Same box" });
  const a = stopped(), b = stopped(); await x.owner.ok("POST", url, a); await x.owner.ok("POST", `/api/boxes/${a.id}/decision`, { what: "aside" }); await x.owner.ok("POST", url, b); await x.owner.ok("POST", `/api/boxes/${b.id}/decision`, { what: "passed", person: x.lead, pin: "2222", reason: "Checked" });
  expect(count(x.owner.ws, x.job)).toMatchObject({ looked: 4, passed: 1, byPerson: 1, stopped: 2, aside: 1, repeat: 1, open: 0, left: 2 });
});
test("sending the same box again writes it once", async () => {
  const run = await l.run(), b = box(), n = () => (db().prepare("select count(*) n from box where run_id = ?").get(run) as { n: number }).n;
  await l.owner.ok("POST", `/api/runs/${run}/boxes`, b); await l.owner.ok("POST", `/api/runs/${run}/boxes`, b); expect(n()).toBe(1);
});
test("the log and an approved job can't be changed, even in the database", async () => {
  const run = await l.run(), s = stopped(); await l.owner.ok("POST", `/api/runs/${run}/boxes`, s); await l.owner.ok("POST", `/api/boxes/${s.id}/decision`, { what: "aside" });
  expect(() => db().prepare("update box set verdict = 'pass' where id = ?").run(s.id)).toThrow("can not be changed"); expect(() => db().prepare("update decision set what = 'passed' where box_id = ?").run(s.id)).toThrow("can not be changed");
  expect(() => db().prepare("update job_version set barcode_value = '1' where id = ?").run(l.version)).toThrow("can not be changed"); expect(() => db().prepare("update job_version set approved_by_name = 'x' where id = ?").run(l.version)).toThrow("can not be changed");
});
test("a change makes a new version, needs a new approval, and ends the run", async () => {
  const x = await line(await signUp()), run = await x.run(), { version } = await x.owner.ok("POST", `/api/jobs/${x.job}/versions`, jobForm({ ...details, codes: [{ ...details.codes[0], text: "L2720A" }, details.codes[1]] }, null));
  expect(version.n).toBe(2); await new Promise((r) => setTimeout(r, 5));
  expect((await x.owner.post(`/api/runs/${run}/boxes`, box())).status).toBe(409); expect((await x.owner.ok("GET", `/api/runs/${run}`)).run.ended).toBe(true);
  for (const v of [x.version, version.id]) expect((await x.owner.post("/api/runs", x.start({ version: v }))).status).toBe(409);
});
test("a box seen before the run ended can still arrive late", async () => {
  const x = await line(await signUp()), run = await x.run(), seen = box(); await new Promise((r) => setTimeout(r, 5)); await x.owner.ok("PATCH", `/api/runs/${run}`); await x.owner.ok("POST", `/api/runs/${run}/boxes`, seen);
});
test("pictures are taken only when the plant asked for them", async () => {
  const run = await l.run(), s = stopped(); await l.owner.ok("POST", `/api/runs/${run}/boxes`, s); const pic = () => { const f = new FormData(); f.set("file", new File([jpeg], "box.jpg", { type: "image/jpeg" })); return f; }, jpeg = Buffer.from("/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=", "base64");
  expect((await l.owner.post(`/api/boxes/${s.id}/picture`, pic())).status).toBe(409); expect((await l.second.post("/api/choices", { keepPictures: true })).status).toBe(403); await l.owner.ok("POST", "/api/choices", { keepPictures: true });
  expect((await l.owner.post(`/api/boxes/${s.id}/picture`, upload("x.jpg", "words"))).status).toBe(415); await l.owner.ok("POST", `/api/boxes/${s.id}/picture`, pic()); expect((await l.owner.post(`/api/boxes/${s.id}/picture`, pic())).status).toBe(409);
});
test("a job needs readable artwork, a code inside it, and printable codes", async () => {
  const send = (j: object, f?: File | null) => l.owner.post("/api/jobs", jobForm({ ...details, name: "X", client: "Y", ...j }, f)); expect((await send({}, null)).status).toBe(400); expect((await send({}, new File(["hello"], "a.png"))).status).toBe(415);
  expect((await send({ codes: [{ name: "Lot", text: "L1", box: [1100, 700, 300, 80] }] })).status).toBe(400); expect((await send({ codes: [{ name: "Lot", text: "l2719b", box: [0, 0, 100, 40] }] })).status).toBe(400); expect((await send({ codes: [] })).status).toBe(400); expect((await send({}, art())).status).toBe(200);
});
test("PINs are never shown, and five wrong ones lock the name", async () => {
  const x = await line(await signUp()); expect(JSON.stringify(await x.owner.ok("GET", "/api/people"))).not.toMatch(/pin/i); expect((await x.second.post("/api/people", { name: "Me", pin: "1234" })).status).toBe(403);
  const seen = []; for (let i = 0; i < 6; i++) seen.push((await x.owner.post("/api/runs", x.start({ b: { person: x.lead, pin: "0000" } }))).status); expect(seen.slice(0, 5)).toEqual([403, 403, 403, 403, 403]); expect(seen[5]).toBe(429);
});
test("the report comes as a PDF and a spreadsheet with both counts", async () => {
  const pdf = await l.owner.get(`/api/jobs/${l.job}/report`), xlsx = await l.owner.get(`/api/jobs/${l.job}/report?as=sheet`); expect(Buffer.from(await pdf.arrayBuffer()).subarray(0, 5).toString()).toBe("%PDF-");
  const { unzipSync, strFromU8 } = await import("fflate"), z = unzipSync(new Uint8Array(await xlsx.arrayBuffer())), all = Object.values(z).map((f) => strFromU8(f)).join(" "); expect(all).toContain("Let through by a person"); expect(all).toContain("Smudge, checked by eye"); expect(all).toContain("say that a product is safe");
});
