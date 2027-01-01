import type { Verdict, Why } from "../engine/check.ts";
/** A twelve digit UPC often comes back with a zero in front. People know it without. */
export const shown = (code: string) => (/^0\d{12}$/.test(code) ? code.slice(1) : code);
/** One short line for a reason, as it stands on the tablet, in the log and in the report. */
export function say(w: Why): string {
  const got = w.got ? ` It reads ${w.part === "barcode" ? shown(w.got) : w.got}.` : "", part = w.name ?? "Code";
  switch (`${w.part} ${w.kind}`) {
    case "barcode wrong": return `Wrong barcode.${got}`;
    case "barcode second": return `Another barcode is in view.${got}`;
    case "barcode unread": return "No barcode could be read.";
    case "label unplaced": return "The label doesn't line up with the artwork.";
    case "label differs": return "The label isn't the approved one here.";
    case "label unsure": return "The small print can't be compared for certain.";
    case "label cut": return "Part of the label is outside the picture.";
    case "label glare": return "Light hides part of the label.";
    case "colour colour": return "The color isn't the color on the first box.";
    case "colour glare": return "Light hides the colors of the label.";
    case "code cut": return `${part} is outside the picture.`;
    case "code missing": return `${part}: nothing is printed.`;
    case "code other": return `${part} is wrong.${got}`;
    case "code glare": return `${part}: light hides it.`;
    case "code unsure": return `${part} can't be read for certain.`;
    case "view moved": return "The box moved before the answer.";
    default: return "The check couldn't run.";
  }
}
/** What to do about it, for the person at the table. */
export function help(w: Why): string {
  if (w.kind === "glare") return "Turn the box a little, so the light doesn't shine back.";
  if (w.kind === "unread") return "Is there a label? Lay the box flat, with the whole label in view.";
  if (w.kind === "unplaced") return "Lay the box flat with the whole label in view. If it already is, this may be another label.";
  if (w.kind === "cut") return "Move the box so that the whole label is in view.";
  if (w.kind === "second") return "Take other boxes and labels out of the view.";
  if (w.kind === "unsure") return "Bring the box closer, or give it more light.";
  if (w.kind === "moved") return "Put the box back and look again.";
  return "Set the box aside.";
}
/** The characters of a code that the reader can't tell apart: the letter O and zero, the letter I and one. */
export const doubtful = (code: string) => [...new Set(code.toUpperCase().match(/[O0I1]/g) ?? [])];
export function warn(codes: { name: string; text: string }[]): string | null {
  const l = codes.filter((c) => doubtful(c.text).length); if (!l.length) return null;
  return `The checker can't tell the letter O from a zero, or the letter I from a one. Look at them yourself: ${l.map((c) => `${c.name} ${c.text} has ${doubtful(c.text).map((x) => ({ O: "the letter O", "0": "a zero", I: "the letter I", "1": "a one" })[x]).join(" and ")}`).join("; ")}.`;
}
/** Says so when a code was read as the job's except for an O and a zero, or an I and a one. Null when nothing was taken as equal in that way. */
export function swapped(name: string, want: string, read: string[]): string | null {
  const bare = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, ""), one = (s: string) => bare(s).replace(/O/g, "0").replace(/I/g, "1"), hit = read.filter((r) => one(r) === one(want)); if (!hit.length || hit.some((r) => bare(r) === bare(want))) return null;
  return `${name} reads ${hit[0]}, and the job says ${want}. The checker can't tell these characters apart, so look at them yourself.`;
}
export const title: Record<Verdict, string> = { pass: "Pass", stop: "Stop", look: "Can't read it" };
export const done: Record<string, string> = { aside: "Set aside", passed: "Let through by a person", again: "Looked at again", repeat: "Same box, not counted" };
