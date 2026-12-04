import { getClientSession } from "@/lib/session";
import { verifySessionToken } from "@/lib/auth";
import { db } from "@/lib/db";
import { clientFingerprint, liveStream, sessionTokenFrom } from "@/lib/live";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Live updates for a client's portal (Server-Sent Events, their events only). */
export async function GET(req: Request) {
  const c = await getClientSession();
  if (!c) return new Response(null, { status: 204 });
  const token = sessionTokenFrom(req); // re-checked from this request's own cookie (see sessionTokenFrom)
  return liveStream(req, () => clientFingerprint(c.id), async () => {
    const s = await verifySessionToken(token);
    if (s?.role !== "client" || s.sub !== c.id) return false;
    const now = await db.client.findUnique({ where: { id: c.id }, select: { portalActive: true, portalTokenVersion: true } });
    return !!now?.portalActive && now.portalTokenVersion === (s.ver ?? 0); // portal turned off / password changed → stop
  });
}
