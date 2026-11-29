import { z } from "zod";
import { route, ApiError } from "@/lib/api";
import { db } from "@/lib/db";
import { verifyPassword } from "@/lib/auth/password";
import { audit } from "@/lib/audit";

export const POST = route({ auth: true, body: z.object({ password: z.string().max(200), reason: z.string().max(1000).optional() }), rate: { limit: 3, windowMs: 3_600_000 } }, async ({ user, body }) => {
  if (!(await verifyPassword(body.password, user!.passwordHash))) throw new ApiError(400, "WRONG_PASSWORD");
  const open = await db.deletionRequest.findFirst({ where: { userId: user!.id, status: "PENDING" } });
  if (!open) await db.deletionRequest.create({ data: { userId: user!.id, reason: body.reason } });
  await audit("account.deletion_requested", { userId: user!.id });
  return { ok: true };
});
