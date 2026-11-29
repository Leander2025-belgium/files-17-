import nl, { type Dictionary } from "./nl";
import en from "./en";
import fr from "./fr";
import de from "./de";

export const LOCALES = ["nl", "en", "fr", "de"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "nl";
export const LOCALE_NAMES: Record<Locale, string> = { nl: "Nederlands", en: "English", fr: "Français", de: "Deutsch" };
export const LOCALE_COOKIE = "orbit_locale";
export const COUNTRY_COOKIE = "orbit_country";

const dictionaries: Record<Locale, Dictionary> = { nl, en, fr, de };

export function isLocale(v: unknown): v is Locale {
  return typeof v === "string" && (LOCALES as readonly string[]).includes(v);
}

export function getDictionary(locale: string): Dictionary {
  return dictionaries[isLocale(locale) ? locale : DEFAULT_LOCALE];
}

/** Simple `{name}` interpolation. */
export function fmt(template: string, vars: Record<string, string | number> = {}) {
  return template.replace(/\{(\w+)\}/g, (_, k) => (k in vars ? String(vars[k]) : `{${k}}`));
}

/** Localised field of a DB entity with a `translations` JSON column ({ en: { name: ... } }). */
export function tr<T extends Record<string, unknown>>(entity: T, field: keyof T & string, locale: string): string {
  const base = (entity[field] as string | null | undefined) ?? "";
  if (locale === DEFAULT_LOCALE) return base;
  const t = entity.translations as Record<string, Record<string, string>> | undefined;
  const v = t?.[locale]?.[field];
  return typeof v === "string" && v.trim() ? v : base;
}

export type { Dictionary };

export function fmtDate(d: Date, locale: string, withTime = false) {
  const tag = locale === "en" ? "en-GB" : `${locale}-BE`;
  return d.toLocaleDateString(tag, { day: "numeric", month: "short", year: "numeric", ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}) });
}
