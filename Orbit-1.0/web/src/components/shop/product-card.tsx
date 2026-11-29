"use client";
import Link from "next/link";
import Image from "next/image";
import { useI18n } from "@/components/i18n-provider";
import { StatusBadge } from "@/components/ui/status-badge";
import { IconCompare, IconHeart } from "@/components/ui/icons";
import { money } from "@/lib/client";
import { useLocalList } from "./use-collections";
import type { ProductCard as Card } from "@/lib/catalog";

export function ProductCard({ p, priority = false }: { p: Card; priority?: boolean }) {
  const { t, locale } = useI18n();
  const fav = useLocalList("orbit-favorites");
  const cmp = useLocalList("orbit-compare", 4);
  const isFav = fav.has(p.slug);
  const isCmp = cmp.has(p.slug);
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-xl3 border border-line bg-surface transition-colors hover:border-fg/20">
      <Link href={`/products/${p.slug}`} className="absolute inset-0 z-0 rounded-xl3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent" aria-label={p.name} />
      <div className="stage-light relative aspect-[4/3] overflow-hidden">
        <Image src={p.image} alt="" fill priority={priority} sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw" className="object-contain p-4 transition-transform duration-700 ease-out group-hover:scale-[1.05]" />
        <div className="absolute right-3 top-3 z-10 flex gap-1.5">
          <button type="button" onClick={() => fav.toggle(p.slug)} aria-pressed={isFav} aria-label={isFav ? t.product.unfavorite : t.product.favorite} className={`grid h-9 w-9 place-items-center rounded-full border border-line bg-bg/70 backdrop-blur transition-colors hover:text-fg ${isFav ? "text-red-500" : "text-muted"}`}>
            <IconHeart filled={isFav} className="h-4 w-4" />
          </button>
          <button type="button" onClick={() => cmp.toggle(p.slug)} aria-pressed={isCmp} aria-label={isCmp ? t.product.removeCompare : t.product.addCompare} className={`grid h-9 w-9 place-items-center rounded-full border bg-bg/70 backdrop-blur transition-colors ${isCmp ? "border-electric text-accent" : "border-line text-muted hover:text-fg"}`}>
            <IconCompare className="h-4 w-4" />
          </button>
        </div>
      </div>
      <div className="relative z-[1] flex flex-1 flex-col p-5 pointer-events-none">
        <StatusBadge status={p.status} label={t.status[p.status as keyof typeof t.status]} className="self-start" />
        <h3 className="type-wide mt-3 text-xl">{p.name}</h3>
        <p className="mt-1 text-sm text-muted">{p.tagline}</p>
        <ul className="mt-4 space-y-1 text-[13px] text-muted">
          {p.specs.slice(0, 3).map((s) => (
            <li key={s.label} className="flex justify-between gap-4"><span>{s.label}</span><span className="text-right text-fg/90">{s.value}</span></li>
          ))}
        </ul>
        <div className="mt-auto flex items-end justify-between pt-5">
          <p>
            <span className="block text-xs text-muted">{p.isConcept ? t.common.indicativePrice : t.common.inclVat}</span>
            <span className="text-lg font-semibold">{p.priceFrom ? `${t.common.from} ` : ""}{money(p.priceCents, locale)}</span>
          </p>
          <span className="text-sm text-accent">{p.purchasable ? t.product.orderNow : t.common.learnMore}</span>
        </div>
      </div>
    </article>
  );
}
