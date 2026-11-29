import { z } from "zod";
import { route } from "@/lib/api";
import { db } from "@/lib/db";

// Public serial/warranty check. Returns only the product name and warranty date (no owner data).
export const POST = route({ body: z.object({ serial: z.string().min(3).max(60) }), rate: { limit: 15, windowMs: 600_000 } }, async ({ body }) => {
  const sn = await db.serialNumber.findUnique({ where: { serial: body.serial.trim().toUpperCase() }, include: { product: { select: { name: true } } } });
  if (!sn || sn.status === "RETIRED") return { found: false };
  return { found: true, product: sn.product.name, warrantyUntil: sn.warrantyUntil?.toISOString() ?? null };
});
