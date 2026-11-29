import { z } from "zod";
import { route } from "@/lib/api";
import { db } from "@/lib/db";

// Anonymous, cookie-less page view counter. Stores only (day, path) → count.
export const POST = route(
  { body: z.object({ path: z.string().max(200) }), rate: { limit: 120, windowMs: 60_000 }, csrf: false },
  async ({ body }) => {
    const path = body.path.split("?")[0].replace(/[^\w\-/.]/g, "").slice(0, 120) || "/";
    const day = new Date().toISOString().slice(0, 10);
    await db.$executeRaw`INSERT INTO "DailyStat" ("day", "path", "views") VALUES (${day}, ${path}, 1)
      ON CONFLICT ("day", "path") DO UPDATE SET "views" = "DailyStat"."views" + 1`;
    return { ok: true };
  },
);
