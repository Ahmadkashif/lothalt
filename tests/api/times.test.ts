import { inflateSync } from "node:zlib";
import { strFromU8, unzipSync } from "fflate";
import { expect, test } from "vitest";
import { db } from "@/server/db";
import { report } from "@/product/report";
import { local, stamp, zoneWords } from "@/product/time";
import { box, line, stopped } from "./line";
import { signUp } from "./helpers";

/** The words in a PDF that we made: every drawn line, one after the other. */
function wordsIn(pdf: Buffer): string {
  const raw = pdf.toString("latin1"), out: string[] = [];
  for (const m of raw.matchAll(/stream\r?\n([\s\S]*?)\r?\nendstream/g)) {
    let s; try { s = inflateSync(Buffer.from(m[1], "latin1")).toString("latin1"); } catch { continue; }
    for (const t of s.matchAll(/<([0-9A-Fa-f]+)> Tj/g)) out.push(Buffer.from(t[1], "hex").toString("latin1"));
  }
  return out.join(" ");
}

test("a saved time is shown as the clock there reads it", () => {
  expect(stamp("America/New_York", "2027-01-15T01:00:00Z")).toBe("2027-01-14 20:00");
  expect(stamp("America/Los_Angeles", "2027-01-15T01:00:00Z")).toBe("2027-01-14 17:00");
  expect(stamp("Asia/Tokyo", "2027-01-14T20:00:00Z")).toBe("2027-01-15 05:00");
  expect(local("America/New_York", "2027-01-15T05:00:09.123Z")).toEqual({ day: "2027-01-15", time: "00:00:09" });
  expect([zoneWords("America/Chicago"), zoneWords("Asia/Ho_Chi_Minh"), zoneWords("UTC")]).toEqual(["Central time", "Ho Chi Minh time", "UTC"]);
});

test.each([["America/New_York", "Eastern time", "2027-01-15T01:00:00.000Z", "2027-01-14 20:00"], ["America/Los_Angeles", "Pacific time", "2027-01-15T01:00:00.000Z", "2027-01-14 17:00"], ["Asia/Tokyo", "Tokyo time", "2027-01-14T20:00:00.000Z", "2027-01-15 05:00"]])("%s: the PDF and the spreadsheet show the plant's time, and the saved time stays", async (zone, words, at, shown) => {
  const l = await line(await signUp("Kestrel Packing"));
  await l.owner.ok("PUT", "/api/workspace/zone", { zone });
  const { run } = await l.owner.ok("POST", "/api/runs", l.start()), b = { ...box(), ...stopped(), at };
  await l.owner.ok("POST", `/api/runs/${run.id}/boxes`, b);

  const text = wordsIn(Buffer.from(await (await l.owner.get(`/api/jobs/${l.job}/report`)).arrayBuffer()));
  expect(text).toContain(`Times are in ${words}`); expect(text).toContain(`${shown}, `);
  const c = report(l.owner.ws, l.job).counts;
  for (const [n, what] of [[c.passed, "boxes passed by the checker"], [c.byPerson, "boxes let through by a person"], [c.stopped, "stops"], [c.unread, "boxes it couldn't read"]]) expect(text).toContain(`${n} ${what}`);

  const sheet = Object.values(unzipSync(new Uint8Array(await (await l.owner.get(`/api/jobs/${l.job}/report?as=sheet`)).arrayBuffer()))).map((f) => strFromU8(f)).join(" ");
  expect(sheet).toContain(`Time (${words})`); expect(sheet).toContain(`>${shown}:00<`); expect(sheet).toContain(`>${at.slice(0, 19).replace("T", " ")}<`);

  await l.owner.ok("PUT", "/api/workspace/zone", { zone: "America/Denver" });
  expect(db().prepare("select at from box where id = ?").get(b.id)).toEqual({ at });
  expect(report(l.owner.ws, l.job).zone).toBe("America/Denver");
});
