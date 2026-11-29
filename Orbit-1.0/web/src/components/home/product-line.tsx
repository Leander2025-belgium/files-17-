import Link from "next/link";
import { OrbitStage } from "@/components/product/orbit-stage";
import type { ProductCard } from "@/lib/catalog";
import { formatMoney } from "@/lib/money";

type Theme = "graphite" | "black" | "deep" | "silver" | "os";

const themes: Record<Theme, { section: string; muted: string; secondary: string }> = {
  graphite: { section: "bg-surface text-fg", muted: "text-muted", secondary: "btn-secondary" },
  black: { section: "bg-void text-silver-100", muted: "text-silver-400", secondary: "btn border border-white/25 text-white hover:border-white/60" },
  deep: { section: "bg-[radial-gradient(90%_70%_at_70%_40%,#0B2557_0%,#02060F_60%,#000_100%)] text-silver-100", muted: "text-silver-400", secondary: "btn border border-white/25 text-white hover:border-white/60" },
  silver: { section: "bg-gradient-to-b from-silver-100 to-silver-200 text-graphite-800", muted: "text-silver-500", secondary: "btn border border-graphite-800/25 text-graphite-800 hover:border-graphite-800/60" },
  os: { section: "bg-graphite-900 text-silver-100", muted: "text-silver-400", secondary: "btn border border-white/25 text-white hover:border-white/60" },
};

type Props = {
  id: string;
  theme: Theme;
  title: string;
  slogan: string;
  body?: string;
  href: string;
  learnMore: string;
  secondaryHref?: string;
  secondaryLabel?: string;
  image: string;
  imageAlt: string;
  products?: ProductCard[];
  locale: string;
  fromLabel: string;
  reverse?: boolean;
};

/** A full-screen product stage on the homepage. */
export function ProductLine(p: Props) {
  const th = themes[p.theme];
  return (
    <section id={p.id} className={`relative isolate overflow-hidden ${th.section}`} aria-labelledby={`${p.id}-title`}>
      {p.theme === "black" && <div className="light-sweep" aria-hidden />}
      <div className={`shell grid min-h-[92svh] items-center gap-6 py-20 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] ${p.reverse ? "lg:[&>*:first-child]:order-2" : ""}`}>
        <div className="relative z-10 max-w-xl">
          <h2 id={`${p.id}-title`} className="type-display text-display-lg">{p.title}</h2>
          <p className="type-wide mt-4 text-display-sm">{p.slogan}</p>
          {p.body && <p className={`mt-5 text-[17px] ${th.muted}`}>{p.body}</p>}
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href={p.href} className="btn-primary">{p.learnMore}</Link>
            {p.secondaryHref && <Link href={p.secondaryHref} className={th.secondary}>{p.secondaryLabel}</Link>}
          </div>
          {p.products && p.products.length > 0 && (
            <ul className="mt-10 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3">
              {p.products.map((pr) => (
                <li key={pr.id}>
                  <Link href={`/products/${pr.slug}`} className="group block">
                    <span className="block text-[15px] font-medium group-hover:underline">{pr.name.replace(/^Orbit /, "")}</span>
                    <span className={`block text-sm ${th.muted}`}>{pr.priceFrom ? `${p.fromLabel} ` : ""}{formatMoney(pr.priceCents, p.locale)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
        <OrbitStage src={p.image} alt={p.imageAlt} className="mx-auto w-full max-w-3xl" />
      </div>
    </section>
  );
}
