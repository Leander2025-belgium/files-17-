import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getT } from "@/lib/i18n/server";
import { fmt } from "@/lib/i18n";
import { findAccessibleOrder } from "@/lib/order-access";
import { formatMoney } from "@/lib/money";
import { orderStatusLabel, paymentStatusLabel } from "@/lib/orders";
import { OrbitMark } from "@/components/ui/logo";

export const metadata: Metadata = { title: "Bevestiging", robots: { index: false } };

export default async function ConfirmationPage({ searchParams }: { searchParams: Promise<{ order?: string }> }) {
  const { order: number = "" } = await searchParams;
  const { t, locale } = await getT();
  const order = await findAccessibleOrder(number);
  if (!order) notFound();
  return (
    <div className="shell max-w-3xl py-20">
      <OrbitMark className="h-14 w-14" animated />
      <h1 className="type-display mt-6 text-display-md">{t.checkout.confirmationTitle}</h1>
      <p className="mt-4 text-[17px] text-muted">{fmt(t.checkout.confirmationBody, { number: order.number })}</p>
      {order.isTest && <p className="mt-4 rounded-2xl border border-amber-500/40 p-4 text-sm">{t.checkout.paymentsTest}</p>}
      {order.paymentProvider === "disabled" && <p className="mt-4 rounded-2xl border border-line p-4 text-sm text-muted">{t.checkout.paymentsDisabled}</p>}
      <dl className="mt-10 grid gap-4 border-y border-line py-6 sm:grid-cols-3">
        <div><dt className="text-sm text-muted">{t.account.orderNumber}</dt><dd className="font-semibold">{order.number}</dd></div>
        <div><dt className="text-sm text-muted">{t.common.status}</dt><dd>{orderStatusLabel(order.status, locale)}</dd></div>
        <div><dt className="text-sm text-muted">{t.account.paymentStatus}</dt><dd>{paymentStatusLabel(order.paymentStatus, locale)}</dd></div>
      </dl>
      <ul className="mt-6 space-y-2">
        {order.items.map((i) => <li key={i.id} className="flex justify-between gap-4"><span>{i.quantity} × {i.name}</span><span>{formatMoney(i.unitGrossCents * i.quantity, locale)}</span></li>)}
        <li className="flex justify-between border-t border-line pt-3 text-lg font-semibold"><span>{t.cart.totalIncl}</span><span>{formatMoney(order.totalCents, locale)}</span></li>
      </ul>
      <div className="mt-10 flex flex-wrap gap-3">
        <a href={`/api/orders/${order.number}/invoice`} className="btn-primary">{t.checkout.downloadInvoice}</a>
        {order.userId && <Link href={`/account/orders/${order.number}`} className="btn-secondary">{t.checkout.viewOrder}</Link>}
        <Link href="/store" className="btn-ghost">{t.cart.emptyCta}</Link>
      </div>
    </div>
  );
}
