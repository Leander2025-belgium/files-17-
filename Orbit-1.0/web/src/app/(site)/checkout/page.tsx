import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getT, getCountryCode } from "@/lib/i18n/server";
import { loadCart } from "@/lib/cart";
import { getCountries } from "@/lib/catalog";
import { getCurrentUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { paymentReadiness } from "@/lib/payments";
import { CheckoutForm } from "@/components/shop/checkout-form";

export const metadata: Metadata = { title: "Afrekenen", robots: { index: false } };

export default async function CheckoutPage() {
  const { t } = await getT();
  const [cart, countries, user, pay] = await Promise.all([loadCart(await getCountryCode()), getCountries(), getCurrentUser(), paymentReadiness()]);
  if (!cart.lines.length) redirect("/cart");
  const addr = user ? await db.address.findFirst({ where: { userId: user.id }, orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }] }) : null;
  const prefill = {
    email: user?.email ?? "",
    address: {
      name: addr?.name ?? user?.name ?? "",
      company: addr?.company ?? user?.company ?? "",
      street: addr?.street ?? "",
      postalCode: addr?.postalCode ?? "",
      city: addr?.city ?? "",
      country: cart.country.code,
      phone: addr?.phone ?? user?.phone ?? "",
      vatNumber: user?.vatNumber ?? "",
    },
  };
  return (
    <div className="shell py-14">
      <h1 className="type-display text-display-lg">{t.checkout.title}</h1>
      <div className="mt-10">
        <CheckoutForm cart={JSON.parse(JSON.stringify(cart))} countries={countries.map((c) => ({ code: c.code, name: c.name }))} prefill={prefill} mode={pay.effective} signedIn={!!user} />
      </div>
    </div>
  );
}
