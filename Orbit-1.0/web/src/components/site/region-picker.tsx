"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useI18n } from "@/components/i18n-provider";
import { api } from "@/lib/client";
import { IconGlobe } from "@/components/ui/icons";

const LOCALES = [
  ["nl", "Nederlands"],
  ["en", "English"],
  ["fr", "Français"],
  ["de", "Deutsch"],
] as const;

export function RegionPicker({ countries, compact = false }: { countries: { code: string; name: string }[]; compact?: boolean }) {
  const { t, locale, country } = useI18n();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const update = async (patch: { locale?: string; country?: string }) => {
    setBusy(true);
    await api("/api/preferences", patch);
    setBusy(false);
    router.refresh();
  };
  return (
    <div className={`flex flex-wrap items-center gap-2 text-sm ${compact ? "" : "text-muted"}`} aria-busy={busy}>
      <IconGlobe className="h-4 w-4" />
      <label className="sr-only" htmlFor={`lang-${compact}`}>{t.common.language}</label>
      <select id={`lang-${compact}`} value={locale} onChange={(e) => update({ locale: e.target.value })} className="rounded-full border border-line bg-surface px-3 py-1.5 text-sm text-fg">
        {LOCALES.map(([v, l]) => (
          <option key={v} value={v}>{l}</option>
        ))}
      </select>
      <label className="sr-only" htmlFor={`country-${compact}`}>{t.common.country}</label>
      <select id={`country-${compact}`} value={country} onChange={(e) => update({ country: e.target.value })} className="rounded-full border border-line bg-surface px-3 py-1.5 text-sm text-fg">
        {countries.map((c) => (
          <option key={c.code} value={c.code}>{c.name}</option>
        ))}
      </select>
    </div>
  );
}
