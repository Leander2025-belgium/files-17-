import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { getT } from "@/lib/i18n/server";
import { fmtDate } from "@/lib/i18n";
import { TicketForm } from "@/components/account/forms";

export default async function TicketDetail({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const { t, locale } = await getT();
  const tk = await db.ticket.findFirst({ where: { id, userId: user.id }, include: { messages: { orderBy: { createdAt: "asc" } } } });
  if (!tk) notFound();
  return (
    <div>
      <p className="text-sm text-muted">{tk.number}</p>
      <h1 className="type-display text-display-sm">{tk.subject}</h1>
      <ol className="mt-8 space-y-4">
        {tk.messages.map((m) => (
          <li key={m.id} className={`rounded-2xl p-4 ${m.fromStaff ? "border border-electric/40 bg-electric/5" : "bg-surface"}`}>
            <p className="text-xs text-muted">{m.fromStaff ? "Orbit Support" : m.author} — {fmtDate(m.createdAt, locale, true)}</p>
            <p className="mt-2 whitespace-pre-wrap">{m.body}</p>
          </li>
        ))}
      </ol>
      {tk.status !== "CLOSED" && <div className="mt-8"><TicketForm ticketId={tk.id} /></div>}
    </div>
  );
}
