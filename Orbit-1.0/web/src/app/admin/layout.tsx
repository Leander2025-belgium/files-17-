import Link from "next/link";
import { requirePermission } from "@/lib/auth/session";
import { can, ROLE_LABELS, type Permission, type RoleKey } from "@/lib/rbac";
import { db } from "@/lib/db";
import { AdminNav, type NavGroup } from "@/components/admin/admin-nav";
import { OrbitMark } from "@/components/ui/logo";
import { ThemeToggle } from "@/components/site/theme-toggle";
import { LogoutButton } from "@/components/account/forms";

export const metadata = { title: "Admin Center", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requirePermission("admin.access", "/admin");
  const [newQuotes, openTickets, openOrders, openReturns, delReq] = await Promise.all([
    db.quoteRequest.count({ where: { status: "NEW" } }),
    db.ticket.count({ where: { status: "OPEN" } }),
    db.order.count({ where: { status: { in: ["PENDING", "AWAITING_PAYMENT", "PAID", "PROCESSING"] } } }),
    db.returnRequest.count({ where: { status: "REQUESTED" } }),
    db.deletionRequest.count({ where: { status: "PENDING" } }),
  ]);
  const items: [string, string, Permission, number?][][] = [
    [["/admin", "Dashboard", "dashboard.view"]],
    [
      ["/admin/products", "Producten", "products.manage"],
      ["/admin/categories", "Categorieën", "products.manage"],
      ["/admin/serials", "Serienummers", "products.manage"],
      ["/admin/discounts", "Kortingscodes", "pricing.manage"],
    ],
    [
      ["/admin/orders", "Bestellingen", "orders.view", openOrders],
      ["/admin/returns", "Retouren", "orders.view", openReturns],
      ["/admin/quotes", "Offertes", "orders.view", newQuotes],
      ["/admin/waitlist", "Wachtlijsten", "orders.view"],
      ["/admin/customers", "Klanten", "customers.view", delReq],
    ],
    [["/admin/finance", "Financieel", "finance.view"]],
    [
      ["/admin/tickets", "Supporttickets", "support.manage", openTickets],
      ["/admin/contact", "Contactberichten", "support.manage"],
      ["/admin/incidents", "Storingsmeldingen", "support.manage"],
      ["/admin/downloads", "Downloads", "content.manage"],
    ],
    [
      ["/admin/website", "Homepage en teksten", "content.manage"],
      ["/admin/navigation", "Navigatie", "content.manage"],
      ["/admin/articles", "Nieuws en kennisbank", "content.manage"],
      ["/admin/faqs", "Veelgestelde vragen", "content.manage"],
      ["/admin/legal", "Juridische pagina's", "content.manage"],
      ["/admin/emails", "E-mailtemplates", "content.manage"],
    ],
    [
      ["/admin/settings", "Instellingen", "settings.manage"],
      ["/admin/countries", "Landen, btw en verzending", "settings.manage"],
      ["/admin/users", "Gebruikers en rollen", "users.manage"],
      ["/admin/audit", "Auditlog", "audit.view"],
    ],
  ];
  const titles = ["Overzicht", "Catalogus", "Verkoop", "Financieel", "Support", "Website", "Systeem"];
  const groups: NavGroup[] = items
    .map((g, i) => ({ title: titles[i], items: g.filter(([, , p]) => can(user.role, p)).map(([href, label, , badge]) => ({ href, label, badge })) }))
    .filter((g) => g.items.length);

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-line bg-bg/85 backdrop-blur">
        <div className="flex h-14 items-center gap-3 px-4 lg:px-6">
          <Link href="/admin" className="flex items-center gap-2"><OrbitMark className="h-6 w-6" /><span className="type-display text-base">Orbit</span><span className="text-sm text-muted">Admin Center</span></Link>
          <div className="ml-auto flex items-center gap-2 text-sm">
            <span className="hidden text-muted sm:inline">{user.name} — {ROLE_LABELS[user.role as RoleKey]}</span>
            <Link href="/" className="btn-ghost btn-sm">Website</Link>
            <ThemeToggle />
            <LogoutButton className="btn-ghost btn-sm" />
          </div>
        </div>
      </header>
      <div className="grid gap-6 px-4 py-6 lg:grid-cols-[230px_1fr] lg:px-6">
        <aside className="lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto"><AdminNav groups={groups} /></aside>
        <main className="min-w-0 pb-20">{children}</main>
      </div>
    </div>
  );
}
