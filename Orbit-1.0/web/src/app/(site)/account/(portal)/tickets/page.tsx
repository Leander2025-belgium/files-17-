import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { getT } from "@/lib/i18n/server";
import { fmtDate } from "@/lib/i18n";
import { TicketForm } from "@/components/account/forms";

export default async function Tickets() {
  const user = await requireUser();
  const { t, locale } = await getT();
  const tickets = await db.ticket.findMany({ where: { userId: user.id }, orderBy: { updatedAt: "desc" } });
  return (
    <div>
      <h1 className="type-display text-display-md">{t.account.menu.tickets}</h1>
      {tickets.length === 0 ? <p className="mt-8 text-muted">{t.account.noTickets}</p> : (
        <ul className="mt-8 divide-y divide-line border-y border-line text-sm">
          {tickets.map((tk) => <li key={tk.id}><Link href={`/account/tickets/${tk.id}`} className="flex flex-wrap justify-between gap-2 py-4 hover:text-accent"><span className="font-medium">{tk.number}</span><span className="flex-1 px-4">{tk.subject}</span><span className="text-muted">{fmtDate(tk.updatedAt, locale)}</span><span>{tk.status}</span></Link></li>)}
        </ul>
      )}
      <section className="panel mt-10 p-6">
        <h2 className="type-wide mb-6 text-xl">{t.account.newTicket}</h2>
        <TicketForm />
      </section>
    </div>
  );
}
