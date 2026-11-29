import { z } from "zod";
import { route } from "@/lib/api";
import { notifyWaitlist } from "@/lib/admin/products";
import { audit } from "@/lib/audit";

export const POST = route({ permission: "orders.manage", body: z.object({ productId: z.string().max(40) }) }, async ({ user, body }) => {
  const n = await notifyWaitlist(body.productId);
  await audit("admin.waitlist.notify", { userId: user!.id, entity: "Product", entityId: body.productId, details: { notified: n } });
  return { ok: true, notified: n };
});
