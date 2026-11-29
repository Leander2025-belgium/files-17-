import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getT, getCountryCode } from "@/lib/i18n/server";
import { tr } from "@/lib/i18n";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { baseVat, getCompareProducts, getCountry, getProductDetail, localizedSpecs, productImage, toCard } from "@/lib/catalog";
import { regross, formatMoney } from "@/lib/money";
import { canJoinWaitlist, canRequestQuote, emitsStructuredData, isPurchasable } from "@/lib/status";
import { StatusBadge } from "@/components/ui/status-badge";
import { Gallery } from "@/components/product/gallery";
import { Configurator } from "@/components/product/configurator";
import { EnterpriseConfigurator } from "@/components/product/enterprise-configurator";
import { InterestForm, QuoteForm } from "@/components/product/interest-forms";
import { CompareWidget } from "@/components/home/compare";
import { ProductCard } from "@/components/shop/product-card";
import { OrbitStage } from "@/components/product/orbit-stage";
import { IconDownload } from "@/components/ui/icons";

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const { locale } = await getT();
  const p = await db.product.findUnique({ where: { slug }, include: { media: { orderBy: { sortOrder: "asc" } } } });
  if (!p) return {};
  const img = productImage(p);
  const description = p.seoDescription || tr(p, "description", locale).slice(0, 155);
  return {
    title: p.seoTitle?.replace(/ — Orbit$/, "") || p.name,
    description,
    alternates: { canonical: `/products/${p.slug}` },
    openGraph: { title: p.name, description, images: [img.endsWith(".svg") ? "/og.png" : img] },
  };
}

