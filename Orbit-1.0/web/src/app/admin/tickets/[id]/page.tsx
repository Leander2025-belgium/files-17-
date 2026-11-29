import { notFound } from "next/navigation";
import { requirePermission } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { AdminHeader, Section } from "@/components/admin/ui";
import { TicketReply } from "@/components/admin/ticket-reply";

export default async function TicketDetail({ params }: { params: Promise<{ id: string }> }) {
  await requirePermission("support.manage");
  const { id } = await params;
  const tk = await db.ticket.findUnique({ where: { id }, include: { messages: { orderBy: { createdAt: "asc" } }, user: true } });
  if (!tk) notFound();
  const device = tk.serial ? await db.serialNumber.findUnique({ where: { serial: tk.serial.toUpperCase() }, include: { product: true } }) : null;
  return (
    <div>
      <AdminHeader title={`${tk.number} — ${tk.subject}`} description={`${tk.name} <${tk.email}> — ${tk.category}${tk.serial ? ` — serienummer ${tk.serial}${device ? ` (${device.product.name}, garantie tot ${device.warrantyUntil?.toLocaleDateString("nl-BE") ?? "?"})` : " (onbekend)"}` : ""}`} />
      <ol className="space-y-4">
        {tk.messages.map((m) => (
          <li key={m.id} className={`rounded-2xl p-4 ${m.fromStaff ? "border border-electric/40 bg-electric/5" : "bg-surface"}`}>
            <p className="text-xs text-muted">{m.fromStaff ? `Orbit Support (${m.author})` : m.author} — {m.createdAt.toLocaleString("nl-BE")}</p>
            <p className="mt-2 whitespace-pre-wrap text-sm">{m.body}</p>
          </li>
        ))}
      </ol>
      <div className="mt-6"><Section title="Beantwoorden"><TicketReply id={tk.id} status={tk.status} priority={tk.priority} /></Section></div>
    </div>
  );
}
