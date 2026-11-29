import { requirePermission } from "@/lib/auth/session";
import { getContent, getSetting } from "@/lib/settings";
import { AdminHeader, Section } from "@/components/admin/ui";
import { ContentEditor, SettingForm } from "@/components/admin/cms";

type L = Record<string, Record<string, unknown>> | null;

export default async function Website() {
  await requirePermission("content.manage");
  const [hero, banner, sections, footer, maintenance, maintenanceMsg] = await Promise.all([getContent<L>("home.hero"), getContent<L>("home.banner"), getContent<L>("home.sections"), getContent<L>("footer"), getSetting<boolean>("site.maintenance"), getSetting<string>("site.maintenanceMessage")]);
  return (
    <div>
      <AdminHeader title="Homepage en teksten" description="Wijzigingen zijn meteen live. Productteksten pas je aan via Producten; nieuws en aankondigingen via Nieuws en kennisbank." />
      <Section title="Onderhoudsmodus" description="Bezoekers zien een onderhoudspagina. Medewerkers die ingelogd zijn, zien de website gewoon.">
        <div className="grid gap-6 md:grid-cols-2">
          <SettingForm settingKey="site.maintenance" fields={[{ name: "__value", label: "Onderhoudsmodus actief", type: "checkbox" }]} value={maintenance} />
          <SettingForm settingKey="site.maintenanceMessage" fields={[{ name: "__value", label: "Bericht (optioneel)", type: "textarea" }]} value={maintenanceMsg} />
        </div>
      </Section>
      <Section title="Hero"><ContentEditor blockKey="home.hero" value={hero} fields={[{ name: "title", label: "Titel" }, { name: "subtitle", label: "Ondertitel" }, { name: "body", label: "Tekst", long: true }]} /></Section>
      <Section title="Aankondigingsbalk (banner)"><ContentEditor blockKey="home.banner" value={banner} fields={[{ name: "enabled", label: "Banner tonen", bool: true }, { name: "text", label: "Tekst" }, { name: "link", label: "Link (bv. /news/…)" }, { name: "linkText", label: "Linktekst" }]} /></Section>
      <Section title="Productsecties op de homepage"><ContentEditor blockKey="home.sections" value={sections} fields={[{ name: "homeServerBody", label: "Home Server", long: true }, { name: "studioBody", label: "Studio", long: true }, { name: "intelligenceBody", label: "Intelligence", long: true }, { name: "displayBody", label: "Display", long: true }, { name: "osBody", label: "Orbit OS", long: true }]} /></Section>
      <Section title="Footer"><ContentEditor blockKey="footer" value={footer} fields={[{ name: "tagline", label: "Slogan onder het logo" }, { name: "note", label: "Voetnoot", long: true }]} /></Section>
    </div>
  );
}
