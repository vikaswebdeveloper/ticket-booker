import "server-only";
import { site } from "./site";

/** Start of a calendar day in the site time zone (IST), `addDays` days from today. */
function istDayStart(addDays = 0): Date {
  const ymd = new Intl.DateTimeFormat("en-CA", { timeZone: site.timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  const start = new Date(`${ymd}T00:00:00+05:30`);
  return new Date(+start + addDays * 86400000);
}

export const DATE_FILTERS = { today: "Today", weekend: "This weekend", week: "Next 7 days", month: "This month" } as const;
export type DateFilter = keyof typeof DATE_FILTERS;

/** [from, to) range for a date filter, in IST calendar days. */
export function dateRange(f: DateFilter): [Date, Date] {
  const now = new Date();
  const dow = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(new Intl.DateTimeFormat("en-US", { timeZone: site.timeZone, weekday: "short" }).format(now));
  if (f === "today") return [now, istDayStart(1)];
  if (f === "week") return [now, istDayStart(8)];
  if (f === "weekend") {
    // Saturday 00:00 to Monday 00:00; on Sat/Sun it is the current weekend
    const toSat = dow === 0 ? -1 : 6 - dow;
    const from = dow === 0 || dow === 6 ? now : istDayStart(toSat);
    return [from, istDayStart(dow === 0 ? 1 : toSat + 2)];
  }
  const ym = new Intl.DateTimeFormat("en-CA", { timeZone: site.timeZone, year: "numeric", month: "2-digit" }).format(now).split("-").map(Number);
  const next = ym[1] === 12 ? `${ym[0] + 1}-01` : `${ym[0]}-${String(ym[1] + 1).padStart(2, "0")}`;
  return [now, new Date(`${next}-01T00:00:00+05:30`)];
}

export const PRICE_FILTERS = { free: "Free", paid: "Paid", lt500: "Under ₹500", mid: "₹500 - ₹2,000", gt2000: "Above ₹2,000" } as const;
export type PriceFilter = keyof typeof PRICE_FILTERS;

/** Does an event's lowest ticket price match the price filter? */
export function priceMatches(f: PriceFilter, min: number | null): boolean {
  if (min === null) return false;
  if (f === "free") return min === 0;
  if (f === "paid") return min > 0;
  if (f === "lt500") return min > 0 && min < 500;
  if (f === "mid") return min >= 500 && min <= 2000;
  return min > 2000;
}
