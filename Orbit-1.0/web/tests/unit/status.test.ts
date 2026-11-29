import { describe, expect, it } from "vitest";
import { isPurchasable, canJoinWaitlist, canRequestQuote, emitsStructuredData, PRODUCT_STATUSES } from "@/lib/status";

describe("product availability rules", () => {
  it("only PREORDER and IN_STOCK (with stock) are purchasable", () => {
    const ok = PRODUCT_STATUSES.filter((s) => isPurchasable({ status: s, stock: 5 }));
    expect(ok).toEqual(["PREORDER", "IN_STOCK"]);
    expect(isPurchasable({ status: "IN_STOCK", stock: 0 })).toBe(false);
  });
  it("default status IN_DEVELOPMENT is never purchasable", () => {
    expect(isPurchasable({ status: "IN_DEVELOPMENT", stock: 100 })).toBe(false);
    expect(canJoinWaitlist({ status: "IN_DEVELOPMENT" })).toBe(true);
  });
  it("quote-only products cannot be bought online", () => {
    expect(isPurchasable({ status: "IN_STOCK", stock: 5, quoteOnly: true })).toBe(false);
    expect(canRequestQuote({ status: "IN_DEVELOPMENT", quoteOnly: true })).toBe(true);
  });
  it("structured data only for buyable products", () => {
    expect(emitsStructuredData({ status: "COMING_SOON", stock: 0 })).toBe(false);
    expect(emitsStructuredData({ status: "PREORDER", stock: 0 })).toBe(true);
  });
});
