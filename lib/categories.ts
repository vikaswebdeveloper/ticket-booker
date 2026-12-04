/** Event types shown in the customer navbar (fixed order). Every event uses one of these or "Other". */
export const TOP_CATEGORIES = ["Music", "Comedy", "Workshops", "Sports", "Conferences"] as const;
export const EVENT_CATEGORIES = [...TOP_CATEGORIES, "Other"] as const;

/** Anything outside the list (old data, tampered form) becomes "Other". */
export const normalizeCategory = (c: string | null | undefined): string =>
  (EVENT_CATEGORIES as readonly string[]).includes(c ?? "") ? (c as string) : "Other";
