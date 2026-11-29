// Orbit background worker — runs in its own container ("orbit-worker").
// Tasks: deliver queued e-mails (SMTP), clean up expired sessions/tokens/carts, write a heartbeat for healthchecks.
import { PrismaClient } from "@prisma/client";
import nodemailer from "nodemailer";
import { writeFileSync } from "node:fs";

const db = new PrismaClient();
const log = (level, msg, meta = {}) => console.log(JSON.stringify({ ts: new Date().toISOString(), level, msg, svc: "worker", ...meta }));

const smtpHost = process.env.SMTP_HOST || "";
const from = process.env.SMTP_FROM || "Orbit <no-reply@localhost>";
const transport = smtpHost
  ? nodemailer.createTransport({
      host: smtpHost,
      port: Number(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_SECURE === "true",
      auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD || "" } : undefined,
    })
  : null;

let stopping = false;
process.on("SIGTERM", () => (stopping = true));
process.on("SIGINT", () => (stopping = true));

async function deliverEmails() {
  const batch = await db.emailOutbox.findMany({ where: { status: { in: ["PENDING", "FAILED"] }, attempts: { lt: 5 } }, orderBy: { createdAt: "asc" }, take: 25 });
  for (const m of batch) {
    if (!transport) {
      // No SMTP configured: keep the message visible in the Admin Center outbox instead of losing it.
      await db.emailOutbox.update({ where: { id: m.id }, data: { status: "LOGGED", attempts: { increment: 1 } } });
      log("info", "email.logged", { to: m.to.replace(/(^.).*(@.*$)/, "$1***$2"), subject: m.subject });
      continue;
    }
    try {
      await transport.sendMail({ from, to: m.to, subject: m.subject, text: m.text });
      await db.emailOutbox.update({ where: { id: m.id }, data: { status: "SENT", sentAt: new Date(), attempts: { increment: 1 }, lastError: null } });
    } catch (e) {
      await db.emailOutbox.update({ where: { id: m.id }, data: { status: "FAILED", attempts: { increment: 1 }, lastError: String(e).slice(0, 500) } });
      log("warn", "email.failed", { id: m.id, error: String(e).slice(0, 200) });
    }
  }
  return batch.length;
}

async function cleanup() {
  const now = new Date();
  const [sessions, resets, carts, hits, logged] = await Promise.all([
    db.session.deleteMany({ where: { expiresAt: { lt: now } } }),
    db.passwordResetToken.deleteMany({ where: { OR: [{ expiresAt: { lt: now } }, { usedAt: { not: null } }] } }),
    db.cart.deleteMany({ where: { updatedAt: { lt: new Date(Date.now() - 60 * 86_400_000) } } }),
    db.rateLimitHit.deleteMany({ where: { createdAt: { lt: new Date(Date.now() - 86_400_000) } } }),
    // Logged e-mails are kept 90 days for reference.
    db.emailOutbox.deleteMany({ where: { status: { in: ["SENT", "LOGGED"] }, createdAt: { lt: new Date(Date.now() - 90 * 86_400_000) } } }),
  ]);
  log("info", "cleanup.done", { sessions: sessions.count, resets: resets.count, carts: carts.count, hits: hits.count, emails: logged.count });
}

async function main() {
  log("info", "worker.start", { smtp: !!transport });
  let lastCleanup = 0;
  while (!stopping) {
    try {
      await deliverEmails();
      if (Date.now() - lastCleanup > 3_600_000) {
        await cleanup();
        lastCleanup = Date.now();
      }
      writeFileSync("/tmp/orbit-worker-heartbeat", String(Date.now()));
    } catch (e) {
      log("error", "worker.loop_error", { error: String(e).slice(0, 300) });
    }
    for (let i = 0; i < 15 && !stopping; i++) await new Promise((r) => setTimeout(r, 1000));
  }
  await db.$disconnect();
  log("info", "worker.stop");
}

main();