export default async function ProductPage({ params }: Params) {
  const { slug } = await params;
  const { t, locale } = await getT();
  const p = await getProductDetail(slug);
  if (!p || !p.category.visible) notFound();
  const country = await getCountry(await getCountryCode());
  const bv = await baseVat();
  const price = regross(p.priceCents, bv, country.vatRate);
  const purchasable = isPurchasable(p);
  const waitlist = canJoinWaitlist(p);
  const quote = canRequestQuote(p);
  const specs = localizedSpecs(p, locale);
  const description = tr(p, "description", locale);
  const tagline = tr(p, "tagline", locale);
  const statusLabel = t.status[p.status as keyof typeof t.status];
  const colors = p.options.filter((o) => o.group === "COLOR");
  const highlights = specs.map((g) => g.items[0]).filter(Boolean).slice(0, 4);
  const compare = (await getCompareProducts(locale, country)).filter((c) => c.category === p.category.slug);
  const compatible = p.compatibleTo.map((c) => toCard(c, locale, bv, country));
  const generalFaqs = p.faqs.length ? [] : await db.faq.findMany({ where: { productId: null, published: true }, orderBy: { sortOrder: "asc" }, take: 4 });
  const faqs = [...p.faqs, ...generalFaqs];
  const media = p.media.map((m) => ({ id: m.id, type: m.type, url: m.url, alt: m.alt }));
  const fallback = productImage({ render: p.render, media: [] });
  const gallery = media.length ? (media.some((m) => m.url === fallback) ? media : [{ id: "render", type: "IMAGE", url: fallback, alt: p.name }, ...media]) : [];
  const layout = p.layout;
  const dark = layout === "cinematic" || layout === "enterprise";
  const options = p.options.map((o) => ({ id: o.id, group: o.group, name: o.name, description: o.description, priceDelta: o.priceDelta, isDefault: o.isDefault, swatch: o.swatch }));

  const jsonLd = emitsStructuredData(p)
    ? {
        "@context": "https://schema.org",
        "@type": "Product",
        name: p.name,
        sku: p.sku,
        description,
        image: `${env.siteUrl}${productImage(p)}`,
        brand: { "@type": "Brand", name: "Orbit" },
        offers: {
          "@type": "Offer",
          url: `${env.siteUrl}/products/${p.slug}`,
          priceCurrency: country.currency,
          price: (price / 100).toFixed(2),
          availability: p.status === "PREORDER" ? "https://schema.org/PreOrder" : "https://schema.org/InStock",
        },
      }
    : null;

  const muted = dark ? "text-silver-400" : "text-muted";

  const actions = (
    <div className="space-y-4">
      {purchasable ? (
        <a href="#configure" className="btn-primary">{t.product.configure}</a>
      ) : (
        <>
          <p className={`text-sm ${muted}`}>{t.product.notOrderable}</p>
          {waitlist && (
            <div>
              <p className="mb-2 font-medium">{t.product.interest}</p>
              <p className={`mb-3 text-sm ${muted}`}>{t.product.interestBody}</p>
              <InterestForm productId={p.id} dark={dark} />
            </div>
          )}
        </>
      )}
      {quote && layout !== "enterprise" && <a href="#quote" className={dark ? "btn border border-white/25 text-white hover:border-white/60" : "btn-secondary"}>{t.product.quote}</a>}
    </div>
  );

  return (
    <div className={dark ? "dark bg-void text-fg" : ""}>
      {jsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />}

      <nav aria-label="Breadcrumb" className={`shell pt-6 text-sm ${muted}`}>
        <Link href="/store" className="hover:text-fg">{t.nav.store}</Link>
        <span aria-hidden className="mx-2">/</span>
        <Link href={`/store?category=${p.category.slug}`} className="hover:text-fg">{tr(p.category, "name", locale)}</Link>
      </nav>

      {layout === "cinematic" ? (
        <section className="relative isolate overflow-hidden">
          <div className="light-sweep" aria-hidden />
          <div className="shell pt-14 text-center">
            <StatusBadge status={p.status} label={statusLabel} />
            <h1 className="type-display mt-6 text-display-xl">{p.name.replace(" Extreme Edition", "")}</h1>
            <p className="type-wide mt-2 text-display-sm text-silver-300">{p.name.includes("Extreme") ? "Extreme Edition" : tagline}</p>
            <p className="mx-auto mt-6 max-w-2xl text-[17px] text-silver-400">{description}</p>
          </div>
          <OrbitStage src={fallback} alt={p.name} priority className="mx-auto mt-4 w-full max-w-5xl" sizes="100vw" />
          <div className="shell grid grid-cols-2 gap-y-10 border-y border-white/10 py-14 md:grid-cols-4">
            {highlights.map((h) => (
              <div key={h.label} className="px-2">
                <p className="type-wide text-2xl sm:text-3xl">{h.value}</p>
                <p className="mt-1 text-sm text-silver-400">{h.label}</p>
              </div>
            ))}
          </div>
          <div className="shell flex flex-wrap items-center justify-between gap-6 py-12">
            <p>
              <span className="block text-sm text-silver-400">{p.isConcept ? t.common.indicativePrice : t.common.inclVat}</span>
              <span className="type-wide text-4xl">{p.priceFrom ? `${t.common.from} ` : ""}{formatMoney(price, locale)}</span>
            </p>
            <div className="max-w-md flex-1">{actions}</div>
          </div>
        </section>
      ) : (
        <section className="shell grid gap-10 pb-16 pt-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-center">
          <Gallery name={p.name} media={gallery} fallback={fallback} dark={dark} />
          <div>
            <StatusBadge status={p.status} label={statusLabel} />
            <h1 className="type-display mt-4 text-display-md">{p.name}</h1>
            <p className="type-wide mt-3 text-xl">{tagline}</p>
            <p className={`mt-4 text-[17px] ${muted}`}>{description}</p>
            <p className="mt-6">
              <span className={`block text-sm ${muted}`}>{p.isConcept ? t.common.indicativePrice : t.common.inclVat}</span>
              <span className="type-wide text-3xl">{p.priceFrom ? `${t.common.from} ` : ""}{formatMoney(price, locale)}</span>
              <span className={`ml-2 text-sm ${muted}`}>{t.common.inclVat} ({country.vatRate}%)</span>
            </p>
            {p.isConcept && <p className={`mt-3 text-xs ${muted}`}>{t.common.conceptNotice}</p>}
            <div className="mt-6">{actions}</div>
          </div>
        </section>
      )}

      {layout !== "cinematic" && highlights.length > 0 && (
        <section className={`border-y ${dark ? "border-white/10" : "border-line"}`} aria-label={t.product.highlights}>
          <div className="shell grid grid-cols-2 gap-y-8 py-12 md:grid-cols-4">
            {highlights.map((h) => (
              <div key={h.label}>
                <p className="type-wide text-xl sm:text-2xl">{h.value}</p>
                <p className={`mt-1 text-sm ${muted}`}>{h.label}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {layout === "cinematic" && gallery.length > 1 && (
        <section className="shell py-16"><Gallery name={p.name} media={gallery} fallback={fallback} dark /></section>
      )}

      {layout === "enterprise" ? (
        <section id="quote" className="shell scroll-mt-24 py-20">
          <h2 className="type-display text-display-md">{t.enterprise.title}</h2>
          <p className="mt-3 max-w-2xl text-silver-400">{t.enterprise.body}</p>
          <div className="mt-10"><EnterpriseConfigurator productId={p.id} basePrice={p.priceCents} baseVat={bv} /></div>
        </section>
      ) : (
        options.length > 0 && (
          <section id="configure" className="shell scroll-mt-24 py-20">
            <div className="grid gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
              <div className="lg:sticky lg:top-24 lg:self-start">
                <h2 className="type-display text-display-md">{t.product.configurator}</h2>
                <p className={`mt-3 ${muted}`}>{purchasable ? tagline : t.product.notOrderable}</p>
                <div className="mt-8 hidden lg:block"><OrbitStage src={fallback} alt="" ring={false} sizes="40vw" /></div>
              </div>
              <Configurator productId={p.id} options={options} basePrice={p.priceCents} baseVat={bv} purchasable={purchasable} priceFrom={p.priceFrom} concept={p.isConcept} dark={dark} maxQty={p.status === "IN_STOCK" ? Math.max(1, Math.min(10, p.stock)) : 10} />
            </div>
          </section>
        )
      )}

      <section id="specs" className={`border-t py-20 ${dark ? "border-white/10" : "border-line"}`}>
        <div className="shell grid gap-12 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
          <h2 className="type-display text-display-md">{t.product.specs}</h2>
          <div>
            {specs.map((g) => (
              <div key={g.group} className={`grid gap-4 border-b py-6 sm:grid-cols-[200px_1fr] ${dark ? "border-white/10" : "border-line"}`}>
                <h3 className="font-semibold">{g.group}</h3>
                <dl className="grid gap-3">
                  {g.items.map((it) => (
                    <div key={it.label} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] gap-4">
                      <dt className={muted}>{it.label}</dt>
                      <dd>{it.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            ))}
            <div className={`grid gap-4 border-b py-6 sm:grid-cols-[200px_1fr] ${dark ? "border-white/10" : "border-line"}`}>
              <h3 className="font-semibold">{t.product.overview}</h3>
              <dl className="grid gap-3">
                <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] gap-4"><dt className={muted}>{t.product.dimensions}</dt><dd>{p.dimensions || t.common.tbd}</dd></div>
                <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] gap-4"><dt className={muted}>{t.product.weight}</dt><dd>{p.weight || t.common.tbd}</dd></div>
                <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] gap-4"><dt className={muted}>{t.product.ports}</dt><dd>{(p.ports as string[]).length ? (p.ports as string[]).join(", ") : t.common.tbd}</dd></div>
                <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] gap-4">
                  <dt className={muted}>{t.product.colors}</dt>
                  <dd className="flex flex-wrap gap-3">
                    {colors.length ? colors.map((c) => (
                      <span key={c.id} className="inline-flex items-center gap-2"><span className="h-4 w-4 rounded-full border border-black/10" style={{ background: c.swatch ?? "#888" }} aria-hidden />{c.name}</span>
                    )) : t.common.tbd}
                  </dd>
                </div>
                <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] gap-4"><dt className={muted}>{t.product.availability}</dt><dd>{statusLabel}</dd></div>
              </dl>
            </div>
          </div>
        </div>
      </section>

      {compare.length > 1 && (
        <section className="shell py-20">
          <h2 className="type-display text-display-md">{t.product.compare}</h2>
          <div className="mt-10"><CompareWidget products={compare} initial={[p.slug, ...compare.filter((c) => c.slug !== p.slug).map((c) => c.slug)]} max={Math.min(3, compare.length)} /></div>
        </section>
      )}

      {compatible.length > 0 && (
        <section className="shell py-20">
          <h2 className="type-wide text-3xl">{t.product.accessories}</h2>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{compatible.map((c) => <ProductCard key={c.id} p={c} />)}</div>
        </section>
      )}

      <section className="shell grid gap-12 py-20 lg:grid-cols-2">
        {faqs.length > 0 && (
          <div>
            <h2 className="type-wide text-3xl">{t.product.faq}</h2>
            <div className={`mt-6 divide-y border-y ${dark ? "divide-white/10 border-white/10" : "divide-line border-line"}`}>
              {faqs.map((f) => (
                <details key={f.id} className="group py-4">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium">
                    {tr(f, "question", locale)}
                    <span className="text-xl text-accent transition-transform group-open:rotate-45" aria-hidden>+</span>
                  </summary>
                  <p className={`mt-3 ${muted}`}>{tr(f, "answer", locale)}</p>
                </details>
              ))}
            </div>
          </div>
        )}
        <div className="space-y-12">
          <div>
            <h2 className="type-wide text-3xl">{t.product.manuals}</h2>
            {p.downloads.length ? (
              <ul className="mt-6 space-y-2">
                {p.downloads.map((d) => (
                  <li key={d.id}><a href={d.url} className="inline-flex items-center gap-2 link"><IconDownload className="h-4 w-4" />{d.title}{d.version ? ` ${d.version}` : ""}</a></li>
                ))}
              </ul>
            ) : (
              <p className={`mt-4 ${muted}`}>{t.product.manualsEmpty}</p>
            )}
          </div>
          <div>
            <h2 className="type-wide text-3xl">{t.product.warranty}</h2>
            <p className={`mt-4 ${muted}`}>{p.warranty || t.product.warrantyDefault}</p>
            <Link href="/legal/garantiebeleid" className="link mt-2 inline-block text-sm">{t.legal.warranty}</Link>
          </div>
        </div>
      </section>

      {quote && layout !== "enterprise" && (
        <section id="quote" className={`scroll-mt-24 border-t py-20 ${dark ? "border-white/10" : "border-line"}`}>
          <div className="shell max-w-3xl">
            <h2 className="type-wide text-3xl">{t.product.quote}</h2>
            <p className={`mt-2 ${muted}`}>{t.product.quoteBody}</p>
            <div className="mt-8"><QuoteForm productId={p.id} dark={dark} /></div>
          </div>
        </section>
      )}
    </div>
  );
}
