const fmt = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

export function eventEnd(start: Date, end: Date | null) {
  return end ?? new Date(start.getTime() + 3 * 3600 * 1000);
}

export function googleCalendarUrl(e: { title: string; startDate: Date; endDate: Date | null; venue: string; address: string | null; city: string; tagline: string | null }, url: string) {
  const p = new URLSearchParams({
    action: "TEMPLATE",
    text: e.title,
    dates: `${fmt(e.startDate)}/${fmt(eventEnd(e.startDate, e.endDate))}`,
    details: `${e.tagline ?? ""}\n\nEvent page & tickets: ${url}`.trim(),
    location: [e.venue, e.address, e.city].filter(Boolean).join(", "),
  });
  return `https://calendar.google.com/calendar/render?${p}`;
}

export function buildICS(e: { id: string; title: string; startDate: Date; endDate: Date | null; venue: string; address: string | null; city: string; tagline: string | null }, url: string) {
  const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/[,;]/g, (m) => `\\${m}`);
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Tixora//Events//EN", "CALSCALE:GREGORIAN", "BEGIN:VEVENT",
    `UID:${e.id}@tixora`, `DTSTAMP:${fmt(new Date())}`, `DTSTART:${fmt(e.startDate)}`, `DTEND:${fmt(eventEnd(e.startDate, e.endDate))}`,
    `SUMMARY:${esc(e.title)}`, `DESCRIPTION:${esc(`${e.tagline ?? ""}\n${url}`)}`,
    `LOCATION:${esc([e.venue, e.address, e.city].filter(Boolean).join(", "))}`, `URL:${url}`,
    "END:VEVENT", "END:VCALENDAR",
  ].join("\r\n");
}
