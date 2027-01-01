import { z } from "zod";
import { setKeeps } from "@/product/choices";
import { api } from "@/server/api";
export const POST = api(async ({ ws, body }) => { setKeeps(ws, (await body(z.object({ keepPictures: z.boolean() }))).keepPictures); }, { owner: true });
