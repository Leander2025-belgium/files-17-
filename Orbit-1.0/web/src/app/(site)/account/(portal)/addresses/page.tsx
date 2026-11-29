import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { getT } from "@/lib/i18n/server";
import { getCountries } from "@/lib/catalog";
import { AddressManager } from "@/components/account/forms";

export default async function Addresses() {
  const u = await requireUser();
  const { t } = await getT();
  const [addresses, countries] = await Promise.all([db.address.findMany({ where: { userId: u.id }, orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }] }), getCountries()]);
  return (
    <div>
      <h1 className="type-display text-display-md">{t.account.menu.addresses}</h1>
      <div className="mt-8"><AddressManager addresses={addresses} countries={countries.map((c) => ({ code: c.code, name: c.name }))} /></div>
    </div>
  );
}
