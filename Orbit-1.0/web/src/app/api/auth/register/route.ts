import { z } from "zod";
import { route, ApiError } from "@/lib/api";
import { db } from "@/lib/db";
import { hashPassword, passwordPolicy } from "@/lib/auth/password";
import { createSession } from "@/lib/auth/session";
import { queueEmail } from "@/lib/email";
import { audit } from "@/lib/audit";
import { cleanText } from "@/lib/security";
import { getLocale, getCountryCode } from "@/lib/i18n/server";

export const POST = route(
  {
    body: z.object({ name: z.string().min(1).max(120), email: z.string().email().max(200), password: z.string().min(10).max(200), privacy: z.literal(true), marketing: z.boolean().optional() }),
    rate: { limit: 10, windowMs: 600_000 },
  },
  async ({ body }) => {
    const email = body.email.toLowerCase().trim();
    if (passwordPolicy(body.password)) throw new ApiError(400, "WEAK_PASSWORD");
    if (await db.user.findUnique({ where: { email } })) throw new ApiError(409, "EMAIL_TAKEN");
    const locale = await getLocale();
    const user = await db.user.create({
      data: { email, name: cleanText(body.name, 120), passwordHash: await hashPassword(body.password), locale, country: await getCountryCode(), marketingOptIn: !!body.marketing },
    });
    if (body.marketing) await db.newsletterSubscriber.upsert({ where: { email }, create: { email, locale }, update: { unsubscribed: null } });
    await createSession(user.id);
    await audit("auth.register", { userId: user.id, entity: "User", entityId: user.id });
    await queueEmail("welcome", email, { name: user.name }, locale);
    return { ok: true };
  },
);
