import { reportError } from "./errors";
import "server-only";
import { createHmac, timingSafeEqual } from "crypto";

/**
 * Minimal Razorpay REST client (no SDK needed).
 * Docs: Orders API, Route (transfers on orders), Payment signature, Webhooks, Refunds.
 */
const KEY_ID = process.env.RAZORPAY_KEY_ID || "";
const KEY_SECRET = process.env.RAZORPAY_KEY_SECRET || "";
const WEBHOOK_SECRET = process.env.RAZORPAY_WEBHOOK_SECRET || "";

export const paymentsEnabled = () => Boolean(KEY_ID && KEY_SECRET);
export const razorpayKeyId = () => KEY_ID;
/** Without keys, local development simulates payments; production refuses paid bookings. */
export const simulatePayments = () => !paymentsEnabled() && process.env.NODE_ENV !== "production";

async function rzp<T>(path: string, body?: unknown, method = "POST"): Promise<T> {
  const res = await fetch(`https://api.razorpay.com/v1${path}`, {
    method,
    headers: {
      Authorization: "Basic " + Buffer.from(`${KEY_ID}:${KEY_SECRET}`).toString("base64"),
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    void reportError("razorpay", `${path} failed (${res.status} ${json?.error?.code ?? ""})`, json?.error?.description);
    throw new Error("Payment provider error. Please try again in a moment.");
  }
  return json as T;
}

export type RzpOrder = { id: string; amount: number; currency: string; status: string };

export function createOrder(p: {
  amountPaise: number;
  receipt: string;
  notes: Record<string, string>;
  transfer?: { account: string; amountPaise: number };
}) {
  return rzp<RzpOrder>("/orders", {
    amount: p.amountPaise,
    currency: "INR",
    receipt: p.receipt.slice(0, 40),
    notes: p.notes,
    ...(p.transfer && {
      // Razorpay Route: automatically send the client's share to their Linked Account after capture
      transfers: [{ account: p.transfer.account, amount: p.transfer.amountPaise, currency: "INR", on_hold: false, notes: p.notes }],
    }),
  });
}

/** Refund a payment. reverseAll also pulls back everything transferred to the client (used for full refunds). */
export function refundPayment(paymentId: string, amountPaise: number, notes: Record<string, string>, reverseAll = false) {
  return rzp<{ id: string; status: string }>(`/payments/${paymentId}/refund`, { amount: amountPaise, notes, ...(reverseAll && { reverse_all: 1 }) });
}

export type RzpPayment = { id: string; amount: number; status: string; fee: number | null; tax: number | null; order_id: string };
export const fetchPayment = (id: string) => rzp<RzpPayment>(`/payments/${id}`, undefined, "GET");
export const capturePayment = (id: string, amountPaise: number) => rzp<RzpPayment>(`/payments/${id}/capture`, { amount: amountPaise, currency: "INR" });

/**
 * Route: move the client's share from this payment to their Linked Account, held until `holdUntil`
 * (after the event) so refunds can still be covered. Razorpay then settles it to their bank on their cycle.
 */
export function createTransfer(paymentId: string, account: string, amountPaise: number, holdUntil: Date | null, notes: Record<string, string>) {
  const hold = holdUntil && holdUntil.getTime() > Date.now() + 60_000;
  return rzp<{ items: { id: string }[] }>(`/payments/${paymentId}/transfers`, {
    transfers: [{ account, amount: amountPaise, currency: "INR", notes, on_hold: hold ? 1 : 0, ...(hold && { on_hold_until: Math.floor(holdUntil!.getTime() / 1000) }) }],
  });
}

/** Pull part of a transfer back from the client's linked account (works while it is on hold). */
export const reverseTransfer = (transferId: string, amountPaise: number) =>
  rzp<{ id: string }>(`/transfers/${transferId}/reversals`, { amount: amountPaise });

function safeEqualHex(a: string, b: string) {
  const x = Buffer.from(a, "utf8");
  const y = Buffer.from(b, "utf8");
  return x.length === y.length && timingSafeEqual(x, y);
}

/** Checkout success handler signature: HMAC_SHA256(order_id + "|" + payment_id, key_secret) */
export function verifyPaymentSignature(orderId: string, paymentId: string, signature: string) {
  if (!KEY_SECRET) return false;
  const expected = createHmac("sha256", KEY_SECRET).update(`${orderId}|${paymentId}`).digest("hex");
  return safeEqualHex(expected, signature);
}

/** Webhook signature: HMAC_SHA256(raw body, webhook_secret) */
export function verifyWebhookSignature(rawBody: string, signature: string) {
  if (!WEBHOOK_SECRET || !signature) return false;
  const expected = createHmac("sha256", WEBHOOK_SECRET).update(rawBody).digest("hex");
  return safeEqualHex(expected, signature);
}

/** Linked account ids look like acc_XXXXXXXXXXXXXX */
export const LINKED_ACCOUNT_RE = /^acc_[A-Za-z0-9]{14}$/;
