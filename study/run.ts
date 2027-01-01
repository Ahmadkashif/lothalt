/** Looks at every box in a set and writes one verdict for each picture. It never opens answers.json. node study/run.ts <set folder> <verdicts file> [part/parts] */
import { readdirSync, writeFileSync } from "node:fs";
import { check, first, setup } from "../src/engine/check.ts";
import { jobOf, jobs, open } from "./look.ts";
import { tools } from "./tools.ts";
const [set, file, part = "0/1"] = process.argv.slice(2), [mine, parts] = part.split("/").map(Number), t = await tools(), out: unknown[] = [];
const list = jobs(set).filter((_, i) => i % parts === mine);
for (const j of list) {
  const dir = `${set}/${j}`, job = jobOf(dir), s = await setup(job, await open(`${dir}/${job.artwork}`), t), f = "problem" in s ? null : await first(s, await open(`${dir}/${job.first}`), t), start = f?.first;
  if ("problem" in s) console.log(j, "artwork:", s.problem); else console.log(j, "first box:", f!.result.verdict, JSON.stringify(f!.result.why), JSON.stringify(f!.result.numbers.reads.map((r) => r.map((x) => x.text))));
  for (const b of readdirSync(`${dir}/boxes`).filter((x) => /\.(jpe?g|png)$/i.test(x)).sort()) {
    const at = performance.now(), r = "problem" in s || !start ? { verdict: "look", why: [{ part: "view", kind: "job not started" }] } : await check(s, start, await open(`${dir}/boxes/${b}`), t);
    out.push({ job: j, file: b, ms: Math.round(performance.now() - at), ...r });
  }
  writeFileSync(file, JSON.stringify(out, null, 1));
}
