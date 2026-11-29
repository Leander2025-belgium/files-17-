import { z } from "zod";
import { route } from "@/lib/api";
import { db } from "@/lib/db";
import { cleanText } from "@/lib/security";
import { audit } from "@/lib/audit";

export const PATCH = route(
  { auth: true, body: z.object({ name: z.string().min(1).max(120), phone: z.string().max(40).optional(), company: z.string().max(160).optional(), vatNumber: z.string().max(40).optional(), locale: z.enum(["nl", "en", "fr", "de"]).optional(), marketingOptIn: z.boolean().optional() }) },
  async ({ user, body }) => {
    // Explicit field mapping (no mass assignment): role, email and security fields can never be changed here.
    await db.user.update({
      where: { id: user!.id },
      data: { name: cleanText(body.name, 120), phone: body.phone ? cleanText(body.phone, 40) : null, company: body.company ? cleanText(body.company, 160) : null, vatNumber: body.vatNumber ? cleanText(body.vatNumber, 40) : null, locale: body.locale ?? undefined, marketingOptIn: body.marketingOptIn ?? undefined },
    });
    await audit("account.profile_updated", { userId: user!.id });
    return { ok: true };
  },
);
