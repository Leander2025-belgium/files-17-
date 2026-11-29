import "server-only";
import { NextResponse } from "next/server";
import { ZodError, type ZodType } from "zod";
import { getCurrentUser, type CurrentUser } from "./auth/session";
import { can, type Permission } from "./rbac";
import { clientIp, rateLimit, sameOrigin } from "./security";
import { log, errMeta } from "./logger";

export class ApiError extends Error {
  constructor(public status: number, public code: string, public extra?: Record<string, unknown>) {
    super(code);
  }
}

type Opts<B> = {
  auth?: boolean;
  permission?: Permission;
  body?: ZodType<B>;
  rate?: { limit: number; windowMs: number; key?: string };
  csrf?: boolean; // default true for non-GET
};

type Ctx<B> = { req: Request; user: CurrentUser | null; body: B; ip: string; params: Record<string, string> };

export function route<B = unknown>(
  opts: Opts<B>,
  fn: (ctx: Ctx<B>) => Promise<Response | unknown>,
) {
  return async (req: Request, context: { params: Promise<unknown> }) => {
    const started = Date.now();
    const url = new URL(req.url);
    try {
      if (opts.csrf !== false && !sameOrigin(req)) throw new ApiError(403, "CSRF");
      const ip = await clientIp();
      if (opts.rate) {
        const r = rateLimit(`${opts.rate.key ?? url.pathname}:${ip}`, opts.rate.limit, opts.rate.windowMs);
        if (!r.ok) throw new ApiError(429, "RATE_LIMITED", { retryAfter: r.retryAfter });
      }
      const user = await getCurrentUser();
      if ((opts.auth || opts.permission) && !user) throw new ApiError(401, "UNAUTHORIZED");
      if (opts.permission && !can(user!.role, opts.permission)) throw new ApiError(403, "FORBIDDEN");
      let body = undefined as B;
      if (opts.body) {
        let raw: unknown = {};
        const ct = req.headers.get("content-type") || "";
        if (ct.includes("application/json")) raw = await req.json().catch(() => ({}));
        else if (ct.includes("form")) raw = Object.fromEntries((await req.formData()).entries());
        body = opts.body.parse(raw);
      }
      const params = ((await context?.params) ?? {}) as Record<string, string>;
      const out = await fn({ req, user, body, ip, params });
      if (out instanceof Response) return out;
      return NextResponse.json(out ?? { ok: true });
    } catch (e) {
      if (e instanceof ApiError) {
        const res = NextResponse.json({ error: e.code, ...e.extra }, { status: e.status });
        if (e.status === 429 && e.extra?.retryAfter) res.headers.set("Retry-After", String(e.extra.retryAfter));
        return res;
      }
      if (e instanceof ZodError) {
        return NextResponse.json(
          { error: "VALIDATION", fields: e.issues.map((i) => ({ path: i.path.join("."), message: i.message })) },
          { status: 400 },
        );
      }
      log.error("api.unhandled", { path: url.pathname, method: req.method, ms: Date.now() - started, ...errMeta(e) });
      return NextResponse.json({ error: "INTERNAL" }, { status: 500 });
    }
  };
}
