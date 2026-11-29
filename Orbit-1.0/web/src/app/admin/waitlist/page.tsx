import { requirePermission } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { AdminHeader, Section, Table, Td } from "@/components/admin/ui";
import { NotifyWaitlistButton } from "@/components/admin/notify-button";

export default async function Waitlist() {
  await requirePermission("orders.view");
  const products = await db.product.findMany({ where: { waitlist: { some: {} } }, include: { _count: { select: { waitlist: true } } }, orderBy: { name: "asc" } });
  const entries = await db.waitlistEntry.findMany({ include: { product: true }, orderBy: { createdAt: "desc" }, take: 500 });
  return (
    <div>
      <AdminHeader title="Interesse- en wachtlijsten" description="Inschrijvingen worden automatisch verwittigd wanneer een product Pre-order, Op voorraad of Binnenkort beschikbaar wordt." actions={<a href="/api/admin/export/waitlist" className="btn-secondary btn-sm">CSV-export</a>} />
      <Section title="Per product">
        {products.length === 0 ? <p className="text-sm text-muted">Nog geen inschrijvingen.</p> : (
          <ul className="divide-y divide-line text-sm">
            {products.map((p) => <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><span>{p.name} <span className="text-muted">({p._count.waitlist})</span></span><NotifyWaitlistButton productId={p.id} disabled={!["PREORDER", "IN_STOCK", "COMING_SOON"].includes(p.status)} /></li>)}
          </ul>
        )}
      </Section>
      <Table head={["E-mail", "Product", "Taal", "Land", "Ingeschreven", "Verwittigd"]} empty={!entries.length}>
        {entries.map((e) => <tr key={e.id}><Td>{e.email}</Td><Td>{e.product.name}</Td><Td>{e.locale}</Td><Td>{e.country ?? "—"}</Td><Td>{e.createdAt.toLocaleDateString("nl-BE")}</Td><Td>{e.notifiedAt ? e.notifiedAt.toLocaleDateString("nl-BE") : "—"}</Td></tr>)}
      </Table>
    </div>
  );
}
