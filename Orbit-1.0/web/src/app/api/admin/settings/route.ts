import { z } from "zod";
import { route, ApiError } from "@/lib/api";
import { setSetting, clearContentCache } from "@/lib/settings";
import { can, type Permission } from "@/lib/rbac";
import { audit } from "@/lib/audit";

const str = (max = 200) => z.string().max(max).transform((v) => v.trim());
const SETTINGS: Record<string, { perm: Permission; schema: z.ZodTypeAny }> = {
  business: {
    perm: "settings.manage",
    schema: z.object({ name: str(), legalForm: str(60), street: str(), postalCode: str(20), city: str(120), country: str(80), enterpriseNumber: str(40), vatNumber: str(40), email: z.union([z.literal(""), z.string().email().max(200)]), phone: str(40), iban: str(40), bic: str(20), court: str(200) }),
  },
  "shop.baseVatRate": { perm: "settings.manage", schema: z.number().min(0).max(50) },
  "shop.orderPrefix": { perm: "settings.manage", schema: z.string().regex(/^[A-Z]{2,6}$/) },
  "shop.invoicePrefix": { perm: "settings.manage", schema: z.string().regex(/^[A-Z]{2,6}$/) },
  "shop.returnWindowDays": { perm: "settings.manage", schema: z.number().int().min(14).max(365) },
  "site.maintenance": { perm: "content.manage", schema: z.boolean() },
  "site.maintenanceMessage": { perm: "content.manage", schema: z.string().max(500) },
};

export const PUT = route({ auth: true, body: z.object({ key: z.string().max(60), value: z.unknown() }) }, async ({ user, body }) => {
  const def = SETTINGS[body.key];
  if (!def) throw new ApiError(404, "UNKNOWN_SETTING");
  if (!can(user!.role, def.perm)) throw new ApiError(403, "FORBIDDEN");
  const value = def.schema.parse(body.value);
  await setSetting(body.key, value);
  clearContentCache();
  await audit("admin.setting.update", { userId: user!.id, entity: "Setting", entityId: body.key });
  return { ok: true };
});
