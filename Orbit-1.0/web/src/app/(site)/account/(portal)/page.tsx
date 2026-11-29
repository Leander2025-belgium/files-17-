import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { getT } from "@/lib/i18n/server";
import { fmt, fmtDate } from "@/lib/i18n";
import { formatMoney } from "@/lib/money";
import { orderStatusLabel } from "@/lib/orders";
import { LogoutButton } from "@/components/account/forms";

export default async function AccountHome({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const user = await requireUser();
  const { t, locale } = await getT();
  const { denied } = await searchParams;
  const [orders, orderCount, devices, tickets] = await Promise.all([
    db.order.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 3 }),
    db.order.count({ where: { userId: user.id } }),
    db.device.count({ where: { userId: user.id } }),
    db.ticket.count({ where: { userId: user.id, status: { not: "CLOSED" } } }),
  ]);
  return (
    <div>
      {denied && <p className="mb-6 rounded-2xl border border-amber-500/40 p-4 text-sm" role="alert">{t.account.denied}</p>}
      <h1 className="type-display text-display-md">{fmt(t.account.welcome, { name: user.name.split(" ")[0] })}</h1>
      <p className="mt-2 text-muted">{t.account.overviewBody}</p>
      <div className="mt-10 grid gap-4 sm:grid-cols-3">
        <Link href="/account/orbit" className="panel p-6 hover:border-fg/30"><p className="type-wide text-3xl">{devices}</p><p className="text-sm text-muted">{t.account.menu.myOrbit}</p></Link>
        <Link href="/account/orders" className="panel p-6 hover:border-fg/30"><p className="type-wide text-3xl">{orderCount}</p><p className="text-sm text-muted">{t.account.menu.orders}</p></Link>
        <Link href="/account/tickets" className="panel p-6 hover:border-fg/30"><p className="type-wide text-3xl">{tickets}</p><p className="text-sm text-muted">{t.account.menu.tickets}</p></Link>
      </div>
      <h2 className="type-wide mt-12 text-2xl">{t.account.recentOrders}</h2>
      {orders.length ? (
        <ul className="mt-4 divide-y divide-line border-y border-line">
          {orders.map((o) => (
            <li key={o.id}><Link href={`/account/orders/${o.number}`} className="flex flex-wrap justify-between gap-2 py-4 hover:text-accent"><span className="font-medium">{o.number}</span><span className="text-muted">{fmtDate(o.createdAt, locale)}</span><span>{orderStatusLabel(o.status, locale)}</span><span>{formatMoney(o.totalCents, locale)}</span></Link></li>
          ))}
        </ul>
      ) : <p className="mt-4 text-muted">{t.account.noOrders}</p>}
      <div className="mt-10 lg:hidden"><LogoutButton /></div>
    </div>
  );
}
