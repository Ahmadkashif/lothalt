import { type Person, pdf, upload } from "./helpers";
import { addJob, addPerson, box, details, line, stopped } from "./line";

const job = async (p: Person) => `/api/jobs/${(await addJob(p, { name: "SECRET-A" })).job.id}`;
const lines = new Map<string, ReturnType<typeof line>>();
const running = async (p: Person) => { if (!lines.has(p.ws)) lines.set(p.ws, line(p)); const l = await lines.get(p.ws)!; return l.run(); };
/**
 * One line for each address with an id in it. `make` creates the thing as its owner and returns its address.
 * The isolation test tries every method on it from another workspace. A route that is missing here fails the test.
 */
export const cases: Record<string, { make: (p: Person) => Promise<string>; change?: unknown }> = {
  "/api/files/[id]": { make: async (p) => `/api/files/${(await p.ok("POST", "/api/files", upload("secret.pdf", pdf))).file.id}` },
  "/api/stations/[id]": { make: async (p) => { const s = (await p.ok("POST", "/api/stations", { name: "SECRET-A" })).station.id; return `/api/stations/${s}`; }, change: { name: "stolen" } },
  "/api/people/[id]": { make: async (p) => `/api/people/${await addPerson(p, "SECRET-A", "4444")}`, change: { name: "stolen" } },
  "/api/jobs/[id]": { make: job, change: { closed: true } },
  "/api/jobs/[id]/versions": { make: async (p) => `${await job(p)}/versions`, change: (() => { const f = new FormData(); f.set("job", JSON.stringify(details)); return f; })() },
  "/api/jobs/[id]/report": { make: async (p) => `${await job(p)}/report` },
  "/api/versions/[id]": { make: async (p) => `/api/versions/${(await addJob(p, { name: "SECRET-A" })).version.id}`, change: { ok: true } },
  "/api/runs/[id]": { make: async (p) => `/api/runs/${await running(p)}` },
  "/api/runs/[id]/boxes": { make: async (p) => `/api/runs/${await running(p)}/boxes`, change: box() },
  "/api/boxes/[id]/decision": { make: async (p) => { const run = await running(p), b = stopped(); await p.ok("POST", `/api/runs/${run}/boxes`, b); return `/api/boxes/${b.id}/decision`; }, change: { what: "aside" } },
  "/api/boxes/[id]/picture": { make: async (p) => { const run = await running(p), b = stopped(); await p.ok("POST", `/api/runs/${run}/boxes`, b); return `/api/boxes/${b.id}/picture`; }, change: upload("a.jpg", "x") },
};

/** Routes that do not need a workspace. Everything else must answer 401 to a stranger. */
export const open = ["/api/auth/[...all]", "/api/health", "/api/sample", "/api/billing/webhook", "/api/contact"];
