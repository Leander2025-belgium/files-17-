import "server-only";
import { db } from "../db";

export const REVENUE_STATUSES = ["PAID", "PROCESSING", "SHIPPED", "DELIVERED", "REFUNDED"] as const;

/** Orders that count as revenue: real (non-test), paid or later. Refunds are subtracted separately. */
export async function revenueOrders(from?: Date, to?: Date) {
  return db.order.findMany({
    where: { isTest: false, status: { in: [...REVENUE_STATUSES] }, ...(from || to ? { createdAt: { ...(from ? { gte: from } : {}), ...(to ? { lt: to } : {}) } } : {}) },
    include: { items: true, refunds: true },
    orderBy: { createdAt: "asc" },
  });
}

export type Agg = { orders: number; gross: number; net: number; vat: number; cost: number; refunds: number };
export const emptyAgg = (): Agg => ({ orders: 0, gross: 0, net: 0, vat: 0, cost: 0, refunds: 0 });

export function aggregate(orders: Awaited<ReturnType<typeof revenueOrders>>, key: (o: (typeof orders)[number]) => string) {
  const map = new Map<string, Agg>();
  for (const o of orders) {
    const k = key(o);
    const a = map.get(k) ?? emptyAgg();
    a.orders++;
    a.gross += o.totalCents;
    a.net += o.subtotalNetCents - o.discountNetCents + o.shippingNetCents;
    a.vat += o.vatCents;
    a.cost += o.costCents;
    a.refunds += o.refunds.reduce((s, r) => s + r.amountCents, 0);
    map.set(k, a);
  }
  return map;
}

export function csv(rows: (string | number | null | undefined)[][]) {
  const esc = (v: string | number | null | undefined) => {
    let s = v == null ? "" : String(v);
    // Neutralise spreadsheet formula injection.
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
    return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return "﻿" + rows.map((r) => r.map(esc).join(";")).join("\r\n");
}

export const eur = (c: number) => (c / 100).toFixed(2).replace(".", ",");
