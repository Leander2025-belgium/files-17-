import Link from "next/link";
import { requirePermission } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { can } from "@/lib/rbac";
import { AdminHeader, Pill } from "@/components/admin/ui";
import { EntityForm } from "@/components/admin/entity-form";

const STATUS = [["REQUESTED", "Aangevraagd"], ["APPROVED", "Goedgekeurd"], ["RECEIVED", "Ontvangen"], ["REFUNDED", "Terugbetaald"], ["REJECTED", "Afgewezen"]].map(([value, label]) => ({ value, label }));

export default async function Returns() {
  const user = await requirePermission("orders.view");
  const list = await db.returnRequest.findMany({ include: { order: true, user: true }, orderBy: { createdAt: "desc" } });
  return (
    <div>
      <AdminHeader title="Retouren" description="Statuswijzigingen worden per e-mail en notificatie aan de klant gemeld. Registreer de terugbetaling zelf in de bestelling." />
      {list.length === 0 && <p className="text-muted">Nog geen retouraanvragen.</p>}
      <ul className="space-y-4">
        {list.map((r) => (
          <li key={r.id} id={r.id} className="panel p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-semibold">{r.number} <span className="font-normal text-muted">— bestelling <Link href={`/admin/orders/${r.orderId}`} className="hover:text-accent">{r.order.number}</Link></span></p>
              <Pill tone={r.status === "REQUESTED" ? "warn" : r.status === "REJECTED" ? "bad" : "info"}>{STATUS.find((s) => s.value === r.status)?.label}</Pill>
            </div>
            <p className="mt-1 text-sm text-muted">{r.createdAt.toLocaleString("nl-BE")} — {r.user?.email ?? r.order.email}</p>
            <p className="mt-3 whitespace-pre-wrap text-sm">{r.reason}</p>
            <ul className="mt-2 text-sm text-muted">{(r.items as { name: string; quantity: number }[]).map((i, k) => <li key={k}>{i.quantity} × {i.name}</li>)}</ul>
            {can(user.role, "orders.manage") && <details className="mt-4"><summary className="cursor-pointer text-sm text-accent">Behandelen</summary><div className="mt-4"><EntityForm entity="returns" id={r.id} fields={[{ name: "status", label: "Status", type: "select", required: true, options: STATUS }, { name: "adminNote", label: "Interne notitie", type: "textarea" }]} initial={{ status: r.status, adminNote: r.adminNote }} /></div></details>}
          </li>
        ))}
      </ul>
    </div>
  );
}
