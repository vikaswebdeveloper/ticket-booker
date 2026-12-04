import { db } from "@/lib/db";
import { PageHeader } from "@/components/admin/ui";
import { EventForm } from "../event-form";

export default async function NewEventPage({ searchParams }: { searchParams: Promise<{ client?: string }> }) {
  const { client } = await searchParams;
  const clients = await db.client.findMany({ orderBy: { createdAt: "desc" }, select: { id: true, name: true, company: true } });
  return (
    <>
      <PageHeader title="New event" subtitle="Fill in the details the client gave you - the event page is generated automatically." />
      <EventForm clients={clients} initial={{ clientId: client }} />
    </>
  );
}
