import { requireUser } from "@/lib/auth/session";
import { getT } from "@/lib/i18n/server";
import { PasswordForm, TwoFactorPanel, SignOutEverywhere } from "@/components/account/forms";

export default async function Security() {
  const u = await requireUser();
  const { t } = await getT();
  return (
    <div className="space-y-14">
      <h1 className="type-display text-display-md">{t.account.menu.security}</h1>
      <section><h2 className="type-wide mb-4 text-xl">{t.account.securityPassword}</h2><PasswordForm /></section>
      <section><h2 className="type-wide mb-4 text-xl">{t.account.totpTitle}</h2><TwoFactorPanel enabled={u.totpEnabled} /></section>
      <section><h2 className="type-wide mb-4 text-xl">{t.account.sessions}</h2><SignOutEverywhere /></section>
    </div>
  );
}
