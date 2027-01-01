import Link from "next/link";
import type { ReactNode } from "react";
import { Do } from "@/client/account-forms";
import { Logo } from "@/client/logo";
import { Menu } from "@/client/menu";
import { pageWorkspace } from "@/server/page";
import { standing } from "@/server/plans";
import { dayOf } from "@/server/zone";
export default async function AppLayout({ children }: { children: ReactNode }) {
  const ws = await pageWorkspace(), { state, trialEndsAt, billing } = standing(ws.id);
  return (
    <div className="desk"><a className="skip" href="#main">Skip to content</a>
      <header className="top app-top"><Link href="/app" aria-label="Lothalt, today"><Logo /></Link><Menu><nav aria-label="Main"><Link href="/app">Today</Link> <Link href="/app/jobs">Jobs</Link> <Link href="/app/log">Box log</Link> <Link href="/app/people">People and tables</Link> <Link href="/app/settings">Workspace</Link></nav><span className="end"><Link className="button" href="/table">Go to the table</Link> {!ws.sample && <><Link href="/app/account">Account</Link> <Do path="/api/auth/sign-out" then="/">Sign out</Do></>}</span></Menu></header>
      {state === "sample" && <p role="note" className="notice">Sample workspace: the clients, people and boxes are invented. It is deleted after 24 hours. <Link href="/sign-up">Create an account for your own jobs</Link></p>}
      {state === "trial" && billing && <p role="note" className="notice">Free trial until {dayOf(ws, trialEndsAt)}. <Link href="/app/settings#plan">See plans</Link></p>}
      {state === "ended" && <p role="note" className="notice">Your free trial has ended. You can read and export everything. <Link href="/app/settings#plan">Choose a plan to go on checking boxes</Link></p>}
      <main id="main">{children}</main></div>
  );
}
