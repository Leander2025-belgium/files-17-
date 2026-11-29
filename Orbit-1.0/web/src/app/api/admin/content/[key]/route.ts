import { z } from "zod";
import { route, ApiError } from "@/lib/api";
import { setContent } from "@/lib/settings";
import { audit } from "@/lib/audit";

const loc = (shape: z.ZodRawShape) => z.object({ nl: z.object(shape).partial(), en: z.object(shape).partial().optional(), fr: z.object(shape).partial().optional(), de: z.object(shape).partial().optional() });
const s = (max = 2000) => z.string().max(max);

const SCHEMAS: Record<string, z.ZodTypeAny> = {
  "home.hero": loc({ title: s(80), subtitle: s(200), body: s(600) }),
  "home.banner": loc({ enabled: z.boolean(), text: s(300), link: s(300).refine((v) => v === "" || v.startsWith("/") || v.startsWith("https://"), "Relatieve link of https"), linkText: s(80) }),
  "home.sections": loc({ homeServerBody: s(), studioBody: s(), intelligenceBody: s(), displayBody: s(), osBody: s() }),
  footer: loc({ tagline: s(200), note: s(600) }),
  "nav.items": z.object({
    items: z.array(z.object({ key: z.string().max(40), href: z.string().max(200).refine((v) => v.startsWith("/"), "Moet met / beginnen"), category: z.string().max(60).optional(), visible: z.boolean(), label: z.string().max(60).optional() })).max(12),
  }),
};

export const PUT = route({ permission: "content.manage" }, async ({ req, user, params }) => {
  const schema = SCHEMAS[params.key];
  if (!schema) throw new ApiError(404, "UNKNOWN_KEY");
  const value = schema.parse(await req.json());
  await setContent(params.key, value);
  await audit("admin.content.update", { userId: user!.id, entity: "ContentBlock", entityId: params.key });
  return { ok: true };
});
