// Creates (or promotes/resets) an administrator account.
// Usage: ORBIT_ADMIN_EMAIL=... ORBIT_ADMIN_PASSWORD=... node scripts/create-admin.mjs
// If ORBIT_ADMIN_PASSWORD is empty, a strong password is generated and printed once.
import { PrismaClient } from "@prisma/client";
import { randomBytes, scrypt as scryptCb } from "node:crypto";

const N = 16384, r = 8, p = 1, KEYLEN = 64;
function hash(pw) {
  const salt = randomBytes(16);
  return new Promise((resolve, reject) =>
    scryptCb(pw.normalize("NFKC"), salt, KEYLEN, { N, r, p, maxmem: 64 * 1024 * 1024 }, (err, key) =>
      err ? reject(err) : resolve(`scrypt$${N}$${r}$${p}$${salt.toString("base64url")}$${key.toString("base64url")}`),
    ),
  );
}

const email = (process.env.ORBIT_ADMIN_EMAIL || "").trim().toLowerCase();
let password = process.env.ORBIT_ADMIN_PASSWORD || "";
const name = process.env.ORBIT_ADMIN_NAME || "Orbit Admin";
if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
  console.error("ORBIT_ADMIN_EMAIL is missing or invalid.");
  process.exit(2);
}
let generated = false;
if (!password) {
  password = randomBytes(18).toString("base64url");
  generated = true;
}
if (password.length < 12) {
  console.error("The administrator password must be at least 12 characters.");
  process.exit(2);
}

const db = new PrismaClient();
try {
  const passwordHash = await hash(password);
  const existing = await db.user.findUnique({ where: { email } });
  if (existing) {
    await db.user.update({ where: { email }, data: { role: "ADMIN", passwordHash, failedLogins: 0, lockedUntil: null } });
    console.log(`Administrator updated: ${email}`);
  } else {
    await db.user.create({ data: { email, name, passwordHash, role: "ADMIN" } });
    console.log(`Administrator created: ${email}`);
  }
  await db.auditLog.create({ data: { action: "admin.bootstrap", entity: "User", details: { email } } });
  if (generated) console.log(`GENERATED_PASSWORD=${password}`);
} finally {
  await db.$disconnect();
}
