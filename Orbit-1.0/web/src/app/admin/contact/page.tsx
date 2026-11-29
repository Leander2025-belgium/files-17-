import { requirePermission } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { AdminHeader, Pill } from "@/components/admin/ui";
import { EntityForm } from "@/components/admin/entity-form";

export default async function Contact() {
  await requirePermission("support.manage");
  const list = await db.contactMessage.findMany({ orderBy: { createdAt: "desc" }, take: 300 });
  return (
    <div>
      <AdminHeader title="Contactberichten" description="Berichten via het contactformulier. Beantwoord per e-mail en markeer als behandeld." />
      {list.length === 0 && <p className="text-muted">Geen berichten.</p>}
      <ul className="space-y-4">
        {list.map((m) => (
          <li key={m.id} className="panel p-5">
            <div className="flex flex-wrap justify-between gap-2"><p className="font-semibold">{m.subject}</p>{m.handled ? <Pill tone="ok">Behandeld</Pill> : <Pill tone="warn">Nieuw</Pill>}</div>
            <p className="mt-1 text-sm text-muted">{m.createdAt.toLocaleString("nl-BE")} — {m.name} — <a href={`mailto:${m.email}`} className="hover:text-accent">{m.email}</a></p>
            <p className="mt-3 whitespace-pre-wrap text-sm">{m.body}</p>
            <div className="mt-4"><EntityForm entity="contact" id={m.id} fields={[{ name: "handled", label: "Behandeld", type: "checkbox" }]} initial={{ handled: m.handled }} deletable redirectTo="/admin/contact" /></div>
          </li>
        ))}
      </ul>
    </div>
  );
}
