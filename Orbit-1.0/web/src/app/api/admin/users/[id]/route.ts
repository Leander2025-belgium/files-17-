import { z } from "zod";
import { route, ApiError } from "@/lib/api";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";

export const PATCH = route(
  { permission: "users.manage", body: z.object({ role: z.enum(["CUSTOMER", "SUPPORT", "EDITOR", "MANAGER", "ADMIN"]).optional(), locked: z.boolean().optional(), reset2fa: z.boolean().optional() }) },
  async ({ user, body, params }) => {
    const target = await db.user.findUnique({ where: { id: params.id } });
    if (!target) throw new ApiError(404, "NOT_FOUND");
    if (body.role && target.id === user!.id) throw new ApiError(400, "CANNOT_CHANGE_OWN_ROLE");
    if (body.role && target.role === "ADMIN" && body.role !== "ADMIN" && (await db.user.count({ where: { role: "ADMIN", anonymizedAt: null } })) <= 1) throw new ApiError(400, "LAST_ADMIN");
    if (body.locked && target.id === user!.id) throw new ApiError(400, "CANNOT_LOCK_SELF");
    await db.user.update({
      where: { id: target.id },
      data: {
        ...(body.role ? { role: body.role } : {}),
        ...(body.locked !== undefined ? { lockedUntil: body.locked ? new Date("2999-01-01") : null, failedLogins: 0 } : {}),
        ...(body.reset2fa ? { totpEnabled: false, totpSecret: null, recoveryCodes: [] } : {}),
      },
    });
    if (body.locked || body.role) await db.session.deleteMany({ where: { userId: target.id } });
    await audit("admin.user.update", { userId: user!.id, entity: "User", entityId: target.id, details: body });
    return { ok: true };
  },
);
