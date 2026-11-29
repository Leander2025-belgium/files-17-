import Link from "next/link";
import { notFound } from "next/navigation";
import { requirePermission } from "@/lib/auth/session";
import { VIEWS } from "@/lib/admin/views";
import { AdminHeader, Table, Td } from "@/components/admin/ui";

export default async function EntityList({ params }: { params: Promise<{ entity: string }> }) {
  const { entity } = await params;
  const v = VIEWS[entity];
  if (!v) notFound();
  await requirePermission(v.permission);
  const rows = await v.list();
  return (
    <div>
      <AdminHeader title={v.title} description={v.description} actions={v.creatable ? <Link href={`/admin/${entity}/new`} className="btn-primary btn-sm">Toevoegen</Link> : undefined} />
      <Table head={v.columns} empty={!rows.length}>
        {rows.map((r) => (
          <tr key={r.id} className="hover:bg-surface/60">
            {r.cells.map((c, i) => <Td key={i}>{i === 0 ? <Link href={`/admin/${entity}/${encodeURIComponent(r.id)}`} className="font-medium hover:text-accent">{c ?? "—"}</Link> : c ?? "—"}</Td>)}
          </tr>
        ))}
      </Table>
    </div>
  );
}
