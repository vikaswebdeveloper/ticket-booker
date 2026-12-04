# Tixora - Event Ticketing with QR Check-in

Done-for-you event ticketing SaaS. Clients send event details → the owner fills the event template in the admin → a public event page goes live → customers book and get QR tickets → the owner scans them at the door.

## Quick start
```bash
npm install
npm run setup      # creates SQLite DB + demo data (development only; none in production unless SEED_DEMO=1)
npm run dev        # http://localhost:3000
```
Owner login: `/business/login` - credentials come from `.env` (`ADMIN_EMAIL`, `ADMIN_PASSWORD`). **Change them and `AUTH_SECRET` before going live.**

## Windows (PowerShell)
```powershell
npm install
Copy-Item .env.example .env          # then put a random AUTH_SECRET in .env:
node -e "console.log(require('crypto').randomBytes(48).toString('base64'))"
npm run setup
npm run dev                           # http://localhost:3000
npm run dev -- --experimental-https   # https - needed for the phone camera scanner on your Wi-Fi
```
- Phone on the same Wi-Fi: find the laptop's IP with `ipconfig` (IPv4 Address) and open `https://<that-ip>:3000`; allow Node.js through Windows Firewall on private networks when asked.
- Fresh start of the build cache: `Remove-Item -Recurse -Force .next`.
- Paths with `[` `]` (e.g. `app/(site)/e/[slug]`) need `-LiteralPath` in PowerShell commands.

## Pages
| Public (clients & customers) | Owner (admin) |
|---|---|
| `/` Home, `/features`, `/pricing`, `/about`, `/contact`, `/events` | `/business/admin` Dashboard |
| `/e/[slug]` Event page + booking | `/business/admin/events` list, `/business/admin/events/new` event template |
| `/t/[bookingId]` QR tickets (printable) | `/business/admin/events/[id]` edit / publish / delete, `/attendees` + CSV export |
| | `/business/admin/clients`, `/business/admin/scan` QR scanner, `/business/admin/messages` enquiries |

## Notes
- Brand name and contact details: `lib/site.ts`.
- Event times are entered and displayed in IST.
- The camera scanner needs HTTPS (or `localhost`) to access the phone camera.
- Payments are not integrated yet - bookings are confirmed immediately.
- For production, switch Prisma to PostgreSQL in `prisma/schema.prisma`.

## Payments - Razorpay Route (ticket money split automatically)
1. Create a Razorpay account, complete KYC, and ask Razorpay support to **enable Route**.
2. Put your keys in `.env`: `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` (start with `rzp_test_…`).
3. Razorpay Dashboard → Webhooks → add `https://YOUR-DOMAIN/api/razorpay/webhook`, events
   `payment.captured`, `order.paid`, `refund.processed`, and copy the secret to `RAZORPAY_WEBHOOK_SECRET`.
4. For each client: Razorpay Dashboard → Route → **Linked Accounts → Create** (client completes KYC there),
   then paste the `acc_…` ID into **Admin → Clients → Payout settings** and set your commission %.
