import type { Metadata } from "next";
import Link from "next/link";
import { getT, getCountryCode } from "@/lib/i18n/server";
import { fmt, tr } from "@/lib/i18n";
import { db } from "@/lib/db";
import { getCountry, listProducts } from "@/lib/catalog";
import { ProductCard } from "@/components/shop/product-card";

export const metadata: Metadata = { title: "Zoeken", robots: { index: false } };

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const q = ((await searchParams).q ?? "").trim().slice(0, 80);
  const { t, locale } = await getT();
  const country = await getCountry(await getCountryCode());
  const [products, articles] = q.length >= 2
    ? await Promise.all([
        listProducts({ q }, locale, country),
        db.article.findMany({ where: { published: true, OR: [{ title: { contains: q, mode: "insensitive" } }, { body: { contains: q, mode: "insensitive" } }] }, take: 20 }),
      ])
    : [[], []];
  return (
    <div className="shell py-14">
      <h1 className="type-display text-display-md">{q ? fmt(t.search.resultsFor, { q }) : t.search.title}</h1>
      <form action="/search" className="mt-6 flex max-w-xl gap-3" role="search">
        <label htmlFor="s-q" className="sr-only">{t.search.placeholder}</label>
        <input id="s-q" name="q" defaultValue={q} placeholder={t.search.placeholder} className="field !rounded-full" maxLength={80} />
        <button className="btn-primary">{t.common.search}</button>
      </form>
      {q && !products.length && !articles.length && <p className="mt-10 text-muted">{fmt(t.search.noResults, { q })}</p>}
      {products.length > 0 && (
        <section className="mt-12">
          <h2 className="type-wide text-2xl">{t.search.products}</h2>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{products.map((p) => <ProductCard key={p.id} p={p} />)}</div>
        </section>
      )}
      {articles.length > 0 && (
        <section className="mt-12">
          <h2 className="type-wide text-2xl">{t.search.articles}</h2>
          <ul className="mt-6 divide-y divide-line border-y border-line">
            {articles.map((a) => (
              <li key={a.id}><Link href={a.type === "NEWS" || a.type === "ANNOUNCEMENT" ? `/news/${a.slug}` : `/support/articles/${a.slug}`} className="block py-4 hover:text-accent"><span className="font-medium">{tr(a, "title", locale)}</span><span className="block text-sm text-muted">{tr(a, "excerpt", locale)}</span></Link></li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
