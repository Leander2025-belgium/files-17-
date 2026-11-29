import "server-only";
import { cookies } from "next/headers";
import { db } from "./db";
import { getCurrentUser } from "./auth/session";
import { can } from "./rbac";

/** Owner, staff with orders.view, or the guest browser that just placed the order may view it. */
export async function findAccessibleOrder(number: string) {
  if (!/^[A-Z0-9-]{4,40}$/.test(number)) return null;
  const order = await db.order.findUnique({ where: { number }, include: { items: true, invoice: true, events: { orderBy: { createdAt: "asc" } }, returns: true } });
  if (!order) return null;
  const user = await getCurrentUser();
  if (user && (order.userId === user.id || can(user.role, "orders.view"))) return order;
  const c = await cookies();
  if (c.get("orbit_last_order")?.value === order.id) return order;
  return null;
}
