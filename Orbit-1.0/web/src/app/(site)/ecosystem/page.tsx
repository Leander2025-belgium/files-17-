import type { Metadata } from "next";
import Link from "next/link";
import { getT, getCountryCode } from "@/lib/i18n/server";
import { tr } from "@/lib/i18n";
import { db } from "@/lib/db";
import { getCountry, listProducts } from "@/lib/catalog";
import { getLocalizedContent } from "@/lib/settings";
import { EcosystemVisual } from "@/components/home/ecosystem-visual";

export const metadata: Metadata = { title: "Ecosysteem", alternates: { canonical: "/ecosystem" } };

export default async function EcosystemPage() {
  const { t, locale } = await getT();
  const country = await getCountry(await getCountryCode());
  const [all, sections, cats] = await Promise.all([
    listProducts({}, locale, country),
    getLocalizedContent<Record<string, string>>("home.sections", locale),
    db.category.findMany({ where: { visible: true }, orderBy: { sortOrder: "asc" } }),
  ]);
  const img = (slug: string) => all.find((p) => p.slug === slug)?.image ?? "/products/renders/generic.svg";
  const s = t.home.sections;
  const current = cats.filter((c) => !c.isFuture);
  const future = cats.filter((c) => c.isFuture);
  const hrefFor = (slug: string) => ({ "home-server": "/home-server", studio: "/studio", intelligence: "/intelligence", display: "/display" })[slug] ?? `/store?category=${slug}`;
  return (
    <>
      <section className="shell pb-12 pt-20">
        <h1 className="type-display text-display-lg">{t.ecosystem.title}</h1>
        <p className="type-wide mt-4 text-display-sm">{t.ecosystem.subtitle}</p>
        <p className="mt-5 max-w-2xl text-[17px] text-muted">{t.ecosystem.body}</p>
      </section>
      <section className="shell py-12">
        <EcosystemVisual
          centerLabel="Orbit OS"
          nodes={[
            { key: "home", label: s.homeServer.title, body: sections.homeServerBody ?? "", image: img("orbit-home-mini"), href: "/home-server" },
            { key: "studio", label: s.studio.title, body: sections.studioBody ?? "", image: img("orbit-studio-extreme"), href: "/studio" },
            { key: "ai", label: s.intelligence.title, body: sections.intelligenceBody ?? "", image: img("orbit-ai-mini"), href: "/intelligence" },
            { key: "display", label: s.display.title, body: sections.displayBody ?? "", image: img("orbit-display-one"), href: "/display" },
            { key: "os", label: s.os.title, body: sections.osBody ?? "", image: "/products/renders/orbit-os.svg", href: "/os" },
          ]}
        />
      </section>
      <section className="shell py-16">
        <h2 className="type-wide text-3xl">{t.ecosystem.linesTitle}</h2>
        <ul className="mt-8 grid gap-px overflow-hidden rounded-xl3 border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
          {current.map((c) => (
            <li key={c.id} className="bg-bg">
              <Link href={hrefFor(c.slug)} className="block h-full p-6 hover:bg-surface">
                <h3 className="text-lg font-semibold">{tr(c, "name", locale)}</h3>
                <p className="mt-1 text-sm text-muted">{tr(c, "tagline", locale)}</p>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      {future.length > 0 && (
        <section className="shell py-16">
          <h2 className="type-wide text-3xl">{t.shop.futureTitle}</h2>
          <p className="mt-2 max-w-xl text-muted">{t.shop.futureBody}</p>
          <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {future.map((c) => (
              <li key={c.id} className="rounded-2xl border border-dashed border-line p-5">
                <h3 className="font-semibold">{tr(c, "name", locale)}</h3>
                <p className="mt-1 text-sm text-muted">{tr(c, "tagline", locale)}</p>
                <p className="mt-3 text-xs text-muted">{t.status.IN_DEVELOPMENT}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
