/** Indian cities: state (Delhi, Gurugram and Noida are grouped as "Delhi NCR", as people search for them) + approximate centre (lat, lng). */
const CITY_INFO: Record<string, { state: string; at: [number, number] }> = {
  Mumbai: { state: "Maharashtra", at: [19.076, 72.8777] }, "Navi Mumbai": { state: "Maharashtra", at: [19.033, 73.0297] },
  Thane: { state: "Maharashtra", at: [19.2183, 72.9781] }, Pune: { state: "Maharashtra", at: [18.5204, 73.8567] }, Nagpur: { state: "Maharashtra", at: [21.1458, 79.0882] },
  Delhi: { state: "Delhi NCR", at: [28.6139, 77.209] }, "New Delhi": { state: "Delhi NCR", at: [28.6139, 77.209] },
  Gurugram: { state: "Delhi NCR", at: [28.4595, 77.0266] }, Gurgaon: { state: "Delhi NCR", at: [28.4595, 77.0266] }, Noida: { state: "Delhi NCR", at: [28.5355, 77.391] },
  Lucknow: { state: "Uttar Pradesh", at: [26.8467, 80.9462] },
  Bengaluru: { state: "Karnataka", at: [12.9716, 77.5946] }, Bangalore: { state: "Karnataka", at: [12.9716, 77.5946] }, Mysuru: { state: "Karnataka", at: [12.2958, 76.6394] },
  Hyderabad: { state: "Telangana", at: [17.385, 78.4867] }, Visakhapatnam: { state: "Andhra Pradesh", at: [17.6868, 83.2185] },
  Chennai: { state: "Tamil Nadu", at: [13.0827, 80.2707] }, Coimbatore: { state: "Tamil Nadu", at: [11.0168, 76.9558] },
  Kolkata: { state: "West Bengal", at: [22.5726, 88.3639] }, Kochi: { state: "Kerala", at: [9.9312, 76.2673] },
  Ahmedabad: { state: "Gujarat", at: [23.0225, 72.5714] }, Surat: { state: "Gujarat", at: [21.1702, 72.8311] },
  Jaipur: { state: "Rajasthan", at: [26.9124, 75.7873] }, Udaipur: { state: "Rajasthan", at: [24.5854, 73.7125] },
  Goa: { state: "Goa", at: [15.2993, 74.124] }, Chandigarh: { state: "Chandigarh", at: [30.7333, 76.7794] },
  Indore: { state: "Madhya Pradesh", at: [22.7196, 75.8577] }, Bhopal: { state: "Madhya Pradesh", at: [23.2599, 77.4126] },
};

/** State of a city ("Other" for cities not in the list). */
export const stateOf = (city: string) => CITY_INFO[city]?.state ?? "Other";

const km = ([a, b]: [number, number], [c, d]: [number, number]) => {
  const r = (x: number) => (x * Math.PI) / 180;
  const h = Math.sin(r(c - a) / 2) ** 2 + Math.cos(r(a)) * Math.cos(r(c)) * Math.sin(r(d - b) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
};

/** Nearest of `cities` (cities that have events) to the given position, or null if none is within `maxKm`. */
export function nearestCity(lat: number, lng: number, cities: string[], maxKm = 250): string | null {
  let best: string | null = null, bestKm = Infinity;
  for (const c of cities) {
    const at = CITY_INFO[c]?.at;
    if (!at) continue;
    const d = km([lat, lng], at);
    if (d < bestKm) { best = c; bestKm = d; }
  }
  return bestKm <= maxKm ? best : null;
}

/** URL slug of a city for /events/<slug> pages ("Navi Mumbai" -> "navi-mumbai"). */
export const citySlug = (city: string) => city.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

/** Every city we know coordinates for (used to accept /events/<city> pages that have no events yet). */
export const KNOWN_CITIES = () => Object.keys(CITY_INFO);

/** Cookie that remembers the visitor's city on this device (set from the browser, read by the server). */
export const CITY_COOKIE = "tx_city";
export function rememberCity(city: string | null) {
  document.cookie = city
    ? `${CITY_COOKIE}=${encodeURIComponent(city)}; Path=/; Max-Age=31536000; SameSite=Lax${location.protocol === "https:" ? "; Secure" : ""}`
    : `${CITY_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`;
}

/** Server side: the remembered city from the cookie value (never throws on a malformed value). */
export function cityFromCookie(raw: string | undefined): string {
  if (!raw) return "";
  try { return decodeURIComponent(raw).slice(0, 60); } catch { return ""; }
}

/** Browser side: the remembered city, or "" (safe on malformed cookies). */
export function readCity(): string {
  const m = document.cookie.match(new RegExp(`(?:^|; )${CITY_COOKIE}=([^;]*)`));
  return cityFromCookie(m?.[1]);
}

/** Window events between the navbar city button, the home city line and the picker. */
export const OPEN_CITY_PICKER = "tx:open-city-picker";
export const CITY_CHANGED = "tx:city-changed";
export const openCityPicker = () => window.dispatchEvent(new Event(OPEN_CITY_PICKER));
