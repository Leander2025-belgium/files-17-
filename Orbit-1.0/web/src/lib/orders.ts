import "server-only";
import type { OrderStatus, PaymentStatus, Prisma } from "@prisma/client";
import { db } from "./db";
import { formattedNumber } from "./numbering";
import { getBusiness, getSetting } from "./settings";
import { queueEmail, notify } from "./email";
import { formatMoney } from "./money";
import { getDictionary } from "./i18n";
import type { CartView } from "./cart";
import type { PaymentMode } from "./payments";

export type AddressInput = {
  name: string;
  company?: string;
  street: string;
  postalCode: string;
  city: string;
  country: string;
  phone?: string;
  vatNumber?: string;
};

export class OrderError extends Error {}

export async function createOrderFromCart(input: {
  cart: CartView;
  email: string;
  userId: string | null;
  locale: string;
  billing: AddressInput;
  shipping: AddressInput;
  note?: string;
  mode: PaymentMode;
}) {
  const { cart } = input;
  if (!cart.id || cart.lines.length === 0) throw new OrderError("EMPTY_CART");
  const prefix = await getSetting<string>("shop.orderPrefix");
  const number = await formattedNumber(prefix || "ORB", "order");

  const order = await db.$transaction(async (tx) => {
    // Re-check availability and reserve stock atomically.
    for (const l of cart.lines) {
      const p = await tx.product.findUnique({ where: { id: l.productId } });
      if (!p) throw new OrderError("PRODUCT_GONE");
      if (p.status === "IN_STOCK") {
        const upd = await tx.product.updateMany({
          where: { id: p.id, stock: { gte: l.quantity } },
          data: { stock: { decrement: l.quantity } },
        });
        if (upd.count === 0) throw new OrderError("OUT_OF_STOCK");
      } else if (p.status !== "PREORDER") {
        throw new OrderError("NOT_ORDERABLE");
      }
    }
    if (cart.discountValid && cart.discountCode) {
      await tx.discountCode.update({ where: { code: cart.discountCode }, data: { uses: { increment: 1 } } });
    }
    const t = cart.totals;
    const created = await tx.order.create({
      data: {
        number,
        userId: input.userId,
        email: input.email,
        status: input.mode === "test" ? "PAID" : input.mode === "disabled" ? "AWAITING_PAYMENT" : "PENDING",
        paymentStatus: input.mode === "test" ? "PAID" : input.mode === "disabled" ? "UNPAID" : "PENDING",
        paymentProvider: input.mode,
        isTest: input.mode === "test",
        paidAt: input.mode === "test" ? new Date() : null,
        locale: input.locale,
        currency: cart.country.currency,
        country: cart.country.code,
        vatRate: t.vatRate,
        subtotalNetCents: t.subtotalNet,
        discountNetCents: t.discountNet,
        shippingNetCents: t.shippingNet,
        vatCents: t.vat,
        totalCents: t.total,
        costCents: t.cost,
        discountCode: cart.discountValid ? cart.discountCode : null,
        billingAddress: input.billing as unknown as Prisma.InputJsonValue,
        shippingAddress: input.shipping as unknown as Prisma.InputJsonValue,
        customerNote: input.note || null,
        items: {
          create: cart.lines.map((l) => ({
            productId: l.productId,
            sku: l.sku,
            name: l.name,
            configuration: l.options.map((o) => ({ group: o.group, name: o.name })),
            quantity: l.quantity,
            unitNetCents: l.unitNet,
            unitGrossCents: l.unitGross,
            unitCostCents: l.unitCost,
            vatRate: t.vatRate,
          })),
        },
        events: {
          create: [
            { type: "created", message: `Bestelling geplaatst (${input.mode === "test" ? "testmodus" : input.mode})` },
            ...(input.mode === "test" ? [{ type: "payment", message: "Testbetaling gesimuleerd — geen echte betaling" }] : []),
          ],
        },
      },
    });
    await tx.cartItem.deleteMany({ where: { cartId: cart.id! } });
    await tx.cart.update({ where: { id: cart.id! }, data: { discountCode: null } });
    return created;
  });

  const t = getDictionary(input.locale);
  const paymentInfo =
    input.mode === "disabled" ? t.checkout.paymentsDisabled : input.mode === "test" ? t.checkout.paymentsTest : t.checkout.paymentsOnline;
  await queueEmail(
    "orderConfirmation",
    input.email,
    { name: input.billing.name, number, total: formatMoney(order.totalCents, input.locale), paymentInfo },
    input.locale,
  );
  await notify(input.userId, `Bestelling ${number}`, "Je bestelling is geplaatst.", `/account/orders/${number}`);
  return order;
}

export async function ensureInvoice(orderId: string) {
  const existing = await db.invoice.findUnique({ where: { orderId } });
  if (existing) return existing;
  const prefix = await getSetting<string>("shop.invoicePrefix");
  const number = await formattedNumber(prefix || "INV", "invoice");
  const seller = await getBusiness();
  return db.invoice.create({ data: { orderId, number, seller: seller as unknown as Prisma.InputJsonValue } });
}

