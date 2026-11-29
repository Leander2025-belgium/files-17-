import { db } from "./db";

/** Atomic, gap-free sequence per key (parameterised SQL, safe against injection). */
export async function nextNumber(key: string): Promise<number> {
  const rows = await db.$queryRaw<{ value: number }[]>`
    INSERT INTO "Counter" ("key", "value") VALUES (${key}, 1)
    ON CONFLICT ("key") DO UPDATE SET "value" = "Counter"."value" + 1
    RETURNING "value"`;
  return Number(rows[0].value);
}

export async function formattedNumber(prefix: string, key: string, pad = 6) {
  const year = new Date().getFullYear();
  const n = await nextNumber(`${key}:${year}`);
  return `${prefix}-${year}-${String(n).padStart(pad, "0")}`;
}
