import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { fetchMolliePayment } from "@/lib/payments/mollie";
import { updateOrderStatus } from "@/lib/orders";
import { log } from "@/lib/logger";

export const runtime = "nodejs";

// Mollie only sends the payment id; the status is always re-fetched from the Mollie API.
export async function POST(req: Request) {
  if (!env.mollieApiKey) return NextResponse.json({ error: "NOT_CONFIGURED" }, { status: 404 });
  const form = await req.formData().catch(() => null);
  const id = String(form?.get("id") ?? "");
  if (!/^tr_[A-Za-z0-9]+$/.test(id)) return NextResponse.json({ error: "BAD_REQUEST" }, { status: 400 });
  try {
    const p = await fetchMolliePayment(id);
    const order = p.metadata?.orderId ? await db.order.findUnique({ where: { id: p.metadata.orderId } }) : null;
    if (!order) return NextResponse.json({ ok: true });
    const amount = Math.round(Number(p.amount.value) * 100);
    if (p.status === "paid" && amount === order.totalCents && order.paymentStatus !== "PAID") {
      await updateOrderStatus(order.id, { paymentStatus: "PAID", status: "PAID" }, "Mollie");
    } else if (["failed", "canceled", "expired"].includes(p.status) && order.paymentStatus !== "PAID") {
      await db.order.update({ where: { id: order.id }, data: { paymentStatus: "FAILED" } });
    }
  } catch (e) {
    log.error("mollie.webhook_failed", { error: String(e) });
    return NextResponse.json({ error: "RETRY" }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
