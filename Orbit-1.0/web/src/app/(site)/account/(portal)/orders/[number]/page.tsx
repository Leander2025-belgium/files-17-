import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { getT } from "@/lib/i18n/server";
import { fmtDate } from "@/lib/i18n";
import { formatMoney } from "@/lib/money";
import { orderStatusLabel, paymentStatusLabel } from "@/lib/orders";
import { ReturnForm } from "@/components/account/forms";

export default async function OrderDetail({ params }: { params: Promise<{ number: string }> }) {
  const user = await requireUser();
  const { number } = await params;
  const { t, locale } = await getT();
  const o = await db.order.findFirst({ where: { number, userId: user.id }, include: { items: true, events: { orderBy: { createdAt: "asc" } }, returns: true } });
  if (!o) notFound();
  const ship = o.shippingAddress as Record<string, string>;
  const returnable = ["PAID", "PROCESSING", "SHIPPED", "DELIVERED"].includes(o.status) && !o.returns.some((r) => r.status !== "REJECTED");
  return (
    <div className="space-y-10">
      <div>
        <h1 className="type-display text-display-sm">{o.number}</h1>
        <p className="mt-1 text-muted">{fmtDate(o.createdAt, locale, true)}</p>
        {o.isTest && <p className="mt-3 inline-block rounded-full border border-amber-500/40 px-3 py-1 text-xs">{t.checkout.paymentsTest}</p>}
      </div>
      <dl className="grid gap-4 border-y border-line py-6 sm:grid-cols-4">
        <div><dt className="text-sm text-muted">{t.common.status}</dt><dd>{orderStatusLabel(o.status, locale)}</dd></div>
        <div><dt className="text-sm text-muted">{t.account.paymentStatus}</dt><dd>{paymentStatusLabel(o.paymentStatus, locale)}</dd></div>
        <div><dt className="text-sm text-muted">{t.account.tracking}</dt><dd>{o.trackingCode ? (o.trackingUrl && /^https:\/\//.test(o.trackingUrl) ? <a href={o.trackingUrl} className="link" rel="noopener noreferrer" target="_blank">{o.carrier} {o.trackingCode}</a> : `${o.carrier ?? ""} ${o.trackingCode}`) : "—"}</dd></div>
        <div><dt className="text-sm text-muted">{t.checkout.shipping}</dt><dd className="text-sm">{ship.name}<br />{ship.street}<br />{ship.postalCode} {ship.city}, {ship.country}</dd></div>
      </dl>
      <ul className="space-y-3">
        {o.items.map((i) => (
          <li key={i.id} className="flex justify-between gap-4"><span>{i.quantity} × {i.name}<span className="block text-sm text-muted">{(i.configuration as { name: string }[]).map((c) => c.name).join(", ")}</span></span><span>{formatMoney(i.unitGrossCents * i.quantity, locale)}</span></li>
        ))}
        <li className="flex justify-between border-t border-line pt-3 font-semibold"><span>{t.cart.totalIncl}</span><span>{formatMoney(o.totalCents, locale)}</span></li>
      </ul>
      <a href={`/api/orders/${o.number}/invoice`} className="btn-primary">{t.checkout.downloadInvoice}</a>
      <section>
        <h2 className="type-wide text-xl">{t.common.status}</h2>
        <ol className="mt-4 space-y-2 border-l border-line pl-4 text-sm">{o.events.map((e) => <li key={e.id}><span className="text-muted">{fmtDate(e.createdAt, locale, true)}</span> — {e.type === "created" ? orderStatusLabel("PENDING", locale) : e.message.replace(/ \(door .*\)$/, "")}</li>)}</ol>
      </section>
      {returnable && (
        <section className="panel p-6">
          <h2 className="type-wide text-xl">{t.account.requestReturn}</h2>
          <div className="mt-4"><ReturnForm orderNumber={o.number} items={o.items.map((i) => ({ id: i.id, name: i.name, quantity: i.quantity }))} /></div>
        </section>
      )}
    </div>
  );
}
