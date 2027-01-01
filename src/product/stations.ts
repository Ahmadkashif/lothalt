import { z } from "zod";
import { db } from "../server/db.ts";
import { Oops } from "../server/errors.ts";
import type { Workspace } from "../server/workspace.ts";
import type { Station } from "./types.ts";
export const NewStation = z.object({ name: z.string().trim().min(1, "Give the table a name").max(60) });
const free = (ws: Workspace, name: string, but = "") => { if (ws.data.list<Station>("station", { where: { name } }).some((s) => s.id !== but)) throw new Oops(409, `There is already a table called ${name}.`); };
export function addStation(ws: Workspace, name: string) { free(ws, name); const s = ws.data.insert<Station>("station", { name }); ws.record("table.added", name); return { id: s.id, name }; }
export function renameStation(ws: Workspace, id: string, name: string) { const old = ws.data.get<Station>("station", id, "That table"); free(ws, name, id); const s = ws.data.update<Station>("station", id, { name }); ws.record("table.renamed", name, old.name, name); return { id: s.id, name }; }
export function removeStation(ws: Workspace, id: string) {
  const s = ws.data.get<Station>("station", id, "That table"); if (db().prepare("select 1 from run where station_id = ? and workspace_id = ?").get(id, ws.id)) throw new Oops(409, "Boxes in the log belong to this table, so it can't be removed. You can rename it.");
  ws.data.remove("station", id); ws.record("table.removed", s.name);
}
