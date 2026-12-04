import "server-only";
import path from "path";

/** Where uploaded images are stored. On a server with a persistent disk this is fine;
 *  on serverless hosting point UPLOAD_DIR at a mounted volume or switch to S3/R2 later. */
export const UPLOAD_DIR = path.resolve(process.env.UPLOAD_DIR || path.join(/* turbopackIgnore: true */ process.cwd(), "uploads"));
export const UPLOAD_NAME_RE = /^[a-f0-9]{32}\.webp$/;
export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
