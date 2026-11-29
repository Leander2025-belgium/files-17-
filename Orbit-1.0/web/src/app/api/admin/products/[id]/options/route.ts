import { z } from "zod";
import { route, ApiError } from "@/lib/api";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";
import { can } from "@/lib/rbac";

const opt = z.object({
  id: z.string().max(40).optional(),
  group: z.enum(["PROCESSOR", "MEMORY", "STORAGE", "GRAPHICS", "NETWORK", "COLOR", "ACCESSORY", "WARRANTY"]),
  name: z.string().min(1).max(160),
  description: z.string().max(500).nullable().optional(),
  priceDelta: z.number().int().min(-10_000_000).max(100_000_000),
  costDelta: z.number().int().min(-10_000_000).max(100_000_000),
  isDefault: z.boolean(),
  available: z.boolean(),
  swatch: z.string().regex(/^#[0-9a-fA-F]{6}$/).nullable().optional().or(z.literal("").transform(() => null)),
});

// Replaces the full option list of a product (create / update / delete in one transaction).
export const PUT = route({ permission: "products.manage", body: z.object({ options: z.array(opt).max(200) }) }, async ({ user, body, params }) => {
  const existing = await db.productOption.findMany({ where: { productId: params.id } });
  if (!can(user!.role, "pricing.manage")) {
    const changed = body.options.some((o) => { const e = existing.find((x) => x.id === o.id); return !e ? o.priceDelta !== 0 || o.costDelta !== 0 : e.priceDelta !== o.priceDelta || e.costDelta !== o.costDelta; });
    if (changed) throw new ApiError(403, "PRICING_FORBIDDEN");
  }
  const keep = new Set(body.options.filter((o) => o.id).map((o) => o.id));
  await db.$transaction([
    db.productOption.deleteMany({ where: { productId: params.id, id: { notIn: [...keep] as string[] } } }),
    ...body.options.map((o, i) => {
      const data = { group: o.group, name: o.name, description: o.description ?? null, priceDelta: o.priceDelta, costDelta: o.costDelta, isDefault: o.isDefault, available: o.available, swatch: o.swatch ?? null, sortOrder: i };
      return o.id && existing.some((e) => e.id === o.id)
        ? db.productOption.update({ where: { id: o.id }, data })
        : db.productOption.create({ data: { ...data, productId: params.id } });
    }),
  ]);
  await audit("admin.product.options", { userId: user!.id, entity: "Product", entityId: params.id, details: { count: body.options.length } });
  return { ok: true };
});
