import Link from "next/link";
import { requirePermission } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { orderStatusLabel, paymentStatusLabel } from "@/lib/orders";
import { AdminHeader, Table, Td, Pill } from "@/components/admin/ui";
import type { Prisma } from "@prisma/client";

export default async function Orders({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; payment?: string; test?: string }> }) {
  await requirePermission("orders.view");
  const sp = await searchParams;
  const where: Prisma.OrderWhereInput = {
    ...(sp.q ? { OR: [{ number: { contains: sp.q, mode: "insensitive" } }, { email: { contains: sp.q, mode: "insensitive" } }] } : {}),
    ...(sp.status ? { status: sp.status as never } : {}),
    ...(sp.payment === "open" ? { paymentStatus: { in: ["UNPAID", "PENDING"] }, status: { not: "CANCELLED" } } : {}),
    ...(sp.test === "hide" ? { isTest: false } : {}),
  };
  const orders = await db.order.findMany({ where, orderBy: { createdAt: "desc" }, take: 300, include: { _count: { select: { items: true } } } });
  return (
    <div>
      <AdminHeader title="Bestellingen" description="Testbestellingen zijn gemarkeerd en tellen niet mee in de omzet." actions={<a href="/api/admin/export/orders" className="btn-secondary btn-sm">CSV-export</a>} />
      <form className="mb-4 flex flex-wrap gap-2">
        <input name="q" defaultValue={sp.q} placeholder="Bestelnummer of e-mail" className="field !py-2 max-w-xs" aria-label="Zoeken" />
        <select name="status" defaultValue={sp.status ?? ""} className="field !py-2 max-w-[200px]" aria-label="Status"><option value="">Alle statussen</option>{["PENDING", "AWAITING_PAYMENT", "PAID", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED", "REFUNDED"].map((s) => <option key={s} value={s}>{orderStatusLabel(s)}</option>)}</select>
        <select name="payment" defaultValue={sp.payment ?? ""} className="field !py-2 max-w-[200px]" aria-label="Betaling"><option value="">Alle betalingen</option><option value="open">Openstaand</option></select>
        <select name="test" defaultValue={sp.test ?? ""} className="field !py-2 max-w-[200px]" aria-label="Test"><option value="">Incl. testbestellingen</option><option value="hide">Zonder testbestellingen</option></select>
        <button className="btn-secondary btn-sm">Filteren</button>
      </form>
      <Table head={["Nummer", "Datum", "Klant", "Land", "Status", "Betaling", "Totaal"]} empty={!orders.length}>
        {orders.map((o) => (
          <tr key={o.id} className="hover:bg-surface/60">
            <Td><Link href={`/admin/orders/${o.id}`} className="font-medium hover:text-accent">{o.number}</Link>{o.isTest && <span className="ml-2"><Pill tone="warn">test</Pill></span>}</Td>
            <Td>{o.createdAt.toLocaleString("nl-BE")}</Td>
            <Td>{o.email}</Td>
            <Td>{o.country}</Td>
            <Td><Pill tone={o.status === "CANCELLED" ? "bad" : o.status === "DELIVERED" ? "ok" : "info"}>{orderStatusLabel(o.status)}</Pill></Td>
            <Td><Pill tone={o.paymentStatus === "PAID" ? "ok" : o.paymentStatus === "FAILED" ? "bad" : "warn"}>{paymentStatusLabel(o.paymentStatus)}</Pill></Td>
            <Td className="tabular-nums">{formatMoney(o.totalCents)}</Td>
          </tr>
        ))}
      </Table>
    </div>
  );
}
