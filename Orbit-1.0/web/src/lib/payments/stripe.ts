import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { env } from "../env";
import type { PaymentOrder } from "./index";

// Stripe Checkout via REST (no SDK dependency). Customers pay on Stripe's hosted page.
export async function createStripeSession(order: PaymentOrder) {
  const params = new URLSearchParams();
  params.set("mode", "payment");
  params.set("customer_email", order.email);
  params.set("client_reference_id", order.id);
  params.set("metadata[orderId]", order.id);
  params.set("success_url", `${env.siteUrl}/checkout/confirmation?order=${order.number}`);
  params.set("cancel_url", `${env.siteUrl}/cart?cancelled=1`);
  params.set("line_items[0][quantity]", "1");
  params.set("line_items[0][price_data][currency]", order.currency.toLowerCase());
  params.set("line_items[0][price_data][unit_amount]", String(order.totalCents));
  params.set("line_items[0][price_data][product_data][name]", `Orbit ${order.number}`);
  params.set("locale", ["nl", "en", "fr", "de"].includes(order.locale) ? order.locale : "auto");
  const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.stripeSecretKey}`, "Content-Type": "application/x-www-form-urlencoded", "Idempotency-Key": `orbit-${order.id}` },
    body: params,
  });
  const data = (await res.json()) as { id?: string; url?: string; error?: { message: string } };
  if (!res.ok || !data.url) throw new Error(`Stripe: ${data.error?.message || res.status}`);
  return { redirectUrl: data.url, reference: data.id };
}

/** Verifies the Stripe-Signature header (t=...,v1=...) with a 5 minute tolerance. */
export function verifyStripeSignature(payload: string, header: string | null, secret: string, now = Date.now()) {
  if (!header || !secret) return false;
  const parts = Object.fromEntries(header.split(",").map((kv) => kv.split("=") as [string, string]));
  const t = Number(parts.t);
  if (!t || Math.abs(now / 1000 - t) > 300) return false;
  const expected = createHmac("sha256", secret).update(`${t}.${payload}`).digest("hex");
  const sigs = header.split(",").filter((p) => p.startsWith("v1=")).map((p) => p.slice(3));
  return sigs.some((s) => s.length === expected.length && timingSafeEqual(Buffer.from(s), Buffer.from(expected)));
}