- Without keys: development simulates payments; production refuses paid bookings.
- Refunds: **Admin → Orders & payments → Refund** (also reverses the client's transfer).

## Security checklist before going live
- `AUTH_SECRET`: random, 32+ chars (`node -e "console.log(require('crypto').randomBytes(48).toString('base64'))"`).
- Owner password: `npm run hash-password -- "long-password"` → put `ADMIN_PASSWORD_HASH` in `.env`, remove `ADMIN_PASSWORD`.
- Serve over **HTTPS** only (cookies are `__Host-`, `Secure`, `SameSite=Strict` in production; HSTS is sent).
- Use PostgreSQL and daily backups in production; keep `.env` out of git.
- Rate limits are in-memory (one server). For multiple servers, move them to Redis/Upstash.
- Fill in real business details in `lib/site.ts` (legal pages use them).

## Images
- Upload banner, gallery and line-up photos in the event template (drag & drop). Files are re-encoded to WebP
  (max 2400px, metadata stripped) and stored in `./uploads` (set `UPLOAD_DIR` to a persistent disk in production).
- Pages serve resized AVIF/WebP versions automatically via Next's image optimizer.

## Coupons & sale windows
- **Admin → Coupons**: % or ₹ off, optional event, usage limit, minimum tickets, start/end dates.
- Each ticket type can have "On sale from" / "Sales end" (IST) in the event template.
- Customers can mix ticket types in one booking; a coupon discount is spread over the tickets.

## Offline scanner
- Choose an event in the scanner while online → its ticket list is stored on the device (codes hashed).
- No internet: scans are checked against that list and queued; they sync automatically when back online.
- Logging out wipes the stored lists from the device.

## Client portal (read-only)
- Admin -> Clients -> "Portal access": set a login ID + password, switch it on/off.
- Clients sign in at /business/login and land on /portal: live sales, check-ins, payout breakdown and attendees (CSV export) for their own events only.

## Waitlist
- When a ticket type is sold out, the event page shows "Join the waitlist".
- When seats free up (approved cancellation, refund, expired payment hold, capacity increase) the people at the front are emailed automatically, first come first served.
- Admin -> Waitlist: see who is waiting, email someone manually, remove entries.

## Reports
- Admin -> Reports: pick a period (presets or dates) and an event, see totals and a per-event table.
- Downloads (CSV, opens in Excel): Orders, Refunds, Payouts by event.

## Cancel a whole event
Admin -> Events -> (event) -> "Cancel event": type the title to confirm. Sales stop, every buyer is refunded in full and emailed, the page shows a cancelled banner. Razorpay's non-refundable fees are charged to the client (Clients card + portal show the amount) and deducted from their next payouts. If any refund fails, "Retry remaining refunds" appears.

## Complimentary passes
Admin -> Attendees -> "Issue complimentary passes": free passes emailed with QR codes. They are extra seats (not taken from tickets on sale) and marked "Comp".

## Scanner app
The scanner can be installed on phones ("Install app" button on the scanner page; on iPhone: Share -> Add to Home Screen). Opens /business/scan full screen and works offline.

## Share previews
Each event has its own 1200x630 share image (banner, title, date, venue, price) at /e/<slug>/opengraph-image; the site has a branded default.

## Client event details
Client portal -> "Event details": everything set up for the event (read-only) and a "Request a change" box that lands in Admin -> Enquiries marked "Change request".

## Customer site and cities
`/` is for customers only (city picker on first visit, events by type, `/events` with a filter sidebar). Everything for organisers, staff and clients is under `/business` (site, `/business/login`, `/business/admin`, `/business/portal`, `/business/scan`). City pages such as `/events/mumbai` list one city's events and are in the sitemap; states (e.g. Maharashtra, Delhi NCR) can be searched and filtered.

## Sales by source
Admin -> Events -> (event) -> "Tracked share links" copies links like `/e/<slug>?ref=instagram`. Bookings remember where the customer came from (`?ref=`, `utm_source` or the referring site) and show up under "Sales by source" (event page and Reports), in the Orders CSV ("Source") and per coupon on the Coupons page.

## Receipts
Ticket page -> "Receipt": a printable payment receipt (Download PDF = the browser's Save as PDF). It is a receipt, not a GST tax invoice.

## Message attendees
Admin -> Events -> (event) -> "Message attendees": email all ticket holders, only those not checked in yet, or one ticket type. Sent in the background; history with sent/failed counts.

## Event reminder emails
~24 hours before an event, every confirmed booking gets a "see you soon" email with its QR tickets again (once). Set `CRON_SECRET` (`node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`) and have a scheduler call the reminders URL every 15 minutes:
```bash
curl -H "Authorization: Bearer $CRON_SECRET" https://YOUR-DOMAIN/api/cron/reminders
```
On Vercel, add a Cron Job for `/api/cron/reminders` (Vercel sends the header automatically when `CRON_SECRET` is set). Without `CRON_SECRET` the URL refuses every call.

## Activity log and error alerts
Admin -> Activity: who did what and when (refunds, cancellations, events, comp passes, coupons, clients, staff, portal access, messages, logins; kept 1 year). The "Errors" tab lists problems (failed payments/refunds/transfers/emails, crashes) grouped with counts; the owner (`ADMIN_EMAIL`) is emailed at most once per problem every 15 minutes. The sidebar shows how many are open.

## Speed
Public event lists and event pages are cached for up to 60 s / 5 min and refreshed at once when the owner changes an event; seat availability is always live. The dashboard and portal receive live updates pushed from the server (Server-Sent Events) and fall back to polling if needed.

## Tests
```bash
npx playwright install chromium   # once
npm run test:e2e                  # or: npm run test:e2e:ui
```
End-to-end tests (customer site, booking with coupon/source/receipt, cancellations, scanner online/offline, portal, owner dashboard, live updates, reminders, activity log, layouts at 4 widths) run against a separate test database (`prisma/e2e.db`, rebuilt every run) on port 3210, with simulated payments and emails saved in `tests/e2e/.tmp`. Your real data is never touched.

## Rebuild prompts
`prompts/1-design-prompt.md` and `prompts/2-features-prompt.md` contain the whole project (every file, verbatim) plus setup steps, so an AI coding agent can recreate it from scratch. After changing the project run:
```powershell
npm run prompts
```
The explanatory texts around the files are in `scripts/prompt-parts/` (edit them when features change).

