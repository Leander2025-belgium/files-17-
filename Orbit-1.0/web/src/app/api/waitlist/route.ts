import { z } from "zod";
import { route, ApiError } from "@/lib/api";
import { db } from "@/lib/db";
import { canJoinWaitlist } from "@/lib/status";
import { queueEmail } from "@/lib/email";

export const POST = route(
  {
    body: z.object({ productId: z.string().max(40), email: z.string().email().max(200), name: z.string().max(120).optional(), locale: z.string().max(5).optional(), country: z.string().max(2).optional() }),
    rate: { limit: 8, windowMs: 600_000 },
  },
  async ({ body, user }) => {
    const p = await db.product.findUnique({ where: { id: body.productId } });
    if (!p) throw new ApiError(404, "NOT_FOUND");
    if (!canJoinWaitlist(p) && !p.quoteOnly) throw new ApiError(409, "WAITLIST_CLOSED");
    const email = body.email.toLowerCase().trim();
    const existing = await db.waitlistEntry.findUnique({ where: { productId_email: { productId: p.id, email } } });
    if (!existing) {
      await db.waitlistEntry.create({ data: { productId: p.id, email, name: body.name, locale: body.locale || "nl", country: body.country, userId: user?.id ?? null } });
      await queueEmail("waitlistConfirm", email, { product: p.name }, body.locale || "nl");
    }
    // Same response whether or not the address was already listed (no enumeration).
    return { ok: true };
  },
);
