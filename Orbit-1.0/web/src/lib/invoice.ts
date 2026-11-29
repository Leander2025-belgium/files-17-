import "server-only";
import PDFDocument from "pdfkit";
import type { Invoice, Order, OrderItem } from "@prisma/client";
import { formatMoney } from "./money";
import { REQUIRED_BUSINESS_FIELDS, type BusinessInfo } from "./settings";

type Addr = { name?: string; company?: string; street?: string; postalCode?: string; city?: string; country?: string; vatNumber?: string };

const L: Record<string, Record<string, string>> = {
  nl: { invoice: "Factuur", number: "Factuurnummer", date: "Factuurdatum", order: "Bestelnummer", to: "Factuur aan", from: "Verkoper", desc: "Omschrijving", qty: "Aantal", unit: "Prijs excl. btw", vat: "Btw", amount: "Bedrag excl. btw", subtotal: "Subtotaal excl. btw", discount: "Korting", shipping: "Verzending", vatTotal: "Btw", total: "Totaal incl. btw", test: "TESTBESTELLING — GEEN GELDIGE FACTUUR", draft: "CONCEPT — bedrijfsgegevens nog niet volledig ingevuld", missing: "[nog in te vullen]", ent: "Ondernemingsnr.", vatNo: "Btw-nr.", paid: "Betaald", unpaid: "Nog te betalen" },
  en: { invoice: "Invoice", number: "Invoice number", date: "Invoice date", order: "Order number", to: "Bill to", from: "Seller", desc: "Description", qty: "Qty", unit: "Unit excl. VAT", vat: "VAT", amount: "Amount excl. VAT", subtotal: "Subtotal excl. VAT", discount: "Discount", shipping: "Shipping", vatTotal: "VAT", total: "Total incl. VAT", test: "TEST ORDER — NOT A VALID INVOICE", draft: "DRAFT — company details not yet complete", missing: "[to be completed]", ent: "Company no.", vatNo: "VAT no.", paid: "Paid", unpaid: "Amount due" },
  fr: { invoice: "Facture", number: "Numéro de facture", date: "Date de facture", order: "Numéro de commande", to: "Facturé à", from: "Vendeur", desc: "Description", qty: "Qté", unit: "Prix HT", vat: "TVA", amount: "Montant HT", subtotal: "Sous-total HT", discount: "Réduction", shipping: "Livraison", vatTotal: "TVA", total: "Total TTC", test: "COMMANDE TEST — FACTURE NON VALABLE", draft: "BROUILLON — informations de l'entreprise incomplètes", missing: "[à compléter]", ent: "N° d'entreprise", vatNo: "N° TVA", paid: "Payée", unpaid: "À payer" },
  de: { invoice: "Rechnung", number: "Rechnungsnummer", date: "Rechnungsdatum", order: "Bestellnummer", to: "Rechnung an", from: "Verkäufer", desc: "Beschreibung", qty: "Menge", unit: "Netto", vat: "MwSt.", amount: "Betrag netto", subtotal: "Zwischensumme netto", discount: "Rabatt", shipping: "Versand", vatTotal: "MwSt.", total: "Gesamt brutto", test: "TESTBESTELLUNG — KEINE GÜLTIGE RECHNUNG", draft: "ENTWURF — Unternehmensangaben unvollständig", missing: "[noch auszufüllen]", ent: "Unternehmensnr.", vatNo: "USt-IdNr.", paid: "Bezahlt", unpaid: "Offener Betrag" },
};

