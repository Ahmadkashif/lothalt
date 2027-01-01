import type { Metadata } from "next";
import { Table } from "@/client/table";
import { ready } from "@/product/cards";
import { keeps } from "@/product/choices";
import { shown } from "@/product/people";
import { samplePins } from "@/product/seed";
import type { Person, Station } from "@/product/types";
import { pageWorkspace } from "@/server/page";
export const metadata: Metadata = { title: "At the table" };
export default async function Page({ searchParams }: PageProps<"/table">) {
  const ws = await pageWorkspace(), { job } = await searchParams;
  return <Table user={`${ws.id}:${ws.userId}`} chosen={typeof job === "string" ? job : null} cards={ready(ws)} stations={ws.data.list<Station>("station", { order: "name" }).map(({ id, name }) => ({ id, name }))} people={ws.data.list<Person>("person", { where: { left_at: null }, order: "name" }).map(shown)} pins={ws.sample ? samplePins : null} pictures={keeps(ws)} />;
}
