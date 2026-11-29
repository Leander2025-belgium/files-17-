import { z } from "zod";
import { route, ApiError } from "@/lib/api";
import { db } from "@/lib/db";
import { sha256 } from "@/lib/crypto";
import { hashPassword, passwordPolicy } from "@/lib/auth/password";
import { audit } from "@/lib/audit";

export const POST = route({ body: z.object({ token: z.string().min(20).max(100), password: z.string().min(10).max(200) }), rate: { limit: 10, windowMs: 900_000 } }, async ({ body }) => {
  if (passwordPolicy(body.password)) throw new ApiError(400, "WEAK_PASSWORD");
  const row = await db.passwordResetToken.findUnique({ where: { tokenHash: sha256(body.token) } });
  if (!row || row.usedAt || row.expiresAt < new Date()) throw new ApiError(400, "INVALID_TOKEN");
  await db.$transaction([
    db.user.update({ where: { id: row.userId }, data: { passwordHash: await hashPassword(body.password), failedLogins: 0, lockedUntil: null } }),
    db.passwordResetToken.update({ where: { id: row.id }, data: { usedAt: new Date() } }),
    db.session.deleteMany({ where: { userId: row.userId } }),
  ]);
  await audit("auth.password_reset", { userId: row.userId });
  return { ok: true };
});
