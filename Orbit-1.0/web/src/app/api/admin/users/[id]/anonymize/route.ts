import { randomBytes } from "node:crypto";
import { route, ApiError } from "@/lib/api";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";

// GDPR erasure: personal data is removed or anonymised. Orders/invoices are kept (legal retention) but unlinked.
export const POST = route({ permission: "customers.manage" }, async ({ user, params }) => {
  const target = await db.user.findUnique({ where: { id: params.id } });
  if (!target) throw new ApiError(404, "NOT_FOUND");
  if (target.id === user!.id) throw new ApiError(400, "CANNOT_ANONYMIZE_SELF");
  if (target.role !== "CUSTOMER") throw new ApiError(400, "DEMOTE_STAFF_FIRST");
  await db.$transaction([
    db.address.deleteMany({ where: { userId: target.id } }),
    db.session.deleteMany({ where: { userId: target.id } }),
    db.favorite.deleteMany({ where: { userId: target.id } }),
    db.notification.deleteMany({ where: { userId: target.id } }),
    db.deviceApiToken.deleteMany({ where: { userId: target.id } }),
    db.device.deleteMany({ where: { userId: target.id } }),
    db.passwordResetToken.deleteMany({ where: { userId: target.id } }),
    db.waitlistEntry.deleteMany({ where: { OR: [{ userId: target.id }, { email: target.email }] } }),
    db.newsletterSubscriber.deleteMany({ where: { email: target.email } }),
    db.cart.deleteMany({ where: { userId: target.id } }),
    db.order.updateMany({ where: { userId: target.id }, data: { userId: null } }),
    db.ticket.updateMany({ where: { userId: target.id }, data: { userId: null, name: "Verwijderde gebruiker", email: `deleted-${target.id}@invalid` } }),
    db.quoteRequest.updateMany({ where: { userId: target.id }, data: { userId: null, name: "Verwijderde gebruiker", email: `deleted-${target.id}@invalid`, phone: null } }),
    db.user.update({
      where: { id: target.id },
      data: { email: `deleted-${target.id}@invalid`, name: "Verwijderde gebruiker", phone: null, company: null, vatNumber: null, passwordHash: `disabled$${randomBytes(16).toString("hex")}`, totpEnabled: false, totpSecret: null, totpPendingSecret: null, recoveryCodes: [], marketingOptIn: false, anonymizedAt: new Date() },
    }),
    db.deletionRequest.updateMany({ where: { userId: target.id, status: "PENDING" }, data: { status: "PROCESSED", processedAt: new Date() } }),
  ]);
  await audit("admin.user.anonymized", { userId: user!.id, entity: "User", entityId: target.id });
  return { ok: true };
});
