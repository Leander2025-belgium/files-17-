import { z } from "zod";
import { route } from "@/lib/api";
import { db } from "@/lib/db";
import { formattedNumber } from "@/lib/numbering";
import { queueEmail, notify } from "@/lib/email";
import { cleanText } from "@/lib/security";
import { getLocale } from "@/lib/i18n/server";

export const POST = route(
  {
    body: z.object({
      productId: z.string().max(40).optional(),
      name: z.string().min(1).max(120),
      email: z.string().email().max(200),
      company: z.string().max(160).optional(),
      phone: z.string().max(40).optional(),
      country: z.string().max(2).optional(),
      quantity: z.number().int().min(1).max(1000).default(1),
      message: z.string().max(4000).optional(),
      configuration: z.record(z.string(), z.unknown()).default({}),
    }),
    rate: { limit: 5, windowMs: 600_000 },
  },
  async ({ body, user }) => {
    const product = body.productId ? await db.product.findUnique({ where: { id: body.productId }, select: { id: true } }) : null;
    const config = JSON.parse(JSON.stringify(body.configuration).slice(0, 4000) || "{}");
    const number = await formattedNumber("QUO", "quote");
    await db.quoteRequest.create({
      data: {
        number,
        productId: product?.id ?? null,
        userId: user?.id ?? null,
        name: cleanText(body.name, 120),
        email: body.email.toLowerCase(),
        company: body.company ? cleanText(body.company, 160) : null,
        phone: body.phone ? cleanText(body.phone, 40) : null,
        country: body.country,
        quantity: body.quantity,
        message: body.message ? cleanText(body.message, 4000) : null,
        configuration: config,
      },
    });
    const locale = await getLocale();
    await queueEmail("quoteReceived", body.email, { name: body.name, number }, locale);
    await notify(user?.id, `Offerte ${number}`, "Je offerteaanvraag is ontvangen.", "/account/quotes");
    return { ok: true, number };
  },
);
