import Link from "next/link";
import { requirePermission } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { can } from "@/lib/rbac";
import { formatMoney, marginPercent } from "@/lib/money";
import { getBusiness, REQUIRED_BUSINESS_FIELDS, getSetting } from "@/lib/settings";
import { paymentReadiness } from "@/lib/payments";
import { env } from "@/lib/env";
import { AdminHeader, Stat, Section, Pill } from "@/components/admin/ui";

const REVENUE_STATUSES = ["PAID", "PROCESSING", "SHIPPED", "DELIVERED"] as const;

export default async function Dashboard() {
  const user = await requirePermission("dashboard.view");
  const showFinance = can(user.role, "finance.view");
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const since30 = new Date(Date.now() - 30 * 86_400_000).toISOString().slice(0, 10);
  const realOrder = { isTest: false, status: { in: [...REVENUE_STATUSES] } };

  const [revMonth, revTotal, orderCount, customers, lowStock, openPay, quotes, waitlist, tickets, returns, topItems, views, viewTop, legalOpen, business, pay, maintenance] = await Promise.all([
    db.order.aggregate({ where: { ...realOrder, createdAt: { gte: monthStart } }, _sum: { totalCents: true, vatCents: true, costCents: true, subtotalNetCents: true, discountNetCents: true } }),
    db.order.aggregate({ where: realOrder, _sum: { totalCents: true, vatCents: true, costCents: true, subtotalNetCents: true, discountNetCents: true }, _count: true }),
    db.order.count({ where: { isTest: false } }),
    db.user.count({ where: { role: "CUSTOMER", anonymizedAt: null } }),
    db.product.findMany({ where: { status: "IN_STOCK" }, select: { id: true, name: true, stock: true, lowStockAlert: true } }),
    db.order.aggregate({ where: { isTest: false, paymentStatus: { in: ["UNPAID", "PENDING"] }, status: { notIn: ["CANCELLED"] } }, _sum: { totalCents: true }, _count: true }),
    db.quoteRequest.count({ where: { status: { in: ["NEW", "IN_REVIEW"] } } }),
    db.waitlistEntry.count(),
    db.ticket.count({ where: { status: { in: ["OPEN", "PENDING"] } } }),
    db.returnRequest.count({ where: { status: { in: ["REQUESTED", "APPROVED", "RECEIVED"] } } }),
    db.orderItem.groupBy({ by: ["name"], where: { order: { isTest: false } }, _sum: { quantity: true }, orderBy: { _sum: { quantity: "desc" } }, take: 5 }),
    db.dailyStat.aggregate({ where: { day: { gte: since30 } }, _sum: { views: true } }),
    db.dailyStat.groupBy({ by: ["day"], where: { day: { gte: since30 } }, _sum: { views: true }, orderBy: { day: "asc" } }),
    db.legalPage.count({ where: { reviewed: false } }),
    getBusiness(),
    paymentReadiness(),
    getSetting<boolean>("site.maintenance"),
  ]);
  const waitTop = await db.waitlistEntry.groupBy({ by: ["productId"], _count: true, orderBy: { _count: { productId: "desc" } }, take: 5 });
  const waitProducts = await db.product.findMany({ where: { id: { in: waitTop.map((w) => w.productId) } }, select: { id: true, name: true } });
  const low = lowStock.filter((p) => p.stock <= p.lowStockAlert);
  const net = (revTotal._sum.subtotalNetCents ?? 0) - (revTotal._sum.discountNetCents ?? 0);
  const margin = marginPercent(net, revTotal._sum.costCents ?? 0);
  const missingBusiness = REQUIRED_BUSINESS_FIELDS.filter((f) => !business[f]?.trim());
  const maxViews = Math.max(1, ...viewTop.map((d) => d._sum.views ?? 0));
  const days = Array.from({ length: 30 }, (_, i) => new Date(Date.now() - (29 - i) * 86_400_000).toISOString().slice(0, 10));

  const checklist = [
    { ok: missingBusiness.length === 0, label: "Bedrijfsgegevens volledig ingevuld", href: "/admin/settings", detail: missingBusiness.length ? `Ontbreekt: ${missingBusiness.join(", ")}` : undefined },
    { ok: legalOpen === 0, label: "Juridische pagina's gecontroleerd", href: "/admin/legal", detail: legalOpen ? `${legalOpen} pagina's nog niet als gecontroleerd gemarkeerd` : undefined },
    { ok: pay.effective === "stripe" || pay.effective === "mollie", label: "Online betalingen geconfigureerd", href: "/admin/settings", detail: pay.configured === "disabled" ? "Uitgeschakeld (standaard)" : pay.configured === "test" ? "Testmodus actief — geen echte betalingen" : pay.missing.length ? `Ontbreekt: ${pay.missing.join(", ")}` : undefined },
    { ok: !!env.smtpHost, label: "E-mailverzending (SMTP) ingesteld", href: "/admin/settings", detail: env.smtpHost ? undefined : "E-mails worden enkel gelogd in de outbox" },
    { ok: env.siteUrl.startsWith("https://"), label: "Website bereikbaar via HTTPS", href: "/admin/settings", detail: env.siteUrl },
  ];

  return (
    <div>
      <AdminHeader title="Dashboard" description="Live overzicht van Orbit. Testbestellingen worden niet meegeteld in omzet." actions={maintenance ? <Pill tone="warn">Onderhoudsmodus actief</Pill> : undefined} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {showFinance && <Stat label="Omzet deze maand (incl. btw)" value={formatMoney(revMonth._sum.totalCents ?? 0)} href="/admin/finance" />}
        {showFinance && <Stat label="Omzet totaal (incl. btw)" value={formatMoney(revTotal._sum.totalCents ?? 0)} hint={`${revTotal._count} betaalde bestellingen`} href="/admin/finance" />}
        {showFinance && <Stat label="Brutowinstmarge" value={revTotal._sum.costCents ? `${margin}%` : "—"} hint={revTotal._sum.costCents ? undefined : "Vul kostprijzen in voor marges"} href="/admin/finance" />}
        {showFinance && <Stat label="Openstaande betalingen" value={formatMoney(openPay._sum.totalCents ?? 0)} hint={`${openPay._count} bestellingen`} href="/admin/orders?payment=open" tone={openPay._count ? "warn" : undefined} />}
        <Stat label="Bestellingen" value={orderCount} href="/admin/orders" />
        <Stat label="Klanten" value={customers} href="/admin/customers" />
        <Stat label="Offerteaanvragen open" value={quotes} href="/admin/quotes" tone={quotes ? "warn" : undefined} />
        <Stat label="Interesse / wachtlijst" value={waitlist} href="/admin/waitlist" />
        <Stat label="Supporttickets open" value={tickets} href="/admin/tickets" tone={tickets ? "warn" : undefined} />
        <Stat label="Retouren in behandeling" value={returns} href="/admin/returns" />
        <Stat label="Voorraadwaarschuwingen" value={low.length} hint={low.map((p) => `${p.name} (${p.stock})`).join(", ") || "Geen"} href="/admin/products" tone={low.length ? "warn" : undefined} />
        <Stat label="Websitebezoeken (30 dagen)" value={views._sum.views ?? 0} hint="Anoniem geteld, zonder cookies" />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Section title="Klaar voor commerciële lancering?" description="Deze punten moeten in orde zijn voordat de webshop echt verkoopt.">
          <ul className="space-y-3 text-sm">
            {checklist.map((c) => (
              <li key={c.label} className="flex items-start gap-3">
                <span className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full text-[11px] text-white ${c.ok ? "bg-emerald-500" : "bg-amber-500"}`} aria-hidden>{c.ok ? "✓" : "!"}</span>
                <span><Link href={c.href} className="font-medium hover:text-accent">{c.label}</Link>{c.detail && <span className="block text-xs text-muted">{c.detail}</span>}</span>
              </li>
            ))}
          </ul>
        </Section>
        <Section title="Websitebezoekers (laatste 30 dagen)">
          {viewTop.length ? (
            <>
              <div className="flex h-40 items-end gap-1" role="img" aria-label="Bezoeken per dag, laatste 30 dagen">
                {days.map((day) => {
                  const v = viewTop.find((d) => d.day === day)?._sum.views ?? 0;
                  return <div key={day} title={`${day}: ${v}`} className={`flex-1 rounded-t ${v ? "bg-electric/80" : "bg-raised"}`} style={{ height: `${(v / maxViews) * 100}%`, minHeight: 2 }} />;
                })}
              </div>
              <div className="mt-2 flex justify-between text-[11px] text-muted"><span>{days[0]}</span><span>{days[days.length - 1]}</span></div>
            </>
          ) : <p className="text-sm text-muted">Nog geen bezoeken geregistreerd.</p>}
        </Section>
        <Section title="Populaire producten (verkocht)">
          {topItems.length ? <ol className="space-y-2 text-sm">{topItems.map((i) => <li key={i.name} className="flex justify-between"><span>{i.name}</span><span className="tabular-nums">{i._sum.quantity}</span></li>)}</ol> : <p className="text-sm text-muted">Nog geen verkopen.</p>}
        </Section>
        <Section title="Meeste interesse (wachtlijst)">
          {waitTop.length ? <ol className="space-y-2 text-sm">{waitTop.map((w) => <li key={w.productId} className="flex justify-between"><span>{waitProducts.find((p) => p.id === w.productId)?.name}</span><span className="tabular-nums">{w._count}</span></li>)}</ol> : <p className="text-sm text-muted">Nog geen inschrijvingen.</p>}
        </Section>
      </div>
    </div>
  );
}
