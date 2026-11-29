import { z } from "zod";
import QRCode from "qrcode";
import { route, ApiError } from "@/lib/api";
import { db } from "@/lib/db";
import { generateSecret, otpauthUrl, verifyTotp, generateRecoveryCodes } from "@/lib/auth/totp";
import { verifyPassword } from "@/lib/auth/password";
import { sha256 } from "@/lib/crypto";
import { audit } from "@/lib/audit";

// step=setup → new pending secret + QR; step=enable → confirm with a code; step=disable → requires password + code.
export const POST = route(
  { auth: true, body: z.object({ step: z.enum(["setup", "enable", "disable"]), code: z.string().max(20).optional(), password: z.string().max(200).optional() }), rate: { limit: 15, windowMs: 600_000 } },
  async ({ user, body }) => {
    const u = user!;
    if (body.step === "setup") {
      const secret = generateSecret();
      await db.user.update({ where: { id: u.id }, data: { totpPendingSecret: secret } });
      const url = otpauthUrl(secret, u.email);
      return { secret, qr: await QRCode.toDataURL(url, { margin: 1, width: 220 }) };
    }
    if (body.step === "enable") {
      if (!u.totpPendingSecret || !body.code || !verifyTotp(u.totpPendingSecret, body.code)) throw new ApiError(400, "INVALID_CODE");
      const codes = generateRecoveryCodes();
      await db.user.update({ where: { id: u.id }, data: { totpSecret: u.totpPendingSecret, totpPendingSecret: null, totpEnabled: true, recoveryCodes: codes.map(sha256) } });
      await audit("account.2fa_enabled", { userId: u.id });
      return { ok: true, recoveryCodes: codes };
    }
    if (!body.password || !(await verifyPassword(body.password, u.passwordHash))) throw new ApiError(400, "WRONG_PASSWORD");
    if (!u.totpSecret || !body.code || !verifyTotp(u.totpSecret, body.code)) throw new ApiError(400, "INVALID_CODE");
    await db.user.update({ where: { id: u.id }, data: { totpSecret: null, totpEnabled: false, recoveryCodes: [] } });
    await audit("account.2fa_disabled", { userId: u.id });
    return { ok: true };
  },
);
