import { z } from "zod";
import { route, ApiError } from "@/lib/api";
import { db } from "@/lib/db";
import { cleanText } from "@/lib/security";

const addr = z.object({
  label: z.string().max(60).optional(), name: z.string().min(1).max(120), company: z.string().max(160).optional(), street: z.string().min(1).max(200),
  postalCode: z.string().min(2).max(20), city: z.string().min(1).max(120), country: z.string().regex(/^[A-Z]{2}$/), phone: z.string().max(40).optional(), isDefault: z.boolean().optional(),
});

export const POST = route({ auth: true, body: addr, rate: { limit: 30, windowMs: 60_000 } }, async ({ user, body }) => {
  const count = await db.address.count({ where: { userId: user!.id } });
  if (count >= 20) throw new ApiError(400, "TOO_MANY");
  const isDefault = body.isDefault || count === 0;
  if (isDefault) await db.address.updateMany({ where: { userId: user!.id }, data: { isDefault: false } });
  const clean = Object.fromEntries(Object.entries(body).map(([k, v]) => [k, typeof v === "string" ? cleanText(v, 200) : v]));
  await db.address.create({ data: { ...(clean as z.infer<typeof addr>), isDefault, userId: user!.id } });
  return { ok: true };
});

export const DELETE = route({ auth: true, body: z.object({ id: z.string().max(40) }) }, async ({ user, body }) => {
  // Scoped by owner: users can only delete their own addresses (no IDOR).
  await db.address.deleteMany({ where: { id: body.id, userId: user!.id } });
  return { ok: true };
});

export const PATCH = route({ auth: true, body: z.object({ id: z.string().max(40) }) }, async ({ user, body }) => {
  const a = await db.address.findFirst({ where: { id: body.id, userId: user!.id } });
  if (!a) throw new ApiError(404, "NOT_FOUND");
  await db.$transaction([db.address.updateMany({ where: { userId: user!.id }, data: { isDefault: false } }), db.address.update({ where: { id: a.id }, data: { isDefault: true } })]);
  return { ok: true };
});
