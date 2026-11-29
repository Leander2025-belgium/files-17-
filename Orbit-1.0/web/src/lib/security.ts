import { headers } from "next/headers";
import { env } from "./env";

/**
 * Client IP. Behind a trusted proxy (ORBIT_TRUST_PROXY=true: Cloudflare Tunnel / reverse proxy) the forwarded
 * headers are used; otherwise only the real TCP peer address stamped by orbit-server.cjs is trusted.
 */
export async function clientIp(): Promise<string> {
  const h = await headers();
  if (env.trustProxy) {
    const cf = h.get("cf-connecting-ip");
    if (cf) return cf.trim();
    const xff = h.get("x-forwarded-for");
    if (xff) return xff.split(",")[0].trim();
    const real = h.get("x-real-ip");
    if (real) return real.trim();
  }
  return h.get("x-orbit-socket-ip")?.trim() || "local";
}

/**
 * CSRF protection for state-changing requests: the Origin (or Referer) header must
 * match the host the request was sent to. Combined with SameSite=Lax cookies.
 */
export function sameOrigin(req: Request): boolean {
  const method = req.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") return true;
  const origin = req.headers.get("origin") || req.headers.get("referer");
  if (!origin) return false;
  let o: URL;
  try {
    o = new URL(origin);
  } catch {
    return false;
  }
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
  if (host && o.host === host) return true;
  try {
    return o.host === new URL(env.siteUrl).host;
  } catch {
    return false;
  }
}

// ── In-memory sliding-window rate limiter (single web instance). ──
const buckets = new Map<string, number[]>();
let lastSweep = Date.now();

export function rateLimit(key: string, limit: number, windowMs: number): { ok: boolean; retryAfter: number } {
  const now = Date.now();
  if (now - lastSweep > 60_000) {
    for (const [k, v] of buckets) if (!v.length || v[v.length - 1] < now - 3_600_000) buckets.delete(k);
    lastSweep = now;
  }
  const arr = (buckets.get(key) ?? []).filter((t) => t > now - windowMs);
  if (arr.length >= limit) {
    buckets.set(key, arr);
    return { ok: false, retryAfter: Math.ceil((arr[0] + windowMs - now) / 1000) };
  }
  arr.push(now);
  buckets.set(key, arr);
  return { ok: true, retryAfter: 0 };
}

/** Strip control characters and trim; user text is always rendered escaped by React. */
export function cleanText(v: string, max = 5000) {
  // eslint-disable-next-line no-control-regex
  return v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim().slice(0, max);
}

/** Allow only relative paths for redirects (prevents open redirects). */
export function safeRedirect(v: string | null | undefined, fallback = "/account") {
  if (!v || !v.startsWith("/") || v.startsWith("//") || v.includes("\\")) return fallback;
  return v;
}
