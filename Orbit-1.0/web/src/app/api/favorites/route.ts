import { z } from "zod";
import { route } from "@/lib/api";
import { db } from "@/lib/db";

// Favourites are kept locally in the browser for guests and synced to the account when signed in.
export const GET = route({}, async ({ user }) => {
  if (!user) return { slugs: [] };
  const favs = await db.favorite.findMany({ where: { userId: user.id }, include: { product: { select: { slug: true } } } });
  return { slugs: favs.map((f) => f.product.slug) };
});

export const POST = route(
  { body: z.object({ slug: z.string().max(100).optional(), on: z.boolean().optional(), merge: z.array(z.string().max(100)).max(100).optional() }), rate: { limit: 60, windowMs: 60_000 } },
  async ({ user, body }) => {
    if (!user) return { ok: true, synced: false };
    if (body.merge?.length) {
      const products = await db.product.findMany({ where: { slug: { in: body.merge } }, select: { id: true } });
      await db.favorite.createMany({ data: products.map((p) => ({ userId: user.id, productId: p.id })), skipDuplicates: true });
    }
    if (body.slug) {
      const p = await db.product.findUnique({ where: { slug: body.slug }, select: { id: true } });
      if (p) {
        if (body.on) await db.favorite.upsert({ where: { userId_productId: { userId: user.id, productId: p.id } }, create: { userId: user.id, productId: p.id }, update: {} });
        else await db.favorite.deleteMany({ where: { userId: user.id, productId: p.id } });
      }
    }
    const favs = await db.favorite.findMany({ where: { userId: user.id }, include: { product: { select: { slug: true } } } });
    return { ok: true, synced: true, slugs: favs.map((f) => f.product.slug) };
  },
);
