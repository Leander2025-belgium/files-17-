import type { Metadata } from "next";
import Link from "next/link";
import { getT } from "@/lib/i18n/server";
import { tr, fmtDate } from "@/lib/i18n";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Nieuws", alternates: { canonical: "/news" } };

export default async function NewsPage() {
  const { t, locale } = await getT();
  const list = await db.article.findMany({ where: { published: true, type: { in: ["NEWS", "ANNOUNCEMENT"] } }, orderBy: { publishedAt: "desc" } });
  return (
    <div className="shell max-w-4xl py-16">
      <h1 className="type-display text-display-lg">{t.news.title}</h1>
      {list.length === 0 ? <p className="mt-8 text-muted">{t.news.empty}</p> : (
        <ul className="mt-10 divide-y divide-line border-y border-line">
          {list.map((a) => (
            <li key={a.id}><Link href={`/news/${a.slug}`} className="block py-6 hover:text-accent"><time className="text-sm text-muted">{fmtDate(a.publishedAt, locale)}</time><h2 className="type-wide mt-1 text-2xl">{tr(a, "title", locale)}</h2><p className="mt-2 text-muted">{tr(a, "excerpt", locale)}</p></Link></li>
          ))}
        </ul>
      )}
    </div>
  );
}
