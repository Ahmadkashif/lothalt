"use client";
import { type PointerEvent, useEffect, useRef, useState } from "react";
import type { Box } from "../engine/check.ts";
import { number } from "../engine/check.ts";
import { shown, warn } from "../product/words.ts";
import { Eye, pixels } from "./eye";

type Code = { name: string; text: string; box: Box | null };
export type Before = { job: string; art: string; barcode: { format: string; value: string }; codes: { name: string; text: string; box: Box }[]; rule: string; amount: number | null };
const kinds: Record<string, string> = { UPCA: "UPC-A", EAN13: "EAN-13", Code128: "Code 128", ITF: "ITF-14", QRCode: "QR code", DataMatrix: "Data Matrix" };
const canvas = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d")!; g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); g.imageSmoothingQuality = "high"; return { c, g }; };
async function openFile(f: File): Promise<HTMLCanvasElement> {
  if (f.type === "application/pdf" || /\.pdf$/i.test(f.name)) {
    const pdfjs = await import("pdfjs-dist"); pdfjs.GlobalWorkerOptions.workerSrc = "/reader/pdf.worker.min.mjs";
    const doc = await pdfjs.getDocument({ data: new Uint8Array(await f.arrayBuffer()) }).promise, page = await doc.getPage(1), one = page.getViewport({ scale: 1 }), view = page.getViewport({ scale: Math.min(8, 3600 / Math.max(one.width, one.height)) }), { c } = canvas(Math.round(view.width), Math.round(view.height)); await page.render({ canvas: c, viewport: view }).promise; await doc.loadingTask.destroy(); return c;
  }
  const p = await pixels(f), { c, g } = canvas(p.width, p.height); g.putImageData(p, 0, 0); return c;
}
/** Cuts the label out and brings it to the size the checker works with. */
function cut(c: HTMLCanvasElement, [x, y, w, h]: Box): HTMLCanvasElement { const k = Math.min(1200 / w, 1600 / h), o = canvas(Math.round(w * k), Math.round(h * k)); o.g.drawImage(c, x, y, w, h, 0, 0, o.c.width, o.c.height); return o.c; }

/** A picture on which a rectangle is drawn with a finger, a mouse, or four numbers. */
function Area({ pic, marks, active, onDraw }: { pic: HTMLCanvasElement; marks: { box: Box; name: string }[]; active: string; onDraw: (b: Box) => void }) {
  const hold = useRef<HTMLDivElement>(null), [now, setNow] = useState<Box | null>(null), from = useRef<[number, number] | null>(null), [src, setSrc] = useState("");
  useEffect(() => { let u = ""; pic.toBlob((b) => { if (b) { u = URL.createObjectURL(b); setSrc(u); } }); return () => { if (u) URL.revokeObjectURL(u); }; }, [pic]);
  const point = (e: PointerEvent): [number, number] => { const r = hold.current!.getBoundingClientRect(); return [Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * pic.width, Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)) * pic.height]; };
  const box = (a: [number, number], b: [number, number]): Box => [Math.round(Math.min(a[0], b[0])), Math.round(Math.min(a[1], b[1])), Math.round(Math.abs(a[0] - b[0])), Math.round(Math.abs(a[1] - b[1]))];
  const pct = ([x, y, w, h]: Box) => ({ left: `${(100 * x) / pic.width}%`, top: `${(100 * y) / pic.height}%`, width: `${(100 * w) / pic.width}%`, height: `${(100 * h) / pic.height}%` });
  return (
    <div className="area" data-active={active ? "" : undefined} ref={hold} style={{ aspectRatio: `${pic.width} / ${pic.height}` }} onPointerDown={(e) => { if (!active) return; e.currentTarget.setPointerCapture(e.pointerId); from.current = point(e); setNow(null); }} onPointerMove={(e) => { if (from.current) setNow(box(from.current, point(e))); }} onPointerUp={(e) => { if (!from.current) return; const b = box(from.current, point(e)); from.current = null; setNow(null); if (b[2] >= 40 && b[3] >= 20) onDraw(b); }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {src && <img src={src} alt="The artwork you added" draggable={false} />}
      {marks.map((m) => <span key={m.name} className="mark" style={pct(m.box)}><b>{m.name}</b></span>)}{now && <span className="mark now" style={pct(now)} />}
    </div>
  );
}

