import type { Metadata } from "next";
import Link from "next/link";
import { latest, standing } from "@/product/jobs";
import { count } from "@/product/report";
import type { Code, Job } from "@/product/types";
import { pageWorkspace } from "@/server/page";
export const metadata: Metadata = { title: "Jobs" };
export default async function Page() {
  const ws = await pageWorkspace(), jobs = ws.data.list<Job>("job", { desc: true }), word = { waiting: "Waiting for approval", back: "Sent back", approved: "Approved" };
  return <><div className="head"><h1>Jobs</h1><Link className="button" href="/app/jobs/new">Set up a job</Link></div>{!jobs.length && <p>No job yet. You need the approved artwork, the barcode number from the order, and the lot and date as they must be printed.</p>}
    {jobs.length > 0 && <div className="scroll" tabIndex={0} role="region" aria-label="Jobs"><table><thead><tr><th scope="col">Job</th><th scope="col">Codes</th><th scope="col">State</th><th scope="col">Passed</th><th scope="col">By a person</th></tr></thead><tbody>{jobs.map((j) => { const v = latest(ws, j.id), c = count(ws.id, j.id); return <tr key={j.id}><th scope="row"><Link href={`/app/jobs/${j.id}`}>{j.name}</Link><br /><small>{j.client}</small></th><td>{(JSON.parse(v.codes) as Code[]).map((x) => <span key={x.name} className="pair">{x.name} <b className="code">{x.text}</b></span>)}</td><td><span className="state" data-state={j.closed_at ? "closed" : standing(v)}>{j.closed_at ? "Closed" : word[standing(v)]}</span></td><td>{c.passed}{v.amount ? ` of ${v.amount}` : ""}</td><td>{c.byPerson}</td></tr>; })}</tbody></table></div>}</>;
}
