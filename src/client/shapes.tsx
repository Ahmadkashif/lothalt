import type { Verdict } from "../engine/check.ts";
/** Circle, octagon and triangle, so the answer never hangs on colour alone. */
export function Shape({ v, size = 64 }: { v: Verdict; size?: number }) {
  return (
    <svg className={`shape ${v}`} width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      {v === "pass" ? <><circle cx="32" cy="32" r="29" className="body" /><path d="M18 33l10 10 19-21" className="mark" /></>
        : v === "stop" ? <><path d="M20.4 4h23.2L60 20.4v23.2L43.6 60H20.4L4 43.6V20.4z" className="body" /><path d="M21 21l22 22M43 21L21 43" className="mark" /></>
          : <><path d="M32 5L62 58H2z" className="body" /><path d="M25.500 30.500c0-9 13.500-8.500 13.500-.5 0 5.500-6.700 5.200-6.700 11.500" className="mark thin" /><circle cx="32.300" cy="49.500" r="2.600" className="dot" /></>}
    </svg>
  );
}
