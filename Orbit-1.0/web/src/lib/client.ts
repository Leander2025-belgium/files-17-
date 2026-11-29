// Browser-side helpers (no server imports).
export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: string; status: number; fields?: { path: string; message: string }[] };

export async function api<T = unknown>(url: string, body?: unknown, method = body === undefined ? "GET" : "POST"): Promise<ApiResult<T>> {
  try {
    const res = await fetch(url, {
      method,
      headers: body !== undefined ? { "Content-Type": "application/json" } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      credentials: "same-origin",
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return { ok: false, error: data.error || "ERROR", status: res.status, fields: data.fields };
    return { ok: true, data: data as T };
  } catch {
    return { ok: false, error: "NETWORK", status: 0 };
  }
}

const LOCALE_TAGS: Record<string, string> = { nl: "nl-BE", en: "en-IE", fr: "fr-BE", de: "de-DE" };
export function money(cents: number, locale = "nl", currency = "EUR") {
  const decimals = cents % 100 !== 0;
  return new Intl.NumberFormat(LOCALE_TAGS[locale] || "nl-BE", {
    style: "currency",
    currency,
    minimumFractionDigits: decimals ? 2 : 0,
    maximumFractionDigits: decimals ? 2 : 0,
  }).format(cents / 100);
}

export function regross(baseGross: number, baseVat: number, destVat: number) {
  if (baseVat === destVat) return baseGross;
  return Math.round((baseGross / (1 + baseVat / 100)) * (1 + destVat / 100));
}

// localStorage helpers that never throw (private mode, blocked storage).
export function readLocal<T>(key: string, fallback: T): T {
  try {
    const v = window.localStorage.getItem(key);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
}
export function writeLocal(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    window.dispatchEvent(new CustomEvent("orbit-storage", { detail: key }));
  } catch {
    /* ignore */
  }
}
