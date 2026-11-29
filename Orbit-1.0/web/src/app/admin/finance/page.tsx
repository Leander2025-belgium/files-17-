import { requirePermission } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { formatMoney, marginPercent, grossToNet } from "@/lib/money";
import { getSetting } from "@/lib/settings";
import { aggregate, revenueOrders, emptyAgg } from "@/lib/admin/finance";
import { AdminHeader, Section, Stat, Table, Td } from "@/components/admin/ui";

export default async function Finance({ searchParams }: { searchParams: Promise<{ year?: string }> }) {
  await requirePermission("finance.view");
  const year = Number((await searchParams).year) || new Date().getFullYear();
  const bv = Number(await getSetting("shop.baseVatRate")) || 21;
  const [yearOrders, allOrders, products, openPay] = await Promise.all([
    revenueOrders(new Date(year, 0, 1), new Date(year + 1, 0, 1)),
    revenueOrders(),
    db.product.findMany({ include: { category: true }, orderBy: [{ category: { sortOrder: "asc" } }, { sortOrder: "asc" }] }),
    db.order.aggregate({ where: { isTest: false, paymentStatus: { in: ["UNPAID", "PENDING"] }, status: { not: "CANCELLED" } }, _sum: { totalCents: true }, _count: true }),
  ]);
  const monthly = aggregate(yearOrders, (o) => o.createdAt.toISOString().slice(0, 7));
  const yearly = aggregate(allOrders, (o) => String(o.createdAt.getFullYear()));
  const vat = aggregate(yearOrders, (o) => `${o.country}|${Number(o.vatRate)}`);
  const y = yearly.get(String(year)) ?? emptyAgg();
  const months = Array.from({ length: 12 }, (_, i) => `${year}-${String(i + 1).padStart(2, "0")}`);
  const maxM = Math.max(1, ...months.map((m) => monthly.get(m)?.gross ?? 0));
  const years = [...new Set([new Date().getFullYear(), ...[...yearly.keys()].map(Number)])].sort((a, b) => b - a);
  const exp = (t: string) => `/api/admin/export/${t}?year=${year}`;
  return (
    <div>
      <AdminHeader title="Financieel" description="Omzet uit echte bestellingen (betaald of verder). Testbestellingen en geannuleerde bestellingen tellen niet mee. Laat aangiftes steeds controleren door je boekhouder."
        actions={<form className="flex gap-2"><select name="year" defaultValue={year} className="field !py-1.5" aria-label="Jaar">{years.map((x) => <option key={x}>{x}</option>)}</select><button className="btn-secondary btn-sm">Toon</button></form>} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <Stat label={`Omzet ${year} incl. btw`} value={formatMoney(y.gross)} />
        <Stat label={`Omzet ${year} excl. btw`} value={formatMoney(y.net)} />
        <Stat label="Btw te betalen" value={formatMoney(y.vat)} />
        <Stat label="Brutowinst" value={y.cost ? formatMoney(y.net - y.cost) : "—"} hint={y.cost ? `${marginPercent(y.net, y.cost)}% marge` : "Kostprijzen niet ingevuld"} />
        <Stat label="Openstaande betalingen" value={formatMoney(openPay._sum.totalCents ?? 0)} hint={`${openPay._count} bestellingen`} tone={openPay._count ? "warn" : undefined} />
      </div>
      <div className="mt-6 flex flex-wrap gap-2">
        <a href={exp("finance")} className="btn-secondary btn-sm">Maandrapport CSV</a>
        <a href={exp("vat")} className="btn-secondary btn-sm">Btw-overzicht CSV</a>
        <a href="/api/admin/export/orders" className="btn-secondary btn-sm">Alle bestellingen CSV</a>
        <a href="/api/admin/export/products" className="btn-secondary btn-sm">Producten en marges CSV</a>
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Section title={`Maandelijkse omzet ${year} (incl. btw)`}>
          <div className="flex h-48 items-end gap-2" role="img" aria-label="Omzet per maand">
            {months.map((m) => { const v = monthly.get(m)?.gross ?? 0; return <div key={m} className="flex flex-1 flex-col items-center gap-1"><div className="w-full rounded-t bg-electric/80" style={{ height: `${(v / maxM) * 100}%`, minHeight: v ? 3 : 1 }} title={`${m}: ${formatMoney(v)}`} /><span className="text-[10px] text-muted">{m.slice(5)}</span></div>; })}
          </div>
          <Table head={["Maand", "Bestellingen", "Incl. btw", "Excl. btw", "Btw", "Brutowinst"]}>
            {months.filter((m) => monthly.has(m)).map((m) => { const a = monthly.get(m)!; return <tr key={m}><Td>{m}</Td><Td>{a.orders}</Td><Td>{formatMoney(a.gross)}</Td><Td>{formatMoney(a.net)}</Td><Td>{formatMoney(a.vat)}</Td><Td>{a.cost ? formatMoney(a.net - a.cost) : "—"}</Td></tr>; })}
          </Table>
        </Section>
        <Section title={`Btw-overzicht ${year} per land en tarief`}>
          <Table head={["Land", "Tarief", "Maatstaf excl. btw", "Btw", "Incl. btw"]} empty={!vat.size}>
            {[...vat.entries()].map(([k, a]) => { const [c, r] = k.split("|"); return <tr key={k}><Td>{c}</Td><Td>{r}%</Td><Td>{formatMoney(a.net)}</Td><Td>{formatMoney(a.vat)}</Td><Td>{formatMoney(a.gross)}</Td></tr>; })}
          </Table>
        </Section>
        <Section title="Jaaroverzicht">
          <Table head={["Jaar", "Bestellingen", "Incl. btw", "Excl. btw", "Btw", "Terugbetaald"]} empty={!yearly.size}>
            {[...yearly.entries()].sort().reverse().map(([k, a]) => <tr key={k}><Td>{k}</Td><Td>{a.orders}</Td><Td>{formatMoney(a.gross)}</Td><Td>{formatMoney(a.net)}</Td><Td>{formatMoney(a.vat)}</Td><Td>{formatMoney(a.refunds)}</Td></tr>)}
          </Table>
        </Section>
      </div>
      <Section title="Brutowinst per product (catalogusprijs)">
        <Table head={["Product", "Prijs incl. btw", "Prijs excl. btw", "Kostprijs excl. btw", "Brutowinst", "Marge"]}>
          {products.map((p) => { const net = grossToNet(p.priceCents, bv); return <tr key={p.id}><Td>{p.name}</Td><Td>{formatMoney(p.priceCents)}</Td><Td>{formatMoney(net)}</Td><Td>{p.costCents ? formatMoney(p.costCents) : <span className="text-muted">niet ingevuld</span>}</Td><Td>{p.costCents ? formatMoney(net - p.costCents) : "—"}</Td><Td>{p.costCents ? `${marginPercent(net, p.costCents)}%` : "—"}</Td></tr>; })}
        </Table>
      </Section>
    </div>
  );
}
