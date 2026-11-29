import Link from "next/link";
import { notFound } from "next/navigation";
import { requirePermission } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { can } from "@/lib/rbac";
import { formatMoney } from "@/lib/money";
import { orderStatusLabel } from "@/lib/orders";
import { AdminHeader, Section, Pill } from "@/components/admin/ui";
import { UserActions } from "@/components/admin/cms";

export default async function Customer({ params }: { params: Promise<{ id: string }> }) {
  const me = await requirePermission("customers.view");
  const { id } = await params;
  const u = await db.user.findUnique({ where: { id }, include: { orders: { orderBy: { createdAt: "desc" } }, addresses: true, devices: { include: { serial: { include: { product: true } } } }, tickets: { orderBy: { createdAt: "desc" } }, deletionRequests: true } });
  if (!u) notFound();
  return (
    <div>
      <AdminHeader title={u.name} description={`${u.email} — klant sinds ${u.createdAt.toLocaleDateString("nl-BE")}${u.lastLoginAt ? ` — laatste login ${u.lastLoginAt.toLocaleString("nl-BE")}` : ""}`} actions={<>{u.totpEnabled && <Pill tone="ok">2FA actief</Pill>}{u.anonymizedAt && <Pill tone="bad">Geanonimiseerd</Pill>}{u.deletionRequests.some((d) => d.status === "PENDING") && <Pill tone="warn">Verwijdering aangevraagd</Pill>}</>} />
      <div className="grid gap-6 xl:grid-cols-2">
        <Section title="Gegevens"><dl className="grid grid-cols-2 gap-2 text-sm"><dt className="text-muted">Telefoon</dt><dd>{u.phone ?? "—"}</dd><dt className="text-muted">Bedrijf</dt><dd>{u.company ?? "—"}</dd><dt className="text-muted">Btw-nummer</dt><dd>{u.vatNumber ?? "—"}</dd><dt className="text-muted">Taal / land</dt><dd>{u.locale} / {u.country}</dd><dt className="text-muted">Nieuwsbrief</dt><dd>{u.marketingOptIn ? "Ja" : "Nee"}</dd></dl></Section>
        <Section title="Beheer"><UserActions id={u.id} role={u.role} locked={!!u.lockedUntil && u.lockedUntil > new Date()} totp={u.totpEnabled} isSelf={u.id === me.id} canManageRoles={can(me.role, "users.manage")} canAnonymize={can(me.role, "customers.manage") && !u.anonymizedAt} /></Section>
        <Section title={`Bestellingen (${u.orders.length})`}><ul className="divide-y divide-line text-sm">{u.orders.map((o) => <li key={o.id} className="flex justify-between gap-3 py-2"><Link href={`/admin/orders/${o.id}`} className="hover:text-accent">{o.number}</Link><span>{orderStatusLabel(o.status)}</span><span>{formatMoney(o.totalCents)}</span></li>)}</ul></Section>
        <Section title="Apparaten"><ul className="text-sm">{u.devices.map((d) => <li key={d.id}>{d.serial.product.name} — {d.serial.serial}</li>)}{!u.devices.length && <li className="text-muted">Geen</li>}</ul></Section>
        <Section title="Adressen"><ul className="space-y-2 text-sm">{u.addresses.map((a) => <li key={a.id}>{a.name}, {a.street}, {a.postalCode} {a.city}, {a.country}</li>)}{!u.addresses.length && <li className="text-muted">Geen</li>}</ul></Section>
        <Section title="Supporttickets"><ul className="text-sm">{u.tickets.map((t) => <li key={t.id}><Link href={`/admin/tickets/${t.id}`} className="hover:text-accent">{t.number}</Link> — {t.subject}</li>)}{!u.tickets.length && <li className="text-muted">Geen</li>}</ul></Section>
      </div>
    </div>
  );
}
