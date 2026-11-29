import { requirePermission } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { AdminHeader, Table, Td } from "@/components/admin/ui";

export default async function Audit({ searchParams }: { searchParams: Promise<{ action?: string }> }) {
  await requirePermission("audit.view");
  const { action } = await searchParams;
  const logs = await db.auditLog.findMany({ where: action ? { action: { startsWith: action } } : {}, include: { user: { select: { email: true } } }, orderBy: { createdAt: "desc" }, take: 500 });
  return (
    <div>
      <AdminHeader title="Auditlog" description="Beveiligings- en beheeracties. IP-adressen worden gepseudonimiseerd (HMAC) opgeslagen." />
      <form className="mb-4 flex gap-2"><input name="action" defaultValue={action} placeholder="Filter op actie, bv. auth. of admin.product" className="field !py-2 max-w-sm" aria-label="Actie" /><button className="btn-secondary btn-sm">Filteren</button></form>
      <Table head={["Tijdstip", "Actie", "Gebruiker", "Object", "Details", "IP-hash"]} empty={!logs.length}>
        {logs.map((l) => <tr key={l.id}><Td className="whitespace-nowrap">{l.createdAt.toLocaleString("nl-BE")}</Td><Td className="font-mono text-xs">{l.action}</Td><Td>{l.user?.email ?? "—"}</Td><Td className="text-xs">{l.entity ? `${l.entity} ${l.entityId ?? ""}` : "—"}</Td><Td className="max-w-xs truncate font-mono text-[11px]">{l.details ? JSON.stringify(l.details) : ""}</Td><Td className="font-mono text-[11px] text-muted">{l.ipHash?.slice(0, 10) ?? ""}</Td></tr>)}
      </Table>
    </div>
  );
}
