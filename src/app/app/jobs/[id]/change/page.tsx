import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { JobForm } from "@/client/job-form";
import { latest } from "@/product/jobs";
import type { Job } from "@/product/types";
import { pageWorkspace } from "@/server/page";
export const metadata: Metadata = { title: "Change a job" };
export default async function Page({ params }: PageProps<"/app/jobs/[id]/change">) { const ws = await pageWorkspace(), j = ws.data.find<Job>("job", (await params).id); if (!j || j.closed_at) notFound(); const v = latest(ws, j.id); return <><h1>{j.name}, version {v.n + 1}</h1><p className="intro">Saving ends any run of version {v.n}. The new version runs after somebody else has approved it.</p><JobForm before={{ job: j.id, art: `/api/files/${v.artwork}?view`, barcode: { format: v.barcode_format, value: v.barcode_value }, codes: JSON.parse(v.codes), rule: v.rule, amount: v.amount }} /></>; }
