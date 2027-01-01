import type { Metadata } from "next";
import Link from "next/link";
import { Art } from "@/client/art";
import { latest, standing } from "@/product/jobs";
import { count, log, reasons, title, fate } from "@/product/report";
import { ready } from "@/product/cards";
import type { Job, Run } from "@/product/types";
import { Shape } from "@/client/shapes";
import { pageWorkspace } from "@/server/page";
export const metadata: Metadata = { title: "Today" };
export default async function Page() {
  const ws = await pageWorkspace(), jobs = ws.data.list<Job>("job", { desc: true }), open = jobs.filter((j) => !j.closed_at).map((j) => ({ j, v: latest(ws, j.id) })), waiting = open.filter((x) => standing(x.v) === "waiting"), back = open.filter((x) => standing(x.v) === "back"), cards = ready(ws), since = new Date(Date.now() - 86400_000).toISOString(), c = count(ws.id, undefined, since), held = log(ws.id, { show: "held", limit: 5 }), stations = ws.data.count("station"), people = ws.data.count("person"), going = ws.data.list<Run>("run", { where: { ended_at: null } }), steps = [[stations > 0, "/app/people", "Add a packing table"], [people > 1, "/app/people", "Add the people who work there, at least two"], [jobs.length > 0, "/app/jobs/new", "Set up a job from the approved artwork"], [cards.length > 0, "/app/jobs", "Have a second person approve it"]] as const;
  return (
    <>
      <h1>{ws.name}</h1>
      {steps.some(([ok]) => !ok) && <section className="steps" aria-labelledby="st"><h2 id="st">Before the first box</h2><ol>{steps.map(([ok, to, t]) => <li key={t} data-done={ok || undefined}><Link href={to}>{t}</Link>{ok && <span> Done</span>}</li>)}</ol>{!people && <p>A second person needs their own account to approve a job. <Link href="/app/settings#people">Invite them</Link>.</p>}</section>}
      {(waiting.length > 0 || back.length > 0) && <section className="needs" aria-labelledby="nd"><h2 id="nd">Waiting for somebody</h2><ul>{waiting.map(({ j, v }) => <li key={j.id}><Link href={`/app/jobs/${j.id}`}>{j.name}</Link> <span>{v.made_by === ws.userId ? "You made it, so somebody else has to approve it." : `${v.made_by_name} set it up. It needs your eyes.`}</span></li>)}{back.map(({ j, v }) => <li key={j.id}><Link href={`/app/jobs/${j.id}`}>{j.name}</Link> <span>{v.back_by_name} sent it back: {v.back_why}</span></li>)}</ul></section>}
      <section aria-labelledby="day" className="day"><h2 id="day">Last 24 hours</h2>
        <dl className="counts"><div className="lead"><dt>passed by the checker</dt><dd>{c.passed}</dd></div><div><dt>let through by a person</dt><dd>{c.byPerson}</dd></div><div><dt>stops</dt><dd>{c.stopped}</dd></div><div><dt>not readable</dt><dd>{c.unread}</dd></div></dl>{going.length > 0 && <p>Running now: {going.map((r) => `${r.station_name}, ${r.packer}`).join("; ")}.</p>}</section>
      {cards.length > 0 && <section aria-labelledby="rd"><h2 id="rd">Ready to run</h2><ul className="ready">{cards.map((k) => <li key={k.version}><Link href={`/app/jobs/${k.job}`} tabIndex={-1} aria-hidden="true"><Art src={k.art} alt="" w={k.w} h={k.h} /></Link><div><h3><Link href={`/app/jobs/${k.job}`}>{k.name}</Link></h3><p>{k.client}</p><p className="codes">{k.codes.map((x) => <span key={x.name}>{x.name} <b className="code">{x.text}</b></span>)}</p><p>{count(ws.id, k.job).left}{k.amount ? ` of ${k.amount}` : ""} boxes left the table</p><p><Link className="button" href={`/table?job=${k.job}`}>Run this job</Link></p></div></li>)}</ul></section>}
      {held.length > 0 && <section aria-labelledby="hd"><h2 id="hd">Last boxes that didn&apos;t simply pass</h2><ul className="heldlist">{held.map((h) => <li key={h.id}><Shape v={h.verdict} size={30} /><div><b>{title[h.verdict]}.</b> {reasons(h)}<br /><small>{h.job}, box {h.n}. {fate(h)}</small></div></li>)}</ul><p><Link href="/app/log?show=held">All of them</Link></p></section>}
    </>
  );
}
