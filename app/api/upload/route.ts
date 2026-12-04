import { NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import sharp from "sharp";
import { getOwner } from "@/lib/session";
import { rateLimit } from "@/lib/rate-limit";
import { MAX_UPLOAD_BYTES, UPLOAD_DIR } from "@/lib/uploads";

export const runtime = "nodejs";

/**
 * Owner-only image upload. Every file is decoded and RE-ENCODED by sharp, so only a clean
 * WebP image is ever stored: no scripts/SVG/HTML, no EXIF (GPS) metadata, max 2400px.
 */
export async function POST(req: Request) {
  const origin = req.headers.get("origin");
  if (!origin || new URL(origin).host !== req.headers.get("host")) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const owner = await getOwner();
  if (!owner) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!rateLimit(`upload:${owner.sub}`, 60, 10 * 60 * 1000).ok) return NextResponse.json({ error: "Too many uploads, slow down." }, { status: 429 });

  const len = Number(req.headers.get("content-length") || 0);
  if (len > MAX_UPLOAD_BYTES + 100_000) return NextResponse.json({ error: "Image is too large (max 8 MB)." }, { status: 413 });
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "No file received." }, { status: 400 });
  if (file.size > MAX_UPLOAD_BYTES) return NextResponse.json({ error: "Image is too large (max 8 MB)." }, { status: 413 });
  if (!/^image\/(jpeg|png|webp|avif|gif)$/.test(file.type)) return NextResponse.json({ error: "Please upload a JPG, PNG, WebP, AVIF or GIF image." }, { status: 415 });

  let out: Buffer;
  try {
    out = await sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 50_000_000, animated: false })
      .rotate() // respect phone camera orientation, then metadata is dropped
      .resize({ width: 2400, height: 2400, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer();
  } catch {
    return NextResponse.json({ error: "That file isn't a valid image." }, { status: 415 });
  }
  const name = `${randomBytes(16).toString("hex")}.webp`;
  await mkdir(UPLOAD_DIR, { recursive: true });
  await writeFile(path.join(UPLOAD_DIR, name), out);
  return NextResponse.json({ url: `/uploads/${name}` });
}
