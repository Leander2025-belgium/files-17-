import Link from "next/link";
import { getT, getCountryCode } from "@/lib/i18n/server";
import { tr } from "@/lib/i18n";
import { db } from "@/lib/db";
import { getCountry, getCompareProducts, listProducts } from "@/lib/catalog";
import { getLocalizedContent } from "@/lib/settings";
import { Hero } from "@/components/home/hero";
import { ProductLine } from "@/components/home/product-line";
import { CompareWidget } from "@/components/home/compare";
import { EcosystemVisual } from "@/components/home/ecosystem-visual";
import { Newsletter } from "@/components/home/newsletter";
import { ProductCard } from "@/components/shop/product-card";
import { IconCpu, IconLock, IconShield, IconGlobe } from "@/components/ui/icons";

export default async function HomePage() {
  const { t, locale } = await getT();
  const country = await getCountry(await getCountryCode());
  const [hero, banner, sections, all, compare, news] = await Promise.all([
    getLocalizedContent<{ title: string; subtitle: string; body: string }>("home.hero", locale),
    getLocalizedContent<{ enabled: boolean; text: string; link: string; linkText: string }>("home.banner", locale),
    getLocalizedContent<Record<string, string>>("home.sections", locale),
    listProducts({}, locale, country),
    getCompareProducts(locale, country),
    db.article.findMany({ where: { published: true, type: { in: ["NEWS", "ANNOUNCEMENT"] } }, orderBy: { publishedAt: "desc" }, take: 3 }),
  ]);
  const by = (cat: string) => all.filter((p) => p.category === cat);
  const img = (slug: string) => all.find((p) => p.slug === slug)?.image ?? "/products/renders/generic.svg";
  const featured = all.filter((p) => p.featured).slice(0, 6);
  const s = t.home.sections;
  const privacyIcons = [IconLock, IconCpu, IconShield, IconGlobe];

  return (
    <>
      {banner.enabled !== false && banner.text && (
        <div className="border-b border-line bg-surface text-center text-sm">
          <p className="shell py-2.5 text-muted">
            {banner.text}{" "}
            {banner.link && <Link href={banner.link} className="link">{banner.linkText}</Link>}
          </p>
        </div>
      )}

      <Hero
        title={hero.title || t.home.heroTitle}
        subtitle={hero.subtitle || t.home.heroSubtitle}
        body={hero.body || t.home.heroBody}
        cta={t.home.heroCta}
        secondary={t.home.heroSecondary}
        images={[
          { src: img("orbit-home-pro"), alt: "Orbit Home Pro" },
          { src: img("orbit-display-pro"), alt: "Orbit Display Pro" },
          { src: img("orbit-ai-mini"), alt: "Orbit AI Mini" },
        ]}
      />

      <ProductLine id="home-server" theme="graphite" title={s.homeServer.title} slogan={s.homeServer.slogan} body={sections.homeServerBody} href="/home-server" learnMore={t.common.learnMore}
        secondaryHref="/store?category=home-server" secondaryLabel={t.nav.shopLine} image={img("orbit-home-pro")} imageAlt="Orbit Home Pro" products={by("home-server")} locale={locale} fromLabel={t.common.from} />

      <ProductLine id="studio" theme="black" title={s.studio.title} slogan={s.studio.slogan} body={sections.studioBody} href="/studio" learnMore={t.common.learnMore}
        secondaryHref="/products/orbit-studio-extreme" secondaryLabel={t.product.configure} image={img("orbit-studio-extreme")} imageAlt="Orbit Studio Extreme Edition" locale={locale} fromLabel={t.common.from} reverse />

      <ProductLine id="intelligence" theme="deep" title={s.intelligence.title} slogan={s.intelligence.slogan} body={sections.intelligenceBody} href="/intelligence" learnMore={t.common.learnMore}
        secondaryHref="/intelligence#demo" secondaryLabel={t.ai.demoTitle} image={img("orbit-ai-ultra")} imageAlt="Orbit AI Ultra" products={by("intelligence")} locale={locale} fromLabel={t.common.from} />

      <ProductLine id="display" theme="silver" title={s.display.title} slogan={s.display.slogan} body={sections.displayBody} href="/display" learnMore={t.common.learnMore}
        secondaryHref="/store?category=display" secondaryLabel={t.nav.shopLine} image={img("orbit-display-ultra")} imageAlt="Orbit Display Ultra" products={by("display")} locale={locale} fromLabel={t.common.from} reverse />

      <ProductLine id="os" theme="os" title={s.os.title} slogan={s.os.slogan} body={sections.osBody} href="/os" learnMore={t.common.learnMore}
        secondaryHref="/os#demo" secondaryLabel={t.os.demoTitle} image="/products/renders/orbit-os.svg" imageAlt="Orbit OS" locale={locale} fromLabel={t.common.from} />

      <section className="shell py-24" aria-labelledby="compare-title">
        <h2 id="compare-title" className="type-display text-display-md">{t.home.compareTitle}</h2>
        <p className="mt-3 max-w-xl text-muted">{t.home.compareBody}</p>
        <div className="mt-10">
          <CompareWidget products={compare} initial={["orbit-home-mini", "orbit-home-pro", "orbit-home-ultra"]} />
        </div>
      </section>

      <section className="border-y border-line bg-surface/50 py-24" aria-labelledby="eco-title">
        <div className="shell">
          <h2 id="eco-title" className="type-display max-w-3xl text-display-md">{t.home.ecosystemTitle}</h2>
          <p className="mt-4 max-w-2xl text-[17px] text-muted">{t.home.ecosystemBody}</p>
          <div className="mt-12">
            <EcosystemVisual
              centerLabel="Orbit OS"
              nodes={[
                { key: "home", label: s.homeServer.title, body: sections.homeServerBody ?? "", image: img("orbit-home-mini"), href: "/home-server" },
                { key: "studio", label: s.studio.title, body: sections.studioBody ?? "", image: img("orbit-studio-extreme"), href: "/studio" },
                { key: "ai", label: s.intelligence.title, body: sections.intelligenceBody ?? "", image: img("orbit-ai-mini"), href: "/intelligence" },
                { key: "display", label: s.display.title, body: sections.displayBody ?? "", image: img("orbit-display-one"), href: "/display" },
              ]}
            />
          </div>
        </div>
      </section>

      {featured.length > 0 && (
        <section className="shell py-24" aria-labelledby="featured-title">
          <div className="flex items-end justify-between gap-4">
            <h2 id="featured-title" className="type-display text-display-md">{t.home.featuredTitle}</h2>
            <Link href="/store" className="link hidden sm:inline">{t.nav.allProducts}</Link>
          </div>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((p) => <ProductCard key={p.id} p={p} />)}
          </div>
        </section>
      )}

      {news.length > 0 && (
        <section className="shell pb-24" aria-labelledby="news-title">
          <h2 id="news-title" className="type-wide text-3xl">{t.home.announcementsTitle}</h2>
          <ul className={`mt-8 grid gap-px overflow-hidden rounded-xl3 border border-line bg-line ${news.length === 1 ? "" : news.length === 2 ? "md:grid-cols-2" : "md:grid-cols-3"}`}>
            {news.map((a) => (
              <li key={a.id} className="bg-bg">
                <Link href={`/news/${a.slug}`} className="block h-full p-6 transition-colors hover:bg-surface">
                  <time className="text-xs text-muted" dateTime={a.publishedAt.toISOString()}>{a.publishedAt.toLocaleDateString(locale === "en" ? "en-GB" : `${locale}-BE`, { day: "numeric", month: "long", year: "numeric" })}</time>
                  <h3 className="mt-2 text-lg font-semibold">{tr(a, "title", locale)}</h3>
                  <p className="mt-2 text-sm text-muted">{tr(a, "excerpt", locale)}</p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="bg-void py-24 text-silver-100" aria-labelledby="privacy-title">
        <div className="shell grid gap-12 lg:grid-cols-2">
          <div>
            <h2 id="privacy-title" className="type-display text-display-md">{t.home.privacyTitle}</h2>
            <p className="mt-5 max-w-lg text-[17px] text-silver-400">{t.home.privacyBody}</p>
          </div>
          <ul className="grid gap-8 sm:grid-cols-2">
            {t.home.privacyPoints.map((pt, i) => {
              const Icon = privacyIcons[i % privacyIcons.length];
              return (
                <li key={pt.title}>
                  <Icon className="h-6 w-6 text-electric-300" />
                  <h3 className="mt-3 text-lg font-semibold">{pt.title}</h3>
                  <p className="mt-1 text-silver-400">{pt.body}</p>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <section className="shell py-24" aria-labelledby="newsletter-title">
        <h2 id="newsletter-title" className="type-display text-display-md">{t.home.newsletterTitle}</h2>
        <p className="mt-3 max-w-xl text-muted">{t.home.newsletterBody}</p>
        <Newsletter />
      </section>
    </>
  );
}
