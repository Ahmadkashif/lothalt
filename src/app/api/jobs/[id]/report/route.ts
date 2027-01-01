import { reportPdf, reportSheet } from "@/product/files";
import { log, report } from "@/product/report";
import type { Job } from "@/product/types";
import { api, download } from "@/server/api";
export const GET = api(async ({ ws, req, params }) => {
  const job = ws.data.get<Job>("job", params.id, "That job"), r = report(ws.id, job.id), name = `${job.name} label report`;
  if (new URL(req.url).searchParams.get("as") === "sheet") return download(new Uint8Array(reportSheet(r, log(ws.id, { job: job.id, limit: 1_000_000 }).reverse())), `${name}.xlsx`, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  return download(new Uint8Array(await reportPdf(r, ws.name)), `${name}.pdf`, "application/pdf");
});
