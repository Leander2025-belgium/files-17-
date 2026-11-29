import { requirePermission } from "@/lib/auth/session";
import { getBusiness, getSetting, REQUIRED_BUSINESS_FIELDS } from "@/lib/settings";
import { paymentReadiness } from "@/lib/payments";
import { env } from "@/lib/env";
import { db } from "@/lib/db";
import { AdminHeader, Section, Pill } from "@/components/admin/ui";
import { SettingForm } from "@/components/admin/cms";

export default async function Settings() {
  await requirePermission("settings.manage");
  const [business, vat, orderPrefix, invoicePrefix, returnDays, pay, outbox] = await Promise.all([getBusiness(), getSetting<number>("shop.baseVatRate"), getSetting<string>("shop.orderPrefix"), getSetting<string>("shop.invoicePrefix"), getSetting<number>("shop.returnWindowDays"), paymentReadiness(), db.emailOutbox.groupBy({ by: ["status"], _count: true })]);
  const missing = REQUIRED_BUSINESS_FIELDS.filter((f) => !business[f]?.trim());
  return (
    <div>
      <AdminHeader title="Instellingen" />
      <Section title="Bedrijfsgegevens" description="Worden gebruikt op facturen en in de juridische pagina’s. Orbit verzint deze gegevens nooit: vul ze zelf in en laat ze controleren.">
        {missing.length > 0 && <p className="mb-4 rounded-xl border border-amber-500/40 p-3 text-sm">Nog in te vullen vóór een commerciële lancering: {missing.join(", ")}</p>}
        <SettingForm settingKey="business" value={business} fields={[
          { name: "name", label: "Bedrijfsnaam" }, { name: "legalForm", label: "Rechtsvorm (bv. BV, NV)" }, { name: "street", label: "Straat en nummer" }, { name: "postalCode", label: "Postcode" }, { name: "city", label: "Gemeente" }, { name: "country", label: "Land" },
          { name: "enterpriseNumber", label: "Ondernemingsnummer" }, { name: "vatNumber", label: "Btw-nummer" }, { name: "email", label: "E-mailadres" }, { name: "phone", label: "Telefoon" }, { name: "iban", label: "IBAN" }, { name: "bic", label: "BIC" },
          { name: "court", label: "Rechtspersonenregister / ondernemingsrechtbank" },
        ]} />
      </Section>
      <Section title="Webshop">
        <div className="grid gap-6 md:grid-cols-2">
          <SettingForm settingKey="shop.baseVatRate" value={vat} fields={[{ name: "__value", label: "Basis-btw-tarief van ingevoerde prijzen (%)", type: "number", help: "Catalogusprijzen worden ingevoerd incl. dit tarief. Voor andere leveringslanden wordt de prijs herberekend." }]} />
          <SettingForm settingKey="shop.returnWindowDays" value={returnDays} fields={[{ name: "__value", label: "Retourtermijn (dagen)", type: "number" }]} />
          <SettingForm settingKey="shop.orderPrefix" value={orderPrefix} fields={[{ name: "__value", label: "Prefix bestelnummers", help: "2–6 hoofdletters" }]} />
          <SettingForm settingKey="shop.invoicePrefix" value={invoicePrefix} fields={[{ name: "__value", label: "Prefix factuurnummers", help: "Factuurnummers zijn opeenvolgend per jaar." }]} />
        </div>
      </Section>
      <Section title="Betalingen" description="Online betalingen worden geconfigureerd in het .env-bestand op de server (geheime sleutels staan nooit in de database).">
        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          <div><dt className="text-muted">Ingesteld (ORBIT_PAYMENTS_PROVIDER)</dt><dd><Pill tone="info">{pay.configured}</Pill></dd></div>
          <div><dt className="text-muted">Effectief actief</dt><dd><Pill tone={pay.effective === "stripe" || pay.effective === "mollie" ? "ok" : "warn"}>{pay.effective}</Pill></dd></div>
          {pay.missing.length > 0 && <div className="sm:col-span-2"><dt className="text-muted">Ontbreekt nog</dt><dd>{pay.missing.join(", ")}</dd></div>}
        </dl>
        <p className="mt-4 text-sm text-muted">disabled: bestellingen worden geregistreerd zonder online betaling. test: gesimuleerde betalingen, gemarkeerd als test. stripe/mollie: alleen actief met geldige sleutels, volledige bedrijfsgegevens en HTTPS. Kaartgegevens worden nooit door Orbit verwerkt of opgeslagen.</p>
      </Section>
      <Section title="E-mail en AI">
        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          <div><dt className="text-muted">SMTP-server</dt><dd>{env.smtpHost || "Niet ingesteld — e-mails worden gelogd in de outbox"}</dd></div>
          <div><dt className="text-muted">E-mail-outbox</dt><dd>{outbox.map((o) => `${o.status}: ${o._count}`).join(", ") || "leeg"}</dd></div>
          <div><dt className="text-muted">AI-provider</dt><dd>{env.aiProvider === "ollama" ? `Ollama (${env.ollamaUrl}, model ${env.ollamaModel})` : "Demonstratiemodus"}</dd></div>
          <div><dt className="text-muted">Website-URL</dt><dd>{env.siteUrl}</dd></div>
        </dl>
      </Section>
    </div>
  );
}
