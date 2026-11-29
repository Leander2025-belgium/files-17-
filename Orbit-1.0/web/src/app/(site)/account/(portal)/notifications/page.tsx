import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { getT } from "@/lib/i18n/server";
import { fmtDate } from "@/lib/i18n";
import { MarkRead } from "@/components/account/forms";

export default async function Notifications() {
  const user = await requireUser();
  const { t, locale } = await getT();
  const list = await db.notification.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 100 });
  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <h1 className="type-display text-display-md">{t.account.menu.notifications}</h1>
        {list.some((n) => !n.readAt) && <MarkRead all />}
      </div>
      {list.length === 0 ? <p className="mt-8 text-muted">{t.account.noNotifications}</p> : (
        <ul className="mt-8 divide-y divide-line border-y border-line">
          {list.map((n) => (
            <li key={n.id} className="flex flex-wrap items-start justify-between gap-3 py-4">
              <div>
                <p className={n.readAt ? "" : "font-semibold"}>{n.link && n.link.startsWith("/") ? <Link href={n.link} className="hover:text-accent">{n.title}</Link> : n.title}</p>
                <p className="text-sm text-muted">{n.body}</p>
                <p className="text-xs text-muted">{fmtDate(n.createdAt, locale, true)}</p>
              </div>
              {!n.readAt && <MarkRead id={n.id} />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
