import { requirePermission } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { can } from "@/lib/rbac";
import { formatMoney } from "@/lib/money";
import { AdminHeader, Pill } from "@/components/admin/ui";
import { EntityForm } from "@/components/admin/entity-form";

const STATUS = [["NEW", "Nieuw"], ["IN_REVIEW", "In behandeling"], ["QUOTED", "Offerte verstuurd"], ["ACCEPTED", "Aanvaard"], ["DECLINED", "Afgewezen"], ["CLOSED", "Afgesloten"]].map(([value, label]) => ({ value, label }));

export default async function Quotes({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const user = await requirePermission("orders.view");
  const { status } = await searchParams;
  const list = await db.quoteRequest.findMany({ where: status ? { status } : {}, include: { product: true }, orderBy: { createdAt: "desc" }, take: 300 });
  return (
    <div>
      <AdminHeader title="Offerteaanvragen" description="Inclusief Orbit AI Enterprise-configuraties. Stuur de offerte zelf per e-mail; registreer hier status en bedrag zodat de klant het in zijn account ziet." actions={<a href="/api/admin/export/quotes" className="btn-secondary btn-sm">CSV-export</a>} />
      <form className="mb-4 flex gap-2"><select name="status" defaultValue={status ?? ""} className="field !py-2 max-w-[220px]" aria-label="Status"><option value="">Alle</option>{STATUS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}</select><button className="btn-secondary btn-sm">Filteren</button></form>
      {list.length === 0 && <p className="text-muted">Geen offerteaanvragen.</p>}
      <ul className="space-y-4">
        {list.map((q) => (
          <li key={q.id} className="panel p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-semibold">{q.number} <span className="font-normal text-muted">— {q.product?.name ?? "Algemeen"} × {q.quantity}</span></p>
              <Pill tone={q.status === "NEW" ? "warn" : "info"}>{STATUS.find((s) => s.value === q.status)?.label}</Pill>
            </div>
            <p className="mt-1 text-sm text-muted">{q.createdAt.toLocaleString("nl-BE")} — {q.name}{q.company ? `, ${q.company}` : ""} — <a href={`mailto:${q.email}`} className="hover:text-accent">{q.email}</a>{q.phone ? ` — ${q.phone}` : ""}{q.country ? ` — ${q.country}` : ""}</p>
            {q.message && <p className="mt-3 whitespace-pre-wrap text-sm">{q.message}</p>}
            {Object.keys(q.configuration as object).length > 0 && (
              <dl className="mt-3 grid gap-x-6 gap-y-1 rounded-xl bg-raised p-3 text-xs sm:grid-cols-2">
                {Object.entries(q.configuration as Record<string, unknown>).map(([k, v]) => <div key={k} className="flex justify-between gap-3"><dt className="text-muted">{k}</dt><dd>{k === "estimateCents" ? formatMoney(Number(v)) : String(v ?? "—")}</dd></div>)}
              </dl>
            )}
            {can(user.role, "orders.manage") && <details className="mt-4"><summary className="cursor-pointer text-sm text-accent">Behandelen</summary><div className="mt-4"><EntityForm entity="quotes" id={q.id} fields={[{ name: "status", label: "Status", type: "select", required: true, options: STATUS }, { name: "quotedCents", label: "Offertebedrag incl. btw", type: "money" }, { name: "validUntil", label: "Geldig tot", type: "date" }, { name: "adminNote", label: "Interne notitie", type: "textarea" }]} initial={{ status: q.status, quotedCents: q.quotedCents, validUntil: q.validUntil, adminNote: q.adminNote }} /></div></details>}
          </li>
        ))}
      </ul>
    </div>
  );
}
