import { cookies } from "next/headers";
import { z } from "zod";
import { route } from "@/lib/api";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { COUNTRY_COOKIE, LOCALE_COOKIE, LOCALES } from "@/lib/i18n";

export const POST = route(
  {
    body: z.object({ locale: z.enum(LOCALES).optional(), country: z.string().regex(/^[A-Z]{2}$/).optional() }),
    rate: { limit: 30, windowMs: 60_000 },
  },
  async ({ body, user }) => {
    const c = await cookies();
    const opts = { path: "/", sameSite: "lax" as const, secure: env.secureCookies, maxAge: 60 * 60 * 24 * 365 };
    if (body.locale) c.set(LOCALE_COOKIE, body.locale, opts);
    if (body.country) {
      const exists = await db.country.findFirst({ where: { code: body.country, enabled: true } });
      if (exists) c.set(COUNTRY_COOKIE, body.country, opts);
    }
    if (user && (body.locale || body.country)) {
      await db.user.update({ where: { id: user.id }, data: { ...(body.locale ? { locale: body.locale } : {}), ...(body.country ? { country: body.country } : {}) } });
    }
    return { ok: true };
  },
);
