import { route, ApiError } from "@/lib/api";
import { db } from "@/lib/db";
import { productSchema, notifyWaitlist } from "@/lib/admin/products";
import { audit } from "@/lib/audit";
import { can } from "@/lib/rbac";
import { Prisma } from "@prisma/client";

export const PATCH = route({ permission: "products.manage", body: productSchema.partial() }, async ({ user, body, params }) => {
  const before = await db.product.findUnique({ where: { id: params.id } });
  if (!before) throw new ApiError(404, "NOT_FOUND");
  // Price and cost changes require the pricing permission (editors can manage content only).
  const pricingFields = ["priceCents", "costCents", "compareAtCents"] as const;
  if (pricingFields.some((f) => body[f] !== undefined && body[f] !== before[f]) && !can(user!.role, "pricing.manage")) throw new ApiError(403, "PRICING_FORBIDDEN");
  try {
    await db.product.update({ where: { id: params.id }, data: { ...body, translations: body.translations as Prisma.InputJsonValue | undefined } });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") throw new ApiError(409, "DUPLICATE");
    throw e;
  }
  const changes = Object.keys(body).filter((k) => JSON.stringify((before as Record<string, unknown>)[k]) !== JSON.stringify((body as Record<string, unknown>)[k]));
  await audit("admin.product.update", { userId: user!.id, entity: "Product", entityId: params.id, details: { changes, ...(body.status && body.status !== before.status ? { status: [before.status, body.status] } : {}), ...(body.priceCents !== undefined && body.priceCents !== before.priceCents ? { price: [before.priceCents, body.priceCents] } : {}) } });
  let notified = 0;
  if (body.status && body.status !== before.status) notified = await notifyWaitlist(params.id);
  return { ok: true, notified };
});

export const DELETE = route({ permission: "products.manage" }, async ({ user, params }) => {
  const orders = await db.orderItem.count({ where: { productId: params.id } });
  if (orders > 0) throw new ApiError(409, "HAS_ORDERS");
  try {
    await db.$transaction([db.serialNumber.deleteMany({ where: { productId: params.id, device: null } }), db.product.delete({ where: { id: params.id } })]);
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError) throw new ApiError(409, "IN_USE");
    throw e;
  }
  await audit("admin.product.delete", { userId: user!.id, entity: "Product", entityId: params.id });
  return { ok: true };
});
