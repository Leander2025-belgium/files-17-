import { route } from "@/lib/api";
import { db } from "@/lib/db";
import { getLocale, getCountryCode } from "@/lib/i18n/server";
import { getCountry, listProducts } from "@/lib/catalog";
import { tr } from "@/lib/i18n";

export const GET = route({ rate: { limit: 60, windowMs: 60_000 } }, async ({ req }) => {
  const q = (new URL(req.url).searchParams.get("q") || "").trim().slice(0, 80);
  if (q.length < 2) return { products: [], articles: [] };
  const locale = await getLocale();
  const country = await getCountry(await getCountryCode());
  const products = (await listProducts({ q, take: 8 }, locale, country)).map((p) => ({ slug: p.slug, name: p.name, image: p.image, priceCents: p.priceCents, status: p.status }));
  const arts = await db.article.findMany({
    where: { published: true, OR: [{ title: { contains: q, mode: "insensitive" } }, { body: { contains: q, mode: "insensitive" } }] },
    take: 6,
    orderBy: { publishedAt: "desc" },
  });
  return { products, articles: arts.map((a) => ({ slug: a.slug, title: tr(a, "title", locale), type: a.type })) };
});
