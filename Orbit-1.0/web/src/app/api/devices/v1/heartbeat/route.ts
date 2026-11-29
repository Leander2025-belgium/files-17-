import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { sha256 } from "@/lib/crypto";
import { rateLimit } from "@/lib/security";

// Device API (v1) — groundwork for real Orbit devices. Auth: "Authorization: Bearer orb_…" (per-device key).
// Body: { firmware?: string }. Updates last-seen and firmware version shown in "Mijn Orbit".
export async function POST(req: Request) {
  const auth = req.headers.get("authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  if (!token.startsWith("orb_") || token.length > 100) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  if (!rateLimit(`device:${sha256(token)}`, 60, 60_000).ok) return NextResponse.json({ error: "RATE_LIMITED" }, { status: 429 });
  const row = await db.deviceApiToken.findUnique({ where: { tokenHash: sha256(token) } });
  if (!row || row.revokedAt) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const body = z.object({ firmware: z.string().max(40).optional() }).safeParse(await req.json().catch(() => ({})));
  if (!body.success) return NextResponse.json({ error: "VALIDATION" }, { status: 400 });
  await db.$transaction([
    db.deviceApiToken.update({ where: { id: row.id }, data: { lastUsedAt: new Date() } }),
    db.device.update({ where: { id: row.deviceId }, data: { lastSeenAt: new Date(), ...(body.data.firmware ? { firmware: body.data.firmware } : {}) } }),
  ]);
  return NextResponse.json({ ok: true, serverTime: new Date().toISOString() });
}
