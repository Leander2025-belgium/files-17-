// Pure pricing engine — no database access, fully unit-tested (tests/unit/pricing.test.ts).
import { grossToNet, regross } from "./money";

export type OptionLike = {
  id: string;
  group: string;
  name: string;
  priceDelta: number;
  costDelta: number;
  isDefault: boolean;
  available: boolean;
};

export const MULTI_GROUPS = new Set(["ACCESSORY"]);

/**
 * Normalises a configuration: keeps only valid, available option ids,
 * enforces one choice per single-select group and fills defaults.
 */
export function resolveOptions(options: OptionLike[], selectedIds: string[]): OptionLike[] {
  const byId = new Map(options.map((o) => [o.id, o]));
  const chosen = new Map<string, OptionLike[]>();
  for (const id of selectedIds) {
    const o = byId.get(id);
    if (!o || !o.available) continue;
    const list = chosen.get(o.group) ?? [];
    if (MULTI_GROUPS.has(o.group)) {
      if (!list.some((x) => x.id === o.id)) list.push(o);
    } else {
      list.splice(0, list.length, o);
    }
    chosen.set(o.group, list);
  }
  // Fill defaults for single-select groups without a selection.
  const groups = new Set(options.map((o) => o.group));
  for (const g of groups) {
    if (MULTI_GROUPS.has(g) || chosen.has(g)) continue;
    const def =
      options.find((o) => o.group === g && o.isDefault && o.available) ??
      options.find((o) => o.group === g && o.available);
    if (def) chosen.set(g, [def]);
  }
  return [...chosen.values()].flat();
}

export function configuredUnitPrice(basePriceCents: number, baseCostCents: number, resolved: OptionLike[]) {
  const gross = basePriceCents + resolved.reduce((s, o) => s + o.priceDelta, 0);
  const cost = baseCostCents + resolved.reduce((s, o) => s + o.costDelta, 0);
  return { grossBase: gross, cost };
}

export type LineInput = { unitGrossBase: number; unitCost: number; quantity: number };

export type Discount = {
  type: "PERCENT" | "FIXED";
  value: number;
  minOrderCents: number;
} | null;

export type CountryLike = { vatRate: number; shippingCents: number; freeShippingFromCents: number | null };

export type Totals = {
  vatRate: number;
  lines: { unitNet: number; unitGross: number; lineNet: number; lineGross: number }[];
  subtotalNet: number;
  subtotalGross: number;
  discountNet: number;
  discountGross: number;
  shippingNet: number;
  shippingGross: number;
  vat: number;
  total: number;
  cost: number;
  discountRejected?: "MIN_ORDER";
};

/**
 * Consumer (B2C) pricing is gross-based: the prices customers see are exact and add up.
 * Net amounts are derived; VAT = total − net so that net + VAT always equals the total.
 */
export function computeTotals(lines: LineInput[], baseVat: number, country: CountryLike, discount: Discount): Totals {
  const vatRate = country.vatRate;
  const toNet = (g: number) => grossToNet(g, vatRate);
  const outLines = lines.map((l) => {
    const unitGross = regross(l.unitGrossBase, baseVat, vatRate);
    return { unitNet: toNet(unitGross), unitGross, lineNet: toNet(unitGross * l.quantity), lineGross: unitGross * l.quantity };
  });
  const subtotalGross = outLines.reduce((s, l) => s + l.lineGross, 0);
  const cost = lines.reduce((s, l) => s + l.unitCost * l.quantity, 0);

  let discountGross = 0;
  let discountRejected: Totals["discountRejected"];
  if (discount) {
    if (subtotalGross < discount.minOrderCents) {
      discountRejected = "MIN_ORDER";
    } else if (discount.type === "PERCENT") {
      discountGross = Math.round((subtotalGross * Math.min(100, Math.max(0, discount.value))) / 100);
    } else {
      discountGross = Math.min(subtotalGross, Math.max(0, discount.value));
    }
  }

  const freeShipping =
    lines.length === 0 || (country.freeShippingFromCents != null && subtotalGross >= country.freeShippingFromCents);
  const shippingGross = freeShipping ? 0 : country.shippingCents;

  const total = subtotalGross - discountGross + shippingGross;
  const subtotalNet = toNet(subtotalGross);
  const discountNet = toNet(discountGross);
  const shippingNet = toNet(shippingGross);
  const vat = total - (subtotalNet - discountNet + shippingNet);
  return {
    vatRate,
    lines: outLines,
    subtotalNet,
    subtotalGross,
    discountNet,
    discountGross,
    shippingNet,
    shippingGross,
    vat,
    total,
    cost,
    discountRejected,
  };
}
