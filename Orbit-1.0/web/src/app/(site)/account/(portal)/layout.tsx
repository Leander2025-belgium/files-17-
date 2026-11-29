import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { getT } from "@/lib/i18n/server";
import { can } from "@/lib/rbac";
import { AccountNav } from "@/components/account/account-nav";
import { LogoutButton } from "@/components/account/forms";

export const metadata = { robots: { index: false } };

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const { t } = await getT();
  const unread = await db.notification.count({ where: { userId: user.id, readAt: null } });
  return (
    <div className="shell grid gap-10 py-12 lg:grid-cols-[220px_1fr]">
      <aside className="space-y-6">
        <div>
          <p className="text-sm text-muted">{t.account.title}</p>
          <p className="font-semibold">{user.name}</p>
        </div>
        <AccountNav unread={unread} />
        <div className="hidden flex-col gap-2 lg:flex">
          {can(user.role, "admin.access") && <Link href="/admin" className="btn-secondary btn-sm">{t.nav.admin}</Link>}
          <LogoutButton />
        </div>
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
