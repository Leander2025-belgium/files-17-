import "server-only";
import { env } from "../env";
import type { PaymentOrder } from "./index";

// Mollie Payments API v2 via REST. Status is always re-fetched from Mollie in the webhook (never trusted from the request).
export async function createMolliePayment(order: PaymentOrder) {
  const res = await fetch("https://api.mollie.com/v2/payments", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.mollieApiKey}`, "Content-Type": "application/json", "Idempotency-Key": `orbit-${order.id}` },
    body: JSON.stringify({
      amount: { currency: order.currency, value: (order.totalCents / 100).toFixed(2) },
      description: `Orbit ${order.number}`,
      redirectUrl: `${env.siteUrl}/checkout/confirmation?order=${order.number}`,
      webhookUrl: `${env.siteUrl}/api/payments/mollie/webhook`,
      locale: { nl: "nl_BE", en: "en_US", fr: "fr_BE", de: "de_DE" }[order.locale] || "nl_BE",
      metadata: { orderId: order.id },
    }),
  });
  const data = (await res.json()) as { id?: string; _links?: { checkout?: { href: string } }; detail?: string };
  if (!res.ok || !data._links?.checkout?.href) throw new Error(`Mollie: ${data.detail || res.status}`);
  return { redirectUrl: data._links.checkout.href, reference: data.id };
}

export async function fetchMolliePayment(id: string) {
  const res = await fetch(`https://api.mollie.com/v2/payments/${encodeURIComponent(id)}`, {
    headers: { Authorization: `Bearer ${env.mollieApiKey}` },
  });
  if (!res.ok) throw new Error(`Mollie fetch ${res.status}`);
  return (await res.json()) as { id: string; status: string; metadata?: { orderId?: string }; amount: { value: string } };
}