export function JobForm({ before }: { before?: Before }) {
  const [raw, setRaw] = useState<HTMLCanvasElement | null>(null), [art, setArt] = useState<HTMLCanvasElement | null>(null), [fresh, setFresh] = useState(!before), [found, setFound] = useState<{ format: string; text: string }[] | null>(null), [value, setValue] = useState(before?.barcode.value ?? ""), [codes, setCodes] = useState<Code[]>(before?.codes ?? [{ name: "Lot", text: "", box: null }, { name: "Best by", text: "", box: null }]), [pick, setPick] = useState(before ? "" : "0"), [busy, setBusy] = useState(""), [error, setError] = useState("");
  const eye = useRef<Eye | null>(null); useEffect(() => () => { eye.current?.close(); eye.current = null; }, []);
  async function use(c: HTMLCanvasElement) { setRaw(null); setArt(c); setBusy("Reading the barcode on the artwork"); try { eye.current ??= new Eye(); setFound((await eye.current.bars(c.getContext("2d")!.getImageData(0, 0, c.width, c.height))).map(({ format, text }) => ({ format, text }))); } catch (e) { setError((e as Error).message); } finally { setBusy(""); } }
  useEffect(() => { if (!before) return; let on = true; pixels(before.art).then((p) => { if (!on) return; const { c, g } = canvas(p.width, p.height); g.putImageData(p, 0, 0); void use(c); }).catch((e) => setError((e as Error).message)); return () => { on = false; }; }, [before]);
  async function choose(f: File | undefined) { if (!f) return; setError(""); setBusy("Opening the artwork"); try { if (f.size > 20e6) throw new Error("That file is over 20 MB."); setRaw(await openFile(f)); setArt(null); setFound(null); setFresh(true); setCodes((l) => l.map((c) => ({ ...c, box: null }))); setPick("0"); } catch (e) { setError(/password/i.test((e as Error).message) ? "That PDF has a password. Save it without one and try again." : (e as Error).message.startsWith("That file") ? (e as Error).message : "That file could not be opened. Use a PDF, a PNG or a JPEG."); } finally { setBusy(""); } }
  const change = (i: number, o: Partial<Code>) => setCodes((l) => l.map((c, k) => (k === i ? { ...c, ...o } : c))), hit = found?.find((f) => number(f.text) === number(value.trim()) && kinds[f.format]), others = found?.filter((f) => kinds[f.format]) ?? [];
  async function submit(f: FormData) {
    setError(""); if (!art) return setError("Add the approved artwork first."); if (!hit) return setError(others.length ? `The artwork's barcode reads ${others[0].text}, and you typed ${value || "nothing"}. They have to be the same.` : "No barcode could be read on this artwork, so it can't be used.");
    const open = codes.find((c) => !c.box); if (open) return setError(`Mark the place of ${open.name || "each code"} on the artwork.`);
    const d = { name: f.get("name"), client: f.get("client"), barcode: { format: hit.format, value: value.trim() }, codes: codes.map((c) => ({ ...c, text: c.text.trim() })), rule: f.get("rule"), amount: f.get("amount") ? Number(f.get("amount")) : null }, form = new FormData(); form.set("job", JSON.stringify(d));
    if (fresh) form.set("artwork", new File([await new Promise<Blob>((yes) => art.toBlob((b) => yes(b!), "image/png"))], "artwork.png", { type: "image/png" }));
    setBusy("Saving"); try { const r = await fetch(before ? `/api/jobs/${before.job}/versions` : "/api/jobs", { method: "POST", body: form }), out = await r.json(); if (!r.ok) throw new Error(out.error); location.assign(`/app/jobs/${before?.job ?? out.job.id}`); } catch (e) { setError((e as Error).message); setBusy(""); }
  }
  return (
    <form className="jobform" onSubmit={(e) => { e.preventDefault(); void submit(new FormData(e.currentTarget)); }}>
      <div className="fields">
        {!before && <fieldset><legend>The product</legend><p data-part="field"><label htmlFor="name">Product name</label><input id="name" name="name" required maxLength={120} /></p><p data-part="field"><label htmlFor="client">Client</label><input id="client" name="client" required maxLength={120} /></p></fieldset>}
        <fieldset><legend>Approved artwork</legend><p data-part="field"><label htmlFor="file">{before ? "New artwork, if the label changed" : "PDF, PNG or JPEG of the label"}</label><input id="file" type="file" accept="application/pdf,image/png,image/jpeg" onChange={(e) => choose(e.target.files?.[0])} /><small>One flat label with its barcode. It stays in your workspace.</small></p></fieldset>
        <fieldset><legend>Barcode</legend><p data-part="field"><label htmlFor="bar">Number from the client&apos;s order</label><input id="bar" value={value} onChange={(e) => setValue(e.target.value)} required maxLength={80} autoComplete="off" /><small>Type it from the order, not from the artwork, so that the two check each other.</small></p>
          {found && value.trim() && <p className={hit ? "good" : "wrong"} role="status">{hit ? `The artwork has the same ${/^0\d{12}$/.test(hit.text) ? "UPC-A" : kinds[hit.format]}.` : others.length ? `The artwork reads ${others.map((o) => shown(o.text)).join(" and ")}.` : "No barcode could be read on the artwork."}</p>}</fieldset>
        <fieldset><legend>Codes printed on the line</legend>{codes.map((c, i) => <div className="codeline" key={i}><p data-part="field"><label htmlFor={`n${i}`}>Name</label><input id={`n${i}`} value={c.name} onChange={(e) => change(i, { name: e.target.value })} required maxLength={30} /></p><p data-part="field"><label htmlFor={`t${i}`}>Exactly as printed</label><input id={`t${i}`} value={c.text} onChange={(e) => change(i, { text: e.target.value.toUpperCase() })} required maxLength={32} pattern="[A-Z0-9][A-Z0-9 \/.:\-]*" title="Capital letters, figures, spaces and - / . :" autoComplete="off" /></p>
          <p className="place"><button type="button" aria-pressed={pick === String(i)} onClick={() => setPick(pick === String(i) ? "" : String(i))}>{c.box ? "Move its place" : "Mark its place"}</button>{codes.length > 1 && <button type="button" onClick={() => { setCodes(codes.filter((_, k) => k !== i)); setPick(""); }}>Remove</button>}</p>
          {art && <details><summary>Type the place of {c.name || "this code"}</summary><div className="four">{["Left", "Top", "Width", "Height"].map((l, k) => <p data-part="field" key={l}><label htmlFor={`b${i}${k}`}>{l}</label><input id={`b${i}${k}`} type="number" min={0} max={k % 2 ? art.height : art.width} value={c.box?.[k] ?? ""} onChange={(e) => { const b = [...(c.box ?? [0, 0, 200, 60])] as Box; b[k] = Number(e.target.value); change(i, { box: b }); }} /></p>)}</div></details>}</div>)}
          {codes.length < 4 && <button type="button" onClick={() => { setCodes([...codes, { name: "", text: "", box: null }]); setPick(String(codes.length)); }}>Add a code</button>}{warn(codes) && <p className="eyes" role="status">{warn(codes)}</p>}<p><small>Mark only the print, with a little room around it.</small></p></fieldset>
        <fieldset><legend>The order</legend><p data-part="field"><label htmlFor="rule">How the date was worked out</label><input id="rule" name="rule" maxLength={300} defaultValue={before?.rule} placeholder="12 months after the packing day" /><small>The second person checks the date against this. The tablet&apos;s own date is never used.</small></p><p data-part="field"><label htmlFor="amount">Boxes ordered</label><input id="amount" name="amount" type="number" min={1} max={10000000} defaultValue={before?.amount ?? ""} /></p></fieldset>
        <p role="alert" data-part="error">{error}</p><p className="go"><button className="main" disabled={!!busy}>{before ? "Save as a new version" : "Send for approval"}</button></p>
      </div>
      <div className="board"><p role="status" className="hint">{busy || (raw ? "Draw a box around the label, or use the whole page." : art ? (pick && codes[Number(pick)] ? `Draw a box around the place where ${codes[Number(pick)].name || "this code"} is printed.` : codes.every((c) => c.box) ? "All places are marked." : "Choose a code, then draw its place.") : "The artwork shows up here.")}</p>
        {raw ? <><Area pic={raw} marks={[]} active="label" onDraw={(b) => { setPick("0"); void use(cut(raw, b)); }} /><p className="go"><button type="button" onClick={() => { setPick("0"); void use(cut(raw, [0, 0, raw.width, raw.height])); }}>Use the whole page</button></p></> : art ? <Area pic={art} marks={codes.flatMap((c, i) => (c.box ? [{ box: c.box, name: c.name || `Code ${i + 1}` }] : []))} active={pick} onDraw={(b) => { const i = Number(pick); change(i, { box: b }); const n = codes.findIndex((c, k) => k !== i && !c.box); setPick(n < 0 ? "" : String(n)); }} /> : <div className="noart" aria-hidden="true" />}</div>
    </form>
  );
}
