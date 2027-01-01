"use client";
import { useState } from "react";
import { Do } from "./account-forms";
import { Field, Form } from "./form";
import { send } from "./send";
const again = () => location.reload();
export const StationForm = () => <Form button="Add table" done={again} action={async (v) => { await send("/api/stations", { name: v.name }); }}><Field label="Name of the table" name="name" maxLength={60} /></Form>;
export const PersonForm = () => <Form button="Add person" done={again} action={async (v) => { await send("/api/people", { name: v.name, pin: v.pin, mayPass: v.may === "on" }); }}><Field label="Name, as it should stand in the log" name="name" maxLength={80} autoComplete="off" /><Field label="PIN" name="pin" type="password" inputMode="numeric" pattern="[0-9]{4,8}" autoComplete="off" hint="4 to 8 figures. Nobody can look it up later, only change it." /><label className="tick"><input type="checkbox" name="may" /> May let a stopped box through</label></Form>;
export function PersonLine({ id, name, mayPass }: { id: string; name: string; mayPass: boolean }) {
  const [open, setOpen] = useState(false);
  return <li><b>{name}</b> <span>{mayPass ? "May let a stopped box through" : "Packs and confirms first boxes"}</span> <span className="acts"><button type="button" onClick={() => setOpen(!open)} aria-expanded={open}>Change PIN</button> <Do path={`/api/people/${id}`} method="PATCH" body={{ mayPass: !mayPass }}>{mayPass ? "Don't allow letting through" : "Allow letting through"}</Do> <Do path={`/api/people/${id}`} method="DELETE" confirm={`Remove ${name}? The log keeps the name.`}>Remove</Do></span>{open && <Form button="Save PIN" action={async (v) => { await send(`/api/people/${id}`, { pin: v.pin }, "PATCH"); setOpen(false); }}><Field label={`New PIN for ${name}`} name="pin" type="password" inputMode="numeric" pattern="[0-9]{4,8}" autoComplete="off" /></Form>}</li>;
}
export const SendBack = ({ id }: { id: string }) => <Form button="Send back" done={again} action={async (v) => { await send(`/api/versions/${id}`, { ok: false, why: v.why }); }}><Field label="What has to change" name="why" maxLength={300} /></Form>;
