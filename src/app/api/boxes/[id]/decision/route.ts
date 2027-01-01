import { decide, DecisionIn } from "@/product/runs";
import { api } from "@/server/api";
export const POST = api(async ({ ws, params, body }) => { const d = decide(ws, params.id, await body(DecisionIn)); return { decision: { what: d.what, person: d.person } }; });
