// Product availability rules — the single source of truth for what a visitor may do.
export const PRODUCT_STATUSES = [
  "IN_DEVELOPMENT",
  "COMING_SOON",
  "WAITLIST",
  "PREORDER",
  "IN_STOCK",
  "SOLD_OUT",
  "DISCONTINUED",
  "ON_REQUEST",
] as const;
export type ProductStatusKey = (typeof PRODUCT_STATUSES)[number];

/** Ordering is only possible when an administrator made the product available. */
export function isPurchasable(p: { status: string; stock: number; quoteOnly?: boolean }) {
  if (p.quoteOnly) return false;
  if (p.status === "PREORDER") return true;
  if (p.status === "IN_STOCK") return p.stock > 0;
  return false;
}

/** Visitors can register interest / join a waitlist. */
export function canJoinWaitlist(p: { status: string }) {
  return ["IN_DEVELOPMENT", "COMING_SOON", "WAITLIST", "SOLD_OUT"].includes(p.status);
}

export function canRequestQuote(p: { status: string; quoteOnly?: boolean }) {
  return p.quoteOnly || p.status === "ON_REQUEST" || p.status === "PREORDER" || p.status === "IN_STOCK";
}

/** Product structured data (schema.org Offer) is only emitted for products that can actually be bought. */
export function emitsStructuredData(p: { status: string; stock: number; quoteOnly?: boolean }) {
  return isPurchasable(p);
}

export function statusTone(status: string): "neutral" | "info" | "success" | "warning" | "danger" {
  switch (status) {
    case "IN_STOCK":
      return "success";
    case "PREORDER":
    case "WAITLIST":
    case "COMING_SOON":
      return "info";
    case "SOLD_OUT":
    case "ON_REQUEST":
      return "warning";
    case "DISCONTINUED":
      return "danger";
    default:
      return "neutral";
  }
}
