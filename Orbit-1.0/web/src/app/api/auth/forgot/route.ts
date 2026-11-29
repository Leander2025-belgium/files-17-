import { z } from "zod";
import { route } from "@/lib/api";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { randomToken, sha256 } from "@/lib/crypto";
import { queueEmail } from "@/lib/email";
import { audit } from "@/lib/audit";

// Always answers the same way, so it cannot be used to discover registered addresses.
export const POST = route({ body: z.object({ email: z.string().email().max(200) }), rate: { limit: 5, windowMs: 900_000 } }, async ({ body }) => {
  const user = await db.user.findUnique({ where: { email: body.email.toLowerCase().trim() } });
  if (user && !user.anonymizedAt) {
    const token = randomToken(32);
    await db.passwordResetToken.create({ data: { userId: user.id, tokenHash: sha256(token), expiresAt: new Date(Date.now() + 60 * 60_000) } });
    await queueEmail("passwordReset", user.email, { name: user.name, link: `${env.siteUrl}/account/reset?token=${token}` }, user.locale);
    await audit("auth.reset_requested", { userId: user.id });
  }
  return { ok: true };
});
