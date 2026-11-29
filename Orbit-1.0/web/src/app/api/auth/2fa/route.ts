import { z } from "zod";
import { route, ApiError } from "@/lib/api";
import { db } from "@/lib/db";
import { createSession, getSession, completePending2fa } from "@/lib/auth/session";
import { verifyTotp } from "@/lib/auth/totp";
import { sha256 } from "@/lib/crypto";
import { audit } from "@/lib/audit";
import { rateLimit } from "@/lib/security";

export const POST = route(
  { body: z.object({ code: z.string().min(6).max(20) }), rate: { limit: 10, windowMs: 600_000 } },
  async ({ body }) => {
    const s = await getSession();
    if (!s || !s.pending2fa) throw new ApiError(401, "NO_PENDING_LOGIN");
    if (!rateLimit(`2fa:${s.userId}`, 6, 600_000).ok) throw new ApiError(429, "RATE_LIMITED");
    const u = s.user;
    const code = body.code.trim().toUpperCase();
    let ok = !!u.totpSecret && verifyTotp(u.totpSecret, code);
    if (!ok && u.recoveryCodes.includes(sha256(code))) {
      ok = true;
      await db.user.update({ where: { id: u.id }, data: { recoveryCodes: u.recoveryCodes.filter((c) => c !== sha256(code)) } });
      await audit("auth.recovery_code_used", { userId: u.id });
    }
    if (!ok) {
      await audit("auth.2fa_failed", { userId: u.id });
      throw new ApiError(401, "INVALID_CODE");
    }
    await completePending2fa(s.id);
    await createSession(u.id);
    await db.user.update({ where: { id: u.id }, data: { lastLoginAt: new Date() } });
    await audit("auth.login", { userId: u.id, details: { twoFactor: true } });
    return { ok: true, role: u.role };
  },
);
