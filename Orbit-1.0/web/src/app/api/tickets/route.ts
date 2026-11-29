import { z } from "zod";
import { route, ApiError } from "@/lib/api";
import { db } from "@/lib/db";
import { formattedNumber } from "@/lib/numbering";
import { cleanText } from "@/lib/security";
import { queueEmail } from "@/lib/email";
import { getLocale } from "@/lib/i18n/server";

// Create a ticket (guest or signed in) or reply to one's own ticket.
export const POST = route(
  {
    body: z.object({
      ticketId: z.string().max(40).optional(),
      name: z.string().max(120).optional(),
      email: z.string().email().max(200).optional(),
      subject: z.string().max(200).optional(),
      category: z.enum(["general", "order", "product", "warranty", "technical"]).default("general"),
      serial: z.string().max(60).optional(),
      message: z.string().min(2).max(5000),
    }),
    rate: { limit: 6, windowMs: 600_000 },
  },
  async ({ user, body }) => {
    if (body.ticketId) {
      if (!user) throw new ApiError(401, "UNAUTHORIZED");
      const tk = await db.ticket.findFirst({ where: { id: body.ticketId, userId: user.id } });
      if (!tk) throw new ApiError(404, "NOT_FOUND");
      await db.ticketMessage.create({ data: { ticketId: tk.id, author: user.name, body: cleanText(body.message, 5000) } });
      await db.ticket.update({ where: { id: tk.id }, data: { status: "OPEN" } });
      return { ok: true, number: tk.number };
    }
    const name = user?.name ?? body.name;
    const email = user?.email ?? body.email;
    if (!name || !email || !body.subject) throw new ApiError(400, "VALIDATION");
    const number = await formattedNumber("TCK", "ticket");
    await db.ticket.create({
      data: {
        number, userId: user?.id ?? null, name: cleanText(name, 120), email: email.toLowerCase(), subject: cleanText(body.subject, 200), category: body.category,
        serial: body.serial ? cleanText(body.serial, 60) : null,
        messages: { create: { author: cleanText(name, 120), body: cleanText(body.message, 5000) } },
      },
    });
    await queueEmail("ticketCreated", email, { name, number, subject: body.subject }, await getLocale());
    return { ok: true, number };
  },
);
