import type { Metadata } from "next";
import Link from "next/link";
import { product } from "@config";
export const metadata: Metadata = { title: "Pricing", description: "Lothalt costs $199 a month for one packing table. Every plan has the whole product." };
export default function Page() {
  return <main className="pricing"><h1>Priced by the table</h1><p className="intro">Every plan has the whole product: any number of jobs, boxes and packers. Try it for {product.trialDays} days on two tables. No card is needed.</p>
    <div className="tables">{product.plans.map((p) => <section key={p.id} style={{ "--n": p.limits.tables } as React.CSSProperties}><div className="tops" aria-hidden="true">{Array.from({ length: p.limits.tables }, (_, i) => <i key={i} />)}</div><h2>{p.name}</h2><p className="price"><b>${p.monthly.toLocaleString("en-US")}</b> a month</p><p>{p.limits.tables > 1 ? `$${Math.round(p.monthly / p.limits.tables)} for each table. ` : ""}Accounts for {p.limits.members} people who set up and approve jobs. {p.limits.storageMb / 1000} GB for artwork and pictures.</p></section>)}</div>
    <p><Link className="button" href="/sign-up">Start the free trial</Link></p>
    <div className="halves"><section><h2>What you bring</h2><p>A tablet with a back camera and a current browser, and a stand that holds it over the table. Lothalt doesn&apos;t sell hardware.</p></section>
    <section><h2>When it&apos;s the wrong thing to buy</h2><ul><li>Your boxes run on a fast belt. A camera system built into the line does that. Lothalt is for boxes that a person puts down and picks up.</li><li>The barcode, the label and the codes are on different sides of the box. This version needs them in one view.</li><li>Your labels are printed light on dark, in handwriting, or in letters other than A to Z.</li><li>You need a validated system for medicines or medical devices. Lothalt hasn&apos;t been validated for that.</li></ul></section></div></main>;
}
