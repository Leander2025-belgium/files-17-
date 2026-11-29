import { z } from "zod";
import { route, ApiError } from "@/lib/api";
import { db } from "@/lib/db";
import { randomToken, sha256 } from "@/lib/crypto";
import { audit } from "@/lib/audit";

// Personal API keys for future Orbit devices (shown once, stored hashed). See /api/devices/v1/heartbeat.
export const POST = route({ auth: true, body: z.object({ deviceId: z.string().max(40) }), rate: { limit: 10, windowMs: 600_000 } }, async ({ user, body }) => {
  const d = await db.device.findFirst({ where: { id: body.deviceId, userId: user!.id } });
  if (!d) throw new ApiError(404, "NOT_FOUND");
  const token = `orb_${randomToken(32)}`;
  await db.deviceApiToken.create({ data: { userId: user!.id, deviceId: d.id, tokenHash: sha256(token) } });
  await audit("device.token_created", { userId: user!.id, entity: "Device", entityId: d.id });
  return { token };
});

export const DELETE = route({ auth: true, body: z.object({ id: z.string().max(40) }) }, async ({ user, body }) => {
  await db.deviceApiToken.updateMany({ where: { id: body.id, userId: user!.id }, data: { revokedAt: new Date() } });
  return { ok: true };
});
