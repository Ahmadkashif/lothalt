import type { Metadata } from "next";
import Link from "next/link";
import { fate, log, reasons, title } from "@/product/report";
import type { Job } from "@/product/types";
import { Shape } from "@/client/shapes";
import { local, zoneWords } from "@/product/time";
import { pageWorkspace } from "@/server/page";
import { zoneOf } from "@/server/zone";
export const metadata: Metadata = { title: "Box log" };
export default async function Page({ searchParams }: PageProps<"/app/log">) {
  const ws = await pageWorkspace(), { zone } = zoneOf(ws), q = await searchParams, one = (k: string) => (typeof q[k] === "string" && q[k] ? (q[k] as string) : undefined), job = one("job"), show = one("show"), before = one("before"), rows = log(ws.id, { job, show, before, limit: 101 }), jobs = ws.data.list<Job>("job", { desc: true }), more = rows.length > 100 ? rows[99].at : null, link = (o: Record<string, string | undefined>) => `/app/log?${new URLSearchParams(Object.entries({ job, show, ...o }).filter((e): e is [string, string] => !!e[1]))}`;
  return <><h1>Box log</h1><p>One line for each box that was looked at. Lines are added and never changed. Times are in {zoneWords(zone)}.</p>
    <form className="filter" action="/app/log"><p data-part="field"><label htmlFor="job">Job</label><select id="job" name="job" defaultValue={job ?? ""}><option value="">All jobs</option>{jobs.map((j) => <option key={j.id} value={j.id}>{j.name}</option>)}</select></p><p data-part="field"><label htmlFor="show">Show</label><select id="show" name="show" defaultValue={show ?? ""}><option value="">Every box</option><option value="held">Stopped or not readable</option><option value="person">Let through by a person</option><option value="open">Without a decision</option></select></p><button>Show</button></form>
    {rows.length ? <div className="scroll" tabIndex={0} role="region" aria-label="Boxes"><table className="log"><thead><tr><th scope="col">Time</th><th scope="col">Box</th><th scope="col">Result</th><th scope="col">Why, and what happened</th></tr></thead><tbody>{rows.slice(0, 100).map((l) => <tr key={l.id}><td>{local(zone, l.at).day} <b>{local(zone, l.at).time}</b></td><td>{l.n}<br /><small>{l.job}, {l.table}</small></td><td><span className="res"><Shape v={l.verdict} size={22} /> {title[l.verdict]}</span></td><td>{reasons(l)} {(l.what || l.verdict !== "pass") && <>{fate(l)}. </>}{l.picture && <a href={`/api/files/${l.picture}?view`}>Picture</a>}</td></tr>)}</tbody></table></div> : <p>No box fits that choice.</p>}{more && <p><Link href={link({ before: more })}>Older boxes</Link></p>}</>;
}
