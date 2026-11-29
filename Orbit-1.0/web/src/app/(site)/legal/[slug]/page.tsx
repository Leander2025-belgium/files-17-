import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getT } from "@/lib/i18n/server";
import { tr, fmt, fmtDate } from "@/lib/i18n";
import { db } from "@/lib/db";
import { getBusiness } from "@/lib/settings";
import { renderMarkdown, fillPlaceholders } from "@/lib/markdown";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = await db.legalPage.findUnique({ where: { slug: (await params).slug } });
  return p ? { title: p.title } : {};
}

export default async function LegalPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { t, locale } = await getT();
  const page = await db.legalPage.findUnique({ where: { slug } });
  if (!page) notFound();
  const business = await getBusiness();
  const body = fillPlaceholders(tr(page, "body", locale), business as unknown as Record<string, string>, t.legal.missing);
  const showDraft = !page.reviewed || /\[\[/.test(body);
  return (
    <article className="shell max-w-3xl py-16">
      <h1 className="type-display text-display-md">{tr(page, "title", locale)}</h1>
      <p className="mt-3 text-sm text-muted">{fmt(t.legal.lastUpdated, { date: fmtDate(page.updatedAt, locale) })}</p>
      {showDraft && <p className="mt-6 rounded-2xl border border-amber-500/40 bg-amber-500/5 p-4 text-sm" role="note">{t.legal.draftNotice}</p>}
      <div className="prose-orbit mt-8" dangerouslySetInnerHTML={{ __html: renderMarkdown(body.replace(/^> .*\n\n?/m, "")) }} />
    </article>
  );
}
