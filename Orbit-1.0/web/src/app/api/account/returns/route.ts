import { z } from "zod";
import { route, ApiError } from "@/lib/api";
import { db } from "@/lib/db";
import { formattedNumber } from "@/lib/numbering";
import { cleanText } from "@/lib/security";
import { notify } from "@/lib/email";

export const POST = route({ auth: true, body: z.object({ orderNumber: z.string().max(40), reason: z.string().min(3).max(2000), itemIds: z.array(z.string().max(40)).max(50).default([]) }), rate: { limit: 5, windowMs: 600_000 } }, async ({ user, body }) => {
  const order = await db.order.findFirst({ where: { number: body.orderNumber, userId: user!.id }, include: { items: true } });
  if (!order) throw new ApiError(404, "NOT_FOUND");
  if (!["PAID", "PROCESSING", "SHIPPED", "DELIVERED"].includes(order.status)) throw new ApiError(409, "NOT_RETURNABLE");
  const items = order.items.filter((i) => !body.itemIds.length || body.itemIds.includes(i.id)).map((i) => ({ id: i.id, name: i.name, quantity: i.quantity }));
  const number = await formattedNumber("RMA", "return");
  await db.returnRequest.create({ data: { number, orderId: order.id, userId: user!.id, reason: cleanText(body.reason, 2000), items } });
  await db.orderEvent.create({ data: { orderId: order.id, type: "return", message: `Retouraanvraag ${number}` } });
  await notify(user!.id, `Retour ${number}`, "Je retouraanvraag is ontvangen.", "/account/returns");
  return { ok: true, number };
});
