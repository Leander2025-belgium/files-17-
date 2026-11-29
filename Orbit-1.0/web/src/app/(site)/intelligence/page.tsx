import type { Metadata } from "next";
import Image from "next/image";
import { getT, getCountryCode } from "@/lib/i18n/server";
import { getCountry, listProducts } from "@/lib/catalog";
import { env } from "@/lib/env";
import { AiDemo } from "@/components/ai/ai-demo";
import { OrbitStage } from "@/components/product/orbit-stage";
import { ProductCard } from "@/components/shop/product-card";

export const metadata: Metadata = { title: "Orbit Intelligence", alternates: { canonical: "/intelligence" } };

const MODULES = ["chat", "code", "create", "voice", "search", "memory", "agent", "docs", "control"] as const;

export default async function IntelligencePage() {
  const { t, locale } = await getT();
  const country = await getCountry(await getCountryCode());
  const products = await listProducts({ category: "intelligence" }, locale, country);
  return (
    <div className="dark bg-void text-fg">
      <section className="relative isolate overflow-hidden bg-[radial-gradient(90%_70%_at_70%_40%,#0B2557_0%,#02060F_60%,#000_100%)]">
        <div className="shell grid min-h-[82svh] items-center gap-10 py-16 lg:grid-cols-2">
          <div>
            <h1 className="type-display text-display-lg">{t.ai.title}</h1>
            <p className="type-wide mt-4 text-display-sm text-silver-300">{t.ai.subtitle}</p>
            <p className="mt-5 max-w-lg text-[17px] text-silver-400">{t.ai.body}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="#demo" className="btn-primary">{t.ai.demoTitle}</a>
              <a href="#hardware" className="btn border border-white/25 text-white hover:border-white/60">{t.nav.allProducts}</a>
            </div>
          </div>
          <OrbitStage src={products.find((p) => p.slug === "orbit-ai-ultra")?.image ?? "/products/renders/ai-ultra.svg"} alt="Orbit AI Ultra" priority />
        </div>
      </section>

      <section id="software" className="shell scroll-mt-20 py-20">
        <h2 className="type-display text-display-md">{t.ai.modulesTitle}</h2>
        <ul className="mt-12 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {MODULES.map((m) => (
            <li key={m} className="flex gap-4">
              <Image src={`/icons/apps/${m}.svg`} alt="" width={52} height={52} className="h-[52px] w-[52px] shrink-0" />
              <div>
                <h3 className="font-semibold">Orbit {m.charAt(0).toUpperCase() + m.slice(1)}</h3>
                <p className="mt-1 text-sm text-silver-400">{t.ai.modules[m]}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section id="demo" className="shell scroll-mt-20 py-20">
        <h2 className="type-display text-display-md">{t.ai.demoTitle}</h2>
        <p className="mt-4 max-w-2xl rounded-2xl border border-amber-400/30 bg-amber-400/5 p-4 text-sm text-amber-200">{t.ai.demoNotice}</p>
        <div className="mt-10"><AiDemo provider={env.aiProvider} /></div>
      </section>

      <section id="hardware" className="shell scroll-mt-20 py-20">
        <h2 className="type-display text-display-md">{t.home.sections.intelligence.title}</h2>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">{products.map((p) => <ProductCard key={p.id} p={p} />)}</div>
      </section>
    </div>
  );
}
