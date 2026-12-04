import { PrismaClient } from "@prisma/client";
import { normalizeCategory } from "../lib/categories";
const db = new PrismaClient();

const days = (n: number, hour = 18) => {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + n);
  d.setUTCHours(hour - 6, 30, 0, 0); // hour:00 IST (UTC+5:30)
  return d;
};

const extras: Record<string, Record<string, unknown>> = {
  "neon-nights-2026": {
    gatesOpen: "4:30 PM", ageLimit: "18+ (valid photo ID required)", language: "English, Hindi", dressCode: "Neon / glow wear encouraged",
    contactEmail: "hello@indiebeats.example", contactPhone: "+91 90000 11111",
    amenities: ["parking", "food", "bar", "restrooms", "firstaid", "cloakroom", "charging", "merch", "photobooth", "security"],
    schedule: [
      { time: "4:30 PM", title: "Gates open", description: "Collect wristbands & explore food trucks" },
      { time: "5:00 PM", title: "The Local Train-ish (opening act)", description: "Indie rock warm-up set" },
      { time: "7:00 PM", title: "Laser & visuals showcase" },
      { time: "8:00 PM", title: "Headliner: Midnight Echoes", description: "90-minute live electronic set" },
      { time: "10:30 PM", title: "Closing DJ set" },
    ],
    lineup: [
      { name: "Midnight Echoes", role: "Headliner", imageUrl: "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=600&q=80" },
      { name: "Riya Sen", role: "Live vocals", imageUrl: "https://images.unsplash.com/photo-1516280440614-37939bbacd81?w=600&q=80" },
      { name: "DJ Kabir", role: "Closing set" },
    ],
    gallery: [
      "https://images.unsplash.com/photo-1459749411175-04bf5292ceea?w=1200&q=80",
      "https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?w=800&q=80",
      "https://images.unsplash.com/photo-1506157786151-b8491531f063?w=800&q=80",
      "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=800&q=80",
      "https://images.unsplash.com/photo-1429962714451-bb934ecdc4ec?w=800&q=80",
    ],
    faqs: [
      { q: "Is there parking at the venue?", a: "Yes - paid parking is available at Gate 3. We recommend cabs or the metro." },
      { q: "Can I re-enter after leaving?", a: "No, re-entry is not permitted once you exit the venue." },
      { q: "Do I need to print my ticket?", a: "No. Just show the QR code on your phone at the gate." },
    ],
    refundPolicy: "Tickets are non-refundable. If the event is cancelled, you will receive a full refund within 7 working days.",
    terms: "Valid photo ID required for 18+ entry\nNo outside food, drinks or professional cameras\nRe-entry not permitted\nOrganizers reserve the right of admission",
  },
  "devmeet-ai-summit": {
    gatesOpen: "9:00 AM", language: "English", dressCode: "Smart casual",
    contactEmail: "team@devmeet.example", contactPhone: "+91 90000 22222",
    amenities: ["wifi", "food", "seating", "ac", "wheelchair", "charging", "parking", "restrooms"],
    schedule: [
      { time: "9:00 AM", title: "Registration & breakfast" },
      { time: "10:00 AM", title: "Keynote: Shipping AI products in India" },
      { time: "11:30 AM", title: "Parallel workshops", description: "RAG pipelines · Agents · Evals" },
      { time: "1:00 PM", title: "Lunch & networking" },
      { time: "2:30 PM", title: "Panel: Founders building with LLMs" },
      { time: "5:00 PM", title: "Demos & closing" },
    ],
    lineup: [
      { name: "Meera Iyer", role: "Keynote · ML Lead" },
      { name: "Arjun Nair", role: "Workshop · Agents" },
      { name: "Sana Qureshi", role: "Panel host" },
    ],
    faqs: [
      { q: "Will sessions be recorded?", a: "Keynote and panel recordings will be shared with attendees after the event." },
      { q: "Is lunch included?", a: "Yes - breakfast, lunch and evening snacks are included with every ticket." },
    ],
    refundPolicy: "Full refund up to 7 days before the event. No refunds after that, but tickets can be transferred.",
    terms: "Student tickets require a valid college ID at entry",
  },
};

