import "server-only";
import { db } from "./db";

// Small in-process cache to keep settings reads cheap (invalidated on write).
const cache = new Map<string, { v: unknown; at: number }>();
const TTL = 15_000;

export const DEFAULT_SETTINGS = {
  "shop.baseVatRate": 21,
  "shop.defaultCountry": "BE",
  "shop.currency": "EUR",
  "shop.pricesInclVat": true,
  "shop.orderPrefix": "ORB",
  "shop.invoicePrefix": "INV",
  "shop.returnWindowDays": 14,
  "site.maintenance": false,
  "site.maintenanceMessage": "",
  "business": {
    name: "",
    legalForm: "",
    street: "",
    postalCode: "",
    city: "",
    country: "",
    enterpriseNumber: "",
    vatNumber: "",
    email: "",
    phone: "",
    iban: "",
    bic: "",
    court: "",
  },
} as const;

export type SettingKey = keyof typeof DEFAULT_SETTINGS | string;

export async function getSetting<T = unknown>(key: SettingKey): Promise<T> {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL) return hit.v as T;
  const row = await db.setting.findUnique({ where: { key } });
  const def = (DEFAULT_SETTINGS as Record<string, unknown>)[key];
  let v: unknown = row ? row.value : def;
  if (row && def && typeof def === "object" && !Array.isArray(def)) v = { ...(def as object), ...(row.value as object) };
  cache.set(key, { v, at: Date.now() });
  return v as T;
}

export async function setSetting(key: SettingKey, value: unknown) {
  await db.setting.upsert({ where: { key }, create: { key, value: value as object }, update: { value: value as object } });
  cache.delete(key);
}

export type BusinessInfo = { [K in keyof (typeof DEFAULT_SETTINGS)["business"]]: string };

export async function getBusiness(): Promise<BusinessInfo> {
  return getSetting<BusinessInfo>("business");
}

export const REQUIRED_BUSINESS_FIELDS: (keyof BusinessInfo)[] = [
  "name",
  "legalForm",
  "street",
  "postalCode",
  "city",
  "country",
  "enterpriseNumber",
  "vatNumber",
  "email",
];

// ── Content blocks (CMS) ──
const contentCache = new Map<string, { v: unknown; at: number }>();

export async function getContent<T = Record<string, unknown>>(key: string): Promise<T | null> {
  const hit = contentCache.get(key);
  if (hit && Date.now() - hit.at < TTL) return hit.v as T | null;
  const row = await db.contentBlock.findUnique({ where: { key } });
  const v = (row?.value as T) ?? null;
  contentCache.set(key, { v, at: Date.now() });
  return v;
}

/** Localised content: value = { nl: {...}, en: {...} } → merged over the Dutch base. */
export async function getLocalizedContent<T extends Record<string, unknown>>(key: string, locale: string): Promise<Partial<T>> {
  const v = await getContent<Record<string, Partial<T>>>(key);
  if (!v) return {};
  const base = v.nl ?? {};
  const loc = v[locale] ?? {};
  const merged: Record<string, unknown> = { ...base };
  for (const [k, val] of Object.entries(loc)) if (val !== "" && val != null) merged[k] = val;
  return merged as Partial<T>;
}

export async function setContent(key: string, value: unknown) {
  await db.contentBlock.upsert({ where: { key }, create: { key, value: value as object }, update: { value: value as object } });
  contentCache.delete(key);
}

export function clearContentCache() {
  contentCache.clear();
  cache.clear();
}
