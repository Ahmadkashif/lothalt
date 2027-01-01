import { ZoneForm } from "@/client/zone-form";
import type { Workspace } from "@/server/workspace";
import { zoneOf, zones } from "@/server/zone";

/** The time zone, for the Workspace page. An owner can change it. */
export function Zone({ ws }: { ws: Workspace }) {
  const { zone, known } = zoneOf(ws), list = zones(zone), name = list.us.find(([z]) => z === zone)?.[1];
  return (
    <section aria-labelledby="tz">
      <h2 id="tz">Time zone</h2>
      <p>{known ? "Every time in the box log and in the reports is shown in it. The date on a box comes from its job, never from a clock." : "We don't know your time zone, so times are shown in Eastern time, as in New York."}</p>
      {ws.role === "owner" ? <ZoneForm zone={zone} {...list} /> : <p>{name ?? zone.replaceAll("_", " ")}. An owner can change it.</p>}
    </section>
  );
}
