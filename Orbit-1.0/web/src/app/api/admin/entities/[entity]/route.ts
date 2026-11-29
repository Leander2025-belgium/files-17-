import { route, ApiError } from "@/lib/api";
import { ENTITIES } from "@/lib/admin/entities";
import { can } from "@/lib/rbac";
import { audit } from "@/lib/audit";
import { clearContentCache } from "@/lib/settings";
import { Prisma } from "@prisma/client";

export const POST = route({ auth: true, rate: { limit: 120, windowMs: 60_000 } }, async ({ req, user, params }) => {
  const def = ENTITIES[params.entity];
  if (!def) throw new ApiError(404, "UNKNOWN_ENTITY");
  if (!can(user!.role, def.permission)) throw new ApiError(403, "FORBIDDEN");
  if (def.canCreate === false) throw new ApiError(405, "NOT_ALLOWED");
  const data = def.schema.parse(await req.json());
  try {
    const row = await def.delegate().create({ data: def.transform ? def.transform(data) : data });
    await audit(`admin.${params.entity}.create`, { userId: user!.id, entity: params.entity, entityId: String(row[def.idField ?? "id"]) });
    clearContentCache();
    return { ok: true, id: row[def.idField ?? "id"] };
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") throw new ApiError(409, "DUPLICATE");
    throw e;
  }
});