export async function updateOrderStatus(
  orderId: string,
  patch: { status?: OrderStatus; paymentStatus?: PaymentStatus; carrier?: string; trackingCode?: string; trackingUrl?: string; adminNote?: string },
  actor: string,
) {
  const before = await db.order.findUnique({ where: { id: orderId } });
  if (!before) throw new OrderError("NOT_FOUND");
  const data: Prisma.OrderUpdateInput = { ...patch };
  if (patch.status === "SHIPPED" && !before.shippedAt) data.shippedAt = new Date();
  if (patch.status === "DELIVERED" && !before.deliveredAt) data.deliveredAt = new Date();
  if (patch.status === "CANCELLED" && !before.cancelledAt) data.cancelledAt = new Date();
  if (patch.paymentStatus === "PAID" && !before.paidAt) data.paidAt = new Date();

  const order = await db.$transaction(async (tx) => {
    // Restore stock when an order is cancelled.
    if (patch.status === "CANCELLED" && before.status !== "CANCELLED") {
      const items = await tx.orderItem.findMany({ where: { orderId } });
      for (const it of items) {
        if (!it.productId) continue;
        const p = await tx.product.findUnique({ where: { id: it.productId } });
        if (p?.status === "IN_STOCK" || p?.status === "SOLD_OUT")
          await tx.product.update({ where: { id: p.id }, data: { stock: { increment: it.quantity } } });
      }
    }
    const o = await tx.order.update({ where: { id: orderId }, data });
    const changes = Object.entries(patch)
      .filter(([, v]) => v !== undefined)
      .map(([k, v]) => `${k}: ${v}`)
      .join(", ");
    await tx.orderEvent.create({ data: { orderId, type: "update", message: `${changes} (door ${actor})` } });
    return o;
  });

  if (patch.status && patch.status !== before.status) {
    const t = getDictionary(order.locale);
    const statusLabel = orderStatusLabel(patch.status, order.locale);
    const tracking = order.trackingCode ? `${t.account.tracking}: ${order.carrier ?? ""} ${order.trackingCode} ${order.trackingUrl ?? ""}` : "";
    const name = (order.billingAddress as { name?: string })?.name ?? "";
    await queueEmail("orderStatus", order.email, { name, number: order.number, status: statusLabel, tracking }, order.locale);
    await notify(order.userId, `Bestelling ${order.number}`, statusLabel, `/account/orders/${order.number}`);
  }
  return order;
}

const ORDER_LABELS: Record<string, Record<string, string>> = {
  nl: { PENDING: "In afwachting", AWAITING_PAYMENT: "Wacht op betaling", PAID: "Betaald", PROCESSING: "In behandeling", SHIPPED: "Verzonden", DELIVERED: "Geleverd", CANCELLED: "Geannuleerd", REFUNDED: "Terugbetaald" },
  en: { PENDING: "Pending", AWAITING_PAYMENT: "Awaiting payment", PAID: "Paid", PROCESSING: "Processing", SHIPPED: "Shipped", DELIVERED: "Delivered", CANCELLED: "Cancelled", REFUNDED: "Refunded" },
  fr: { PENDING: "En attente", AWAITING_PAYMENT: "En attente de paiement", PAID: "Payée", PROCESSING: "En traitement", SHIPPED: "Expédiée", DELIVERED: "Livrée", CANCELLED: "Annulée", REFUNDED: "Remboursée" },
  de: { PENDING: "Ausstehend", AWAITING_PAYMENT: "Wartet auf Zahlung", PAID: "Bezahlt", PROCESSING: "In Bearbeitung", SHIPPED: "Versendet", DELIVERED: "Zugestellt", CANCELLED: "Storniert", REFUNDED: "Erstattet" },
};
const PAYMENT_LABELS: Record<string, Record<string, string>> = {
  nl: { UNPAID: "Niet betaald", PENDING: "In behandeling", PAID: "Betaald", FAILED: "Mislukt", REFUNDED: "Terugbetaald", PARTIALLY_REFUNDED: "Deels terugbetaald" },
  en: { UNPAID: "Unpaid", PENDING: "Pending", PAID: "Paid", FAILED: "Failed", REFUNDED: "Refunded", PARTIALLY_REFUNDED: "Partially refunded" },
  fr: { UNPAID: "Non payée", PENDING: "En cours", PAID: "Payée", FAILED: "Échouée", REFUNDED: "Remboursée", PARTIALLY_REFUNDED: "Partiellement remboursée" },
  de: { UNPAID: "Unbezahlt", PENDING: "In Bearbeitung", PAID: "Bezahlt", FAILED: "Fehlgeschlagen", REFUNDED: "Erstattet", PARTIALLY_REFUNDED: "Teilweise erstattet" },
};

export function orderStatusLabel(s: string, locale = "nl") {
  return (ORDER_LABELS[locale] ?? ORDER_LABELS.nl)[s] ?? s;
}
export function paymentStatusLabel(s: string, locale = "nl") {
  return (PAYMENT_LABELS[locale] ?? PAYMENT_LABELS.nl)[s] ?? s;
}
