import { z } from "zod";
import { route, ApiError } from "@/lib/api";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";
import { cleanText } from "@/lib/security";

// Register an Orbit device by serial number. Only serials known to Orbit (sold, not yet registered) can be linked.
export const POST = route({ auth: true, body: z.object({ serial: z.string().min(4).max(60), nickname: z.string().max(60).optional() }), rate: { limit: 10, windowMs: 600_000 } }, async ({ user, body }) => {
  const sn = await db.serialNumber.findUnique({ where: { serial: body.serial.trim().toUpperCase() }, include: { device: true } });
  if (!sn || sn.device || sn.status === "RETIRED") throw new ApiError(404, "SERIAL_UNKNOWN");
  await db.device.create({ data: { userId: user!.id, serialId: sn.id, nickname: body.nickname ? cleanText(body.nickname, 60) : null } });
  await audit("device.registered", { userId: user!.id, entity: "SerialNumber", entityId: sn.id });
  return { ok: true };
});

export const DELETE = route({ auth: true, body: z.object({ id: z.string().max(40) }) }, async ({ user, body }) => {
  await db.device.deleteMany({ where: { id: body.id, userId: user!.id } });
  return { ok: true };
});
