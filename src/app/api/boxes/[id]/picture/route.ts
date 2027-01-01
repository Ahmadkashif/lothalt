import { keeps } from "@/product/choices";
import { api, form } from "@/server/api";
import { Oops } from "@/server/errors";
import { saveFile } from "@/server/files";
import type { BoxRow } from "@/product/types";
/** Takes a picture only when the plant chose to keep them. */
export const POST = api(async ({ ws, req, params }) => {
  const b = ws.data.get<BoxRow>("box", params.id, "That box"); if (!keeps(ws)) throw new Oops(409, "This workspace doesn't keep pictures.", "no_pictures");
  if (b.verdict === "pass") throw new Oops(400, "Only pictures of boxes that didn't pass are kept.");
  const f = (await form(req)).get("file"); if (!(f instanceof File)) throw new Oops(400, "The picture is missing."); if (ws.data.list("box_picture", { where: { box_id: b.id } }).length) throw new Oops(409, "This box already has a picture.");
  ws.data.insert("box_picture", { box_id: b.id, file: (await saveFile(ws.id, ws.userId, f, ["image/jpeg"])).id }); return { ok: true };
});
