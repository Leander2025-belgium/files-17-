// Pure money / VAT helpers. All amounts are integer cents.

export function round(n: number) {
  return Math.round(n);
}

/** Net (excl. VAT) from gross incl. a given VAT rate (percent). */
export function grossToNet(grossCents: number, vatRate: number) {
  return round(grossCents / (1 + vatRate / 100));
}

/** Gross from net. */
export function netToGross(netCents: number, vatRate: number) {
  return round(netCents * (1 + vatRate / 100));
}

/** Re-price a base-country gross price for a destination VAT rate (net stays constant). */
export function regross(baseGrossCents: number, baseVat: number, destVat: number) {
  if (baseVat === destVat) return baseGrossCents;
  return round((baseGrossCents / (1 + baseVat / 100)) * (1 + destVat / 100));
}

const LOCALE_TAGS: Record<string, string> = { nl: "nl-BE", en: "en-IE", fr: "fr-BE", de: "de-DE" };

export function formatMoney(cents: number, locale = "nl", currency = "EUR", opts?: { decimals?: boolean }) {
  const decimals = opts?.decimals ?? cents % 100 !== 0;
  return new Intl.NumberFormat(LOCALE_TAGS[locale] || "nl-BE", {
    style: "currency",
    currency,
    minimumFractionDigits: decimals ? 2 : 0,
    maximumFractionDigits: decimals ? 2 : 0,
  }).format(cents / 100);
}

export function marginPercent(netCents: number, costCents: number) {
  if (netCents <= 0) return 0;
  return Math.round(((netCents - costCents) / netCents) * 1000) / 10;
}
