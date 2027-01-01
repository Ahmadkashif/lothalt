import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { env } from "../server/env.ts";
import { Oops } from "../server/errors.ts";
import { limit } from "../server/limit.ts";
import type { Scoped } from "../server/scoped.ts";
import type { Person } from "./types.ts";

export const NewPerson = z.object({ name: z.string().trim().min(1, "Give the person's name").max(80), pin: z.string().regex(/^\d{4,8}$/, "A PIN has 4 to 8 figures"), mayPass: z.boolean().default(false) });
export const PersonChange = NewPerson.partial();

/** A short number is easy to guess, so the server's secret goes into it. An exported file alone can't be used to work it out. */
const mix = (pin: string, salt: string) => scryptSync(createHmac("sha256", env.authSecret).update(`pin:${pin}`).digest(), salt, 32);
export const hidePin = (pin: string) => { const salt = randomBytes(12).toString("hex"); return `${salt}:${mix(pin, salt).toString("hex")}`; };
/** The person who typed this PIN. Five wrong tries lock the name for five minutes. */
export function signed(ws: { id: string; data: Scoped }, who: { person: string; pin: string }): Person {
  const p = ws.data.get<Person>("person", who.person, "That person"); if (p.left_at) throw new Oops(403, `${p.name} doesn't work here any more.`, "pin");
  limit(`pin-hour:${p.id}`, 400, 3600);
  const [salt, want] = p.pin.split(":");
  if (!timingSafeEqual(mix(who.pin, salt), Buffer.from(want, "hex"))) { limit(`pin:${p.id}`, 5, 300); throw new Oops(403, `That isn't ${p.name}'s PIN.`, "pin"); }
  return p;
}
export const shown = ({ id, name, may_pass, left_at }: Person) => ({ id, name, mayPass: !!may_pass, left: !!left_at });
