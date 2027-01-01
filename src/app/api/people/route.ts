import { hidePin, NewPerson, shown } from "@/product/people";
import type { Person } from "@/product/types";
import { api } from "@/server/api";
import { Oops } from "@/server/errors";
export const GET = api(({ ws }) => ({ people: ws.data.list<Person>("person", { order: "name" }).map(shown) }));
export const POST = api(async ({ ws, body }) => {
  const p = await body(NewPerson); if (ws.data.list<Person>("person", { where: { name: p.name, left_at: null } }).length) throw new Oops(409, `There is already somebody called ${p.name}. Add a last name or a letter.`);
  const row = ws.data.insert<Person>("person", { name: p.name, pin: hidePin(p.pin), may_pass: p.mayPass }); ws.record("person.added", p.name, undefined, p.mayPass ? "may let boxes through" : undefined); return { person: shown(row) };
}, { owner: true });
