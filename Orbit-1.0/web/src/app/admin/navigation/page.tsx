import { requirePermission } from "@/lib/auth/session";
import { getContent } from "@/lib/settings";
import { AdminHeader, Section } from "@/components/admin/ui";
import { NavEditor } from "@/components/admin/cms";

export default async function Navigation() {
  await requirePermission("content.manage");
  const nav = await getContent<{ items: { key: string; href: string; category?: string; visible: boolean; label?: string }[] }>("nav.items");
  return (
    <div>
      <AdminHeader title="Navigatie" description="Volgorde, zichtbaarheid en labels van de hoofdnavigatie. Laat het label leeg om de vertaalde standaardtekst te gebruiken. Met een categorie-slug toont het item een dropdown met producten." />
      <Section title="Hoofdnavigatie"><NavEditor items={nav?.items ?? []} /></Section>
    </div>
  );
}