const img = (id: string) => `https://images.unsplash.com/photo-${id}?w=1600&q=80`;
type Demo = { slug: string; title: string; tagline: string; category: string; city: string; venue: string; day: number; hour: number; hours: number; banner: string; description: string; tickets: [string, number, number][] };

/** Extra published demo events across every navbar type (only created if their slug doesn't exist yet). */
const DEMO_EVENTS: Demo[] = [
  { slug: "bassline-arena-edm-night", title: "Bassline Arena: EDM Night", tagline: "Four DJs, one massive light show", category: "Music", city: "Mumbai", venue: "Dome Arena, Worli", day: 6, hour: 19, hours: 5, banner: img("1492684223066-81342ee5ff30"), description: "A high-energy night of house, techno and bass with a full laser and confetti production.", tickets: [["General Admission", 1499, 600], ["Fan Pit", 2999, 150]] },
  { slug: "unplugged-under-the-stars", title: "Unplugged Under the Stars", tagline: "Acoustic sets in an open-air amphitheatre", category: "Music", city: "Pune", venue: "Riverside Amphitheatre", day: 12, hour: 18, hours: 3, banner: img("1493225457124-a3eb161ffa5f"), description: "Three singer-songwriters, fairy lights and a relaxed evening of stripped-back songs.", tickets: [["Seat", 899, 250]] },
  { slug: "rock-revival-live", title: "Rock Revival Live", tagline: "Classic rock anthems played loud", category: "Music", city: "Delhi", venue: "Capital Arena", day: 25, hour: 19, hours: 4, banner: img("1459749411175-04bf5292ceea"), description: "Tribute bands bring back the biggest rock hits of the 70s, 80s and 90s.", tickets: [["General Admission", 1299, 800], ["VIP", 3999, 100]] },
  { slug: "laugh-out-loud-standup-saturday", title: "Laugh Out Loud: Stand-up Saturday", tagline: "Five comics, zero filters", category: "Comedy", city: "Bengaluru", venue: "The Comedy Loft, Indiranagar", day: 3, hour: 20, hours: 2, banner: img("1527224857830-43a7acc85260"), description: "An evening of fresh stand-up from five of the city's sharpest comics. 16+.", tickets: [["Standard", 499, 120]] },
  { slug: "open-mic-night-bandra", title: "Open Mic Night", tagline: "New voices, new jokes, free entry", category: "Comedy", city: "Mumbai", venue: "Mic Drop Cafe, Bandra", day: 8, hour: 20, hours: 2, banner: img("1516280440614-37939bbacd81"), description: "Watch first-timers and regulars try out new material. Free entry, seats are limited.", tickets: [["Free entry", 0, 80]] },
  { slug: "crowd-work-special", title: "Crowd Work Special", tagline: "No script - the audience is the show", category: "Comedy", city: "Hyderabad", venue: "Hall 3, Jubilee Hills", day: 18, hour: 19, hours: 2, banner: img("1585699324551-f6c309eedeca"), description: "A fully improvised crowd-work set. Sit in the front row at your own risk.", tickets: [["Standard", 699, 200], ["Front Row", 999, 30]] },
  { slug: "acrylic-painting-for-beginners", title: "Acrylic Painting for Beginners", tagline: "Paint your first canvas in 3 hours", category: "Workshops", city: "Pune", venue: "Canvas Studio, Koregaon Park", day: 4, hour: 11, hours: 3, banner: img("1513364776144-60967b0f800f"), description: "All materials included. Take your finished canvas home.", tickets: [["Seat", 1200, 20]] },
  { slug: "italian-cooking-masterclass", title: "Italian Cooking Masterclass", tagline: "Fresh pasta and sauces from scratch", category: "Workshops", city: "Bengaluru", venue: "The Kitchen Lab, HSR Layout", day: 10, hour: 16, hours: 3, banner: img("1556910103-1c02745aae4d"), description: "Cook three dishes with a chef and enjoy them together at the end.", tickets: [["Seat", 2200, 16]] },
  { slug: "ceramics-and-clay-basics", title: "Ceramics & Clay Basics", tagline: "Hand-build your own vase", category: "Workshops", city: "Mumbai", venue: "Clay House, Lower Parel", day: 16, hour: 11, hours: 3, banner: img("1565193566173-7a0ee3dbe261"), description: "Learn pinch, coil and slab techniques. Pieces are fired and ready for pickup in two weeks.", tickets: [["Seat", 1800, 14]] },
  { slug: "city-night-run-10k", title: "City Night Run", tagline: "5K and 10K under the city lights", category: "Sports", city: "Mumbai", venue: "Marine Drive", day: 15, hour: 21, hours: 3, banner: img("1452626038306-9aae5e071dd3"), description: "Timed chip, medal and refreshments for every finisher.", tickets: [["5K", 799, 1500], ["10K", 1099, 1500]] },
  { slug: "big-final-fan-screening", title: "Big Final: Fan Screening", tagline: "Watch the final on a giant screen", category: "Sports", city: "Bengaluru", venue: "Stadium Lawns", day: 9, hour: 14, hours: 8, banner: img("1540747913346-19e32dc3e97e"), description: "Giant LED screen, food stalls and thousands of fans cheering together.", tickets: [["Entry", 299, 2000]] },
  { slug: "hill-climb-cycling-challenge", title: "Hill Climb Cycling Challenge", tagline: "A 40 km ride with a brutal finish", category: "Sports", city: "Pune", venue: "Sinhagad Base Camp", day: 21, hour: 6, hours: 5, banner: img("1517649763962-0c623066013b"), description: "Support vehicles, hydration points and a finisher's jersey.", tickets: [["Rider", 1500, 300]] },
  { slug: "founders-meetup-2027", title: "Founders Meetup", tagline: "Talks and networking for early-stage founders", category: "Conferences", city: "Delhi", venue: "Convention Hall, Aerocity", day: 28, hour: 10, hours: 8, banner: img("1531058020387-3be344556be6"), description: "Investor panels, founder stories and plenty of time to meet people.", tickets: [["Student", 0, 100], ["Pass", 999, 400]] },
  { slug: "design-and-product-conf", title: "Design & Product Conf", tagline: "A day of talks on building great products", category: "Conferences", city: "Mumbai", venue: "Expo Centre, BKC", day: 35, hour: 10, hours: 8, banner: img("1505373877841-8d25f7d46678"), description: "Twelve talks from design and product leaders, plus hands-on workshops.", tickets: [["Pass", 2499, 500]] },
  { slug: "rooftop-confetti-party", title: "Rooftop Confetti Party", tagline: "Music, lights and a confetti countdown", category: "Other", city: "Mumbai", venue: "Skyline Rooftop, Lower Parel", day: 13, hour: 21, hours: 4, banner: img("1524368535928-5b5e00ddc76b"), description: "A dressy rooftop night with a live DJ and a midnight confetti drop. 21+.", tickets: [["Entry", 1999, 250]] },
];

