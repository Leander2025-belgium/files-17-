import Link from "next/link";
import { notFound } from "next/navigation";
import { requirePermission } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { can } from "@/lib/rbac";
import { formatMoney, marginPercent } from "@/lib/money";
import { orderStatusLabel, paymentStatusLabel } from "@/lib/orders";
import { AdminHeader, Section, Pill } from "@/components/admin/ui";
import { OrderActions } from "@/components/admin/order-actions";

type Addr = Record<string, string>;
const addr = (a: Addr) => [a.name, a.company, a.street, `${a.postalCode} ${a.city}`, a.country, a.phone, a.vatNumber ? `Btw: ${a.vatNumber}` : ""].filter(Boolean).join("\n");

export default async function OrderDetail({ params }: { params: Promise<{ id: string }> }) {
  const user = await requirePermission("orders.view");
  const { id } = await params;
  const o = await db.order.findUnique({ where: { id }, include: { items: true, events: { orderBy: { createdAt: "desc" } }, invoice: true, refunds: true, returns: true, user: true } });
  if (!o) notFound();
  const net = o.subtotalNetCents - o.discountNetCents;
  return (
    <div>
      <AdminHeader title={`Bestelling ${o.number}`} description={`${o.createdAt.toLocaleString("nl-BE")} — ${o.email}${o.user ? ` (klant: ${o.user.name})` : " (gast)"}`} actions={<><a href={`/api/orders/${o.number}/invoice`} className="btn-secondary btn-sm">Factuur PDF</a>{o.isTest && <Pill tone="warn">Testbestelling</Pill>}</>} />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div>
          <Section title="Producten">
            <ul className="divide-y divide-line text-sm">
              {o.items.map((i) => (
                <li key={i.id} className="flex justify-between gap-4 py-3">
                  <span><span className="font-medium">{i.quantity} × {i.name}</span> <span className="text-muted">({i.sku})</span><span className="block text-xs text-muted">{(i.configuration as { name: string }[]).map((c) => c.name).join(", ")}</span></span>
                  <span className="text-right tabular-nums">{formatMoney(i.unitGrossCents * i.quantity)}<span className="block text-xs text-muted">excl. {formatMoney(i.unitNetCents * i.quantity)}</span></span>
                </li>
              ))}
            </ul>
            <dl className="mt-4 space-y-1 border-t border-line pt-4 text-sm">
              <div className="flex justify-between"><dt className="text-muted">Subtotaal excl. btw</dt><dd className="tabular-nums">{formatMoney(o.subtotalNetCents)}</dd></div>
              {o.discountNetCents > 0 && <div className="flex justify-between"><dt className="text-muted">Korting ({o.discountCode})</dt><dd className="tabular-nums">− {formatMoney(o.discountNetCents)}</dd></div>}
              <div className="flex justify-between"><dt className="text-muted">Verzending excl. btw</dt><dd className="tabular-nums">{formatMoney(o.shippingNetCents)}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Btw {Number(o.vatRate)}% ({o.country})</dt><dd className="tabular-nums">{formatMoney(o.vatCents)}</dd></div>
              <div className="flex justify-between text-base font-semibold"><dt>Totaal incl. btw</dt><dd className="tabular-nums">{formatMoney(o.totalCents)}</dd></div>
              {can(user.role, "finance.view") && <div className="flex justify-between text-xs text-muted"><dt>Kostprijs / brutomarge</dt><dd>{o.costCents ? `${formatMoney(o.costCents)} / ${marginPercent(net, o.costCents)}%` : "kostprijs niet ingevuld"}</dd></div>}
            </dl>
          </Section>
          <div className="grid gap-6 md:grid-cols-2">
            <Section title="Factuuradres"><pre className="whitespace-pre-wrap font-sans text-sm">{addr(o.billingAddress as Addr)}</pre></Section>
            <Section title="Leveringsadres"><pre className="whitespace-pre-wrap font-sans text-sm">{addr(o.shippingAddress as Addr)}</pre></Section>
          </div>
          {o.customerNote && <Section title="Opmerking van de klant"><p className="whitespace-pre-wrap text-sm">{o.customerNote}</p></Section>}
          <Section title="Historiek">
            <ol className="space-y-2 text-sm">{o.events.map((e) => <li key={e.id}><span className="text-muted">{e.createdAt.toLocaleString("nl-BE")}</span> — {e.message}</li>)}</ol>
          </Section>
        </div>
        <div>
          <Section title="Status">
            <p className="mb-4 flex flex-wrap gap-2 text-sm"><Pill tone="info">{orderStatusLabel(o.status)}</Pill><Pill tone={o.paymentStatus === "PAID" ? "ok" : "warn"}>{paymentStatusLabel(o.paymentStatus)}</Pill><Pill>{o.paymentProvider}</Pill>{o.invoice && <Pill tone="ok">Factuur {o.invoice.number}</Pill>}</p>
            {can(user.role, "orders.manage") ? (
              <OrderActions order={{ id: o.id, status: o.status, paymentStatus: o.paymentStatus, carrier: o.carrier, trackingCode: o.trackingCode, trackingUrl: o.trackingUrl, adminNote: o.adminNote, totalCents: o.totalCents, refunded: o.refunds.reduce((s, r) => s + r.amountCents, 0) }} />
            ) : <p className="text-sm text-muted">Je rol heeft alleen leesrechten.</p>}
          </Section>
          {o.refunds.length > 0 && <Section title="Terugbetalingen"><ul className="space-y-1 text-sm">{o.refunds.map((r) => <li key={r.id}>{r.createdAt.toLocaleDateString("nl-BE")} — {formatMoney(r.amountCents)} {r.reason ? `(${r.reason})` : ""}</li>)}</ul></Section>}
          {o.returns.length > 0 && <Section title="Retouren"><ul className="space-y-1 text-sm">{o.returns.map((r) => <li key={r.id}><Link href={`/admin/returns#${r.id}`} className="hover:text-accent">{r.number}</Link> — {r.status}</li>)}</ul></Section>}
        </div>
      </div>
    </div>
  );
}
