import { getT, getCountryCode } from "@/lib/i18n/server";
import { getCountry, listProducts } from "@/lib/catalog";
import { FavoritesClient } from "@/components/shop/favorites-client";

export default async function Favorites() {
  const { t, locale } = await getT();
  const products = await listProducts({}, locale, await getCountry(await getCountryCode()));
  return (
    <div>
      <h1 className="type-display text-display-md">{t.account.menu.favorites}</h1>
      <div className="mt-8"><FavoritesClient products={products} signedIn /></div>
    </div>
  );
}
