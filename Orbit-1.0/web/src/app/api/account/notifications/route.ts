import { z } from "zod";
import { route } from "@/lib/api";
import { db } from "@/lib/db";

export const POST = route({ auth: true, body: z.object({ id: z.string().max(40).optional(), all: z.boolean().optional() }) }, async ({ user, body }) => {
  await db.notification.updateMany({ where: { userId: user!.id, readAt: null, ...(body.all ? {} : { id: body.id }) }, data: { readAt: new Date() } });
  return { ok: true };
});
