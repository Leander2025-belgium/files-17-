import "server-only";
import { db } from "../db";
import { formatMoney } from "../money";
import { DEFAULT_TEMPLATES } from "../email";
import type { Permission } from "../rbac";
import type { FieldDef } from "@/components/admin/entity-form";

type Row = { id: string; cells: (string | number | null)[] };
export type View = {
  title: string;
  description?: string;
  permission: Permission;
  entity: string;
  columns: string[];
  list: () => Promise<Row[]>;
  fields: () => Promise<FieldDef[]>;
  load: (id: string) => Promise<Record<string, unknown> | null>;
  creatable?: boolean;
  deletable?: boolean;
  defaults?: Record<string, unknown>;
};

const d = (x: Date | null | undefined) => (x ? x.toLocaleDateString("nl-BE") : "—");
const productOptions = async () => (await db.product.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } })).map((p) => ({ value: p.id, label: p.name }));
const yes = (b: boolean) => (b ? "Ja" : "Nee");

export const VIEWS: Record<string, View> = {
  categories: {
    title: "Categorieën",
    description: "Productlijnen en toekomstige categorieën. Toekomstige categorieën verschijnen op Ecosysteem en Store zonder producten.",
    permission: "products.manage",
    entity: "categories",
    columns: ["Naam", "Slug", "Volgorde", "Toekomstig", "Zichtbaar", "Producten"],
    list: async () => (await db.category.findMany({ orderBy: { sortOrder: "asc" }, include: { _count: { select: { products: true } } } })).map((c) => ({ id: c.id, cells: [c.name, c.slug, c.sortOrder, yes(c.isFuture), yes(c.visible), c._count.products] })),
    fields: async () => [
      { name: "name", label: "Naam", type: "text", required: true },
      { name: "slug", label: "Slug", type: "text", required: true },
      { name: "tagline", label: "Slogan", type: "text" },
      { name: "sortOrder", label: "Volgorde", type: "number" },
      { name: "description", label: "Beschrijving", type: "textarea" },
      { name: "theme", label: "Thema", type: "select", required: true, options: ["default", "home", "studio", "intelligence", "display", "future"].map((v) => ({ value: v, label: v })) },
      { name: "icon", label: "Icoon (appicoon-sleutel)", type: "text" },
      { name: "isFuture", label: "Toekomstige categorie", type: "checkbox" },
      { name: "visible", label: "Zichtbaar op de website", type: "checkbox" },
      { name: "showInNav", label: "Tonen in navigatie", type: "checkbox" },
      { name: "translations", label: "Vertalingen", type: "translations", transFields: [{ name: "name", label: "Naam" }, { name: "tagline", label: "Slogan" }, { name: "description", label: "Beschrijving", long: true }] },
    ],
    load: (id) => db.category.findUnique({ where: { id } }),
    creatable: true,
    deletable: true,
    defaults: { theme: "default", visible: true, showInNav: true, sortOrder: 50 },
  },
  discounts: {
    title: "Kortingscodes",
    description: "Percentage of vast bedrag (incl. btw). Codes zijn hoofdletterongevoelig.",
    permission: "pricing.manage",
    entity: "discounts",
    columns: ["Code", "Type", "Waarde", "Gebruikt", "Geldig tot", "Actief"],
    list: async () => (await db.discountCode.findMany({ orderBy: { createdAt: "desc" } })).map((c) => ({ id: c.id, cells: [c.code, c.type === "PERCENT" ? "Percentage" : "Vast bedrag", c.type === "PERCENT" ? `${c.value}%` : formatMoney(c.value), `${c.uses}${c.maxUses ? ` / ${c.maxUses}` : ""}`, d(c.validUntil), yes(c.active)] })),
    fields: async () => [
      { name: "code", label: "Code", type: "text", required: true },
      { name: "type", label: "Type", type: "select", required: true, options: [{ value: "PERCENT", label: "Percentage" }, { value: "FIXED", label: "Vast bedrag (centen)" }] },
      { name: "value", label: "Waarde (percentage, of bedrag in centen incl. btw)", type: "number", required: true },
      { name: "minOrderCents", label: "Minimum orderbedrag", type: "money" },
      { name: "maxUses", label: "Maximaal aantal keer te gebruiken", type: "number" },
      { name: "productId", label: "Alleen voor product", type: "select", options: await productOptions() },
      { name: "validFrom", label: "Geldig vanaf", type: "date" },
      { name: "validUntil", label: "Geldig tot", type: "date" },
      { name: "description", label: "Interne omschrijving", type: "textarea" },
      { name: "active", label: "Actief", type: "checkbox" },
    ],
    load: (id) => db.discountCode.findUnique({ where: { id } }),
    creatable: true,
    deletable: true,
    defaults: { type: "PERCENT", active: true, minOrderCents: 0 },
  },
  serials: {
    title: "Serienummers",
    description: "Serienummers maken apparaatregistratie, garantiecontrole en support mogelijk.",
    permission: "products.manage",
    entity: "serials",
    columns: ["Serienummer", "Product", "Status", "Garantie tot", "Geregistreerd"],
    list: async () => (await db.serialNumber.findMany({ include: { product: true, device: { include: { user: true } } }, orderBy: { createdAt: "desc" }, take: 500 })).map((s) => ({ id: s.id, cells: [s.serial, s.product.name, s.status, d(s.warrantyUntil), s.device ? s.device.user.email : "—"] })),
    fields: async () => [
      { name: "serial", label: "Serienummer", type: "text", required: true },
      { name: "productId", label: "Product", type: "select", required: true, options: await productOptions() },
      { name: "status", label: "Status", type: "select", required: true, options: ["AVAILABLE", "SOLD", "RMA", "RETIRED"].map((v) => ({ value: v, label: v })) },
      { name: "warrantyUntil", label: "Garantie tot", type: "date" },
      { name: "notes", label: "Notities", type: "textarea" },
    ],
    load: (id) => db.serialNumber.findUnique({ where: { id } }),
    creatable: true,
    deletable: true,
    defaults: { status: "AVAILABLE" },
  },
  faqs: {
    title: "Veelgestelde vragen",
    description: "Algemene FAQ (supportcentrum) of gekoppeld aan een product.",
    permission: "content.manage",
    entity: "faqs",
    columns: ["Vraag", "Onderwerp", "Product", "Volgorde", "Gepubliceerd"],
    list: async () => (await db.faq.findMany({ include: { product: true }, orderBy: { sortOrder: "asc" } })).map((f) => ({ id: f.id, cells: [f.question, f.topic, f.product?.name ?? "Algemeen", f.sortOrder, yes(f.published)] })),
    fields: async () => [
      { name: "question", label: "Vraag", type: "text", required: true, colSpan: 2 },
      { name: "answer", label: "Antwoord", type: "textarea", required: true },
      { name: "topic", label: "Onderwerp", type: "text" },
      { name: "productId", label: "Product (leeg = algemeen)", type: "select", options: await productOptions() },
      { name: "sortOrder", label: "Volgorde", type: "number" },
      { name: "published", label: "Gepubliceerd", type: "checkbox" },
      { name: "translations", label: "Vertalingen", type: "translations", transFields: [{ name: "question", label: "Vraag" }, { name: "answer", label: "Antwoord", long: true }] },
    ],
    load: (id) => db.faq.findUnique({ where: { id } }),
    creatable: true,
    deletable: true,
    defaults: { topic: "general", published: true, sortOrder: 0 },
  },
  articles: {
    title: "Nieuws, aankondigingen en kennisbank",
    description: "Teksten in Markdown: ## kop, - lijst, **vet**, [link](https://…).",
    permission: "content.manage",
    entity: "articles",
    columns: ["Titel", "Type", "Slug", "Datum", "Gepubliceerd"],
    list: async () => (await db.article.findMany({ orderBy: { publishedAt: "desc" } })).map((a) => ({ id: a.id, cells: [a.title, a.type, a.slug, d(a.publishedAt), yes(a.published)] })),
    fields: async () => [
      { name: "title", label: "Titel", type: "text", required: true },
      { name: "slug", label: "Slug", type: "text", required: true },
      { name: "type", label: "Type", type: "select", required: true, options: [{ value: "NEWS", label: "Nieuws" }, { value: "ANNOUNCEMENT", label: "Aankondiging" }, { value: "KB", label: "Kennisbank" }, { value: "MANUAL", label: "Handleiding" }, { value: "INSTALL", label: "Installatiehandleiding" }] },
      { name: "publishedAt", label: "Publicatiedatum", type: "date" },
      { name: "excerpt", label: "Samenvatting", type: "textarea", rows: 2 },
      { name: "body", label: "Tekst (Markdown)", type: "markdown", required: true },
      { name: "productSlug", label: "Gerelateerd product (slug)", type: "text" },
      { name: "published", label: "Gepubliceerd", type: "checkbox" },
      { name: "translations", label: "Vertalingen", type: "translations", transFields: [{ name: "title", label: "Titel" }, { name: "excerpt", label: "Samenvatting", long: true }, { name: "body", label: "Tekst (Markdown)", long: true }] },
    ],
    load: (id) => db.article.findUnique({ where: { id } }),
    creatable: true,
    deletable: true,
    defaults: { type: "NEWS", published: true, body: "" },
  },
  downloads: {
    title: "Software- en firmwaredownloads",
    description: "Toon alleen echte, beschikbare downloads. Gebruik een https-link of upload het bestand op je eigen server.",
    permission: "content.manage",
    entity: "downloads",
    columns: ["Titel", "Type", "Versie", "Product", "Gepubliceerd"],
    list: async () => (await db.download.findMany({ include: { product: true }, orderBy: { createdAt: "desc" } })).map((x) => ({ id: x.id, cells: [x.title, x.type, x.version, x.product?.name ?? "—", yes(x.published)] })),
    fields: async () => [
      { name: "title", label: "Titel", type: "text", required: true },
      { name: "type", label: "Type", type: "select", required: true, options: ["SOFTWARE", "FIRMWARE", "MANUAL", "DRIVER"].map((v) => ({ value: v, label: v })) },
      { name: "version", label: "Versie", type: "text" },
      { name: "productId", label: "Product", type: "select", options: await productOptions() },
      { name: "url", label: "Download-URL (https://…)", type: "text", required: true, colSpan: 2 },
      { name: "checksum", label: "SHA-256-controlesom", type: "text", colSpan: 2 },
      { name: "notes", label: "Release notes", type: "textarea" },
      { name: "published", label: "Gepubliceerd", type: "checkbox" },
    ],
    load: (id) => db.download.findUnique({ where: { id } }),
    creatable: true,
    deletable: true,
    defaults: { type: "SOFTWARE", published: true },
  },
  incidents: {
    title: "Storingsmeldingen",
    description: "Meldingen verschijnen op de publieke systeemstatuspagina. Vul ‘Opgelost op’ in wanneer de storing voorbij is.",
    permission: "support.manage",
    entity: "incidents",
    columns: ["Titel", "Ernst", "Component", "Gemeld", "Opgelost"],
    list: async () => (await db.incident.findMany({ orderBy: { createdAt: "desc" } })).map((i) => ({ id: i.id, cells: [i.title, i.severity, i.component, d(i.createdAt), d(i.resolvedAt)] })),
    fields: async () => [
      { name: "title", label: "Titel", type: "text", required: true },
      { name: "severity", label: "Ernst", type: "select", required: true, options: [{ value: "MINOR", label: "Beperkt" }, { value: "MAJOR", label: "Ernstig" }, { value: "MAINTENANCE", label: "Gepland onderhoud" }] },
      { name: "component", label: "Component", type: "text" },
      { name: "resolvedAt", label: "Opgelost op", type: "date" },
      { name: "body", label: "Beschrijving", type: "textarea", required: true },
    ],
    load: (id) => db.incident.findUnique({ where: { id } }),
    creatable: true,
    deletable: true,
    defaults: { severity: "MINOR", component: "website" },
  },
  countries: {
    title: "Landen, btw en verzending",
    description: "Btw-tarief en verzendkosten per leveringsland. Consumentenprijzen worden incl. btw van het leveringsland getoond. Controleer de tarieven met je boekhouder (OSS-regeling).",
    permission: "settings.manage",
    entity: "countries",
    columns: ["Code", "Land", "Btw", "Verzending", "Gratis vanaf", "Actief"],
    list: async () => (await db.country.findMany({ orderBy: { sortOrder: "asc" } })).map((c) => ({ id: c.code, cells: [c.code, c.name, `${Number(c.vatRate)}%`, formatMoney(c.shippingCents), c.freeShippingFromCents != null ? formatMoney(c.freeShippingFromCents) : "—", yes(c.enabled)] })),
    fields: async () => [
      { name: "code", label: "Landcode (ISO, 2 letters)", type: "text", required: true },
      { name: "name", label: "Naam", type: "text", required: true },
      { name: "vatRate", label: "Btw-tarief (%)", type: "number", required: true },
      { name: "currency", label: "Valuta", type: "text", required: true, help: "Momenteel wordt EUR afgerekend; de architectuur ondersteunt andere valuta." },
      { name: "shippingCents", label: "Verzendkosten incl. btw", type: "money", required: true },
      { name: "freeShippingFromCents", label: "Gratis verzending vanaf (incl. btw)", type: "money" },
      { name: "sortOrder", label: "Volgorde", type: "number" },
      { name: "enabled", label: "Leveren in dit land", type: "checkbox" },
    ],
    load: async (id) => { const c = await db.country.findUnique({ where: { code: id } }); return c ? { ...c, vatRate: Number(c.vatRate) } : null; },
    creatable: true,
    deletable: false,
    defaults: { currency: "EUR", enabled: true, shippingCents: 0, sortOrder: 10 },
  },
  legal: {
    title: "Juridische pagina's",
    description: "Bewerkbare sjablonen. Gebruik {{business.name}}, {{business.vatNumber}} … voor bedrijfsgegevens. [[IN TE VULLEN: …]] wordt gemarkeerd. Laat alles juridisch nakijken en vink dan ‘Gecontroleerd’ aan.",
    permission: "content.manage",
    entity: "legal",
    columns: ["Pagina", "Slug", "Gecontroleerd", "Laatst gewijzigd"],
    list: async () => (await db.legalPage.findMany({ orderBy: { slug: "asc" } })).map((l) => ({ id: l.slug, cells: [l.title, l.slug, yes(l.reviewed), d(l.updatedAt)] })),
    fields: async () => [
      { name: "title", label: "Titel", type: "text", required: true },
      { name: "slug", label: "Slug", type: "text", required: true },
      { name: "body", label: "Tekst (Markdown)", type: "markdown", required: true, rows: 22 },
      { name: "reviewed", label: "Juridisch gecontroleerd", type: "checkbox" },
      { name: "translations", label: "Vertalingen", type: "translations", transFields: [{ name: "title", label: "Titel" }, { name: "body", label: "Tekst (Markdown)", long: true }] },
    ],
    load: (id) => db.legalPage.findUnique({ where: { slug: id } }),
    creatable: true,
    deletable: false,
  },
  emails: {
    title: "E-mailtemplates",
    description: `Variabelen tussen dubbele accolades, bijvoorbeeld {{name}}, {{number}}, {{link}}, {{siteUrl}}. Standaardtemplates: ${Object.keys(DEFAULT_TEMPLATES).join(", ")}.`,
    permission: "content.manage",
    entity: "emailTemplates",
    columns: ["Sleutel", "Onderwerp", "Aangepast"],
    list: async () => {
      const rows = await db.emailTemplate.findMany();
      return Object.entries(DEFAULT_TEMPLATES).map(([k, v]) => {
        const r = rows.find((x) => x.key === k);
        return { id: k, cells: [k, r?.subject ?? v.subject, r ? "Ja" : "Standaard"] };
      });
    },
    fields: async () => [
      { name: "key", label: "Sleutel", type: "text", required: true },
      { name: "subject", label: "Onderwerp", type: "text", required: true, colSpan: 2 },
      { name: "body", label: "Tekst", type: "textarea", rows: 12, required: true },
      { name: "translations", label: "Vertalingen", type: "translations", transFields: [{ name: "subject", label: "Onderwerp" }, { name: "body", label: "Tekst", long: true }] },
    ],
    load: async (id) => (await db.emailTemplate.findUnique({ where: { key: id } })) ?? (DEFAULT_TEMPLATES[id] ? { key: id, ...DEFAULT_TEMPLATES[id], translations: {} } : null),
    creatable: false,
    deletable: true,
  },
};
