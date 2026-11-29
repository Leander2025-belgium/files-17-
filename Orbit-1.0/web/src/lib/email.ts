import "server-only";
import { db } from "./db";
import { env } from "./env";
import { log } from "./logger";

// Built-in defaults; editable copies live in the EmailTemplate table (Admin → Website → E-mailtemplates).
export const DEFAULT_TEMPLATES: Record<string, { subject: string; body: string }> = {
  welcome: {
    subject: "Welkom bij Orbit, {{name}}",
    body: "Hallo {{name}},\n\nJe Orbit Account is aangemaakt. Je kan nu je bestellingen, apparaten en supportaanvragen beheren via {{siteUrl}}/account.\n\nTot snel,\nOrbit",
  },
  passwordReset: {
    subject: "Herstel je Orbit-wachtwoord",
    body: "Hallo {{name}},\n\nGebruik deze link om een nieuw wachtwoord te kiezen. De link is 60 minuten geldig:\n{{link}}\n\nHeb je dit niet aangevraagd? Dan mag je dit bericht negeren.\n\nOrbit",
  },
  orderConfirmation: {
    subject: "Bevestiging van je bestelling {{number}}",
    body: "Hallo {{name}},\n\nBedankt voor je bestelling {{number}} van {{total}}.\n\n{{paymentInfo}}\n\nJe kan je bestelling volgen via {{siteUrl}}/account/orders.\n\nOrbit",
  },
  orderStatus: {
    subject: "Update over je bestelling {{number}}",
    body: "Hallo {{name}},\n\nDe status van je bestelling {{number}} is gewijzigd naar: {{status}}.\n{{tracking}}\n\nOrbit",
  },
  waitlistAvailable: {
    subject: "{{product}} is nu beschikbaar",
    body: "Hallo,\n\nJe registreerde interesse voor {{product}}. Het product heeft nu de status: {{status}}.\n\nBekijk het product: {{link}}\n\nOrbit",
  },
  waitlistConfirm: {
    subject: "Je staat op de interesselijst voor {{product}}",
    body: "Hallo,\n\nBedankt voor je interesse in {{product}}. We laten je weten zodra er nieuws is.\n\nOrbit",
  },
  quoteReceived: {
    subject: "Je offerteaanvraag {{number}}",
    body: "Hallo {{name}},\n\nWe hebben je offerteaanvraag {{number}} ontvangen. Ons team neemt contact met je op.\n\nOrbit",
  },
  ticketReply: {
    subject: "Antwoord op ticket {{number}}",
    body: "Hallo {{name}},\n\nEr is een nieuw antwoord op je supportticket {{number}}:\n\n{{message}}\n\nOrbit Support",
  },
  ticketCreated: {
    subject: "Supportticket {{number}} ontvangen",
    body: "Hallo {{name}},\n\nWe hebben je ticket {{number}} ontvangen: {{subject}}.\nWe antwoorden zo snel mogelijk.\n\nOrbit Support",
  },
  returnUpdate: {
    subject: "Update over je retour {{number}}",
    body: "Hallo {{name}},\n\nDe status van je retouraanvraag {{number}} is: {{status}}.\n\nOrbit",
  },
};

function render(tpl: string, vars: Record<string, string>) {
  return tpl.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, k) => vars[k] ?? "");
}

export async function queueEmail(key: string, to: string, vars: Record<string, string>, locale = "nl") {
  try {
    const row = await db.emailTemplate.findUnique({ where: { key } });
    const def = DEFAULT_TEMPLATES[key];
    if (!row && !def) throw new Error(`Unknown email template ${key}`);
    let subject = row?.subject ?? def.subject;
    let body = row?.body ?? def.body;
    const tr = (row?.translations as Record<string, { subject?: string; body?: string }> | undefined)?.[locale];
    if (tr?.subject) subject = tr.subject;
    if (tr?.body) body = tr.body;
    const all = { siteUrl: env.siteUrl, ...vars };
    await db.emailOutbox.create({ data: { to, subject: render(subject, all), text: render(body, all) } });
  } catch (e) {
    log.error("email.queue_failed", { key, error: String(e) });
  }
}

export async function notify(userId: string | null | undefined, title: string, body: string, link?: string) {
  if (!userId) return;
  await db.notification.create({ data: { userId, title, body, link } }).catch(() => {});
}
