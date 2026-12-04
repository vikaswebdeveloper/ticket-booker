import "server-only";
import type { Prisma } from "@prisma/client";
import { db } from "./db";
import { sourceLabel } from "./sources";

export type SourceRow = { source: string | null; label: string; orders: number; tickets: number; revenue: number };

/** Confirmed paid/free bookings (not comp passes) grouped by where the customer came from, biggest first. */
export async function salesBySource(where: Prisma.BookingWhereInput = {}): Promise<SourceRow[]> {
  const rows = await db.booking.groupBy({
    by: ["source"],
    where: { ...where, status: "CONFIRMED", comp: false },
    _count: { _all: true },
    _sum: { quantity: true, total: true },
  });
  return rows
    .map((r) => ({ source: r.source, label: sourceLabel(r.source), orders: r._count._all, tickets: r._sum.quantity ?? 0, revenue: r._sum.total ?? 0 }))
    .sort((a, b) => b.revenue - a.revenue || b.orders - a.orders);
}
