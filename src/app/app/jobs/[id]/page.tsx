import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Do, ShareLink } from "@/client/account-forms";
import { SendBack } from "@/client/app-forms";
import { Art } from "@/client/art";
import { ReportView } from "@/client/report";
import { sizeOf } from "@/product/artwork";
import { standing } from "@/product/jobs";
import { report } from "@/product/report";
import { dayIn } from "@/product/time";
import { warn } from "@/product/words";
import type { Job } from "@/product/types";
import { readFile } from "@/server/files";
import { pageWorkspace } from "@/server/page";
import { getShare } from "@/server/share";
export const metadata: Metadata = { title: "Job" };
export default async function Page({ params }: PageProps<"/app/jobs/[id]">) {
  const ws = await pageWorkspace(), j = ws.data.find<Job>("job", (await params).id); if (!j) notFound();
  const r = report(ws.id, j.id), v = r.versions.at(-1)!, s = standing(v), z = sizeOf(new Uint8Array(readFile(ws.id, v.artwork).data))!, mine = v.made_by === ws.userId;
  return (
    <><p className="crumb"><Link href="/app/jobs">Jobs</Link></p><div className="head"><div><h1>{j.name}</h1><p>For {j.client}. {j.closed_at ? `Closed ${dayIn(r.zone, j.closed_at)}.` : `Version ${v.n}.`}</p></div>{s === "approved" && !j.closed_at && <Link className="button" href={`/table?job=${j.id}`}>Run this job</Link>}</div>
      <div className="job"><Art src={`/api/files/${v.artwork}?view`} alt="The approved artwork, with the places of the codes marked" w={z.w} h={z.h} marks={v.list.map((c) => ({ box: c.box, name: c.name }))} />
        <div><table className="facts"><tbody><tr><th scope="row">Barcode</th><td className="code">{v.barcode_value}</td></tr>{v.list.map((c) => <tr key={c.name}><th scope="row">{c.name}</th><td className="code">{c.text}</td></tr>)}{v.rule && <tr><th scope="row">Date rule</th><td>{v.rule}</td></tr>}{v.amount && <tr><th scope="row">Ordered</th><td>{v.amount} boxes</td></tr>}<tr><th scope="row">Set up by</th><td>{v.made_by_name}</td></tr><tr><th scope="row">Approved by</th><td>{v.approved_at ? `${v.approved_by_name}, ${dayIn(r.zone, v.approved_at)}` : "Nobody yet"}</td></tr></tbody></table>
          {!j.closed_at && s === "waiting" && (mine ? <p className="waitbox">You set this up, so somebody else has to approve it. They find it on their Today page. <Link href="/app/settings#people">Invite a second person</Link></p> : <div className="waitbox"><h2>Compare it with the client&apos;s order</h2><p>Check the barcode number, each code and the date rule against the order itself. No box can be checked before you approve.</p>{warn(v.list) && <p className="eyes">{warn(v.list)}</p>}<Do path={`/api/versions/${v.id}`} body={{ ok: true }}>Approve this job</Do><details><summary>Something is wrong</summary><SendBack id={v.id} /></details></div>)}
          {!j.closed_at && s === "back" && <p className="waitbox">{v.back_by_name} sent it back: {v.back_why}</p>}
          <p className="go">{!j.closed_at && <Link href={`/app/jobs/${j.id}/change`}>Change it or set up the next lot</Link>} <Do path={`/api/jobs/${j.id}`} method="PATCH" body={{ closed: !j.closed_at }}>{j.closed_at ? "Open again" : "Close the job"}</Do></p></div></div>
      <ReportView r={r} />
      <section aria-labelledby="rp"><h2 id="rp">Report for the client</h2><p className="go"><a className="button" href={`/api/jobs/${j.id}/report`} download>Download the PDF</a> <a href={`/api/jobs/${j.id}/report?as=sheet`} download>Spreadsheet with every box</a></p><p>Or send a link. It shows this report and nothing else, needs no account, and ends when you switch it off.</p><ShareLink kind="job" id={j.id} link={getShare(ws, "job", j.id)} /></section>
      {r.versions.length > 1 && <section aria-labelledby="vs"><h2 id="vs">Earlier versions</h2><ul>{r.versions.slice(0, -1).reverse().map((x) => <li key={x.id}>Version {x.n}: barcode {x.barcode_value}, {x.list.map((c) => `${c.name} ${c.text}`).join(", ")}. Made by {x.made_by_name}{x.approved_by_name ? `, approved by ${x.approved_by_name}` : x.back_by_name ? `, sent back by ${x.back_by_name}` : ", never approved"}.</li>)}</ul></section>}</>
  );
}
