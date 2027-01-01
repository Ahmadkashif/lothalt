import type { Metadata } from "next";
import { Do } from "@/client/account-forms";
import { PersonForm, PersonLine, StationForm } from "@/client/app-forms";
import { shown } from "@/product/people";
import type { Person, Station } from "@/product/types";
import { pageWorkspace } from "@/server/page";
import { standing } from "@/server/plans";
export const metadata: Metadata = { title: "People and tables" };
export default async function Page() {
  const ws = await pageWorkspace(), owner = ws.role === "owner", people = ws.data.list<Person>("person", { where: { left_at: null }, order: "name" }).map(shown), stations = ws.data.list<Station>("station", { order: "name" }), max = standing(ws.id).plan.limits.tables;
  return <><h1>People and tables</h1><section aria-labelledby="pp"><h2 id="pp">People at the tables</h2><p>They share a tablet, so they need no account. Each one signs with a PIN when they confirm a first box or let a box through.</p>{people.length ? <ul className="rows">{people.map((p) => (owner ? <PersonLine key={p.id} {...p} /> : <li key={p.id}><b>{p.name}</b> <span>{p.mayPass ? "May let a stopped box through" : "Packs and confirms first boxes"}</span></li>))}</ul> : <p>Nobody yet. A first box needs two people.</p>}{owner ? <PersonForm /> : <p>An owner adds people.</p>}</section>
    <section aria-labelledby="tb"><h2 id="tb">Tables</h2><p>{stations.length} of {max} in your plan.</p>{stations.length > 0 && <ul className="rows">{stations.map((s) => <li key={s.id}><b>{s.name}</b> <span className="acts"><Do path={`/api/stations/${s.id}`} method="DELETE" confirm={`Remove ${s.name}?`}>Remove</Do></span></li>)}</ul>}{stations.length < max && <StationForm />}</section></>;
}
