import { db } from "@/lib/db";
import { buildICS } from "@/lib/calendar";

export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const event = await db.event.findUnique({ where: { slug } });
  if (!event || event.status !== "PUBLISHED") return new Response("Not found", { status: 404 });
  const url = new URL(`/e/${slug}`, req.url).toString();
  return new Response(buildICS(event, url), {
    headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": `attachment; filename="${slug}.ics"` },
  });
}
