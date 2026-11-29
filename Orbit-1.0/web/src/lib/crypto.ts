import { createHash, createHmac, randomBytes } from "node:crypto";
import { requireSecret } from "./env";

export function randomToken(bytes = 32) {
  return randomBytes(bytes).toString("base64url");
}

export function sha256(v: string) {
  return createHash("sha256").update(v).digest("hex");
}

/** Keyed hash, e.g. for storing IP addresses pseudonymously in audit logs. */
export function hmac(v: string) {
  return createHmac("sha256", requireSecret()).update(v).digest("hex").slice(0, 32);
}
