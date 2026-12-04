import path from "node:path";

/** Settings shared by the e2e server and the tests (a separate test database, never your real one). */
export const PORT = 3210;
export const BASE = `http://localhost:${PORT}`;
export const ROOT = path.resolve(__dirname, "../..");
export const TMP = path.join(ROOT, "tests/e2e/.tmp");
export const DB_URL = `file:${path.join(ROOT, "prisma/e2e.db").replace(/\\/g, "/")}`; // forward slashes also on Windows
export const OWNER = { email: "owner@e2e.test", password: "e2e-owner-pass" };
export const STAFF = { username: "e2e-gate", password: "e2e-staff-pass" };
export const CLIENT = { username: "e2e-client", password: "e2e-client-pass" };
export const CRON_SECRET = "e2e-cron-secret-0123456789abcdef";

export const serverEnv = {
  NODE_ENV: "development",
  DATABASE_URL: DB_URL,
  AUTH_SECRET: "e2e-auth-secret-that-is-long-enough-0123456789",
  ADMIN_EMAIL: OWNER.email,
  ADMIN_PASSWORD: OWNER.password,
  ADMIN_PASSWORD_HASH: "",
  RAZORPAY_KEY_ID: "", RAZORPAY_KEY_SECRET: "", RAZORPAY_WEBHOOK_SECRET: "", // payments are simulated
  SMTP_HOST: "", SMTP_USER: "", SMTP_PASS: "",
  EMAIL_PREVIEW_DIR: path.join(TMP, "emails"),
  UPLOAD_DIR: path.join(TMP, "uploads"),
  CRON_SECRET,
  SITE_URL: BASE,
  NEXT_DIST_DIR: ".next-e2e",
  NEXT_TELEMETRY_DISABLED: "1",
};
