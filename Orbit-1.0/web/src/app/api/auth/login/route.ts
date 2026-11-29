import { z } from "zod";
import { route, ApiError } from "@/lib/api";
import { db } from "@/lib/db";
import { verifyPassword, hashPassword } from "@/lib/auth/password";
import { createSession } from "@/lib/auth/session";
import { audit } from "@/lib/audit";
import { rateLimit } from "@/lib/security";

const MAX_FAILS = 5;
const LOCK_MS = 15 * 60_000;
let dummyHash: string | null = null;

export const POST = route(
  { body: z.object({ email: z.string().email().max(200), password: z.string().min(1).max(200) }), rate: { limit: 20, windowMs: 600_000 } },
  async ({ body }) => {
    const email = body.email.toLowerCase().trim();
    if (!rateLimit(`login-email:${email}`, 10, 600_000).ok) throw new ApiError(429, "RATE_LIMITED");
    const user = await db.user.findUnique({ where: { email } });
    if (!user || user.anonymizedAt) {
      // Constant-time-ish: hash anyway so response time does not reveal whether the account exists.
      dummyHash ??= await hashPassword("orbit-dummy-password");
      await verifyPassword(body.password, dummyHash);
      await audit("auth.login_failed", { details: { reason: "unknown_email" } });
      throw new ApiError(401, "INVALID_LOGIN");
    }
    if (user.lockedUntil && user.lockedUntil > new Date()) throw new ApiError(423, "LOCKED");
    const ok = await verifyPassword(body.password, user.passwordHash);
    if (!ok) {
      const fails = user.failedLogins + 1;
      await db.user.update({ where: { id: user.id }, data: { failedLogins: fails >= MAX_FAILS ? 0 : fails, lockedUntil: fails >= MAX_FAILS ? new Date(Date.now() + LOCK_MS) : null } });
      await audit("auth.login_failed", { userId: user.id, details: { fails } });
      if (fails >= MAX_FAILS) {
        await audit("auth.locked", { userId: user.id });
        throw new ApiError(423, "LOCKED");
      }
      throw new ApiError(401, "INVALID_LOGIN");
    }
    await db.user.update({ where: { id: user.id }, data: { failedLogins: 0, lockedUntil: null } });
    if (user.totpEnabled) {
      await createSession(user.id, { pending2fa: true });
      return { twoFactor: true };
    }
    await createSession(user.id);
    await db.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
    await audit("auth.login", { userId: user.id });
    return { ok: true, role: user.role };
  },
);
