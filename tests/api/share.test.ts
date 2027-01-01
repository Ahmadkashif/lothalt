import { expect, test } from "vitest";
import { db } from "@/server/db";
import { openShare } from "@/server/share";
import { signUp } from "./helpers";
import { addJob } from "./line";

const tokenIn = (url: string) => url.split("/s/")[1];
async function shared() {
  const p = await signUp(), { job } = await addJob(p), ask = (what: string, extra = {}) => p.ok("POST", "/api/shares", { kind: "job", id: job.id, do: what, ...extra });
  return { p, job, ask, token: tokenIn((await ask("make")).link.url) };
}
const name = (token: string) => openShare<{ name: string }>(token, "job", "10.9.9.9").row.name;

test("a client without an account opens the report of one job", async () => {
  const { token } = await shared(); expect(token).toMatch(/^[\w-]{22}$/); expect(name(token)).toBe("Trail mix");
});
test("a member can see the same link again, though the database can't show it", async () => {
  const { ask, token } = await shared(); expect(tokenIn((await ask("make")).link.url)).toBe(token);
  for (const t of ["share", "audit", "outbox"]) expect(JSON.stringify(db().prepare(`select * from ${t}`).all())).not.toContain(token);
});
test("switching off, renewing and ending all kill the old address", async () => {
  const { ask, token } = await shared(), second = tokenIn((await ask("renew")).link.url);
  expect(() => name(token)).toThrow("does not work any more"); expect(name(second)).toBe("Trail mix");
  expect((await ask("stop")).link).toBeNull(); expect(() => name(second)).toThrow("does not work any more");
  const third = tokenIn((await ask("make")).link.url); db().prepare("update share set expires_at = '2020-01-01'").run(); expect(() => name(third)).toThrow("does not work any more");
});
test("extending keeps the address", async () => {
  const { ask, token } = await shared(), { link } = await ask("extend", { days: 400 }); expect(tokenIn(link.url)).toBe(token); expect(new Date(link.expiresAt).getTime()).toBeGreaterThan(Date.now() + 399 * 86400_000);
});
test("the last day of a link and the day it was opened go by the workspace's zone", async () => {
  const { p, ask } = await shared(); db().prepare("update share set expires_at = '2099-01-15T01:00:00.000Z', opened_at = '2027-01-14T20:00:00.000Z'").run();
  expect((await ask("make")).link).toMatchObject({ until: "2099-01-14", opened: "2027-01-14" }); await p.ok("PUT", "/api/workspace/zone", { zone: "Asia/Tokyo" });
  expect((await ask("make")).link).toMatchObject({ until: "2099-01-15", opened: "2027-01-15" });
});
test("nobody can make, stop or see a link to another workspace's job, and a link ends with its workspace", async () => {
  const { p, job, token } = await shared(), b = await signUp();
  for (const what of ["make", "renew", "extend", "stop"]) expect([what, (await b.post("/api/shares", { kind: "job", id: job.id, do: what })).status]).toEqual([what, 404]);
  expect(name(token)).toBe("Trail mix"); await p.ok("POST", "/api/auth/organization/delete", { organizationId: p.ws }); expect(() => name(token)).toThrow("does not work any more");
});
test("only a job can be shared", async () => {
  const { p, token } = await shared(); for (const kind of ["file", "user", "audit", "person", "box", "run"]) expect((await p.post("/api/shares", { kind, id: "x", do: "make" })).status).toBe(400);
  expect(() => openShare(token, "file", "10.9.9.8")).toThrow("does not work any more");
});
test("after the secret changes, old links work until a member asks for the link again", async () => {
  const { ask, token } = await shared(); process.env.AUTH_SECRET = "another secret that is long enough to use";
  try { expect(name(token)).toBe("Trail mix"); const now = tokenIn((await ask("make")).link.url); expect(now).not.toBe(token); expect(name(now)).toBe("Trail mix"); expect(() => name(token)).toThrow(); } finally { delete process.env.AUTH_SECRET; }
});
test("guesses are limited by address", () => {
  const seen: string[] = []; for (let i = 0; i < 121; i++) try { openShare("A".repeat(22), "job", "10.8.8.8"); } catch (e) { seen.push((e as Error).message); }
  expect(seen[0]).toContain("does not work any more"); expect(seen.at(-1)).toContain("Too many tries");
});
