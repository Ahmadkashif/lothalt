"use client";
import { useState } from "react";
import type { Verdict, Why } from "../engine/check.ts";
import { help, say, title } from "../product/words.ts";
import { Shape } from "./shapes";
export type Shown = { file: string; what: string; verdict: Verdict; why: Why[] };
/** A row of practice boxes and the tablet over the table. The answers are the checker's own; a test runs it on the same pictures. */
export function Demo({ boxes }: { boxes: Shown[] }) {
  const [i, setI] = useState(0), b = boxes[i];
  return (
    <div className="scene">
      <figure className="tablet"><div className="screen" data-v={b.verdict}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/demo/${b.file}.webp`} alt={`Practice box: ${b.what.toLowerCase()}`} width={880} height={660} fetchPriority="high" />
        <div className="answer" role="status"><Shape v={b.verdict} size={62} /><div><strong>{title[b.verdict]}</strong><p>{b.why.length ? `${say(b.why[0])} ${help(b.why[0])}` : "Label, barcode and codes are right."}</p></div></div></div></figure>
      <fieldset className="bench"><legend>Pick a box and put it on the table</legend><div className="boxes">{boxes.map((x, k) => <label key={x.file} className="kraft"><input type="radio" name="box" checked={k === i} onChange={() => setI(k)} />{/* eslint-disable-next-line @next/next/no-img-element */}<img src={`/demo/${x.file}-s.webp`} alt="" width={240} height={180} /><span>{x.what}</span></label>)}</div></fieldset>
    </div>
  );
}