async function addDemoEvents() {
  let clients = await db.client.findMany({ orderBy: { createdAt: "asc" }, take: 2 });
  if (!clients.length) clients = [await db.client.create({ data: { name: "Ananya Rao", company: "IndieBeats Collective", email: "ananya@indiebeats.example", phone: "+91 90000 11111" } })];
  let added = 0;
  for (const [i, e] of DEMO_EVENTS.entries()) {
    if (await db.event.findUnique({ where: { slug: e.slug } })) continue;
    await db.event.create({
      data: {
        slug: e.slug, title: e.title, tagline: e.tagline, category: e.category, status: "PUBLISHED", clientId: clients[i % clients.length].id,
        venue: e.venue, city: e.city, startDate: days(e.day, e.hour), endDate: days(e.day, e.hour + e.hours), bannerUrl: e.banner, description: e.description,
        ticketTypes: { create: e.tickets.map(([name, price, quantity], sortOrder) => ({ name, price, quantity, sortOrder })) },
      },
    });
    added++;
  }
  if (added) console.log(`Added ${added} demo events.`);
}

/** Old category names -> the fixed list (Conference -> Conferences, Workshop -> Workshops, anything else unknown -> Other). */
async function normalizeCategories() {
  const map: Record<string, string> = { Conference: "Conferences", Workshop: "Workshops" };
  for (const ev of await db.event.findMany({ select: { id: true, category: true } })) {
    const next = map[ev.category] ?? normalizeCategory(ev.category);
    if (next !== ev.category) await db.event.update({ where: { id: ev.id }, data: { category: next } });
  }
}

