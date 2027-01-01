import { NewStation, removeStation, renameStation } from "@/product/stations";
import { api } from "@/server/api";
export const PATCH = api(async ({ ws, params, body }) => ({ station: renameStation(ws, params.id, (await body(NewStation)).name) }));
export const DELETE = api(({ ws, params }) => removeStation(ws, params.id));
