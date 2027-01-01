import { addBox, BoxIn } from "@/product/runs";
import { api } from "@/server/api";
export const POST = api(async ({ ws, params, body }) => { const b = addBox(ws, params.id, await body(BoxIn)); return { box: { id: b.id, n: b.n, verdict: b.verdict } }; });
