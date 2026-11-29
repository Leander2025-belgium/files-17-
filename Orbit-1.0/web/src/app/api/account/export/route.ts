import { NextResponse } from "next/server";
import { route } from "@/lib/api";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";

// GDPR data portability: everything we hold about the user, without secrets (password hash, 2FA secrets).
export const GET = route({ auth: true, rate: { limit: 5, windowMs: 600_000 } }, async ({ user }) => {
  const id = user!.id;
  const [profile, addresses, orders, quotes, tickets, devices, favorites, notifications, returns, waitlist] = await Promise.all([
    db.user.findUnique({ where: { id }, select: { email: true, name: true, phone: true, company: true, vatNumber: true, locale: true, country: true, marketingOptIn: true, createdAt: true, lastLoginAt: true, totpEnabled: true } }),
    db.address.findMany({ where: { userId: id } }),
    db.order.findMany({ where: { userId: id }, include: { items: true } }),
    db.quoteRequest.findMany({ where: { userId: id } }),
    db.ticket.findMany({ where: { userId: id }, include: { messages: true } }),
    db.device.findMany({ where: { userId: id }, include: { serial: { select: { serial: true } } } }),
    db.favorite.findMany({ where: { userId: id }, include: { product: { select: { slug: true, name: true } } } }),
    db.notification.findMany({ where: { userId: id } }),
    db.returnRequest.findMany({ where: { userId: id } }),
    db.waitlistEntry.findMany({ where: { userId: id } }),
  ]);
  await audit("account.data_exported", { userId: id });
  return new NextResponse(JSON.stringify({ exportedAt: new Date().toISOString(), profile, addresses, orders, quotes, tickets, devices, favorites, notifications, returns, waitlist }, null, 2), {
    headers: { "Content-Type": "application/json", "Content-Disposition": `attachment; filename="orbit-gegevens-${new Date().toISOString().slice(0, 10)}.json"`, "Cache-Control": "no-store" },
  });
});
