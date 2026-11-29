import { db } from "./db";
import { hmac } from "./crypto";
import { clientIp } from "./security";
import { log } from "./logger";

export async function audit(action: string, opts: { userId?: string | null; entity?: string; entityId?: string; details?: Record<string, unknown> } = {}) {
  try {
    let ipHash: string | undefined;
    try {
      ipHash = hmac(await clientIp());
    } catch {
      /* outside request scope */
    }
    await db.auditLog.create({
      data: {
        action,
        userId: opts.userId ?? null,
        entity: opts.entity,
        entityId: opts.entityId,
        details: (opts.details ?? undefined) as object | undefined,
        ipHash,
      },
    });
  } catch (e) {
    log.warn("audit.failed", { action, error: String(e) });
  }
}
