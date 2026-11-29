"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useI18n } from "@/components/i18n-provider";
import { CompareWidget, type CompareProduct } from "@/components/home/compare";
import { readLocal } from "@/lib/client";
import { useLocalList } from "./use-collections";

export function CompareClient({ products, category }: { products: CompareProduct[]; category?: string }) {
  const { t } = useI18n();
  const cmp = useLocalList("orbit-compare", 4);
  const [initial, setInitial] = useState<string[] | null>(null);
  useEffect(() => {
    const local = readLocal<string[]>("orbit-compare", []);
    const byCat = category ? products.filter((p) => p.category === category).map((p) => p.slug) : [];
    setInitial(local.length ? local : byCat.length ? byCat : products.slice(0, 3).map((p) => p.slug));
  }, [products, category]);
  if (!initial) return null;
  return (
    <div>
      <div className="mb-6 flex items-center gap-4 text-sm">
        {cmp.list.length > 0 && <button type="button" className="link" onClick={cmp.clear}>{t.shop.clearCompare}</button>}
        <Link href="/store" className="link">{t.nav.allProducts}</Link>
      </div>
      <div className="hidden md:block"><CompareWidget products={products} initial={initial} max={Math.min(4, Math.max(3, initial.length))} /></div>
      <div className="md:hidden"><CompareWidget products={products} initial={initial} max={2} /></div>
    </div>
  );
}
