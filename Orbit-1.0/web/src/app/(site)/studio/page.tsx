import type { Metadata } from "next";
import Link from "next/link";
import { getT, getCountryCode } from "@/lib/i18n/server";
import { getCountry, listProducts } from "@/lib/catalog";
import { getLocalizedContent } from "@/lib/settings";
import { OrbitStage } from "@/components/product/orbit-stage";
import { formatMoney } from "@/lib/money";

export const metadata: Metadata = { title: "Orbit Studio", alternates: { canonical: "/studio" } };

export default async function StudioPage() {
  const { t, locale } = await getT();
  const country = await getCountry(await getCountryCode());
  const [products, sections] = await Promise.all([listProducts({ category: "studio" }, locale, country), getLocalizedContent<Record<string, string>>("home.sections", locale)]);
  const hero = products[0];
  return (
    <div className="dark bg-void text-fg">
      <section className="relative isolate overflow-hidden pb-10">
        <div className="light-sweep" aria-hidden />
        <div className="shell pt-20 text-center">
          <h1 className="type-display text-display-xl">Orbit Studio</h1>
          <p className="type-wide mt-4 text-display-sm text-silver-300">{t.home.sections.studio.slogan}</p>
          <p className="mx-auto mt-6 max-w-xl text-[17px] text-silver-400">{sections.studioBody}</p>
        </div>
        {hero && <OrbitStage src={hero.image} alt={hero.name} priority className="mx-auto mt-6 w-full max-w-5xl" sizes="100vw" />}
      </section>
      {products.map((p) => (
        <section key={p.id} className="border-t border-white/10">
          <div className="shell grid gap-10 py-20 lg:grid-cols-2 lg:items-center">
            <div>
              <h2 className="type-display text-display-md">{p.name}</h2>
              <p className="mt-4 max-w-lg text-[17px] text-silver-400">{p.tagline}</p>
              <p className="type-wide mt-8 text-3xl">{formatMoney(p.priceCents, locale)}</p>
              <p className="text-sm text-silver-400">{t.common.indicativePrice}, {t.common.inclVat}</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href={`/products/${p.slug}`} className="btn-primary">{t.common.learnMore}</Link>
                <Link href={`/products/${p.slug}#configure`} className="btn border border-white/25 text-white hover:border-white/60">{t.product.configure}</Link>
              </div>
            </div>
            <dl className="grid grid-cols-2 gap-x-8 gap-y-10">
              {p.specs.map((s) => (
                <div key={s.label}>
                  <dt className="text-sm text-silver-400">{s.label}</dt>
                  <dd className="type-wide mt-1 text-xl sm:text-2xl">{s.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>
      ))}
    </div>
  );
}
