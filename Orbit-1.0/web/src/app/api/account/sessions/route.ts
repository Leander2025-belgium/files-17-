import { route } from "@/lib/api";
import { db } from "@/lib/db";
import { destroySession } from "@/lib/auth/session";
import { audit } from "@/lib/audit";

export const DELETE = route({ auth: true }, async ({ user }) => {
  await db.session.deleteMany({ where: { userId: user!.id } });
  await destroySession();
  await audit("account.sessions_revoked", { userId: user!.id });
  return { ok: true };
});
