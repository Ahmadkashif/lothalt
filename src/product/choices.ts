import type { Workspace } from "../server/workspace.ts";
type Choice = { id: string; keep_pictures: number };
const mine = (ws: Workspace) => ws.data.list<Choice>("choice", { order: "id", limit: 1 })[0];
export const keeps = (ws: Workspace) => !!mine(ws)?.keep_pictures;
export function setKeeps(ws: Workspace, on: boolean) { const c = mine(ws); if (c) ws.data.update("choice", c.id, { keep_pictures: on }); else ws.data.insert("choice", { keep_pictures: on }); ws.record("pictures.choice", on ? "Pictures of stopped boxes are kept" : "Pictures stay on the tablet"); }
