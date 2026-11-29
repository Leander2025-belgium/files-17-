import { z } from "zod";
import { route, ApiError } from "@/lib/api";
import { db } from "@/lib/db";
import { getCartId, loadCart, findDiscount } from "@/lib/cart";
import { getCountryCode } from "@/lib/i18n/server";
import { isPurchasable } from "@/lib/status";
import { resolveOptions } from "@/lib/pricing";

async function view() {
  const cart = await loadCart(await getCountryCode());
  return { cart, count: cart.count };
}

export const GET = route({}, async () => view());

// Add a configured product. Availability is enforced server-side: only admin-enabled products can be added.
export const POST = route(
  {
    body: z.object({ productId: z.string().max(40), optionIds: z.array(z.string().max(40)).max(30).default([]), quantity: z.number().int().min(1).max(10).default(1) }),
    rate: { limit: 60, windowMs: 60_000 },
  },
  async ({ body, user }) => {
    const p = await db.product.findUnique({ where: { id: body.productId }, include: { options: true } });
    if (!p || !isPurchasable(p)) throw new ApiError(409, "NOT_ORDERABLE");
    const resolved = resolveOptions(p.options, body.optionIds).map((o) => o.id).sort();
    const cartId = (await getCartId(true))!;
    if (user) await db.cart.update({ where: { id: cartId }, data: { userId: user.id } });
    const existing = (await db.cartItem.findMany({ where: { cartId, productId: p.id } })).find(
      (i) => [...i.optionIds].sort().join(",") === resolved.join(","),
    );
    const max = p.status === "IN_STOCK" ? p.stock : 10;
    if (existing) {
      await db.cartItem.update({ where: { id: existing.id }, data: { quantity: Math.min(max, existing.quantity + body.quantity) } });
    } else {
      await db.cartItem.create({ data: { cartId, productId: p.id, optionIds: resolved, quantity: Math.min(max, body.quantity) } });
    }
    return view();
  },
);

export const PATCH = route(
  {
    body: z.object({
      itemId: z.string().max(40).optional(),
      quantity: z.number().int().min(0).max(10).optional(),
      discountCode: z.string().max(40).nullable().optional(),
    }),
    rate: { limit: 60, windowMs: 60_000 },
  },
  async ({ body }) => {
    // Validate a discount code even before a cart exists, so invalid codes are always reported.
    const discount = body.discountCode ? await findDiscount(body.discountCode) : null;
    if (body.discountCode && !discount) throw new ApiError(400, "DISCOUNT_INVALID");
    const cartId = await getCartId(false);
    if (!cartId) return view();
    if (body.itemId && body.quantity !== undefined) {
      const item = await db.cartItem.findFirst({ where: { id: body.itemId, cartId }, include: { product: true } });
      if (!item) throw new ApiError(404, "NOT_FOUND");
      if (body.quantity === 0) await db.cartItem.delete({ where: { id: item.id } });
      else {
        const max = item.product.status === "IN_STOCK" ? item.product.stock : 10;
        await db.cartItem.update({ where: { id: item.id }, data: { quantity: Math.min(max, body.quantity) } });
      }
    }
    if (body.discountCode !== undefined) {
      if (body.discountCode === null || body.discountCode === "") {
        await db.cart.update({ where: { id: cartId }, data: { discountCode: null } });
      } else {
        await db.cart.update({ where: { id: cartId }, data: { discountCode: discount!.code } });
      }
    }
    return view();
  },
);
