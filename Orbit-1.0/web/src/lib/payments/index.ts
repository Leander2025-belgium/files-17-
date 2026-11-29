import "server-only";
import { env } from "../env";
import { getBusiness, REQUIRED_BUSINESS_FIELDS } from "../settings";
import { createStripeSession } from "./stripe";
import { createMolliePayment } from "./mollie";

export type PaymentMode = "disabled" | "test" | "stripe" | "mollie";

export type PaymentReadiness = {
  configured: PaymentMode;
  effective: PaymentMode;
  missing: string[];
};

/**
 * Online payments are only active when the provider is explicitly configured,
 * the API keys are present AND the business details are complete.
 * Card data is never processed or stored by Orbit — customers pay on the provider's hosted page.
 */
export async function paymentReadiness(): Promise<PaymentReadiness> {
  const configured = env.paymentsProvider;
  const missing: string[] = [];
  if (configured === "stripe" || configured === "mollie") {
    if (configured === "stripe" && !env.stripeSecretKey) missing.push("STRIPE_SECRET_KEY");
    if (configured === "stripe" && !env.stripeWebhookSecret) missing.push("STRIPE_WEBHOOK_SECRET");
    if (configured === "mollie" && !env.mollieApiKey) missing.push("MOLLIE_API_KEY");
    const b = await getBusiness();
    for (const f of REQUIRED_BUSINESS_FIELDS) if (!b[f]?.trim()) missing.push(`business.${f}`);
    if (!env.siteUrl.startsWith("https://")) missing.push("ORBIT_SITE_URL (https)");
  }
  const effective: PaymentMode =
    configured === "test" ? "test" : (configured === "stripe" || configured === "mollie") && missing.length === 0 ? configured : "disabled";
  return { configured, effective, missing };
}

export type PaymentOrder = { id: string; number: string; totalCents: number; currency: string; email: string; locale: string };

export async function startPayment(mode: PaymentMode, order: PaymentOrder): Promise<{ redirectUrl?: string; reference?: string }> {
  if (mode === "stripe") return createStripeSession(order);
  if (mode === "mollie") return createMolliePayment(order);
  return {};
}