async function enrich() {
  for (const [slug, data] of Object.entries(extras)) {
    const ev = await db.event.findUnique({ where: { slug } });
    if (!ev || ev.schedule !== "[]") continue; // only fill demo events that have no extras yet
    const json = (k: string) => (data[k] !== undefined ? JSON.stringify(data[k]) : undefined);
    await db.event.update({
      where: { slug },
      data: {
        ...Object.fromEntries(Object.entries(data).filter(([, v]) => typeof v === "string")),
        amenities: json("amenities"), schedule: json("schedule"), lineup: json("lineup"), faqs: json("faqs"), gallery: json("gallery"),
      },
    });
    console.log(`Added extra details to demo event "${slug}".`);
  }
}

/** Demo clients/events are for development only. In production nothing fake is created unless SEED_DEMO=1. */
const ALLOW_DEMO = process.env.NODE_ENV !== "production" || process.env.SEED_DEMO === "1";

async function main() {
  if (!ALLOW_DEMO) {
    await normalizeCategories();
    console.log("Production: database ready. No demo clients or events were created (set SEED_DEMO=1 to add them).");
    return;
  }
  if ((await db.event.count()) > 0) {
    console.log("Database already has events - keeping them, only adding missing demo events.");
    await normalizeCategories();
    await enrich();
    await addDemoEvents();
    return;
  }
  const c1 = await db.client.create({ data: { name: "Ananya Rao", company: "IndieBeats Collective", email: "ananya@indiebeats.example", phone: "+91 90000 11111" } });
  const c2 = await db.client.create({ data: { name: "Karan Mehta", company: "DevMeet India", email: "karan@devmeet.example", phone: "+91 90000 22222" } });

  await db.event.create({
    data: {
      slug: "neon-nights-2026", title: "Neon Nights Music Festival", tagline: "A night of indie, electronic & live visuals under the stars",
      category: "Music", status: "PUBLISHED", clientId: c1.id, venue: "Palace Grounds", address: "Jayamahal Main Rd, Vasanth Nagar", city: "Bengaluru",
      startDate: days(30, 17), endDate: days(30, 23),
      bannerUrl: "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=1600&q=80",
      description: "Neon Nights is back! Six hours of the best indie and electronic acts, immersive light installations and food trucks.\n\n• Gates open 4:30 PM\n• 18+ event - carry a valid ID\n• No outside food or drinks\n• Re-entry not permitted",
      ticketTypes: { create: [
        { name: "Early Bird", description: "Limited early pricing", price: 799, quantity: 100, sortOrder: 0 },
        { name: "General Admission", price: 1199, quantity: 800, sortOrder: 1 },
        { name: "VIP", description: "Front-stage access, lounge & 2 complimentary drinks", price: 3499, quantity: 80, sortOrder: 2 },
      ] },
    },
  });
  await db.event.create({
    data: {
      slug: "devmeet-ai-summit", title: "DevMeet AI Summit", tagline: "Talks, workshops & networking for builders shipping with AI",
      category: "Conferences", status: "PUBLISHED", clientId: c2.id, venue: "NIMHANS Convention Centre", address: "Hosur Road", city: "Bengaluru",
      startDate: days(45, 10), endDate: days(45, 18),
      bannerUrl: "https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=1600&q=80",
      description: "A full day of talks from engineers building real AI products in India.\n\nIncludes lunch, swag kit and access to all workshop tracks.",
      ticketTypes: { create: [
        { name: "Student", description: "Valid college ID required at entry", price: 0, quantity: 150, sortOrder: 0 },
        { name: "Professional", price: 1499, quantity: 400, sortOrder: 1 },
      ] },
    },
  });
  await db.event.create({
    data: {
      slug: "pottery-weekend-workshop", title: "Weekend Pottery Workshop", tagline: "Get your hands dirty - beginner wheel throwing",
      category: "Workshops", status: "DRAFT", clientId: c1.id, venue: "Clay Studio", city: "Mumbai", startDate: days(20, 11), endDate: days(20, 14),
      description: "A relaxed 3-hour beginner workshop. All materials included; take home two pieces after firing.",
      ticketTypes: { create: [{ name: "Single seat", price: 1800, quantity: 12 }] },
    },
  });
  console.log("Seeded 2 clients and 3 events.");
  await enrich();
  await addDemoEvents();
}

main().finally(() => db.$disconnect());
