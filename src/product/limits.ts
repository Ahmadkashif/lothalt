import { scoped } from "../server/scoped.ts";

/** How to count each limit of our own in product.config.ts. "members" and "storageMb" are counted by the kit. */
export const counters: Record<string, (workspaceId: string) => number> = {
  tables: (id) => scoped(id).count("station"),
};
