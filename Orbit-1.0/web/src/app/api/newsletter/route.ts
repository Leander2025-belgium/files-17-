import { z } from "zod";
import { route } from "@/lib/api";
import { db } from "@/lib/db";

export const POST = route(
  { body: z.object({ email: z.string().email().max(200), locale: z.string().max(5).optional() }), rate: { limit: 5, windowMs: 600_000 } },
  async ({ body }) => {
    const email = body.email.toLowerCase().trim();
    await db.newsletterSubscriber.upsert({
      where: { email },
      create: { email, locale: body.locale || "nl" },
      update: { unsubscribed: null },
    });
    return { ok: true };
  },
);
