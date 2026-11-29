import { z } from "zod";
import { route, ApiError } from "@/lib/api";
import { db } from "@/lib/db";
import { hashPassword, passwordPolicy, verifyPassword } from "@/lib/auth/password";
import { audit } from "@/lib/audit";
import { createSession } from "@/lib/auth/session";

export const POST = route({ auth: true, body: z.object({ current: z.string().max(200), next: z.string().min(10).max(200) }), rate: { limit: 5, windowMs: 600_000 } }, async ({ user, body }) => {
  if (!(await verifyPassword(body.current, user!.passwordHash))) throw new ApiError(400, "WRONG_PASSWORD");
  if (passwordPolicy(body.next)) throw new ApiError(400, "WEAK_PASSWORD");
  await db.user.update({ where: { id: user!.id }, data: { passwordHash: await hashPassword(body.next) } });
  // Invalidate all other sessions, keep the current device signed in with a fresh session.
  await db.session.deleteMany({ where: { userId: user!.id } });
  await createSession(user!.id);
  await audit("account.password_changed", { userId: user!.id });
  return { ok: true };
});
