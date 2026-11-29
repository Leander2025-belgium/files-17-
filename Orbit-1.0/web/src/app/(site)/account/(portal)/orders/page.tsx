import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { getT } from "@/lib/i18n/server";
import { fmtDate } from "@/lib/i18n";
import { formatMoney } from "@/lib/money";
import { orderStatusLabel, paymentStatusLabel } from "@/lib/orders";

export default async function Orders() {
  const user = await requireUser();
  const { t, locale } = await getT();
  const orders = await db.order.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" } });
  return (
    <div>
      <h1 className="type-display text-display-md">{t.account.menu.orders}</h1>
      {orders.length === 0 ? <p className="mt-8 text-muted">{t.account.noOrders}</p> : (
        <div className="mt-8 overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead className="text-muted"><tr><th className="py-3 font-normal">{t.account.orderNumber}</th><th className="font-normal">{t.common.date}</th><th className="font-normal">{t.common.status}</th><th className="font-normal">{t.account.paymentStatus}</th><th className="text-right font-normal">{t.common.total}</th></tr></thead>
            <tbody className="divide-y divide-line border-y border-line">
              {orders.map((o) => (
                <tr key={o.id}><td className="py-3"><Link href={`/account/orders/${o.number}`} className="link">{o.number}</Link></td><td>{fmtDate(o.createdAt, locale)}</td><td>{orderStatusLabel(o.status, locale)}</td><td>{paymentStatusLabel(o.paymentStatus, locale)}</td><td className="text-right">{formatMoney(o.totalCents, locale)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
