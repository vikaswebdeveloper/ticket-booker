import { NextResponse } from "next/server";
import { getClientSession } from "@/lib/session";
import { clientFingerprint } from "@/lib/live";

export const runtime = "nodejs";

/** One-off fingerprint for one client's portal (fallback when the live stream is not available). */
export async function GET() {
  const c = await getClientSession();
  if (!c) return NextResponse.json({ signedOut: true }, { headers: { "Cache-Control": "no-store" } });
  return NextResponse.json(await clientFingerprint(c.id), { headers: { "Cache-Control": "no-store" } });
}
