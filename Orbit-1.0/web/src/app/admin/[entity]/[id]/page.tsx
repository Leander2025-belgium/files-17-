import { notFound } from "next/navigation";
import { requirePermission } from "@/lib/auth/session";
import { VIEWS } from "@/lib/admin/views";
import { AdminHeader } from "@/components/admin/ui";
import { EntityForm } from "@/components/admin/entity-form";

export default async function EntityEdit({ params }: { params: Promise<{ entity: string; id: string }> }) {
  const { entity, id } = await params;
  const v = VIEWS[entity];
  if (!v) notFound();
  await requirePermission(v.permission);
  const row = await v.load(decodeURIComponent(id));
  if (!row) notFound();
  const exists = entity !== "emails" || (row as { updatedAt?: Date }).updatedAt !== undefined;
  return (
    <div>
      <AdminHeader title={v.title} description={v.description} />
      <div className="panel p-6">
        {exists ? (
          <EntityForm entity={v.entity} id={decodeURIComponent(id)} fields={await v.fields()} initial={JSON.parse(JSON.stringify(row))} redirectTo={`/admin/${entity}`} deletable={v.deletable} />
        ) : (
          <EntityForm entity={v.entity} fields={await v.fields()} initial={JSON.parse(JSON.stringify(row))} redirectTo={`/admin/${entity}`} submitLabel="Aangepaste versie opslaan" />
        )}
      </div>
    </div>
  );
}
