import type { First, Verdict, Why } from "../engine/check.ts";
/** What the tablet keeps for itself while a run goes on: the first box, and the lines that are not saved on the server yet. */
export type Note = { id: string; path: string; body: unknown };
export type Kept = { run: string; job: string; jobName: string; version: string; station: string; table: string; packer: string; practice: boolean; first: First; notes: Note[]; next: number; counts: { pass: number; stop: number; look: number; person: number }; open?: Open | null };
/** The last answer, while a person still has to do something with it. It outlives a reload, so a stop can't be lost by loading the page again. */
export type Open = { id: string; v: Verdict; why: Why[]; tries: number; note: string | null };
const open = () => new Promise<IDBDatabase>((yes, no) => { const r = indexedDB.open("lothalt", 1); r.onupgradeneeded = () => r.result.createObjectStore("run"); r.onsuccess = () => yes(r.result); r.onerror = () => no(new Error("This browser can't keep the run. Leave private mode and try again.")); });
async function act<T>(mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> { const d = await open(); try { return await new Promise<T>((yes, no) => { const t = d.transaction("run", mode), r = run(t.objectStore("run")); t.oncomplete = () => yes(r.result); t.onerror = t.onabort = () => no(new Error("The tablet has no room left to keep the run.")); }); } finally { d.close(); } }
export const keep = (user: string, k: Kept) => act("readwrite", (s) => s.put(k, user));
export const kept = (user: string) => act<Kept | undefined>("readonly", (s) => s.get(user));
export const forget = (user: string) => act("readwrite", (s) => s.delete(user));
