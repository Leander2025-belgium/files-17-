import { cookies } from "next/headers";
import { z } from "zod";
import { route, ApiError } from "@/lib/api";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { loadCart } from "@/lib/cart";
import { createOrderFromCart, OrderError } from "@/lib/orders";
import { paymentReadiness, startPayment } from "@/lib/payments";
import { getLocale } from "@/lib/i18n/server";
import { cleanText } from "@/lib/security";
import { audit } from "@/lib/audit";
import { log } from "@/lib/logger";

const addr = z.object({
  name: z.string().min(1).max(120),
  company: z.string().max(160).optional().default(""),
  street: z.string().min(1).max(200),
  postalCode: z.string().min(2).max(20),
  city: z.string().min(1).max(120),
  country: z.string().regex(/^[A-Z]{2}$/),
  phone: z.string().max(40).optional().default(""),
  vatNumber: z.string().max(40).optional().default(""),
});

export const POST = route(
  {
    body: z.object({ email: z.string().email().max(200), billing: addr, shipping: addr, note: z.string().max(1000).optional(), terms: z.literal(true) }),
    rate: { limit: 10, windowMs: 600_000 },
  },
  async ({ body, user }) => {
    const country = await db.country.findFirst({ where: { code: body.shipping.country, enabled: true } });
    if (!country) throw new ApiError(400, "COUNTRY_NOT_AVAILABLE");
    // Totals are recomputed server-side for the delivery country — client prices are never trusted.
    const cart = await loadCart(country.code);
    if (!cart.lines.length) throw new ApiError(400, "EMPTY_CART");
    const pay = await paymentReadiness();
    const clean = (a: z.infer<typeof addr>) => Object.fromEntries(Object.entries(a).map(([k, v]) => [k, cleanText(String(v), 200)])) as z.infer<typeof addr>;
    try {
      const locale = await getLocale();
      const order = await createOrderFromCart({
        cart,
        email: body.email.toLowerCase(),
        userId: user?.id ?? null,
        locale,
        billing: clean(body.billing),
        shipping: clean(body.shipping),
        note: body.note ? cleanText(body.note, 1000) : undefined,
        mode: pay.effective,
      });
      const c = await cookies();
      c.set("orbit_last_order", order.id, { httpOnly: true, sameSite: "lax", secure: env.secureCookies, path: "/", maxAge: 60 * 60 * 24 * 7 });
      await audit("order.created", { userId: user?.id, entity: "Order", entityId: order.id, details: { number: order.number, mode: pay.effective } });
      let redirectUrl: string | undefined;
      if (pay.effective === "stripe" || pay.effective === "mollie") {
        try {
          const p = await startPayment(pay.effective, { id: order.id, number: order.number, totalCents: order.totalCents, currency: order.currency, email: order.email, locale });
          redirectUrl = p.redirectUrl;
          await db.order.update({ where: { id: order.id }, data: { paymentReference: p.reference } });
        } catch (e) {
          log.error("payment.start_failed", { order: order.number, error: String(e) });
          await db.orderEvent.create({ data: { orderId: order.id, type: "payment", message: "Betaling kon niet gestart worden" } });
        }
      }
      return { number: order.number, redirectUrl };
    } catch (e) {
      if (e instanceof OrderError) throw new ApiError(409, e.message);
      throw e;
    }
  },
);
