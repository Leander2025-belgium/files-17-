import type { Metadata } from "next";
import { getT, getCountryCode } from "@/lib/i18n/server";
import { getCountry, listProducts } from "@/lib/catalog";
import { getCurrentUser } from "@/lib/auth/session";
import { FavoritesClient } from "@/components/shop/favorites-client";

export const metadata: Metadata = { title: "Favorieten", robots: { index: false } };

export default async function FavoritesPage() {
  const { t, locale } = await getT();
  const products = await listProducts({}, locale, await getCountry(await getCountryCode()));
  const user = await getCurrentUser();
  return (
    <div className="shell py-14">
      <h1 className="type-display text-display-lg">{t.shop.favorites}</h1>
      <h2 className="sr-only">{t.search.products}</h2>
      <div className="mt-10"><FavoritesClient products={products} signedIn={!!user} /></div>
    </div>
  );
}
