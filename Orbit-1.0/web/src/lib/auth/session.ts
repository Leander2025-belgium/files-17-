import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "../db";
import { env } from "../env";
import { randomToken, sha256, hmac } from "../crypto";
import { can, type Permission } from "../rbac";
import { clientIp } from "../security";
import { headers } from "next/headers";

export const SESSION_COOKIE = "orbit_session";
const SESSION_DAYS = 30;
const PENDING_MINUTES = 10;

export async function createSession(userId: string, opts: { pending2fa?: boolean } = {}) {
  const token = randomToken(32);
  const h = await headers();
  const expiresAt = new Date(
    Date.now() + (opts.pending2fa ? PENDING_MINUTES * 60_000 : SESSION_DAYS * 86_400_000),
  );
  await db.session.create({
    data: {
      tokenHash: sha256(token),
      userId,
      pending2fa: !!opts.pending2fa,
      userAgent: (h.get("user-agent") || "").slice(0, 250),
      ipHash: hmac(await clientIp()),
      expiresAt,
    },
  });
  const c = await cookies();
  c.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: env.secureCookies,
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

async function readSession() {
  const c = await cookies();
  const token = c.get(SESSION_COOKIE)?.value;
  if (!token || token.length > 100) return null;
  const s = await db.session.findUnique({ where: { tokenHash: sha256(token) }, include: { user: true } });
  if (!s || s.expiresAt < new Date() || s.user.anonymizedAt) return null;
  return s;
}

export const getSession = cache(readSession);

/** Fully authenticated user (2FA completed), or null. */
export const getCurrentUser = cache(async () => {
  const s = await getSession();
  if (!s || s.pending2fa) return null;
  // Touch at most every 5 minutes.
  if (Date.now() - s.lastSeenAt.getTime() > 300_000) {
    db.session.update({ where: { id: s.id }, data: { lastSeenAt: new Date() } }).catch(() => {});
  }
  return s.user;
});

export async function destroySession() {
  const c = await cookies();
  const token = c.get(SESSION_COOKIE)?.value;
  if (token) await db.session.deleteMany({ where: { tokenHash: sha256(token) } });
  c.delete(SESSION_COOKIE);
}

export async function completePending2fa(sessionId: string) {
  await db.session.delete({ where: { id: sessionId } });
}

export async function requireUser(next = "/account") {
  const u = await getCurrentUser();
  if (!u) redirect(`/account/login?next=${encodeURIComponent(next)}`);
  return u;
}

export async function requirePermission(perm: Permission, next = "/admin") {
  const u = await requireUser(next);
  if (!can(u.role, perm)) redirect("/account?denied=1");
  return u;
}

export type CurrentUser = NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>;
