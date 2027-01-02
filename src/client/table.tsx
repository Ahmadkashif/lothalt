"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { First, Job, Result } from "../engine/check.ts";
import { Watch } from "../engine/watch.ts";
import { figures, help, say, shown, title, warn } from "../product/words.ts";
import { Art } from "./art";
import { Eye, pixels } from "./eye";
import { forget, keep, kept as takeOut, type Kept, type Open } from "./shelf";
import { Shape } from "./shapes";
import { Camera, jpeg, ring } from "./view";

export type Card = { job: string; name: string; client: string; version: string; n: number; art: string; w: number; h: number; barcode: Job["barcode"]; codes: Job["codes"]; amount: number | null; practice: string | null };
type Who = { id: string; name: string; mayPass: boolean };
type Props = { user: string; cards: Card[]; stations: { id: string; name: string }[]; people: Who[]; pins: string | null; pictures: boolean; chosen: string | null };
type Phase = "pick" | "loading" | "empty" | "first" | "sign" | "run" | "over";
type Answer = Open & { shot: string | null };
class Refused extends Error {}
async function post(path: string, body: unknown, method = "POST"): Promise<Record<string, unknown>> {
  const form = body instanceof Blob ? new FormData() : null; form?.set("file", body as Blob, "box.jpg"); let r: Response;
  try { r = await fetch(path, form ? { method, body: form } : { method, headers: { "content-type": "application/json" }, body: JSON.stringify(body) }); } catch { throw new Error("offline"); }
  const out = await r.json().catch(() => ({})); if (r.status >= 500 || r.status === 429) throw new Error("offline"); if (!r.ok) throw new Refused(out.error ?? "The server refused that."); return out;
}
const reading = (r: Result) => ({ barcode: r.codes, codes: r.numbers.reads.map((x) => x.map((y) => y.text)), sure: r.numbers.reads.map((x) => x.map((y) => y.sure)), marks: r.numbers.marks, figures: r.numbers.figures.map(({ want, got }) => ({ want, got })), lines: r.numbers.lines, usual: r.numbers.usual, soft: r.numbers.soft, spot: r.numbers.spot, hue: r.numbers.hue });

