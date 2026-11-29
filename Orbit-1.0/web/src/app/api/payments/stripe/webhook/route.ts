import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { verifyStripeSignature } from "@/lib/payments/stripe";
import { updateOrderStatus } from "@/lib/orders";
import { log } from "@/lib/logger";

export const runtime = "nodejs";

// Stripe → Orbit. Signature verified with STRIPE_WEBHOOK_SECRET; amount is checked against the stored order.
export async function POST(req: Request) {
  const payload = await req.text();
  if (!verifyStripeSignature(payload, req.headers.get("stripe-signature"), env.stripeWebhookSecret)) {
    log.warn("stripe.webhook_bad_signature");
    return NextResponse.json({ error: "BAD_SIGNATURE" }, { status: 400 });
  }
  const event = JSON.parse(payload) as { type: string; data: { object: { metadata?: { orderId?: string }; amount_total?: number; payment_status?: string; id: string } } };
  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    const obj = event.data.object;
    const order = obj.metadata?.orderId ? await db.order.findUnique({ where: { id: obj.metadata.orderId } }) : null;
    if (order && obj.payment_status === "paid" && obj.amount_total === order.totalCents && order.paymentStatus !== "PAID") {
      await updateOrderStatus(order.id, { paymentStatus: "PAID", status: "PAID" }, "Stripe");
    }
  }
  if (event.type === "checkout.session.async_payment_failed" || event.type === "checkout.session.expired") {
    const id = event.data.object.metadata?.orderId;
    if (id) await db.order.updateMany({ where: { id, paymentStatus: { not: "PAID" } }, data: { paymentStatus: "FAILED" } });
  }
  return NextResponse.json({ received: true });
}
