import { z } from "zod";
import { route } from "@/lib/api";
import { db } from "@/lib/db";

export const PUT = route({ permission: "products.manage", body: z.object({ ids: z.array(z.string().max(40)).max(30) }) }, async ({ body, params }) => {
  const ids = body.ids.filter((id) => id !== params.id);
  await db.product.update({ where: { id: params.id }, data: { compatibleTo: { set: ids.map((id) => ({ id })) } } });
  return { ok: true };
});
