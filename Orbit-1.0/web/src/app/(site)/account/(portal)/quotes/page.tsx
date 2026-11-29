import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { getT } from "@/lib/i18n/server";
import { fmtDate } from "@/lib/i18n";
import { formatMoney } from "@/lib/money";

const LABELS: Record<string, Record<string, string>> = {
  nl: { NEW: "Ontvangen", IN_REVIEW: "In behandeling", QUOTED: "Offerte verstuurd", ACCEPTED: "Aanvaard", DECLINED: "Afgewezen", CLOSED: "Afgesloten" },
  en: { NEW: "Received", IN_REVIEW: "In review", QUOTED: "Quote sent", ACCEPTED: "Accepted", DECLINED: "Declined", CLOSED: "Closed" },
  fr: { NEW: "Reçue", IN_REVIEW: "En cours", QUOTED: "Devis envoyé", ACCEPTED: "Acceptée", DECLINED: "Refusée", CLOSED: "Clôturée" },
  de: { NEW: "Eingegangen", IN_REVIEW: "In Bearbeitung", QUOTED: "Angebot gesendet", ACCEPTED: "Angenommen", DECLINED: "Abgelehnt", CLOSED: "Abgeschlossen" },
};

export default async function Quotes() {
  const user = await requireUser();
  const { t, locale } = await getT();
  const quotes = await db.quoteRequest.findMany({ where: { OR: [{ userId: user.id }, { email: user.email }] }, include: { product: true }, orderBy: { createdAt: "desc" } });
  return (
    <div>
      <h1 className="type-display text-display-md">{t.account.menu.quotes}</h1>
      {quotes.length === 0 ? <p className="mt-8 text-muted">{t.account.noQuotes}</p> : (
        <ul className="mt-8 space-y-4">
          {quotes.map((q) => (
            <li key={q.id} className="panel p-5 text-sm">
              <div className="flex flex-wrap justify-between gap-2"><span className="font-semibold">{q.number}</span><span className="text-muted">{fmtDate(q.createdAt, locale)}</span></div>
              <p className="mt-1">{q.product?.name ?? "—"} × {q.quantity}</p>
              <p className="mt-1 text-muted">{(LABELS[locale] ?? LABELS.nl)[q.status] ?? q.status}</p>
              {q.quotedCents != null && <p className="type-wide mt-3 text-xl">{formatMoney(q.quotedCents, locale)}{q.validUntil ? <span className="ml-2 text-sm text-muted">— {fmtDate(q.validUntil, locale)}</span> : null}</p>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
