import type { Metadata } from "next";
import { getT, getCountryCode } from "@/lib/i18n/server";
import { loadCart } from "@/lib/cart";
import { getCountries } from "@/lib/catalog";
import { CartClient } from "@/components/shop/cart-client";

export const metadata: Metadata = { title: "Winkelmandje", robots: { index: false } };

export default async function CartPage() {
  const { t } = await getT();
  const [cart, countries] = await Promise.all([loadCart(await getCountryCode()), getCountries()]);
  return (
    <div className="shell py-14">
      <h1 className="type-display text-display-lg">{t.cart.title}</h1>
      <div className="mt-10"><CartClient cart={JSON.parse(JSON.stringify(cart))} countries={countries.map((c) => ({ code: c.code, name: c.name }))} /></div>
    </div>
  );
}
