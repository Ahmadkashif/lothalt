/** Runs the checker over the practice boxes and stores its answers for the home page, with small pictures. node study/practice-answers.ts */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import sharp from "sharp";
import { check, first, setup, type Job } from "../src/engine/check.ts";
import { open } from "./look.ts";
import { tools } from "./tools.ts";
const dir = "public/practice", p = JSON.parse(readFileSync(`${dir}/practice.json`, "utf8")) as { jobs: (Job & { artwork: string })[]; first: string; boxes: { file: string; what: string }[] }, t = await tools(), s = await setup(p.jobs[0], await open(`${dir}/${p.jobs[0].artwork}`), t); if ("problem" in s) throw new Error(s.problem);
const f = await first(s, await open(`${dir}/${p.first}`), t); if (!f.first) throw new Error(JSON.stringify(f.result)); mkdirSync("public/demo", { recursive: true }); const out = [];
for (const b of p.boxes) { const r = await check(s, f.first, await open(`${dir}/${b.file}`), t), name = b.file.replace(".jpg", ""); console.log(name, b.what, "|", r.verdict, JSON.stringify(r.why), JSON.stringify(r.numbers.lines), r.numbers.spot, r.numbers.hue); out.push({ file: name, what: b.what, verdict: r.verdict, why: r.why }); await sharp(`${dir}/${b.file}`).resize(880, 660).webp({ quality: 70 }).toFile(`public/demo/${name}.webp`); await sharp(`${dir}/${b.file}`).resize(240, 180).webp({ quality: 66 }).toFile(`public/demo/${name}-s.webp`); }
writeFileSync("src/product/practice-answers.json", JSON.stringify(out, null, 1)); await sharp(`${dir}/trail.png`).resize(1000).webp({ quality: 82 }).toFile("public/demo/artwork.webp");
