import { getOwner } from "@/lib/session";
import { verifySessionToken } from "@/lib/auth";
import { liveStream, ownerFingerprint, sessionTokenFrom } from "@/lib/live";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Live updates for the owner dashboard (Server-Sent Events). 204 = not signed in: the browser stops retrying. */
export async function GET(req: Request) {
  if (!(await getOwner())) return new Response(null, { status: 204 });
  const token = sessionTokenFrom(req); // re-checked from this request's own cookie (see sessionTokenFrom)
  return liveStream(req, ownerFingerprint, async () => (await verifySessionToken(token))?.role === "owner");
}
