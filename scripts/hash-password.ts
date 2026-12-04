/**
 * Creates a secure hash of your owner password so the plain password never sits in .env.
 *   npm run hash-password -- "your-long-password"
 * Then put the output in .env as ADMIN_PASSWORD_HASH="..." and delete ADMIN_PASSWORD.
 */
import { hashPassword } from "../lib/password";
const pw = process.argv[2];
if (!pw || pw.length < 12) {
  console.error("Usage: npm run hash-password -- \"a-password-of-at-least-12-characters\"");
  process.exit(1);
}
console.log(`ADMIN_PASSWORD_HASH="${hashPassword(pw)}"`);
