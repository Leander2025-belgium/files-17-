import Link from "next/link";
import { getT, getCountryCode } from "@/lib/i18n/server";
import { tr } from "@/lib/i18n";
import { db } from "@/lib/db";
import { getCompareProducts, getCountry, listProducts } from "@/lib/catalog";
import { getLocalizedContent } from "@/lib/settings";
import { OrbitStage } from "@/components/product/orbit-stage";
import { ProductCard } from "@/components/shop/product-card";
import { CompareWidget } from "@/components/home/compare";

/** Landing page for a product line (category). */
export async function LinePage({ category, heroSlug, bodyKey, dark = false }: { category: string; heroSlug: string; bodyKey: string; dark?: boolean }) {
  const { t, locale } = await getT();
  const country = await getCountry(await getCountryCode());
  const cat = await db.category.findUnique({ where: { slug: category } });
  const [products, compare, sections] = await Promise.all([
    listProducts({ category }, locale, country),
    getCompareProducts(locale, country),
    getLocalizedContent<Record<string, string>>("home.sections", locale),
  ]);
  const hero = products.find((p) => p.slug === heroSlug) ?? products[0];
  const lineCompare = compare.filter((c) => c.category === category);
  const name = cat ? tr(cat, "name", locale) : category;
  const tagline = cat ? tr(cat, "tagline", locale) : "";
  return (
    <div className={dark ? "dark bg-void text-fg" : ""}>
      <section className="relative isolate overflow-hidden">
        <div className="shell grid min-h-[80svh] items-center gap-10 py-16 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <div>
            <h1 className="type-display text-display-lg">{name}</h1>
            <p className="type-wide mt-4 text-display-sm">{tagline}</p>
            {sections[bodyKey] && <p className="mt-5 max-w-lg text-[17px] text-muted">{sections[bodyKey]}</p>}
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="#models" className="btn-primary">{t.nav.allProducts}</a>
              {lineCompare.length > 1 && <a href="#compare" className="btn-secondary">{t.nav.compareModels}</a>}
            </div>
            <p className="mt-8 max-w-md text-xs text-muted">{t.common.conceptNotice}</p>
          </div>
          {hero && <OrbitStage src={hero.image} alt={hero.name} priority className="mx-auto w-full max-w-3xl" />}
        </div>
      </section>
      <section id="models" className="shell scroll-mt-20 py-16">
        <h2 className="type-wide mb-8 text-3xl">{t.nav.allProducts}</h2>
        <div className={`grid gap-5 sm:grid-cols-2 ${products.length >= 3 ? "lg:grid-cols-3" : ""} ${products.length === 4 ? "xl:grid-cols-4" : ""}`}>
          {products.map((p, i) => <ProductCard key={p.id} p={p} priority={i < 2} />)}
        </div>
      </section>
      {lineCompare.length > 1 && (
        <section id="compare" className="shell scroll-mt-20 py-16">
          <h2 className="type-display text-display-md">{t.home.compareTitle}</h2>
          <div className="mt-10"><CompareWidget products={lineCompare} initial={lineCompare.map((c) => c.slug)} max={Math.min(3, lineCompare.length)} /></div>
        </section>
      )}
      <section className="shell py-16">
        <div className="panel flex flex-col items-start justify-between gap-6 p-8 sm:flex-row sm:items-center">
          <div>
            <h2 className="type-wide text-2xl">{t.ecosystem.title}</h2>
            <p className="mt-1 text-muted">{t.ecosystem.subtitle}</p>
          </div>
          <Link href="/ecosystem" className="btn-secondary">{t.common.discover}</Link>
        </div>
      </section>
    </div>
  );
}
