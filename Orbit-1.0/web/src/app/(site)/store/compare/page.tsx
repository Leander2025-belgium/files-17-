import type { Metadata } from "next";
import { getT, getCountryCode } from "@/lib/i18n/server";
import { getCompareProducts, getCountry } from "@/lib/catalog";
import { CompareClient } from "@/components/shop/compare-client";

export const metadata: Metadata = { title: "Vergelijken" };

export default async function ComparePage({ searchParams }: { searchParams: Promise<{ category?: string }> }) {
  const { category } = await searchParams;
  const { t, locale } = await getT();
  const products = await getCompareProducts(locale, await getCountry(await getCountryCode()));
  return (
    <div className="shell py-14">
      <h1 className="type-display text-display-lg">{t.shop.compare}</h1>
      <p className="mt-3 text-muted">{t.home.compareBody}</p>
      <div className="mt-10"><CompareClient products={products} category={category?.slice(0, 40)} /></div>
    </div>
  );
}
