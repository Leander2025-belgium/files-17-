import { z } from "zod";
import { route, ApiError } from "@/lib/api";
import { db } from "@/lib/db";
import { updateOrderStatus, ensureInvoice } from "@/lib/orders";
import { audit } from "@/lib/audit";

const ORDER = ["PENDING", "AWAITING_PAYMENT", "PAID", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED", "REFUNDED"] as const;
const PAY = ["UNPAID", "PENDING", "PAID", "FAILED", "REFUNDED", "PARTIALLY_REFUNDED"] as const;

export const PATCH = route(
  {
    permission: "orders.manage",
    body: z.object({
      status: z.enum(ORDER).optional(),
      paymentStatus: z.enum(PAY).optional(),
      carrier: z.string().max(80).optional(),
      trackingCode: z.string().max(120).optional(),
      trackingUrl: z.string().max(500).refine((v) => v === "" || /^https:\/\//.test(v), "Gebruik een https-link").optional(),
      adminNote: z.string().max(5000).optional(),
    }),
  },
  async ({ user, body, params }) => {
    const o = await db.order.findUnique({ where: { id: params.id } });
    if (!o) throw new ApiError(404, "NOT_FOUND");
    if (o.status === "CANCELLED" && body.status && body.status !== "CANCELLED") throw new ApiError(409, "ORDER_CANCELLED");
    await updateOrderStatus(o.id, body, user!.name);
    await audit("admin.order.update", { userId: user!.id, entity: "Order", entityId: o.id, details: body });
    return { ok: true };
  },
);

// Register a (manual) refund. Actual money movement happens in the payment provider dashboard or by bank transfer.
export const POST = route(
  { permission: "orders.manage", body: z.object({ action: z.enum(["refund", "invoice"]), amountCents: z.number().int().min(1).optional(), reason: z.string().max(500).optional() }) },
  async ({ user, body, params }) => {
    const o = await db.order.findUnique({ where: { id: params.id }, include: { refunds: true } });
    if (!o) throw new ApiError(404, "NOT_FOUND");
    if (body.action === "invoice") {
      const inv = await ensureInvoice(o.id);
      await audit("admin.order.invoice", { userId: user!.id, entity: "Order", entityId: o.id, details: { invoice: inv.number } });
      return { ok: true, invoice: inv.number };
    }
    const already = o.refunds.reduce((s, r) => s + r.amountCents, 0);
    const amount = body.amountCents ?? 0;
    if (amount + already > o.totalCents) throw new ApiError(400, "REFUND_TOO_HIGH");
    await db.refund.create({ data: { orderId: o.id, amountCents: amount, reason: body.reason } });
    const full = amount + already === o.totalCents;
    await updateOrderStatus(o.id, { paymentStatus: full ? "REFUNDED" : "PARTIALLY_REFUNDED", ...(full ? { status: "REFUNDED" as const } : {}) }, user!.name);
    await audit("admin.order.refund", { userId: user!.id, entity: "Order", entityId: o.id, details: { amount } });
    return { ok: true };
  },
);
