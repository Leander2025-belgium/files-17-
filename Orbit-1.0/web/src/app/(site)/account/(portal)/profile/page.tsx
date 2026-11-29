import { requireUser } from "@/lib/auth/session";
import { getT } from "@/lib/i18n/server";
import { ProfileForm } from "@/components/account/forms";

export default async function Profile() {
  const u = await requireUser();
  const { t } = await getT();
  return (
    <div>
      <h1 className="type-display text-display-md">{t.account.menu.profile}</h1>
      <div className="mt-8"><ProfileForm user={{ name: u.name, email: u.email, phone: u.phone, company: u.company, vatNumber: u.vatNumber, locale: u.locale, marketingOptIn: u.marketingOptIn }} /></div>
    </div>
  );
}
