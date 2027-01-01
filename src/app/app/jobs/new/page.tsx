import type { Metadata } from "next";
import { JobForm } from "@/client/job-form";
import { pageWorkspace } from "@/server/page";
export const metadata: Metadata = { title: "Set up a job" };
export default async function Page() { await pageWorkspace(); return <><h1>Set up a job</h1><p className="intro">What you give here is what every box is compared with. A second person approves it before the line starts.</p><JobForm /></>; }
