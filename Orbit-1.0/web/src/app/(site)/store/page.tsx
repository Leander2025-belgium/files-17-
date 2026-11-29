import type { Metadata } from "next";
import Link from "next/link";
import { getT, getCountryCode } from "@/lib/i18n/server";
import { fmt, tr } from "@/lib/i18n";
import { db } from "@/lib/db";
import { getCountry, listProducts, type CatalogFilter } from "@/lib/catalog";
import { ProductCard } from "@/components/shop/product-card";
import { StoreFilters } from "@/components/shop/store-filters";

export const metadata: Metadata = { title: "Store", alternates: { canonical: "/store" } };

type SP = Promise<Record<string, string | undefined>>;

export default async function StorePage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const { t, locale } = await getT();
  const country = await getCountry(await getCountryCode());
  const filter: CatalogFilter = {
    category: sp.category?.slice(0, 40) || undefined,
    q: sp.q?.slice(0, 80) || undefined,
    status: sp.status && sp.status !== "orderable" ? sp.status : undefined,
    orderable: sp.status === "orderable",
    maxPrice: sp.max ? Number(sp.max) || undefined : undefined,
    sort: (["price-asc", "price-desc", "name"].includes(sp.sort ?? "") ? sp.sort : "featured") as CatalogFilter["sort"],
  };
  const validStatus = !filter.status || Object.keys(t.status).includes(filter.status);
  const [products, cats] = await Promise.all([
    validStatus ? listProducts(filter, locale, country) : Promise.resolve([]),
    db.category.findMany({ where: { visible: true }, orderBy: { sortOrder: "asc" } }),
  ]);
  const future = cats.filter((c) => c.isFuture);
  return (
    <div className="shell py-14">
      <h1 className="type-display text-display-lg">{t.shop.title}</h1>
      <p className="mt-3 text-muted">{t.shop.subtitle}</p>
      <p className="mt-1 text-xs text-muted">{fmt(t.shop.pricesShownFor, { country: country.name, vat: country.vatRate })}</p>
      <div className="mt-10">
        <StoreFilters params={{ q: sp.q, category: sp.category, status: sp.status, max: sp.max, sort: sp.sort }} categories={cats.filter((c) => !c.isFuture).map((c) => ({ slug: c.slug, name: tr(c, "name", locale) }))} />
      </div>
      <div className="mt-6 flex items-center justify-between text-sm text-muted">
        <p aria-live="polite">{fmt(t.shop.results, { n: products.length })}</p>
        <div className="flex gap-4">
          <Link href="/store/favorites" className="link">{t.shop.favorites}</Link>
          <Link href="/store/compare" className="link">{t.shop.compare}</Link>
        </div>
      </div>
      <h2 className="sr-only">{t.search.products}</h2>
      {products.length ? (
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((p, i) => <ProductCard key={p.id} p={p} priority={i < 3} />)}
        </div>
      ) : (
        <div className="mt-10 rounded-xl3 border border-dashed border-line p-10 text-center">
          <p className="text-muted">{t.shop.noResults}</p>
          <Link href="/store" className="btn-secondary mt-4">{t.shop.resetFilters}</Link>
        </div>
      )}
      {future.length > 0 && !filter.category && (
        <section className="mt-24">
          <h2 className="type-wide text-3xl">{t.shop.futureTitle}</h2>
          <p className="mt-2 max-w-xl text-muted">{t.shop.futureBody}</p>
          <ul className="mt-8 flex flex-wrap gap-2">
            {future.map((c) => <li key={c.id} className="rounded-full border border-dashed border-line px-4 py-2 text-sm text-muted">{tr(c, "name", locale)}</li>)}
          </ul>
        </section>
      )}
    </div>
  );
}
