import type { Metadata } from "next";
import { getT } from "@/lib/i18n/server";
import { fmtDate } from "@/lib/i18n";
import { db } from "@/lib/db";
import { IconDownload } from "@/components/ui/icons";

export const metadata: Metadata = { title: "Downloads" };

// Only real, published downloads are listed — nothing is shown until the owner uploads software or firmware.
export default async function Downloads() {
  const { t, locale } = await getT();
  const all = await db.download.findMany({ where: { published: true }, include: { product: true }, orderBy: { createdAt: "desc" } });
  const sections = [
    { id: "software", title: t.support.downloads, list: all.filter((d) => d.type !== "FIRMWARE"), empty: t.support.downloadsEmpty },
    { id: "firmware", title: t.support.firmware, list: all.filter((d) => d.type === "FIRMWARE"), empty: t.support.firmwareEmpty },
  ];
  return (
    <div className="shell max-w-4xl py-16">
      <h1 className="type-display text-display-md">{t.support.downloads}</h1>
      {sections.map((s) => (
        <section key={s.id} id={s.id} className="mt-12 scroll-mt-20">
          <h2 className="type-wide text-2xl">{s.title}</h2>
          {s.list.length ? (
            <ul className="mt-4 divide-y divide-line border-y border-line">
              {s.list.map((d) => (
                <li key={d.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                  <div><p className="font-medium">{d.title} {d.version}</p><p className="text-sm text-muted">{d.product?.name ?? "Orbit"} — {fmtDate(d.createdAt, locale)}{d.checksum ? ` — SHA-256 ${d.checksum.slice(0, 16)}…` : ""}</p></div>
                  <a href={d.url} className="btn-secondary btn-sm" rel="noopener"><IconDownload className="h-4 w-4" />Download</a>
                </li>
              ))}
            </ul>
          ) : <p className="mt-4 rounded-2xl border border-dashed border-line p-6 text-muted">{s.empty}</p>}
        </section>
      ))}
    </div>
  );
}
