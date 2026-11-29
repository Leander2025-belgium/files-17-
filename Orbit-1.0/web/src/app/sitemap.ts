import type { MetadataRoute } from "next";
import { db } from "@/lib/db";
import { env } from "@/lib/env";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = env.siteUrl;
  const statics = ["", "/home-server", "/studio", "/intelligence", "/display", "/os", "/ecosystem", "/store", "/support", "/support/status", "/support/downloads", "/support/contact", "/news"];
  try {
    const [products, articles, legal] = await Promise.all([
      db.product.findMany({ where: { category: { visible: true } }, select: { slug: true, updatedAt: true } }),
      db.article.findMany({ where: { published: true }, select: { slug: true, type: true, updatedAt: true } }),
      db.legalPage.findMany({ select: { slug: true, updatedAt: true } }),
    ]);
    return [
      ...statics.map((p) => ({ url: `${base}${p}`, changeFrequency: "weekly" as const, priority: p === "" ? 1 : 0.7 })),
      ...products.map((p) => ({ url: `${base}/products/${p.slug}`, lastModified: p.updatedAt, priority: 0.8 })),
      ...articles.map((a) => ({ url: `${base}${a.type === "NEWS" || a.type === "ANNOUNCEMENT" ? "/news" : "/support/articles"}/${a.slug}`, lastModified: a.updatedAt, priority: 0.5 })),
      ...legal.map((l) => ({ url: `${base}/legal/${l.slug}`, lastModified: l.updatedAt, priority: 0.2 })),
    ];
  } catch {
    return statics.map((p) => ({ url: `${base}${p}` }));
  }
}
