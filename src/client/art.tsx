import type { Box } from "../engine/check.ts";
/** The approved artwork with places marked on it. The numbers are points of the artwork itself. */
export function Art({ src, alt, w, h, marks = [], tone = "code" }: { src: string; alt: string; w: number; h: number; marks?: { box: Box; name?: string }[]; tone?: "code" | "fault" }) {
  return (
    <span className="art" data-tone={tone} style={{ aspectRatio: `${w} / ${h}` }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={alt} width={w} height={h} />
      {marks.map(({ box: [x, y, a, b], name }, i) => <span key={i} className="mark" style={{ left: `${(100 * x) / w}%`, top: `${(100 * y) / h}%`, width: `${(100 * a) / w}%`, height: `${(100 * b) / h}%` }}>{name && <b>{name}</b>}</span>)}
    </span>
  );
}
