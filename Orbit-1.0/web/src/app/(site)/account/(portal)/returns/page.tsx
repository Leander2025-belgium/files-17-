import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { getT } from "@/lib/i18n/server";
import { fmtDate } from "@/lib/i18n";

const LABELS: Record<string, Record<string, string>> = {
  nl: { REQUESTED: "Aangevraagd", APPROVED: "Goedgekeurd", RECEIVED: "Ontvangen", REFUNDED: "Terugbetaald", REJECTED: "Afgewezen" },
  en: { REQUESTED: "Requested", APPROVED: "Approved", RECEIVED: "Received", REFUNDED: "Refunded", REJECTED: "Rejected" },
  fr: { REQUESTED: "Demandé", APPROVED: "Approuvé", RECEIVED: "Reçu", REFUNDED: "Remboursé", REJECTED: "Refusé" },
  de: { REQUESTED: "Angefragt", APPROVED: "Genehmigt", RECEIVED: "Erhalten", REFUNDED: "Erstattet", REJECTED: "Abgelehnt" },
};

export default async function Returns() {
  const user = await requireUser();
  const { t, locale } = await getT();
  const list = await db.returnRequest.findMany({ where: { userId: user.id }, include: { order: true }, orderBy: { createdAt: "desc" } });
  return (
    <div>
      <h1 className="type-display text-display-md">{t.account.menu.returns}</h1>
      {list.length === 0 ? <p className="mt-8 text-muted">{t.account.noReturns}</p> : (
        <ul className="mt-8 divide-y divide-line border-y border-line text-sm">
          {list.map((r) => <li key={r.id} className="flex flex-wrap justify-between gap-2 py-4"><span className="font-medium">{r.number}</span><span>{r.order.number}</span><span className="text-muted">{fmtDate(r.createdAt, locale)}</span><span>{(LABELS[locale] ?? LABELS.nl)[r.status] ?? r.status}</span></li>)}
        </ul>
      )}
    </div>
  );
}
