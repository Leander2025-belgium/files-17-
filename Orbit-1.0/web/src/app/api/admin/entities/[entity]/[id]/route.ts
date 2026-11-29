import { route, ApiError } from "@/lib/api";
import { ENTITIES } from "@/lib/admin/entities";
import { can } from "@/lib/rbac";
import { audit } from "@/lib/audit";
import { db } from "@/lib/db";
import { queueEmail, notify } from "@/lib/email";
import { clearContentCache } from "@/lib/settings";
import { formatMoney } from "@/lib/money";
import { Prisma } from "@prisma/client";

const RETURN_LABELS: Record<string, string> = { REQUESTED: "Aangevraagd", APPROVED: "Goedgekeurd", RECEIVED: "Ontvangen", REFUNDED: "Terugbetaald", REJECTED: "Afgewezen" };

function resolve(entity: string, role: string) {
  const def = ENTITIES[entity];
  if (!def) throw new ApiError(404, "UNKNOWN_ENTITY");
  if (!can(role, def.permission)) throw new ApiError(403, "FORBIDDEN");
  return def;
}

export const PATCH = route({ auth: true, rate: { limit: 120, windowMs: 60_000 } }, async ({ req, user, params }) => {
  const def = resolve(params.entity, user!.role);
  const raw = (await req.json()) as Record<string, unknown>;
  const data = def.schema.partial().parse(raw);
  // Only persist fields the client actually sent (zod 4 fills defaults even for omitted optional fields).
  const sent = new Set(Object.keys(raw ?? {}));
  const clean = Object.fromEntries(Object.entries(def.transform ? def.transform(data) : data).filter(([k, v]) => v !== undefined && sent.has(k)));
  try {
    await def.delegate().update({ where: { [def.idField ?? "id"]: params.id }, data: clean });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2025") throw new ApiError(404, "NOT_FOUND");
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") throw new ApiError(409, "DUPLICATE");
    throw e;
  }
  await audit(`admin.${params.entity}.update`, { userId: user!.id, entity: params.entity, entityId: params.id, details: { fields: Object.keys(clean) } });
  clearContentCache();

  // Customer communication side-effects
  if (params.entity === "returns" && clean.status) {
    const r = await db.returnRequest.findUnique({ where: { id: params.id }, include: { order: true, user: true } });
    if (r) {
      await queueEmail("returnUpdate", r.order.email, { name: r.user?.name ?? "", number: r.number, status: RETURN_LABELS[String(clean.status)] ?? String(clean.status) }, r.order.locale);
      await notify(r.userId, `Retour ${r.number}`, RETURN_LABELS[String(clean.status)] ?? String(clean.status), "/account/returns");
    }
  }
  if (params.entity === "quotes" && clean.status === "QUOTED") {
    const q = await db.quoteRequest.findUnique({ where: { id: params.id } });
    if (q) await notify(q.userId, `Offerte ${q.number}`, q.quotedCents != null ? formatMoney(q.quotedCents) : "Offerte beschikbaar", "/account/quotes");
  }
  return { ok: true };
});

export const DELETE = route({ auth: true }, async ({ user, params }) => {
  const def = resolve(params.entity, user!.role);
  if (!def.canDelete) throw new ApiError(405, "NOT_ALLOWED");
  try {
    await def.delegate().delete({ where: { [def.idField ?? "id"]: params.id } });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && (e.code === "P2003" || e.code === "P2014")) throw new ApiError(409, "IN_USE");
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2025") throw new ApiError(404, "NOT_FOUND");
    throw e;
  }
  await audit(`admin.${params.entity}.delete`, { userId: user!.id, entity: params.entity, entityId: params.id });
  clearContentCache();
  return { ok: true };
});
