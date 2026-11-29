import { route } from "@/lib/api";
import { destroySession } from "@/lib/auth/session";
import { audit } from "@/lib/audit";

export const POST = route({}, async ({ user }) => {
  await destroySession();
  if (user) await audit("auth.logout", { userId: user.id });
  return { ok: true };
});