export function Table({ user, cards, stations, people, pins, pictures, chosen }: Props) {
  const [phase, setPhase] = useState<Phase>("pick"), [error, setError] = useState(""), [card, setCard] = useState<Card | null>(cards.find((c) => c.job === chosen) ?? (cards.length === 1 ? cards[0] : null)), [station, setStation] = useState(stations[0]?.id ?? ""), [packer, setPacker] = useState(""), [practice, setPractice] = useState(false), [clear, setClear] = useState(false);
  const [state, setState] = useState("moving"), [answer, setAnswer] = useState<Answer | null>(null), [looking, setLooking] = useState(false), [first, setFirst] = useState<{ result: Result; first?: First; shot: string } | null>(null), [waiting, setWaiting] = useState(0), [offline, setOffline] = useState(false), [counts, setCounts] = useState<Kept["counts"]>({ pass: 0, stop: 0, look: 0, person: 0 }), [old, setOld] = useState<Kept | null>(null), [asking, setAsking] = useState(false), [box, setBox] = useState(0), [low, setLow] = useState(false), [restless, setRestless] = useState(false), [refused, setRefused] = useState(false);
  const video = useRef<HTMLVideoElement>(null), eye = useRef<Eye | null>(null), cam = useRef<Camera | null>(null), watch = useRef(new Watch()), run = useRef<Kept | null>(null), busy = useRef(false), sending = useRef(false), tries = useRef(1), list = useRef<{ first: string; boxes: { file: string }[] } | null>(null), pic = useRef<ImageData | null>(null), current = useRef<Answer | null>(null), movedSince = useRef(0), alive = useRef(true), wantFirst = useRef<string>(""), cardNow = useRef<Card | null>(null); cardNow.current = card;
  const show = (a: Answer | null) => { current.current = a; setAnswer(a); if (run.current) run.current.open = a && { id: a.id, v: a.v, why: a.why, tries: a.tries }; };
  const fail = (e: unknown) => setError(e instanceof Error ? e.message : String(e));
  const save = useCallback(async () => { if (run.current) { await keep(user, run.current); setWaiting(run.current.notes.length); setCounts({ ...run.current.counts }); } }, [user]);
  const stopCamera = () => { cam.current?.close(); cam.current = null; };
  useEffect(() => { alive.current = true; takeOut(user).then((k) => k && setOld(k)).catch(() => {}); return () => { alive.current = false; stopCamera(); eye.current?.close(); eye.current = null; }; }, [user]);
  useEffect(() => { const warn = (e: BeforeUnloadEvent) => { if (run.current?.notes.length) e.preventDefault(); }; addEventListener("beforeunload", warn); return () => removeEventListener("beforeunload", warn); }, []);

  /** Sends the lines that wait, in order. Nothing is dropped: a line stays on the tablet until the server has it. */
  const flush = useCallback(async (): Promise<boolean> => {
    if (sending.current) return false; sending.current = true;
    try { while (run.current?.notes.length) { const n = run.current.notes[0]; await post(n.path, n.body); run.current.notes.shift(); await save(); } setOffline(false); return true; }
    catch (e) { if (e instanceof Refused) { setError(`${e.message} The run has stopped. ${run.current?.notes.length === 1 ? "1 line is" : `${run.current?.notes.length ?? 0} lines are`} still on this tablet.`); setRefused(true); setPhase("over"); } else setOffline(true); return false; } finally { sending.current = false; }
  }, [save]);
  const note = useCallback(async (path: string, body: unknown) => { const r = run.current!; r.notes.push({ id: crypto.randomUUID(), path, body }); await save(); void flush(); }, [flush, save]);
  useEffect(() => { if (phase !== "run") return; const t = setInterval(async () => { if (run.current?.notes.length) { await flush(); return; } try { const r = await fetch(`/api/runs/${run.current!.run}`); if (r.ok && (await r.json()).run.ended) { setError("This job was changed, closed, or started again at this table. Boxes can't be checked against it any more."); setPhase("over"); } setOffline(false); } catch { setOffline(true); } }, 8000); return () => clearInterval(t); }, [phase, flush]);

  async function load(c: Card, k: Kept | null, withPractice: boolean) {
    setError(""); setPhase("loading"); cardNow.current = c; setPractice(withPractice);
    try {
      eye.current?.close(); eye.current = new Eye(); const s = await eye.current.setup({ barcode: c.barcode, codes: c.codes }, await pixels(c.art));
      if (s.problem) throw new Error(s.problem === "no barcode" ? "No barcode could be read on the approved artwork, so this job can't run." : s.problem === "other barcode" ? `The barcode on the artwork reads ${s.got}, and the job says ${c.barcode.value}.` : "The artwork has too little print on it to compare a label with.");
      if (k) { await eye.current.resume(k.first); run.current = k; setCounts(k.counts); setWaiting(k.notes.length); }
      if (withPractice) { list.current = await (await fetch(c.practice!)).json(); if (k) { setBox(k.next); setPhase("run"); if (k.open) { pic.current = await pixels(at(list.current!.boxes[k.next].file)); show({ ...k.open, shot: k.open.v === "pass" ? null : await url(pic.current) }); } else await take(k.next); } else setPhase("first"); return; }
      if (k?.open && k.open.v !== "pass") show({ ...k.open, shot: null });
      cam.current = await Camera.open(video.current!); setLow(cam.current.short < 1000); try { await navigator.wakeLock?.request("screen"); } catch { /* the screen may go dark, nothing else changes */ }
      setPhase("empty");
    } catch (e) { fail(e); stopCamera(); setPhase("pick"); }
  }
  const at = (f: string) => new URL(f, new URL(cardNow.current?.practice ?? "/", location.origin)).pathname;
  const url = async (p: ImageData) => URL.createObjectURL(await jpeg(p));
  function emptied() { watch.current.empty(cam.current!.peek()); setPhase(run.current ? "run" : "first"); }
  async function lookFirst() {
    setError(""); setLooking(true);
    try { const p = practice ? await pixels(at(list.current!.first)) : cam.current!.picture(), r = await eye.current!.first(p); setFirst({ ...r, shot: await url(p) }); if (r.first) setPhase("sign"); else ring(false); } catch (e) { fail(e); } finally { setLooking(false); }
  }
  async function sign(f: FormData) {
    setError(""); const a = { person: String(f.get("a")), pin: String(f.get("pinA")) }, b = { person: String(f.get("b")), pin: String(f.get("pinB")) }, c = card!;
    try {
      const out = await post("/api/runs", { version: c.version, station, packer, first: reading(first!.result), a, b, practice }) as { run: { id: string; packer: string; table: string } };
      run.current = { run: out.run.id, job: c.job, jobName: c.name, version: c.version, station, table: out.run.table, packer: out.run.packer, practice, first: first!.first!, notes: [], next: 0, counts: { pass: 0, stop: 0, look: 0, person: 0 } }; await save(); setOld(null);
      // The first box is still on the table and has no line in the log yet, so it is looked at like any other.
      setPhase("run"); if (practice) await take(0);
    } catch (e) { setError((e as Error).message === "offline" ? "The server can't be reached. A run can only start with a connection." : (e as Error).message); }
  }

  const judge = useCallback(async (picture: () => ImageData, lying: () => boolean) => {
    let told = false; setLooking(true); busy.current = true; setAsking(false);
    try {
      const p = picture(), r = await eye.current!.check(p), still = lying(); told = true; let v = r.verdict, why = r.why; if (v === "pass" && !still) { v = "look"; why = [{ part: "view", kind: "moved" }]; } if (!alive.current || !run.current) return;
      const a: Answer = { id: crypto.randomUUID(), v, why, tries: tries.current, shot: v === "pass" ? null : await url(p) }; run.current.counts[v]++; show(a); ring(v === "pass");
      await note(`/api/runs/${run.current.run}/boxes`, { id: a.id, verdict: v, why, read: reading(r), tries: a.tries, at: new Date().toISOString() }); if (v !== "pass" && pictures) await note(`/api/boxes/${a.id}/picture`, await jpeg(p)); if (v === "pass") tries.current = 1;
    } catch (e) { fail(e); if (!told) watch.current.again(); /* nothing was decided, so the box is looked at again */ } finally { busy.current = false; setLooking(false); }
  }, [note, pictures]);
  async function take(i: number) { const b = list.current!.boxes[i]; if (!b) return; show(null); tries.current = 1; pic.current = await pixels(at(b.file)); const r = run.current!; r.next = i; await save(); setBox(i); await judge(() => pic.current!, () => true); }
  useEffect(() => {
    if (phase !== "run" || practice) return;
    const t = setInterval(() => {
      const c = cam.current; if (!c) return; const now = performance.now(), s = watch.current.see(c.peek(), now); setState(s); if (s !== "moving") movedSince.current = now; setRestless(now - movedSince.current > 6000);
      const a = current.current; if (s === "table" && a?.v === "pass") show(null);
      // A new box came while the last one still has no decision, or its line is being saved. It is looked at right after.
      if (s === "take") { if (busy.current || (a && a.v !== "pass")) { watch.current.again(); return; } show(null); void judge(() => c.picture(), () => watch.current.answer()); }
    }, 160); return () => clearInterval(t);
  }, [phase, practice, judge]);

  /** What a person does with a box that didn't pass. */
  async function decide(what: "aside" | "again" | "repeat", reason = "") { const a = current.current!, line = () => note(`/api/boxes/${a.id}/decision`, { what, reason }); if (what === "repeat") { run.current!.counts.pass--; show({ ...a, tries: 0 }); await line(); return; } show(null); await line(); if (what === "again") { tries.current = a.tries + 1; if (practice) await judge(() => pic.current!, () => true); else watch.current.again(); return; } tries.current = 1; if (practice) await next(); }
  async function through(f: FormData) {
    setError(""); const a = current.current!; await flush(); if (run.current!.notes.length) { setError("Letting a box through needs a connection, so that the PIN can be checked. Set the box aside for now."); return; }
    try { await post(`/api/boxes/${a.id}/decision`, { what: "passed", person: f.get("person"), pin: f.get("pin"), reason: f.get("reason") }); run.current!.counts.person++; tries.current = 1; show(null); await save(); if (practice) await next(); } catch (e) { setError((e as Error).message === "offline" ? "The server can't be reached. Set the box aside for now." : (e as Error).message); }
  }
  const next = async () => { const i = run.current!.next + 1; if (i < list.current!.boxes.length) await take(i); else await end(); };
  async function end() { setError(""); if (!(await flush()) && run.current?.notes.length) { setError("Some lines are not saved yet. Wait for the connection, then end the run."); return; } try { await post(`/api/runs/${run.current!.run}`, {}, "PATCH"); await forget(user); stopCamera(); wantFirst.current = run.current!.job; run.current = null; setPhase("over"); } catch (e) { setError((e as Error).message === "offline" ? "The server can't be reached. End the run when the connection is back." : (e as Error).message); } }
  async function goOn() { const k = old!, c = cards.find((x) => x.version === k.version); if (!c) { run.current = k; await flush(); if (!k.notes.length) await forget(user); setOld(null); setError("That job was changed or closed, so its run has ended."); return; } setCard(c); setStation(k.station); await load(c, k, k.practice); }
  async function endOld() { setError(""); run.current = old; const id = old!.job; if (await flush()) { try { await post(`/api/runs/${old!.run}`, {}, "PATCH"); } catch { /* it ends by itself when the next run starts at this table */ } await forget(user); run.current = null; setOld(null); wantFirst.current = id; } else if (!alive.current) return; else { setPhase("pick"); setOld(run.current); run.current = null; setError((e) => e || "Some lines are not saved yet. Wait for the connection, then try again."); } }
  /** The server said no to a line for good, for example because the run was ended at another tablet. Without this the tablet would be stuck. */
  async function drop() { const n = old!.notes.length; await forget(user); run.current = null; setRefused(false); setOld(null); setError(`${n === 1 ? "1 line was" : `${n} lines were`} removed from this tablet. The run is still in the log, without them.`); }

  const total = counts.pass + counts.person, card0 = card, worst = answer?.why[0], passers = people.filter((p) => p.mayPass), live = phase === "empty" || (phase === "first" && !practice) || (phase === "run" && !practice);
  const names = (n: string, label: string, not?: string) => <p data-part="field"><label htmlFor={n}>{label}</label><select id={n} name={n} required defaultValue=""><option value="" disabled>Choose a name</option>{people.filter((p) => p.id !== not).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></p>;
  const pin = (n: string, label: string) => <p data-part="field"><label htmlFor={n}>{label}</label><input id={n} name={n} type="password" inputMode="numeric" autoComplete="off" required pattern="[0-9]{4,8}" maxLength={8} /></p>;
  return (
    <main id="main" className="station" data-phase={phase} data-verdict={phase === "run" ? answer?.v : undefined}>
      <header className="station-top"><a href="/app">Leave the table</a>{card0 && phase !== "pick" && <p><b>{card0.name}</b> <span>{card0.codes.map((c) => `${c.name} ${c.text}`).join(", ")}</span></p>}{run.current && <p className="net" role="status">{offline ? `No connection. ${waiting} ${waiting === 1 ? "line waits" : "lines wait"} on this tablet.` : waiting ? "Saving" : "All saved"}</p>}</header>
      {error && <p role="alert" className="station-error">{error}</p>}

      {phase === "pick" && <section className="pick"><h1>Start at a table</h1>
        {old && <div className="resume"><p><b>{old.jobName}</b> is still running at {old.table}. {old.counts.pass} passed so far.</p><button type="button" className="main" onClick={goOn}>Go on with this run</button> <button type="button" onClick={endOld}>End it</button>{refused && <> <button type="button" onClick={drop}>Remove the lines that the server refused</button></>}</div>}
        {!cards.length ? <p>No approved job is waiting. <a href="/app/jobs">Look at the jobs</a>.</p> : !stations.length || people.length < 2 ? <p>A run needs a table and at least two people. <a href="/app/people">Add them</a>.</p> :
          <form onSubmit={(e) => { e.preventDefault(); const go = (e.nativeEvent as SubmitEvent).submitter?.getAttribute("value"); if (card) void load(card, null, go === "practice"); }}>
            <fieldset><legend>Job</legend>{cards.map((c) => <label key={c.version} className="jobline"><input type="radio" name="job" required checked={card?.version === c.version} onChange={() => setCard(c)} /><Art src={c.art} alt="" w={c.w} h={c.h} /><span><b>{c.name}</b> {c.client}<br />{c.codes.map((x) => `${x.name} ${x.text}`).join(", ")}</span></label>)}</fieldset>
            <div className="two"><p data-part="field"><label htmlFor="st">Table</label><select id="st" value={station} onChange={(e) => setStation(e.target.value)} required>{stations.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></p><p data-part="field"><label htmlFor="pk">Who packs</label><select id="pk" value={packer} onChange={(e) => setPacker(e.target.value)} required><option value="" disabled>Choose a name</option>{people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></p></div>
            <p><b>Put the lamp to the side, not above the box.</b> When light shines back from the label, nearly every good box comes out as &quot;can&apos;t read it&quot;.</p>
            <label className="tick"><input type="checkbox" checked={clear} onChange={(e) => setClear(e.target.checked)} required /> The camera looks down at the table. No people are in view.</label>
            <p className="go"><button className="main" value="camera">Start the camera</button>{card?.practice && <button value="practice">Use practice boxes</button>}</p>{card?.practice && <p className="small">Practice boxes are 14 pictures of made-up boxes. They go through the same checker as the camera.</p>}
          </form>}</section>}
      {phase === "loading" && <section className="pick" role="status"><h1>Getting the checker ready</h1><p>The first time takes a little longer, because the reader is about 23 MB. After that it stays on the tablet.</p></section>}

      <div className="live" hidden={!live}><video ref={video} muted playsInline aria-label="What the camera sees" /></div>
      {low && live && <p className="station-error" role="note">This camera gives a small picture. Codes under 5 mm high may come out as &quot;can&apos;t read it&quot;.</p>}

      {phase === "empty" && <section className="ask"><h1>Clear the table</h1><p>Take everything out of the view, so the checker knows what the bare table looks like. Do this again whenever the tablet was moved.</p><button type="button" className="main" onClick={emptied}>The table is empty</button></section>}
      {phase === "first" && <section className="ask"><h1>First box</h1><p>{practice ? "The first practice box is ready." : "Lay the first finished box flat, with the whole label in view."} The checker reads it without knowing what the job says. Then two people compare it with the job.</p>
        {first && !first.first && <div className="bad"><Shape v={first.result.verdict} size={44} /><div><h2>{first.result.verdict === "stop" ? "This box isn't right for the job" : "It can't be read well enough"}</h2>{first.result.why.map((w, i) => <p key={i}>{say(w)} {w.want && w.kind !== "unread" ? `The job says ${w.want}.` : ""} {help(w)}</p>)}<p>A first box that differs from the job is refused, whoever signs for it.</p></div></div>}
        <button type="button" className="main" disabled={looking} onClick={lookFirst}>{looking ? "Looking" : first ? "Look again" : "Look at this box"}</button></section>}
      {phase === "sign" && first && card0 && <section className="sign"><div>{/* eslint-disable-next-line @next/next/no-img-element */}<img src={first.shot} alt="The first box, as the camera saw it" /><Art src={card0.art} alt="The approved artwork" w={card0.w} h={card0.h} marks={card0.codes.map((c) => ({ box: c.box, name: c.name }))} /></div>
        <form onSubmit={(e) => { e.preventDefault(); void sign(new FormData(e.currentTarget)); }}><h1>Do these two match?</h1><table><thead><tr><th scope="col">Part</th><th scope="col">The job says</th><th scope="col">Read on the box</th></tr></thead><tbody><tr><th scope="row">Barcode</th><td>{card0.barcode.value}</td><td>{shown(first.result.codes[0] ?? "")}</td></tr>{card0.codes.map((c, i) => <tr key={i}><th scope="row">{c.name}</th><td>{c.text}</td><td>{first.result.numbers.reads[i]?.at(-1)?.text}</td></tr>)}</tbody></table>
          {warn(card0.codes) && <p className="eyes">{warn(card0.codes)}</p>}<p className="small">{figures(first.result.numbers.figures.map((f) => f.text))}</p>{pins && <p className="small">Sample PINs: {pins}</p>}<div className="two">{names("a", "First person")}{pin("pinA", "Their PIN")}{names("b", "Second person")}{pin("pinB", "Their PIN")}</div><p className="go"><button className="main">Both confirm, start the run</button> <button type="button" onClick={() => { setFirst(null); setPhase("first"); }}>Take another box</button></p></form></section>}

      {phase === "run" && <section className="run" data-view={state} aria-live="assertive">
        {looking ? <div className="say wait"><h1>Looking</h1><p>Leave the box where it is.</p></div>
          : !answer ? <div className="say wait"><h1>{state === "frozen" ? "The picture stands still" : state === "same" ? "Take the box away" : "Ready"}</h1><p>{state === "frozen" ? "The camera sends the same picture again and again. Nothing is checked. Close other apps that use the camera, then load this page again." : state === "same" ? "The next box counts only after the bare table has been in view." : "Put the next box flat on the table."}</p>{restless && <p className="people"><b>Something keeps moving in view.</b> Point the camera at the table only. No people should be in the picture. <button type="button" onClick={() => setPhase("empty")}>The tablet was moved</button></p>}</div>
            : <div className={`say ${answer.v}`}><Shape v={answer.v} size={150} /><div className="words"><h1>{title[answer.v]}</h1>
              {answer.v === "pass" ? <><p className="big">{practice ? "Label, barcode and codes are right." : "Take the box away, then put down the next one."}</p><p className="go">{practice && <button type="button" className="main" onClick={next}>Next box</button>} <button type="button" onClick={() => { if (answer.tries > 0) { void decide("repeat", "The same box was counted twice"); } }} disabled={answer.tries === 0}>{answer.tries === 0 ? "Taken off the count" : "This box was counted before"}</button></p></>
                : <>{answer.why.map((w, i) => <p key={i} className={i ? "" : "big"}>{say(w)} {w.want && ["wrong", "other", "missing", "unsure"].includes(w.kind) && <span>The job says <b className="code">{w.want}</b>.</span>}</p>)}<p>{help(worst!)}</p>
                  {asking ? <form className="through" onSubmit={(e) => { e.preventDefault(); void through(new FormData(e.currentTarget)); }}><h2>Let this box through</h2><p>Your name and reason go in the log and in the client&apos;s report. The box is counted apart from the ones that passed.</p>{pins && <p className="small">Sample PINs: {pins}</p>}<div className="two"><p data-part="field"><label htmlFor="person">Who lets it through</label><select id="person" name="person" required defaultValue=""><option value="" disabled>Choose a name</option>{passers.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></p>{pin("pin", "PIN")}</div><p data-part="field"><label htmlFor="reason">Reason</label><input id="reason" name="reason" required maxLength={200} /></p><p className="go"><button className="main">Let it through</button> <button type="button" onClick={() => setAsking(false)}>Back</button></p></form>
                    : <p className="go"><button type="button" className="main" onClick={() => decide("aside")}>Set the box aside</button> <button type="button" onClick={() => decide("again")}>Look again</button> {passers.length > 0 && <button type="button" onClick={() => setAsking(true)}>Let it through</button>}</p>}</>}</div>
              {answer.v !== "pass" && card0 && <div className="seen">{answer.shot && /* eslint-disable-next-line @next/next/no-img-element */<img src={answer.shot} alt="The box, as the camera saw it" />}{worst?.at && <figure><Art src={card0.art} alt="The approved artwork, with the place marked" w={card0.w} h={card0.h} marks={[{ box: worst.at }]} tone="fault" /><figcaption>Look here on the approved artwork</figcaption></figure>}</div>}</div>}
        <footer className="tally"><p><b>{counts.pass}</b> passed</p><p><b>{counts.person}</b> let through by a person</p><p><b>{counts.stop}</b> {counts.stop === 1 ? "stop" : "stops"}</p><p><b>{counts.look}</b> not readable</p>{card0?.amount && <p><b>{total}</b> of {card0.amount}</p>}{practice && list.current && <p>Practice box {box + 1} of {list.current.boxes.length}</p>}<button type="button" onClick={end} disabled={looking || (!!answer && answer.v !== "pass")}>End the run</button></footer></section>}
      {phase === "over" && <section className="pick"><h1>The run is over</h1><p>{counts.pass} passed, {counts.person} let through by a person, {counts.stop} {counts.stop === 1 ? "stop" : "stops"} and {counts.look} not readable.</p><p className="go"><a className="button" href={`/app/jobs/${wantFirst.current || card0?.job}`}>See the job and its report</a> <a href="/table">Start another run</a></p></section>}
    </main>
  );
}
