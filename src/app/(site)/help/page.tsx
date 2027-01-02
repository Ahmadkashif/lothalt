import type { Metadata } from "next";
import Link from "next/link";
export const metadata: Metadata = { title: "Help", description: "What to do when a box can't be read, when good boxes are stopped, and when the connection drops." };
const list: [string, string][] = [
  ["Good boxes keep coming out as “can't read it”", "Nearly always it is light. Move the lamp to the side, turn the box a little, and check that nothing shines back from the label. Then check the distance: the label should fill at least half the width of the picture. Wipe the camera lens."],
  ["Good boxes are stopped because the label differs", "Compare the label in your hand with the artwork in the job. If the client sent a new label, the job needs a new version with the new artwork, and a new approval."],
  ["The first box is refused", "The checker read something other than what the job says. Look at the box first. If the box is right, take another one: rough print can make an A or a B look like an 8, and the next box is often read. If the job is wrong, change the job and have it approved again. Two signatures can't get around this."],
  ["The screen says “Take the box away”", "The last box already has its answer. The checker waits until it has seen the bare table before it counts another box."],
  ["The tablet was moved", "The checker compares the view with the bare table. End the run and start again, or press “The tablet was moved” when it is offered, and clear the table."],
  ["The Wi-Fi drops", "Go on packing. The lines wait on the tablet and are sent when the connection is back. Leave the page open until it says “All saved”. Letting a stopped box through needs a connection, because the PIN is checked on the server."],
  ["A packer forgot their PIN", "An owner sets a new one under People and tables. Nobody can look up the old one."],
  ["The same box was counted twice", "Press “This box was counted before” while the pass is on the screen. The line stays in the log, marked, and leaves the count."],
  ["The letter O and the figure 0", "The reader can't tell O from 0, or I from 1. When a code has such a character, the job page and the first box page say so, and the two people who sign have to look at it. On every box after that, each of them has to have the same shape as on the first box. If it doesn't, the box is held."],
  ["The net weight and other figures", "Lines with figures on the label are read on every box, and have to say what the artwork says. The first box page lists the lines that are read. Very small, decorated or upright print may not be on that list. It is compared by its shape only, so look at it yourself on the first box."],
  ["The date", "Lothalt never works out a date, and never uses the tablet's own date. It compares the print with what the job says. The rule you wrote in the job is there for the second person."],
  ["Which browsers work", "Current Chrome, Edge and Safari on a tablet with a back camera. The page has to be opened over https, or the browser blocks the camera."],
];
export default function Page() { return <main className="help"><h1>Help</h1><p className="intro">Is your question not here? <Link href="/contact">Write to us</Link>.</p>{list.map(([q, a]) => <section key={q}><h2>{q}</h2><p>{a}</p></section>)}</main>; }
