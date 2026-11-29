import Link from "next/link";
import { requirePermission } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { AdminHeader, Section, Table, Td, Pill } from "@/components/admin/ui";

export default async function Customers({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await requirePermission("customers.view");
  const { q } = await searchParams;
  const [users, requests] = await Promise.all([
    db.user.findMany({ where: { role: "CUSTOMER", anonymizedAt: null, ...(q ? { OR: [{ email: { contains: q, mode: "insensitive" } }, { name: { contains: q, mode: "insensitive" } }] } : {}) }, include: { _count: { select: { orders: true, devices: true, tickets: true } } }, orderBy: { createdAt: "desc" }, take: 300 }),
    db.deletionRequest.findMany({ where: { status: "PENDING" }, include: { user: true }, orderBy: { createdAt: "asc" } }),
  ]);
  return (
    <div>
      <AdminHeader title="Klanten" actions={<a href="/api/admin/export/customers" className="btn-secondary btn-sm">CSV-export</a>} />
      {requests.length > 0 && (
        <Section title="Verwijderingsaanvragen" description="Verwerk binnen 30 dagen (AVG). Open de klant en kies ‘Anonimiseren’.">
          <ul className="space-y-2 text-sm">{requests.map((r) => <li key={r.id}><Link href={`/admin/customers/${r.userId}`} className="font-medium hover:text-accent">{r.user.email}</Link> <span className="text-muted">— aangevraagd {r.createdAt.toLocaleDateString("nl-BE")}</span></li>)}</ul>
        </Section>
      )}
      <form className="mb-4 flex gap-2"><input name="q" defaultValue={q} placeholder="Naam of e-mail" className="field !py-2 max-w-xs" aria-label="Zoeken" /><button className="btn-secondary btn-sm">Zoeken</button></form>
      <Table head={["Naam", "E-mail", "Land", "Bestellingen", "Apparaten", "Tickets", "Sinds", ""]} empty={!users.length}>
        {users.map((u) => <tr key={u.id} className="hover:bg-surface/60"><Td><Link href={`/admin/customers/${u.id}`} className="font-medium hover:text-accent">{u.name}</Link></Td><Td>{u.email}</Td><Td>{u.country}</Td><Td>{u._count.orders}</Td><Td>{u._count.devices}</Td><Td>{u._count.tickets}</Td><Td>{u.createdAt.toLocaleDateString("nl-BE")}</Td><Td>{u.totpEnabled && <Pill tone="ok">2FA</Pill>}</Td></tr>)}
      </Table>
    </div>
  );
}
