import { quiet } from "@/client/quiet";
import { ReportView } from "@/client/report";
import { report } from "@/product/report";
import { dayIn } from "@/product/time";
import type { Job } from "@/product/types";
import { pageShare } from "@/server/page";
export const metadata = quiet("Your report");
export default async function Page({ params }: PageProps<"/s/[token]">) {
  const { row, workspaceId, workspaceName } = await pageShare<Job>("job", (await params).token), r = report(workspaceId, row.id), v = r.versions.at(-1)!;
  return <main id="main" className="shared"><h1>{row.name}</h1><p>Label and code report from {workspaceName} for {row.client}.</p><table className="facts"><tbody><tr><th scope="row">Barcode</th><td className="code">{v.barcode_value}</td></tr>{v.list.map((c) => <tr key={c.name}><th scope="row">{c.name}</th><td className="code">{c.text}</td></tr>)}{v.approved_at && <tr><th scope="row">Job approved by</th><td>{v.approved_by_name}, {dayIn(r.zone, v.approved_at)}</td></tr>}</tbody></table><ReportView r={r} /></main>;
}
