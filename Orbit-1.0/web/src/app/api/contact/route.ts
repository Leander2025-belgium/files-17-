import { z } from "zod";
import { route } from "@/lib/api";
import { db } from "@/lib/db";
import { cleanText } from "@/lib/security";

export const POST = route(
  { body: z.object({ name: z.string().min(1).max(120), email: z.string().email().max(200), subject: z.string().min(1).max(200), body: z.string().min(2).max(5000), website: z.string().max(200).optional() }), rate: { limit: 4, windowMs: 600_000 } },
  async ({ body }) => {
    if (body.website) return { ok: true }; // honeypot triggered: silently drop
    await db.contactMessage.create({ data: { name: cleanText(body.name, 120), email: body.email.toLowerCase(), subject: cleanText(body.subject, 200), body: cleanText(body.body, 5000) } });
    return { ok: true };
  },
);
