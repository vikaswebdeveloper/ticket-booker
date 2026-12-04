import { site } from "./site";

const dayKey = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: site.timeZone }).format(d); // YYYY-MM-DD in IST
const dayLabel = (d: Date) => new Intl.DateTimeFormat("en-IN", { timeZone: site.timeZone, day: "numeric", month: "short" }).format(d);

/** Tickets & revenue per day (IST) for the last `days` days, zero-filled. */
export function dailySales(bookings: { createdAt: Date; quantity: number; total: number }[], days = 30) {
  const now = Date.now();
  const buckets = new Map<string, { label: string; tickets: number; revenue: number }>();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now - i * 86400000);
    buckets.set(dayKey(d), { label: dayLabel(d), tickets: 0, revenue: 0 });
  }
  for (const b of bookings) {
    const k = buckets.get(dayKey(b.createdAt));
    if (k) { k.tickets += b.quantity; k.revenue += b.total; }
  }
  return [...buckets.values()];
}

/** Categorical slots in fixed order (CVD-validated palette, see globals.css). */
export const SERIES = ["var(--series-1)", "var(--series-2)", "var(--series-3)", "var(--series-4)", "var(--series-5)"];
export const SERIES_REST = "var(--series-rest)";

/** Keep the top N, fold the rest into "Other" - never more than 5 colors. */
export function topWithOther<T>(items: T[], value: (t: T) => number, label: (t: T) => string, n = 4) {
  const sorted = [...items].sort((a, b) => value(b) - value(a));
  const top = sorted.slice(0, n).map((t, i) => ({ label: label(t), value: value(t), color: SERIES[i] }));
  const rest = sorted.slice(n).reduce((s, t) => s + value(t), 0);
  if (rest > 0) top.push({ label: "Other", value: rest, color: SERIES_REST });
  return top;
}
