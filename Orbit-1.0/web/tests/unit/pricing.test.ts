import { describe, expect, it } from "vitest";
import { computeTotals, configuredUnitPrice, resolveOptions, type OptionLike } from "@/lib/pricing";
import { grossToNet, regross, marginPercent, formatMoney } from "@/lib/money";

const opts: OptionLike[] = [
  { id: "m16", group: "MEMORY", name: "16 GB", priceDelta: 0, costDelta: 0, isDefault: true, available: true },
  { id: "m32", group: "MEMORY", name: "32 GB", priceDelta: 12000, costDelta: 5000, isDefault: false, available: true },
  { id: "s1", group: "STORAGE", name: "512 GB", priceDelta: 0, costDelta: 0, isDefault: true, available: true },
  { id: "s2", group: "STORAGE", name: "2 TB", priceDelta: 19000, costDelta: 9000, isDefault: false, available: false },
  { id: "a1", group: "ACCESSORY", name: "Wall mount", priceDelta: 3900, costDelta: 1000, isDefault: false, available: true },
  { id: "a2", group: "ACCESSORY", name: "Bag", priceDelta: 2000, costDelta: 500, isDefault: false, available: true },
];
const BE = { vatRate: 21, shippingCents: 0, freeShippingFromCents: null };
const NL = { vatRate: 21, shippingCents: 1500, freeShippingFromCents: 100000 };
const DE = { vatRate: 19, shippingCents: 2500, freeShippingFromCents: 150000 };

describe("configurator", () => {
  it("fills defaults and keeps one option per single-select group", () => {
    const r = resolveOptions(opts, ["m16", "m32"]).map((o) => o.id);
    expect(r).toContain("m32");
    expect(r).not.toContain("m16");
    expect(r).toContain("s1");
  });
  it("ignores unavailable and unknown options (server-side enforcement)", () => {
    const r = resolveOptions(opts, ["s2", "nope"]).map((o) => o.id);
    expect(r).toEqual(expect.arrayContaining(["m16", "s1"]));
    expect(r).not.toContain("s2");
  });
  it("allows multiple accessories without duplicates", () => {
    const r = resolveOptions(opts, ["a1", "a2", "a1"]).filter((o) => o.group === "ACCESSORY");
    expect(r.map((o) => o.id)).toEqual(["a1", "a2"]);
  });
  it("computes configured gross price and cost", () => {
    const r = configuredUnitPrice(49900, 30000, resolveOptions(opts, ["m32", "a1"]));
    expect(r.grossBase).toBe(49900 + 12000 + 3900);
    expect(r.cost).toBe(30000 + 5000 + 1000);
  });
});

describe("totals & VAT", () => {
  it("keeps consumer prices exact when destination VAT equals base VAT (no rounding drift)", () => {
    const t = computeTotals([{ unitGrossBase: 109900, unitCost: 0, quantity: 1 }], 21, BE, null);
    expect(t.lines[0].unitGross).toBe(109900);
    expect(t.total).toBe(109900);
    expect(t.subtotalNet + t.vat).toBe(109900);
  });
  it("re-prices for a country with another VAT rate (net constant)", () => {
    const t = computeTotals([{ unitGrossBase: 121000, unitCost: 0, quantity: 1 }], 21, DE, null);
    expect(t.lines[0].unitGross).toBe(119000); // 1000.00 net + 19 %
    expect(t.vatRate).toBe(19);
  });
  it("net + VAT always equals total", () => {
    for (const price of [49900, 109900, 269900, 1499900, 39999, 12345]) {
      for (const c of [BE, NL, DE]) {
        const t = computeTotals([{ unitGrossBase: price, unitCost: 0, quantity: 3 }], 21, c, { type: "PERCENT", value: 7, minOrderCents: 0 });
        expect(t.subtotalNet - t.discountNet + t.shippingNet + t.vat).toBe(t.total);
      }
    }
  });
  it("applies shipping and free-shipping thresholds per country", () => {
    expect(computeTotals([{ unitGrossBase: 49900, unitCost: 0, quantity: 1 }], 21, NL, null).shippingGross).toBe(1500);
    expect(computeTotals([{ unitGrossBase: 109900, unitCost: 0, quantity: 1 }], 21, NL, null).shippingGross).toBe(0);
    expect(computeTotals([], 21, NL, null).shippingGross).toBe(0);
  });
  it("applies percentage and fixed discounts and respects minimum order", () => {
    const pct = computeTotals([{ unitGrossBase: 100000, unitCost: 0, quantity: 1 }], 21, BE, { type: "PERCENT", value: 10, minOrderCents: 0 });
    expect(pct.discountGross).toBe(10000);
    expect(pct.total).toBe(90000);
    const fixed = computeTotals([{ unitGrossBase: 100000, unitCost: 0, quantity: 1 }], 21, BE, { type: "FIXED", value: 2500, minOrderCents: 0 });
    expect(fixed.total).toBe(97500);
    const min = computeTotals([{ unitGrossBase: 10000, unitCost: 0, quantity: 1 }], 21, BE, { type: "FIXED", value: 2500, minOrderCents: 50000 });
    expect(min.discountRejected).toBe("MIN_ORDER");
    expect(min.total).toBe(10000);
  });
  it("never discounts below zero", () => {
    const t = computeTotals([{ unitGrossBase: 1000, unitCost: 0, quantity: 1 }], 21, BE, { type: "FIXED", value: 999999, minOrderCents: 0 });
    expect(t.total).toBe(0);
  });
});

describe("money helpers", () => {
  it("converts and formats", () => {
    expect(grossToNet(12100, 21)).toBe(10000);
    expect(regross(12100, 21, 21)).toBe(12100);
    expect(regross(12100, 21, 19)).toBe(11900);
    expect(marginPercent(10000, 6000)).toBe(40);
    expect(formatMoney(109900, "nl").replace(/\s/g, " ")).toMatch(/1\.099/);
  });
});
