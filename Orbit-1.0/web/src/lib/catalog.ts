import "server-only";
import type { Prisma } from "@prisma/client";
import { db } from "./db";
import { tr } from "./i18n";
import { regross } from "./money";
import { getSetting } from "./settings";
import { isPurchasable, canJoinWaitlist, canRequestQuote } from "./status";

export type CountryInfo = {
  code: string;
  name: string;
  vatRate: number;
  currency: string;
  shippingCents: number;
  freeShippingFromCents: number | null;
};

export async function getCountries(): Promise<CountryInfo[]> {
  const rows = await db.country.findMany({ where: { enabled: true }, orderBy: [{ sortOrder: "asc" }, { name: "asc" }] });
  return rows.map((c) => ({
    code: c.code,
    name: c.name,
    vatRate: Number(c.vatRate),
    currency: c.currency,
    shippingCents: c.shippingCents,
    freeShippingFromCents: c.freeShippingFromCents,
  }));
}

export async function getCountry(code: string): Promise<CountryInfo> {
  const all = await getCountries();
  return (
    all.find((c) => c.code === code) ??
    all.find((c) => c.code === "BE") ??
    all[0] ?? { code: "BE", name: "België", vatRate: 21, currency: "EUR", shippingCents: 0, freeShippingFromCents: null }
  );
}

export async function baseVat() {
  return Number(await getSetting<number>("shop.baseVatRate")) || 21;
}

export const productInclude = {
  category: true,
  media: { orderBy: { sortOrder: "asc" } },
} satisfies Prisma.ProductInclude;

type ProductWithMedia = Prisma.ProductGetPayload<{ include: typeof productInclude }>;

export function productImage(p: { render: string | null; media?: { type: string; url: string }[] }) {
  const img = p.media?.find((m) => m.type === "IMAGE");
  if (img) return img.url;
  return `/products/renders/${p.render || "generic"}.svg`;
}

export type ProductCard = {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  category: string;
  categoryName: string;
  status: string;
  priceCents: number;
  priceFrom: boolean;
  image: string;
  purchasable: boolean;
  waitlist: boolean;
  quote: boolean;
  isConcept: boolean;
  specs: { label: string; value: string }[];
  featured: boolean;
};

export type SpecGroup = { group: string; items: { label: string; value: string }[] };

export function localizedSpecs(p: { specs: unknown; translations: unknown }, locale: string): SpecGroup[] {
  const t = (p.translations as Record<string, { specs?: SpecGroup[] }> | null)?.[locale]?.specs;
  const list = (Array.isArray(t) && t.length ? t : p.specs) as SpecGroup[];
  return Array.isArray(list) ? list : [];
}

export function flatSpecs(p: { specs: unknown; translations: unknown }, locale: string) {
  return localizedSpecs(p, locale).flatMap((g) => g.items);
}

export function toCard(p: ProductWithMedia, locale: string, bv: number, country: CountryInfo): ProductCard {
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    tagline: tr(p, "tagline", locale),
    category: p.category.slug,
    categoryName: tr(p.category, "name", locale),
    status: p.status,
    priceCents: regross(p.priceCents, bv, country.vatRate),
    priceFrom: p.priceFrom,
    image: productImage(p),
    purchasable: isPurchasable(p),
    waitlist: canJoinWaitlist(p),
    quote: canRequestQuote(p),
    isConcept: p.isConcept,
    specs: flatSpecs(p, locale).slice(0, 4),
    featured: p.featured,
  };
}

export type CatalogFilter = {
  category?: string;
  status?: string;
  orderable?: boolean;
  maxPrice?: number;
  q?: string;
  sort?: "featured" | "price-asc" | "price-desc" | "name";
  featured?: boolean;
  take?: number;
};

export async function listProducts(f: CatalogFilter, locale: string, country: CountryInfo) {
  const bv = await baseVat();
  const where: Prisma.ProductWhereInput = { category: { visible: true } };
  if (f.category) where.category = { slug: f.category, visible: true };
  if (f.status) where.status = f.status as Prisma.EnumProductStatusFilter["equals"];
  if (f.orderable) where.status = { in: ["PREORDER", "IN_STOCK"] };
  if (f.featured) where.featured = true;
  if (f.q) {
    const q = f.q.slice(0, 80);
    where.OR = [
      { name: { contains: q, mode: "insensitive" } },
      { tagline: { contains: q, mode: "insensitive" } },
      { description: { contains: q, mode: "insensitive" } },
      { sku: { contains: q, mode: "insensitive" } },
      { category: { name: { contains: q, mode: "insensitive" } } },
    ];
  }
  const orderBy: Prisma.ProductOrderByWithRelationInput[] =
    f.sort === "price-asc"
      ? [{ priceCents: "asc" }]
      : f.sort === "price-desc"
        ? [{ priceCents: "desc" }]
        : f.sort === "name"
          ? [{ name: "asc" }]
          : [{ category: { sortOrder: "asc" } }, { sortOrder: "asc" }];
  const rows = await db.product.findMany({ where, orderBy, include: productInclude, take: f.take ?? 200 });
  let cards = rows.map((p) => toCard(p, locale, bv, country));
  if (f.orderable) cards = cards.filter((c) => c.purchasable);
  if (f.maxPrice) cards = cards.filter((c) => c.priceCents <= f.maxPrice! * 100);
  return cards;
}

export async function getProductDetail(slug: string) {
  return db.product.findUnique({
    where: { slug },
    include: {
      category: true,
      media: { orderBy: { sortOrder: "asc" } },
      options: { where: { available: true }, orderBy: [{ group: "asc" }, { sortOrder: "asc" }] },
      faqs: { where: { published: true }, orderBy: { sortOrder: "asc" } },
      downloads: { where: { published: true }, orderBy: { createdAt: "desc" } },
      compatibleTo: { include: productInclude, take: 6 },
    },
  });
}

export async function getNavCategories(locale: string, country: CountryInfo) {
  const bv = await baseVat();
  const cats = await db.category.findMany({
    where: { visible: true, showInNav: true, isFuture: false },
    orderBy: { sortOrder: "asc" },
    include: { products: { include: productInclude, orderBy: { sortOrder: "asc" } } },
  });
  return cats.map((c) => ({
    slug: c.slug,
    name: tr(c, "name", locale),
    tagline: tr(c, "tagline", locale),
    products: c.products.map((p) => toCard({ ...p, category: c }, locale, bv, country)),
  }));
}

export async function getCompareProducts(locale: string, country: CountryInfo) {
  const bv = await baseVat();
  const rows = await db.product.findMany({
    where: { category: { visible: true, isFuture: false } },
    include: productInclude,
    orderBy: [{ category: { sortOrder: "asc" } }, { sortOrder: "asc" }],
  });
  return rows.map((p) => ({
    slug: p.slug,
    name: p.name,
    category: p.category.slug,
    categoryName: tr(p.category, "name", locale),
    image: productImage(p),
    priceCents: regross(p.priceCents, bv, country.vatRate),
    priceFrom: p.priceFrom,
    status: p.status,
    specs: localizedSpecs(p, locale),
  }));
}
