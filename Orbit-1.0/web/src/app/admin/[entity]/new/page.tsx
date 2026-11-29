import { notFound } from "next/navigation";
import { requirePermission } from "@/lib/auth/session";
import { VIEWS } from "@/lib/admin/views";
import { AdminHeader } from "@/components/admin/ui";
import { EntityForm } from "@/components/admin/entity-form";

export default async function EntityNew({ params }: { params: Promise<{ entity: string }> }) {
  const { entity } = await params;
  const v = VIEWS[entity];
  if (!v || !v.creatable) notFound();
  await requirePermission(v.permission);
  return (
    <div>
      <AdminHeader title={`${v.title} — nieuw`} description={v.description} />
      <div className="panel p-6"><EntityForm entity={v.entity} fields={await v.fields()} initial={v.defaults} redirectTo={`/admin/${entity}`} submitLabel="Aanmaken" /></div>
    </div>
  );
}
