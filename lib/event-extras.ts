export type ScheduleItem = { time: string; title: string; description?: string };
export type LineupItem = { name: string; role?: string; imageUrl?: string };
export type FaqItem = { q: string; a: string };

export function parseJSON<T>(s: string | null | undefined, fallback: T): T {
  try {
    const v = JSON.parse(s || "");
    return Array.isArray(fallback) && !Array.isArray(v) ? fallback : (v as T);
  } catch {
    return fallback;
  }
}

export function eventExtras(e: { amenities: string; schedule: string; lineup: string; faqs: string; gallery: string }) {
  return {
    amenities: parseJSON<string[]>(e.amenities, []),
    schedule: parseJSON<ScheduleItem[]>(e.schedule, []),
    lineup: parseJSON<LineupItem[]>(e.lineup, []),
    faqs: parseJSON<FaqItem[]>(e.faqs, []),
    gallery: parseJSON<string[]>(e.gallery, []),
  };
}

/** Amenity keys the owner can tick in the event template. Icons are mapped in components/site/amenity-icon.tsx */
export const AMENITIES: { key: string; label: string }[] = [
  { key: "parking", label: "Parking" },
  { key: "food", label: "Food stalls" },
  { key: "bar", label: "Bar / Drinks" },
  { key: "wheelchair", label: "Wheelchair accessible" },
  { key: "wifi", label: "Free Wi-Fi" },
  { key: "restrooms", label: "Restrooms" },
  { key: "cloakroom", label: "Cloakroom" },
  { key: "firstaid", label: "First aid" },
  { key: "seating", label: "Seating" },
  { key: "ac", label: "Air conditioned" },
  { key: "kids", label: "Kid friendly" },
  { key: "pets", label: "Pet friendly" },
  { key: "charging", label: "Charging points" },
  { key: "merch", label: "Merch store" },
  { key: "photobooth", label: "Photo booth" },
  { key: "security", label: "Security" },
];
