import "server-only";
import { cookies } from "next/headers";
import { db } from "./db";
import { env } from "./env";
import { baseVat, getCountry, productImage, type CountryInfo } from "./catalog";
import { computeTotals, configuredUnitPrice, resolveOptions, type Discount, type Totals } from "./pricing";
import { isPurchasable } from "./status";
import { getCurrentUser } from "./auth/session";

export const CART_COOKIE = "orbit_cart";

export async function getCartId(create: boolean): Promise<string | null> {
  const c = await cookies();
  const id = c.get(CART_COOKIE)?.value;
  if (id && /^[a-z0-9]{20,40}$/.test(id)) {
    const exists = await db.cart.findUnique({ where: { id }, select: { id: true } });
    if (exists) return id;
  }
  if (!create) return null;
  const user = await getCurrentUser();
  const cart = await db.cart.create({ data: { userId: user?.id ?? null } });
  c.set(CART_COOKIE, cart.id, {
    httpOnly: true,
    sameSite: "lax",
    secure: env.secureCookies,
    path: "/",
    maxAge: 60 * 60 * 24 * 60,
  });
  return cart.id;
}

export async function findDiscount(code: string | null | undefined) {
  if (!code) return null;
  const d = await db.discountCode.findUnique({ where: { code: code.toUpperCase().trim() } });
  const now = new Date();
  if (!d || !d.active) return null;
  if (d.validFrom && d.validFrom > now) return null;
  if (d.validUntil && d.validUntil < now) return null;
  if (d.maxUses != null && d.uses >= d.maxUses) return null;
  return d;
}

export type CartLine = {
  id: string;
  productId: string;
  slug: string;
  name: string;
  sku: string;
  image: string;
  quantity: number;
  options: { id: string; group: string; name: string; priceDelta: number }[];
  unitGrossBase: number;
  unitCost: number;
  unitGross: number;
  unitNet: number;
  lineGross: number;
  stock: number;
  status: string;
};

export type CartView = {
  id: string | null;
  lines: CartLine[];
  totals: Totals;
  country: CountryInfo;
  discountCode: string | null;
  discountValid: boolean;
  removedUnavailable: boolean;
  count: number;
};

export async function loadCart(countryCode: string, opts: { cartId?: string | null } = {}): Promise<CartView> {
  const id = opts.cartId !== undefined ? opts.cartId : await getCartId(false);
  const country = await getCountry(countryCode);
  const bv = await baseVat();
  const empty: CartView = {
    id,
    lines: [],
    totals: computeTotals([], bv, country, null),
    country,
    discountCode: null,
    discountValid: false,
    removedUnavailable: false,
    count: 0,
  };
  if (!id) return empty;
  const cart = await db.cart.findUnique({
    where: { id },
    include: { items: { include: { product: { include: { options: true, media: true } } }, orderBy: { createdAt: "asc" } } },
  });
  if (!cart) return empty;

  // Server-side enforcement: items that are no longer orderable are removed.
  const unavailable = cart.items.filter((i) => !isPurchasable(i.product));
  if (unavailable.length) await db.cartItem.deleteMany({ where: { id: { in: unavailable.map((i) => i.id) } } });
  const items = cart.items.filter((i) => isPurchasable(i.product));

  const linesRaw = items.map((i) => {
    const resolved = resolveOptions(i.product.options, i.optionIds);
    const { grossBase, cost } = configuredUnitPrice(i.product.priceCents, i.product.costCents, resolved);
    const qty = i.product.status === "IN_STOCK" ? Math.min(i.quantity, i.product.stock) : i.quantity;
    return { i, resolved, grossBase, cost, qty: Math.max(1, qty) };
  });
  const discountRow = await findDiscount(cart.discountCode);
  const discount: Discount = discountRow
    ? { type: discountRow.type as "PERCENT" | "FIXED", value: discountRow.value, minOrderCents: discountRow.minOrderCents }
    : null;
  // Product-bound discount codes only apply when that product is in the cart.
  const discountApplies = !discountRow?.productId || items.some((i) => i.productId === discountRow.productId);
  const totals = computeTotals(
    linesRaw.map((l) => ({ unitGrossBase: l.grossBase, unitCost: l.cost, quantity: l.qty })),
    bv,
    country,
    discountApplies ? discount : null,
  );
  const lines: CartLine[] = linesRaw.map((l, idx) => ({
    id: l.i.id,
    productId: l.i.productId,
    slug: l.i.product.slug,
    name: l.i.product.name,
    sku: l.i.product.sku,
    image: productImage(l.i.product),
    quantity: l.qty,
    options: l.resolved.map((o) => ({ id: o.id, group: o.group, name: o.name, priceDelta: o.priceDelta })),
    unitGrossBase: l.grossBase,
    unitCost: l.cost,
    unitGross: totals.lines[idx].unitGross,
    unitNet: totals.lines[idx].unitNet,
    lineGross: totals.lines[idx].lineGross,
    stock: l.i.product.stock,
    status: l.i.product.status,
  }));
  return {
    id,
    lines,
    totals,
    country,
    discountCode: cart.discountCode,
    discountValid: !!discountRow && discountApplies && !totals.discountRejected,
    removedUnavailable: unavailable.length > 0,
    count: lines.reduce((s, l) => s + l.quantity, 0),
  };
}
