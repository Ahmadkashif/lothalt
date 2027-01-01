import type { Report } from "@/product/report";
import { fate, limitsOf, reasons, title } from "@/product/report";
import { stamp, zoneWords } from "@/product/time";
import { Shape } from "./shapes";
/** The counts and the boxes that didn't simply pass, for the plant and for its client. */
export function ReportView({ r }: { r: Report }) {
  const c = r.counts, when = (s: string) => stamp(r.zone, s);
  return <>
    <section aria-labelledby="cn"><h2 id="cn">Counts</h2><dl className="counts"><div className="lead"><dt>passed by the checker</dt><dd>{c.passed}</dd></div><div><dt>let through by a person</dt><dd>{c.byPerson}</dd></div><div><dt>stops</dt><dd>{c.stopped}</dd></div><div><dt>not readable</dt><dd>{c.unread}</dd></div><div><dt>set aside</dt><dd>{c.aside}</dd></div></dl><p className="small">The first two numbers are never added together.{c.again > 0 && ` ${c.again} ${c.again === 1 ? "box was" : "boxes were"} looked at again and counted under the next look.`}{c.repeat > 0 && ` ${c.repeat} counted twice by mistake and taken off.`}{c.open > 0 && ` ${c.open} still without a decision.`} Times are in {zoneWords(r.zone)}.</p></section>
    <section aria-labelledby="hl"><h2 id="hl">Boxes that didn&apos;t simply pass</h2>{r.held.length ? <ul className="heldlist">{r.held.map((h) => <li key={h.id}><Shape v={h.verdict} size={30} /><div><b>{title[h.verdict]}.</b> {reasons(h)}<br />{fate(h)}<br /><small>{when(h.at)}, {h.table}, box {h.n}, packed by {h.packer}</small></div></li>)}</ul> : <p>None.</p>}</section>
    <section aria-labelledby="rn"><h2 id="rn">Runs and first boxes</h2>{r.runs.length ? <ul>{r.runs.map((x) => <li key={x.id}>{when(x.created_at)}, {x.station_name}, packer {x.packer}. First box confirmed by {x.first_a} and {x.first_b}.{x.practice ? " Practice pictures." : ""}</li>)}</ul> : <p>No run yet.</p>}</section>
    <p className="small limits">{limitsOf}</p></>;
}
