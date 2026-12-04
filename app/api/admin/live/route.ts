import { NextResponse } from "next/server";
import { getOwner } from "@/lib/session";
import { ownerFingerprint } from "@/lib/live";

export const runtime = "nodejs";

/** One-off "what changed?" fingerprint (fallback when the live stream is not available). */
export async function GET() {
  if (!(await getOwner())) return NextResponse.json({ signedOut: true }, { headers: { "Cache-Control": "no-store" } }); // no data, just "stop"
  return NextResponse.json(await ownerFingerprint(), { headers: { "Cache-Control": "no-store" } });
}
