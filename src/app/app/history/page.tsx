import type { Metadata } from "next";

import { history } from "@/server/audit";
import { pageWorkspace } from "@/server/page";
import { zoneOf } from "@/server/zone";
import { local, zoneWords } from "@/product/time";

export const metadata: Metadata = { title: "History" };

/** "barcode 0614, rule 12 months" from what was stored. */
function plain(text: string | null): string {
  if (!text) return "";
  try { const v = JSON.parse(text) as unknown; return v && typeof v === "object" ? Object.entries(v).filter(([k, x]) => x !== "" && x !== null && k !== "artwork").map(([k, x]) => `${k} ${typeof x === "object" ? Object.entries(x as object).map((e) => e.join(" ")).join(" and ") : x}`).join(", ") : String(v); } catch { return text; }
}

export default async function Page() {
  const ws = await pageWorkspace();
  const { zone } = zoneOf(ws), rows = history(ws.id, { count: 200 }).map((h) => ({ ...h, ...local(zone, h.at) })), days = [...new Set(rows.map((h) => h.day))];
  return (
    <>
      <h1>History</h1>
      <p>The last 200 changes. The full record is in the export. Times are in {zoneWords(zone)}.</p>
      {days.map((d) => <section key={d} className="day"><h2>{d}</h2><ul>{rows.filter((h) => h.day === d).map((h) => (
        <li key={h.id}><time dateTime={h.at}>{h.time.slice(0, 5)}</time> <span><b>{h.action === "workspace.zone" ? "time zone" : h.action.replace(".", " ")}{h.subject && `, ${h.subject}`}</b> {h.before && h.after ? `${plain(h.before)} became ${plain(h.after)}` : plain(h.after ?? h.before)} <small>{h.user_name}</small></span></li>
      ))}</ul></section>)}
      {!rows.length && <p>Nothing yet.</p>}
    </>
  );
}
