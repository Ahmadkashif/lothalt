import { Answer, answerVersion, standing } from "@/product/jobs";
import { api } from "@/server/api";
export const POST = api(async ({ ws, params, body }) => ({ standing: standing(answerVersion(ws, params.id, await body(Answer))) }));
