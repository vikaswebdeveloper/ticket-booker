/** "2 × General, 1 × VIP" from booking items (falls back to legacy single-type bookings). */
export function itemsSummary(b: { quantity: number; items?: { quantity: number; ticketType: { name: string } }[]; ticketType?: { name: string } | null }) {
  if (b.items?.length) return b.items.map((i) => `${i.quantity} × ${i.ticketType.name}`).join(", ");
  return `${b.quantity} × ${b.ticketType?.name ?? "Ticket"}`;
}

/** Group tickets by type → [{ ticketTypeId, count }] (used to give seats back). */
export function countByType(tickets: { ticketTypeId: string }[]) {
  const m = new Map<string, number>();
  for (const t of tickets) m.set(t.ticketTypeId, (m.get(t.ticketTypeId) ?? 0) + 1);
  return [...m].map(([ticketTypeId, count]) => ({ ticketTypeId, count }));
}
