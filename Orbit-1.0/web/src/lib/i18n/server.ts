import "server-only";
import { cookies } from "next/headers";
import { COUNTRY_COOKIE, DEFAULT_LOCALE, getDictionary, isLocale, LOCALE_COOKIE, type Locale } from "./index";

export async function getLocale(): Promise<Locale> {
  const c = await cookies();
  const v = c.get(LOCALE_COOKIE)?.value;
  return isLocale(v) ? v : DEFAULT_LOCALE;
}

export async function getCountryCode(): Promise<string> {
  const c = await cookies();
  const v = c.get(COUNTRY_COOKIE)?.value;
  return v && /^[A-Z]{2}$/.test(v) ? v : "BE";
}

export async function getT() {
  const locale = await getLocale();
  return { locale, t: getDictionary(locale) };
}
