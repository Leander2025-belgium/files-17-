import type { Metadata } from "next";
import Link from "next/link";
import { getT } from "@/lib/i18n/server";
import { tr } from "@/lib/i18n";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { WarrantyCheck } from "@/components/site/support-forms";
import { TicketForm } from "@/components/account/forms";

export const metadata: Metadata = { title: "Support", alternates: { canonical: "/support" } };

export default async function SupportPage() {
  const { t, locale } = await getT();
  const [kb, faqs, user, openIncidents] = await Promise.all([
    db.article.findMany({ where: { published: true, type: { in: ["KB", "MANUAL", "INSTALL"] } }, orderBy: { publishedAt: "desc" } }),
    db.faq.findMany({ where: { published: true, productId: null }, orderBy: { sortOrder: "asc" } }),
    getCurrentUser(),
    db.incident.count({ where: { resolvedAt: null } }),
  ]);
  const groups = [
    { key: "KB", title: t.support.kb },
    { key: "MANUAL", title: t.support.manuals },
    { key: "INSTALL", title: t.support.install },
  ];
  return (
    <div>
      <section className="shell pb-10 pt-16">
        <h1 className="type-display text-display-lg">{t.support.title}</h1>
        <p className="type-wide mt-3 text-display-sm text-muted">{t.support.subtitle}</p>
        <nav className="mt-10 grid gap-px overflow-hidden rounded-xl3 border border-line bg-line sm:grid-cols-2 lg:grid-cols-4" aria-label={t.support.title}>
          {[
            ["#kb", t.support.kb],
            ["#faq", t.support.faq],
            ["/support/downloads", t.support.downloads],
            ["#warranty", t.support.warranty],
            ["#ticket", t.support.tickets],
            ["/support/contact", t.support.contact],
            ["/support/status", `${t.support.systemStatus}${openIncidents ? ` (${openIncidents})` : ""}`],
            ["/support/downloads#firmware", t.support.firmware],
          ].map(([href, label]) => <Link key={href} href={href} className="bg-bg p-5 font-medium hover:bg-surface">{label}</Link>)}
        </nav>
      </section>

      <section id="kb" className="shell scroll-mt-20 py-12">
        {groups.map((g) => {
          const list = kb.filter((a) => a.type === g.key);
          return (
            <div key={g.key} className="mb-10">
              <h2 className="type-wide text-2xl">{g.title}</h2>
              {list.length ? (
                <ul className="mt-4 divide-y divide-line border-y border-line">
                  {list.map((a) => <li key={a.id}><Link href={`/support/articles/${a.slug}`} className="block py-4 hover:text-accent"><span className="font-medium">{tr(a, "title", locale)}</span><span className="block text-sm text-muted">{tr(a, "excerpt", locale)}</span></Link></li>)}
                </ul>
              ) : <p className="mt-3 text-muted">{t.product.manualsEmpty}</p>}
            </div>
          );
        })}
      </section>

      <section id="faq" className="shell scroll-mt-20 py-12">
        <h2 className="type-wide text-2xl">{t.support.faq}</h2>
        <div className="mt-4 divide-y divide-line border-y border-line">
          {faqs.map((f) => (
            <details key={f.id} className="group py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium">{tr(f, "question", locale)}<span className="text-xl text-accent transition-transform group-open:rotate-45" aria-hidden>+</span></summary>
              <p className="mt-3 text-muted">{tr(f, "answer", locale)}</p>
            </details>
          ))}
        </div>
      </section>

      <section id="warranty" className="shell scroll-mt-20 py-12">
        <h2 className="type-wide text-2xl">{t.support.warranty}</h2>
        <p className="mt-2 text-muted">{t.support.warrantyBody}</p>
        <div className="mt-6 max-w-xl"><WarrantyCheck /></div>
      </section>

      <section id="ticket" className="shell scroll-mt-20 py-12">
        <h2 className="type-wide text-2xl">{t.support.tickets}</h2>
        <p className="mt-2 text-muted">{t.support.ticketsBody}</p>
        <div className="panel mt-6 max-w-3xl p-6"><TicketForm signedIn={!!user} /></div>
      </section>
    </div>
  );
}
