import Link from "next/link";
import { requirePermission } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { AdminHeader, Table, Td, Pill } from "@/components/admin/ui";

export default async function Tickets({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requirePermission("support.manage");
  const { status } = await searchParams;
  const list = await db.ticket.findMany({ where: status ? { status } : { status: { not: "CLOSED" } }, orderBy: { updatedAt: "desc" }, take: 300, include: { _count: { select: { messages: true } } } });
  return (
    <div>
      <AdminHeader title="Supporttickets" />
      <form className="mb-4 flex gap-2"><select name="status" defaultValue={status ?? ""} className="field !py-2 max-w-[220px]" aria-label="Status"><option value="">Open tickets</option><option value="OPEN">Open</option><option value="PENDING">Wacht op klant</option><option value="ANSWERED">Beantwoord</option><option value="CLOSED">Gesloten</option></select><button className="btn-secondary btn-sm">Filteren</button></form>
      <Table head={["Ticket", "Onderwerp", "Klant", "Categorie", "Status", "Bijgewerkt"]} empty={!list.length}>
        {list.map((t) => (
          <tr key={t.id} className="hover:bg-surface/60"><Td><Link href={`/admin/tickets/${t.id}`} className="font-medium hover:text-accent">{t.number}</Link></Td><Td>{t.subject}</Td><Td>{t.email}</Td><Td>{t.category}</Td><Td><Pill tone={t.status === "OPEN" ? "warn" : t.status === "CLOSED" ? "neutral" : "info"}>{t.status}</Pill>{t.priority === "HIGH" && <span className="ml-1"><Pill tone="bad">hoog</Pill></span>}</Td><Td>{t.updatedAt.toLocaleString("nl-BE")}</Td></tr>
        ))}
      </Table>
    </div>
  );
}