export async function renderInvoicePdf(order: Order & { items: OrderItem[] }, invoice: Invoice): Promise<Buffer> {
  const t = L[order.locale] ?? L.nl;
  const seller = (invoice.seller ?? {}) as Partial<BusinessInfo>;
  const incomplete = REQUIRED_BUSINESS_FIELDS.some((f) => !seller[f]?.trim());
  const money = (c: number) => formatMoney(c, order.locale, order.currency, { decimals: true }).replace(/ | /g, " ");
  const v = (s?: string) => (s && s.trim() ? s : t.missing);

  const doc = new PDFDocument({ size: "A4", margin: 50, info: { Title: `${t.invoice} ${invoice.number}`, Author: "Orbit" } });
  const chunks: Buffer[] = [];
  doc.on("data", (c: Buffer) => chunks.push(c));
  const done = new Promise<Buffer>((res) => doc.on("end", () => res(Buffer.concat(chunks))));

  // Header: orbit ring + wordmark
  doc.save();
  doc.lineWidth(2).strokeColor("#2E7BFF").ellipse(70, 62, 20, 8).stroke();
  doc.circle(70, 62, 5).fill("#16181C");
  doc.restore();
  doc.font("Helvetica-Bold").fontSize(20).fillColor("#16181C").text("Orbit", 98, 52);
  doc.font("Helvetica").fontSize(9).fillColor("#737983").text("Everything comes together.", 98, 74);
  doc.font("Helvetica-Bold").fontSize(22).fillColor("#16181C").text(t.invoice, 350, 50, { width: 195, align: "right" });

  let y = 110;
  if (order.isTest || incomplete) {
    doc.rect(50, y, 495, 24).fill(order.isTest ? "#FFF1F0" : "#FFF8E6");
    doc.font("Helvetica-Bold").fontSize(9).fillColor(order.isTest ? "#B42318" : "#8A5A00").text(order.isTest ? t.test : t.draft, 60, y + 8, { width: 475 });
    y += 36;
  }

  doc.font("Helvetica").fontSize(9).fillColor("#16181C");
  const meta: [string, string][] = [
    [t.number, invoice.number],
    [t.date, invoice.issuedAt.toLocaleDateString(order.locale === "en" ? "en-GB" : `${order.locale}-BE`)],
    [t.order, order.number],
  ];
  meta.forEach(([k, val], i) => {
    doc.fillColor("#737983").text(k, 350, y + i * 14, { width: 95 });
    doc.fillColor("#16181C").text(val, 445, y + i * 14, { width: 100, align: "right" });
  });

  const sellerLines = [
    v(seller.name) + (seller.legalForm ? ` ${seller.legalForm}` : ""),
    v(seller.street),
    `${v(seller.postalCode)} ${seller.city ?? ""}`.trim(),
    v(seller.country),
    `${t.ent}: ${v(seller.enterpriseNumber)}`,
    `${t.vatNo}: ${v(seller.vatNumber)}`,
    v(seller.email),
  ];
  doc.font("Helvetica-Bold").fillColor("#737983").text(t.from, 50, y);
  doc.font("Helvetica").fillColor("#16181C").text(sellerLines.join("\n"), 50, y + 14, { width: 230 });

  y += 120;
  const b = order.billingAddress as Addr;
  doc.font("Helvetica-Bold").fillColor("#737983").text(t.to, 50, y);
  doc.font("Helvetica").fillColor("#16181C").text(
    [b.name, b.company, b.street, `${b.postalCode ?? ""} ${b.city ?? ""}`, b.country, b.vatNumber ? `${t.vatNo}: ${b.vatNumber}` : "", order.email]
      .filter(Boolean)
      .join("\n"),
    50,
    y + 14,
    { width: 260 },
  );

  y += 110;
  const cols = { desc: 50, qty: 300, unit: 340, vat: 420, amount: 460 };
  doc.rect(50, y, 495, 20).fill("#F2F3F5");
  doc.font("Helvetica-Bold").fontSize(8.5).fillColor("#16181C");
  doc.text(t.desc, cols.desc + 6, y + 6);
  doc.text(t.qty, cols.qty, y + 6, { width: 35, align: "right" });
  doc.text(t.unit, cols.unit, y + 6, { width: 75, align: "right" });
  doc.text(t.vat, cols.vat, y + 6, { width: 35, align: "right" });
  doc.text(t.amount, cols.amount, y + 6, { width: 80, align: "right" });
  y += 28;
  doc.font("Helvetica").fontSize(9);
  for (const it of order.items) {
    const conf = (it.configuration as { group: string; name: string }[] | null) ?? [];
    const descr = `${it.name} (${it.sku})` + (conf.length ? `\n${conf.map((c) => c.name).join(" · ")}` : "");
    const h = doc.heightOfString(descr, { width: 240 });
    if (y + h > 720) {
      doc.addPage();
      y = 60;
    }
    doc.fillColor("#16181C").text(descr, cols.desc + 6, y, { width: 240 });
    doc.text(String(it.quantity), cols.qty, y, { width: 35, align: "right" });
    doc.text(money(it.unitNetCents), cols.unit, y, { width: 75, align: "right" });
    doc.text(`${Number(it.vatRate)}%`, cols.vat, y, { width: 35, align: "right" });
    doc.text(money(it.unitNetCents * it.quantity), cols.amount, y, { width: 80, align: "right" });
    y += h + 10;
    doc.moveTo(50, y - 5).lineTo(545, y - 5).lineWidth(0.5).strokeColor("#E3E5E9").stroke();
  }

  y += 10;
  const rows: [string, string, boolean?][] = [[t.subtotal, money(order.subtotalNetCents)]];
  if (order.discountNetCents) rows.push([`${t.discount}${order.discountCode ? ` (${order.discountCode})` : ""}`, `- ${money(order.discountNetCents)}`]);
  rows.push([t.shipping, money(order.shippingNetCents)]);
  rows.push([`${t.vatTotal} ${Number(order.vatRate)}%`, money(order.vatCents)]);
  rows.push([t.total, money(order.totalCents), true]);
  for (const [k, val, bold] of rows) {
    doc.font(bold ? "Helvetica-Bold" : "Helvetica").fontSize(bold ? 11 : 9).fillColor("#16181C");
    doc.text(k, 320, y, { width: 130 });
    doc.text(val, 450, y, { width: 95, align: "right" });
    y += bold ? 20 : 15;
  }
  doc.font("Helvetica").fontSize(9).fillColor(order.paymentStatus === "PAID" ? "#067647" : "#8A5A00");
  doc.text(order.paymentStatus === "PAID" ? t.paid : t.unpaid, 320, y + 4, { width: 225, align: "right" });

  doc.fontSize(7.5).fillColor("#9CA2AB").text(
    [seller.name, seller.iban ? `IBAN ${seller.iban}` : "", seller.bic ? `BIC ${seller.bic}` : "", seller.court].filter(Boolean).join("  ·  "),
    50,
    780,
    { width: 495, align: "center" },
  );
  doc.end();
  return done;
}
