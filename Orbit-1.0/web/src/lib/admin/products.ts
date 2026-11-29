import "server-only";
import { z } from "zod";
import { db } from "../db";
import { queueEmail } from "../email";
import { env } from "../env";
import { PRODUCT_STATUSES } from "../status";

const specGroup = z.object({ group: z.string().max(120), items: z.array(z.object({ label: z.string().max(120), value: z.string().max(300) })).max(60) });
const locTexts = z.object({ tagline: z.string().max(300).optional(), description: z.string().max(5000).optional(), specs: z.array(specGroup).max(30).optional() }).partial();

export const productSchema = z.object({
  slug: z.string().min(1).max(100).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  sku: z.string().min(1).max(60).regex(/^[A-Z0-9-]+$/),
  name: z.string().min(1).max(160),
  tagline: z.string().max(300).nullable().optional(),
  description: z.string().max(5000).nullable().optional(),
  categoryId: z.string().max(40),
  status: z.enum(PRODUCT_STATUSES),
  priceCents: z.number().int().min(0).max(100_000_000),
  priceFrom: z.boolean(),
  costCents: z.number().int().min(0).max(100_000_000),
  compareAtCents: z.number().int().min(0).nullable().optional(),
  stock: z.number().int().min(0).max(1_000_000),
  lowStockAlert: z.number().int().min(0).max(100_000),
  specs: z.array(specGroup).max(30),
  ports: z.array(z.string().max(120)).max(40),
  dimensions: z.string().max(200).nullable().optional(),
  weight: z.string().max(100).nullable().optional(),
  warranty: z.string().max(2000).nullable().optional(),
  layout: z.enum(["standard", "cinematic", "enterprise"]),
  render: z.string().max(60).nullable().optional(),
  featured: z.boolean(),
  sortOrder: z.number().int(),
  seoTitle: z.string().max(200).nullable().optional(),
  seoDescription: z.string().max(320).nullable().optional(),
  isConcept: z.boolean(),
  quoteOnly: z.boolean(),
  translations: z.partialRecord(z.enum(["en", "fr", "de"]), locTexts),
});

/** When a product becomes orderable, everyone on its waitlist is notified once. */
export async function notifyWaitlist(productId: string) {
  const p = await db.product.findUnique({ where: { id: productId } });
  if (!p || !["PREORDER", "IN_STOCK", "COMING_SOON"].includes(p.status)) return 0;
  const entries = await db.waitlistEntry.findMany({ where: { productId, notifiedAt: null }, take: 5000 });
  const statusNl: Record<string, string> = { PREORDER: "Pre-order", IN_STOCK: "Op voorraad", COMING_SOON: "Binnenkort beschikbaar" };
  for (const e of entries) {
    await queueEmail("waitlistAvailable", e.email, { product: p.name, status: statusNl[p.status] ?? p.status, link: `${env.siteUrl}/products/${p.slug}` }, e.locale);
  }
  await db.waitlistEntry.updateMany({ where: { id: { in: entries.map((e) => e.id) } }, data: { notifiedAt: new Date() } });
  return entries.length;
}
