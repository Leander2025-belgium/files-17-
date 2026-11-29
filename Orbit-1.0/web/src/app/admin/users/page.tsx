import Link from "next/link";
import { requirePermission } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { ROLE_LABELS, PERMISSIONS, type RoleKey } from "@/lib/rbac";
import { AdminHeader, Section, Table, Td, Pill } from "@/components/admin/ui";
import { UserActions } from "@/components/admin/cms";

export default async function Users({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const me = await requirePermission("users.manage");
  const { q } = await searchParams;
  const staff = await db.user.findMany({ where: { role: { not: "CUSTOMER" } }, orderBy: { createdAt: "asc" } });
  const found = q ? await db.user.findMany({ where: { role: "CUSTOMER", anonymizedAt: null, email: { contains: q, mode: "insensitive" } }, take: 20 }) : [];
  const roles = Object.keys(ROLE_LABELS) as RoleKey[];
  return (
    <div>
      <AdminHeader title="Gebruikers en rollen" description="Role-based access control. Een rolwijziging logt de gebruiker overal uit. Er moet altijd minstens één beheerder zijn." />
      <Section title="Medewerkers">
        <Table head={["Naam", "E-mail", "Rol", "2FA", "Laatste login", "Beheer"]}>
          {staff.map((u) => <tr key={u.id}><Td>{u.name}{u.id === me.id && <span className="ml-1 text-xs text-muted">(jij)</span>}</Td><Td>{u.email}</Td><Td><Pill tone="info">{ROLE_LABELS[u.role as RoleKey]}</Pill></Td><Td>{u.totpEnabled ? <Pill tone="ok">Actief</Pill> : <Pill tone="warn">Uit</Pill>}</Td><Td>{u.lastLoginAt?.toLocaleString("nl-BE") ?? "—"}</Td><Td><UserActions id={u.id} role={u.role} locked={!!u.lockedUntil && u.lockedUntil > new Date()} totp={u.totpEnabled} isSelf={u.id === me.id} canManageRoles canAnonymize={false} /></Td></tr>)}
        </Table>
        <p className="mt-3 text-xs text-muted">Tip: activeer tweestapsverificatie voor elk account met beheerrechten (Account → Beveiliging).</p>
      </Section>
      <Section title="Klant promoveren tot medewerker">
        <form className="flex gap-2"><input name="q" defaultValue={q} placeholder="E-mail van een bestaand klantaccount" className="field !py-2 max-w-sm" aria-label="E-mail" /><button className="btn-secondary btn-sm">Zoeken</button></form>
        <ul className="mt-4 space-y-3">{found.map((u) => <li key={u.id} className="flex flex-wrap items-center gap-4 text-sm"><Link href={`/admin/customers/${u.id}`} className="font-medium">{u.email}</Link><UserActions id={u.id} role={u.role} locked={false} totp={u.totpEnabled} isSelf={false} canManageRoles canAnonymize={false} /></li>)}</ul>
      </Section>
      <Section title="Rechten per rol">
        <Table head={["Recht", ...roles.map((r) => ROLE_LABELS[r])]}>
          {Object.entries(PERMISSIONS).map(([p, rs]) => <tr key={p}><Td className="font-mono text-xs">{p}</Td>{roles.map((r) => <Td key={r}>{(rs as readonly string[]).includes(r) ? "✓" : ""}</Td>)}</tr>)}
        </Table>
      </Section>
    </div>
  );
}
