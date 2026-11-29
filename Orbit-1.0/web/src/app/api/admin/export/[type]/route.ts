import { NextResponse } from "next/server";
import { route, ApiError } from "@/lib/api";
import { db } from "@/lib/db";
import { can } from "@/lib/rbac";
import { audit } from "@/lib/audit";
import { aggregate, csv, eur, revenueOrders } from "@/lib/admin/finance";
import { getSetting } from "@/lib/settings";

// CSV exports (semicolon-separated, UTF-8 with BOM for Excel).
export const GET = route({ auth: true }, async ({ user, params, req }) => {
  const type = params.type;
  const perm = ({ orders: "orders.view", quotes: "orders.view", waitlist: "orders.view", customers: "customers.view", finance: "finance.view", vat: "finance.view", products: "finance.view" } as const)[type as "orders"];
  if (!perm) throw new ApiError(404, "UNKNOWN_EXPORT");
  if (!can(user!.role, perm)) throw new ApiError(403, "FORBIDDEN");
  const year = Number(new URL(req.url).searchParams.get("year")) || new Date().getFullYear();
  let rows: (string | number | null)[][] = [];
  if (type === "orders") {
    const orders = await db.order.findMany({ orderBy: { createdAt: "asc" }, include: { invoice: true } });
    rows = [["Bestelnummer", "Factuurnummer", "Datum", "E-mail", "Land", "Status", "Betaling", "Provider", "Test", "Subtotaal excl", "Korting excl", "Verzending excl", "Btw %", "Btw", "Totaal incl", "Kostprijs"],
      ...orders.map((o) => [o.number, o.invoice?.number ?? "", o.createdAt.toISOString(), o.email, o.country, o.status, o.paymentStatus, o.paymentProvider, o.isTest ? "ja" : "nee", eur(o.subtotalNetCents), eur(o.discountNetCents), eur(o.shippingNetCents), Number(o.vatRate), eur(o.vatCents), eur(o.totalCents), eur(o.costCents)])];
  } else if (type === "quotes") {
    const q = await db.quoteRequest.findMany({ include: { product: true }, orderBy: { createdAt: "asc" } });
    rows = [["Nummer", "Datum", "Naam", "Bedrijf", "E-mail", "Telefoon", "Product", "Aantal", "Status", "Offertebedrag"], ...q.map((x) => [x.number, x.createdAt.toISOString(), x.name, x.company, x.email, x.phone, x.product?.name ?? "", x.quantity, x.status, x.quotedCents != null ? eur(x.quotedCents) : ""])];
  } else if (type === "waitlist") {
    const w = await db.waitlistEntry.findMany({ include: { product: true }, orderBy: { createdAt: "asc" } });
    rows = [["E-mail", "Product", "Taal", "Land", "Datum", "Verwittigd"], ...w.map((x) => [x.email, x.product.name, x.locale, x.country, x.createdAt.toISOString(), x.notifiedAt?.toISOString() ?? ""])];
  } else if (type === "customers") {
    const u = await db.user.findMany({ where: { role: "CUSTOMER", anonymizedAt: null }, include: { _count: { select: { orders: true } } }, orderBy: { createdAt: "asc" } });
    rows = [["Naam", "E-mail", "Bedrijf", "Land", "Taal", "Nieuwsbrief", "Bestellingen", "Aangemaakt"], ...u.map((x) => [x.name, x.email, x.company, x.country, x.locale, x.marketingOptIn ? "ja" : "nee", x._count.orders, x.createdAt.toISOString()])];
  } else if (type === "finance") {
    const orders = await revenueOrders(new Date(year, 0, 1), new Date(year + 1, 0, 1));
    const m = aggregate(orders, (o) => o.createdAt.toISOString().slice(0, 7));
    rows = [["Maand", "Bestellingen", "Omzet incl btw", "Omzet excl btw", "Btw", "Kostprijs", "Brutowinst", "Terugbetaald"], ...[...m.entries()].map(([k, a]) => [k, a.orders, eur(a.gross), eur(a.net), eur(a.vat), eur(a.cost), eur(a.net - a.cost), eur(a.refunds)])];
  } else if (type === "vat") {
    const orders = await revenueOrders(new Date(year, 0, 1), new Date(year + 1, 0, 1));
    const m = aggregate(orders, (o) => `${o.createdAt.toISOString().slice(0, 7)}|${o.country}|${Number(o.vatRate)}`);
    rows = [["Maand", "Land", "Btw %", "Maatstaf (excl btw)", "Btw", "Totaal incl btw"], ...[...m.entries()].map(([k, a]) => { const [mo, c, r] = k.split("|"); return [mo, c, r, eur(a.net), eur(a.vat), eur(a.gross)]; })];
  } else if (type === "products") {
    const bv = Number(await getSetting("shop.baseVatRate")) || 21;
    const p = await db.product.findMany({ include: { category: true }, orderBy: { name: "asc" } });
    rows = [["SKU", "Product", "Categorie", "Status", "Prijs incl btw", "Prijs excl btw", "Kostprijs excl btw", "Brutowinst", "Marge %", "Voorraad"], ...p.map((x) => { const net = Math.round(x.priceCents / (1 + bv / 100)); return [x.sku, x.name, x.category.name, x.status, eur(x.priceCents), eur(net), eur(x.costCents), x.costCents ? eur(net - x.costCents) : "", x.costCents ? (((net - x.costCents) / net) * 100).toFixed(1) : "", x.stock]; })];
  }
  await audit("admin.export", { userId: user!.id, details: { type, year } });
  return new NextResponse(csv(rows), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="orbit-${type}-${type === "finance" || type === "vat" ? year : new Date().toISOString().slice(0, 10)}.csv"`, "Cache-Control": "no-store" } });
});
