import { route, ApiError } from "@/lib/api";
import { db } from "@/lib/db";
import { productSchema } from "@/lib/admin/products";
import { audit } from "@/lib/audit";
import { Prisma } from "@prisma/client";

export const POST = route({ permission: "products.manage", body: productSchema }, async ({ user, body }) => {
  try {
    const p = await db.product.create({ data: { ...body, translations: body.translations as Prisma.InputJsonValue } });
    await audit("admin.product.create", { userId: user!.id, entity: "Product", entityId: p.id, details: { sku: p.sku } });
    return { ok: true, id: p.id };
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") throw new ApiError(409, "DUPLICATE");
    throw e;
  }
});
