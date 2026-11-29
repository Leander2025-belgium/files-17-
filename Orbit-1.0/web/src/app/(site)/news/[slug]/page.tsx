import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getT } from "@/lib/i18n/server";
import { tr, fmtDate } from "@/lib/i18n";
import { db } from "@/lib/db";
import { renderMarkdown } from "@/lib/markdown";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const a = await db.article.findUnique({ where: { slug: (await params).slug } });
  return a ? { title: a.title, description: a.excerpt ?? undefined, openGraph: { type: "article", title: a.title } } : {};
}

export default async function NewsArticle({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { t, locale } = await getT();
  const a = await db.article.findUnique({ where: { slug } });
  if (!a || !a.published) notFound();
  return (
    <article className="shell max-w-3xl py-16">
      <Link href="/news" className="link text-sm">{t.news.title}</Link>
      <h1 className="type-display mt-4 text-display-md">{tr(a, "title", locale)}</h1>
      <time className="mt-3 block text-sm text-muted">{fmtDate(a.publishedAt, locale)}</time>
      <div className="prose-orbit mt-10" dangerouslySetInnerHTML={{ __html: renderMarkdown(tr(a, "body", locale)) }} />
    </article>
  );
}
