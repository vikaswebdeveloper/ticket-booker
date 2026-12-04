import { db } from "@/lib/db";
import { PageHeader } from "@/components/admin/ui";
import { Scanner } from "@/components/scanner";
import { InstallApp } from "@/components/install-app";

export default async function ScanPage({ searchParams }: { searchParams: Promise<{ event?: string }> }) {
  const { event } = await searchParams;
  const events = await db.event.findMany({
    where: { startDate: { gte: new Date(Date.now() - 3 * 24 * 3600 * 1000) }, status: { not: "CANCELLED" } },
    orderBy: { startDate: "asc" },
    select: { id: true, title: true },
  });
  return (
    <>
      <PageHeader title="Check-in scanner" subtitle="Scan guest QR codes at the entrance. Each ticket can be used once." actions={<InstallApp />} />
      <Scanner events={events} defaultEvent={event} />
    </>
  );
}
