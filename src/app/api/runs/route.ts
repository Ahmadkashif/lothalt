import { Start, startRun } from "@/product/runs";
import { api } from "@/server/api";
export const POST = api(async ({ ws, body }) => { const r = startRun(ws, await body(Start)); return { run: { id: r.id, packer: r.packer, table: r.station_name } }; });
