"use client";
import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useI18n } from "@/components/i18n-provider";
import { money } from "@/lib/client";

export type CompareProduct = { slug: string; name: string; category: string; categoryName: string; image: string; priceCents: number; priceFrom: boolean; status: string; specs: { group: string; items: { label: string; value: string }[] }[] };

/** Interactive side-by-side comparison (homepage + /store/compare). */
export function CompareWidget({ products, initial, max = 3 }: { products: CompareProduct[]; initial: string[]; max?: number }) {
  const { t, locale } = useI18n();
  const [sel, setSel] = useState<string[]>(initial.slice(0, max));
  const chosen = sel.map((s) => products.find((p) => p.slug === s)).filter(Boolean) as CompareProduct[];
  const rows = useMemo(() => {
    const labels: string[] = [];
    for (const p of chosen) for (const g of p.specs) for (const it of g.items) if (!labels.includes(it.label)) labels.push(it.label);
    return labels;
  }, [chosen]);
  const valueOf = (p: CompareProduct, label: string) => p.specs.flatMap((g) => g.items).find((i) => i.label === label)?.value ?? "—";
  const cats = Array.from(new Map(products.map((p) => [p.category, p.categoryName])).entries());

  return (
    <div>
      <div className="grid gap-4" style={{ gridTemplateColumns: `repeat(${max}, minmax(0, 1fr))` }}>
        {Array.from({ length: max }).map((_, i) => (
          <div key={i}>
            <label className="sr-only" htmlFor={`cmp-${i}`}>{t.home.compareSelect}</label>
            <select
              id={`cmp-${i}`}
              value={sel[i] ?? ""}
              onChange={(e) => {
                const next = [...sel];
                next[i] = e.target.value;
                setSel(next.filter(Boolean));
              }}
              className="field !rounded-full !py-2.5 text-sm"
            >
              <option value="">{t.home.compareSelect}</option>
              {cats.map(([slug, name]) => (
                <optgroup key={slug} label={name}>
                  {products.filter((p) => p.category === slug).map((p) => (
                    <option key={p.slug} value={p.slug}>{p.name}</option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>
        ))}
      </div>
      <div className="mt-8 grid gap-4" style={{ gridTemplateColumns: `repeat(${max}, minmax(0, 1fr))` }}>
        {Array.from({ length: max }).map((_, i) => {
          const p = chosen[i];
          return (
            <AnimatePresence mode="wait" key={i}>
              {p ? (
                <motion.div key={p.slug} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="text-center">
                  <div className="relative mx-auto aspect-[4/3] w-full max-w-[260px]"><Image src={p.image} alt="" fill sizes="260px" className="object-contain" /></div>
                  <p className="type-wide mt-3 text-base sm:text-lg">{p.name}</p>
                  <p className="text-sm text-muted">{p.priceFrom ? `${t.common.from} ` : ""}{money(p.priceCents, locale)}</p>
                  <Link href={`/products/${p.slug}`} className="link mt-2 inline-block text-sm">{t.common.learnMore}</Link>
                </motion.div>
              ) : (
                <div className="grid aspect-[4/3] place-items-center rounded-2xl border border-dashed border-line text-sm text-muted">{t.home.compareSelect}</div>
              )}
            </AnimatePresence>
          );
        })}
      </div>
      {rows.length > 0 && (
        <dl className="mt-10 divide-y divide-line border-y border-line">
          {rows.map((label) => (
            <div key={label} className="py-4">
              <dt className="mb-2 text-xs text-muted">{label}</dt>
              <dd className="grid gap-4 text-sm sm:text-[15px]" style={{ gridTemplateColumns: `repeat(${max}, minmax(0, 1fr))` }}>
                {Array.from({ length: max }).map((_, i) => (
                  <span key={i} className="text-center">{chosen[i] ? valueOf(chosen[i], label) : ""}</span>
                ))}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}
