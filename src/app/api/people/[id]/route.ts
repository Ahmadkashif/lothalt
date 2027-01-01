import { hidePin, PersonChange, shown } from "@/product/people";
import type { Person } from "@/product/types";
import { api } from "@/server/api";
import { Oops } from "@/server/errors";
export const PATCH = api(async ({ ws, params, body }) => {
  const c = await body(PersonChange), old = ws.data.get<Person>("person", params.id, "That person"); if (old.left_at) throw new Oops(409, `${old.name} is no longer on the list.`);
  if (c.name && c.name !== old.name && ws.data.list<Person>("person", { where: { name: c.name, left_at: null } }).length) throw new Oops(409, `There is already somebody called ${c.name}.`);
  const row = ws.data.update<Person>("person", old.id, { ...(c.name && { name: c.name }), ...(c.pin && { pin: hidePin(c.pin) }), ...(c.mayPass !== undefined && { may_pass: c.mayPass }) });
  ws.record("person.changed", row.name, { name: old.name, mayPass: !!old.may_pass }, { name: row.name, mayPass: !!row.may_pass, ...(c.pin && { pin: "new" }) }); return { person: shown(row) };
}, { owner: true });
/** The log keeps the name of somebody who left. */
export const DELETE = api(({ ws, params }) => { const p = ws.data.update<Person>("person", params.id, { left_at: new Date().toISOString() }, "That person"); ws.record("person.removed", p.name); }, { owner: true });
