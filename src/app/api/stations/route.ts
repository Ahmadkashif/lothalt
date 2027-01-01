import { api } from "@/server/api";
import { assertRoom } from "@/server/plans";
import { addStation, NewStation } from "@/product/stations";
import type { Station } from "@/product/types";
export const GET = api(({ ws }) => ({ stations: ws.data.list<Station>("station", { order: "name" }).map(({ id, name }) => ({ id, name })) }));
export const POST = api(async ({ ws, body }) => { const b = await body(NewStation); assertRoom(ws.id, "tables"); return { station: addStation(ws, b.name) }; });
