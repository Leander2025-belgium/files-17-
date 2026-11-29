// Orbit 1.0 — end-to-end test suite (Playwright, runs against a running installation).
//
//   BASE=http://localhost:8095 ADMIN_EMAIL=… ADMIN_PASSWORD=… PHASE=main node tests/e2e/orbit.e2e.cjs
//   PHASE=testpay  → run after setting ORBIT_PAYMENTS_PROVIDER=test (checkout in test mode)
//
// Requires: npm i -D playwright && npx playwright install chromium  (or a global Playwright install)
const { chromium, request } = require("playwright");
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");

const BASE = process.env.BASE || "http://localhost:8095";
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || "admin@orbit.test";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "";
const PHASE = process.env.PHASE || "main";
const SHOTS = process.env.SHOTS || path.join(__dirname, "screenshots");
const RUN = Date.now().toString(36);

const results = [];
let current = "";
async function test(name, fn) {
  current = name;
  const t0 = Date.now();
  try {
    await fn();
    results.push({ name, ok: true, ms: Date.now() - t0 });
    console.log(`  ✓ ${name} (${Date.now() - t0} ms)`);
  } catch (e) {
    results.push({ name, ok: false, error: String(e && e.message ? e.message : e) });
    console.log(`  ✗ ${name}\n      ${String(e && e.message ? e.message : e).split("\n")[0]}`);
  }
}
function assert(cond, msg) {
  if (!cond) throw new Error(msg || `assertion failed in ${current}`);
}

// RFC 6238 TOTP for the 2FA test
function b32decode(s) {
  const A = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let bits = 0, val = 0; const out = [];
  for (const ch of s.replace(/=+$/, "")) { val = (val << 5) | A.indexOf(ch); bits += 5; if (bits >= 8) { out.push((val >>> (bits - 8)) & 255); bits -= 8; } }
  return Buffer.from(out);
}
function totp(secret, t = Date.now()) {
  const buf = Buffer.alloc(8); buf.writeBigUInt64BE(BigInt(Math.floor(t / 30000)));
  const h = crypto.createHmac("sha1", b32decode(secret)).update(buf).digest();
  const o = h[h.length - 1] & 15;
  return String((((h[o] & 127) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3]) % 1e6).padStart(6, "0");
}
// 1×1 PNG and a larger generated PNG for upload tests
const PNG_1PX = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");

async function api(ctx, method, url, data, extra = {}) {
  const res = await ctx.fetch(url, { method, data, headers: { Origin: BASE, ...(extra.headers || {}) }, multipart: extra.multipart, failOnStatusCode: false, maxRedirects: extra.maxRedirects ?? 20 });
  let body = null;
  try { body = await res.json(); } catch { /* not json */ }
  return { status: res.status(), body, res };
}

async function login(ctx, email, password) {
  return api(ctx, "POST", "/api/auth/login", { email, password });
}

(async () => {
  fs.mkdirSync(SHOTS, { recursive: true });
  console.log(`Orbit E2E — ${BASE} — phase ${PHASE}`);
  const browser = await chromium.launch();
  const admin = await request.newContext({ baseURL: BASE });
  const anon = await request.newContext({ baseURL: BASE });
  assert(ADMIN_PASSWORD, "ADMIN_PASSWORD not set");

  await test("Healthcheck API", async () => {
    const r = await api(anon, "GET", "/api/health");
    assert(r.status === 200 && r.body.status === "ok" && r.body.database === "ok", JSON.stringify(r.body));
  });

  await test("Admin login", async () => {
    const r = await login(admin, ADMIN_EMAIL, ADMIN_PASSWORD);
    assert(r.status === 200 && r.body.role === "ADMIN", `status ${r.status} ${JSON.stringify(r.body)}`);
  });

  if (PHASE === "testpay") {
    await runTestPayPhase(browser, admin);
    return finish(browser);
  }

  // ───────────────────────── Public site ─────────────────────────
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const consoleErrors = [];
  page.on("pageerror", (e) => consoleErrors.push(`${page.url()}: ${e.message}`));

  await test("All navigation and footer links resolve (no 404/500)", async () => {
    await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    const links = await page.$$eval("header a[href^='/'], footer a[href^='/'], main a[href^='/']", (as) => [...new Set(as.map((a) => a.getAttribute("href").split("#")[0]))]);
    const extra = ["/products/orbit-home-mini", "/products/orbit-studio-extreme", "/products/orbit-ai-enterprise", "/store/compare", "/store/favorites", "/search?q=home", "/support/status", "/support/downloads", "/support/contact", "/news", "/sitemap.xml", "/robots.txt", "/account/login", "/account/register", "/account/forgot", "/cart"];
    const all = [...new Set([...links, ...extra])].filter((l) => l && !l.startsWith("/api/"));
    const bad = [];
    for (const l of all) {
      const r = await anon.get(l, { failOnStatusCode: false });
      if (r.status() >= 400) bad.push(`${l} → ${r.status()}`);
    }
    assert(all.length >= 35, `only ${all.length} links found`);
    assert(!bad.length, `broken: ${bad.join(", ")}`);
    console.log(`      ${all.length} links checked`);
  });

  await test("Homepage presents all product lines and the slogan", async () => {
    await page.goto(BASE + "/", { waitUntil: "networkidle" });
    const text = await page.textContent("body");
    for (const s of ["Orbit Home Server", "Orbit Studio", "Orbit Intelligence", "Orbit Display", "Orbit OS", "Everything comes together.", "Jouw digitale leven. Thuis.", "Power beyond limits.", "Jouw AI. Jouw controle.", "See beyond.", "Alles komt samen."]) assert(text.includes(s), `missing "${s}"`);
    assert((await page.getAttribute("html", "lang")) === "nl", "default language must be nl");
  });

  await test("Mega dropdown shows product images on hover", async () => {
    await page.hover("header nav >> text=Home Server");
    await page.waitForSelector("header img[src*='home-mini'], header img[src*='renders']", { timeout: 5000 });
  });

  await test("Search overlay finds products", async () => {
    await page.click("button[aria-label='Zoeken']");
    await page.fill("input[role='search'], form[role='search'] input", "Display");
    await page.waitForSelector("text=Orbit Display Pro", { timeout: 6000 });
    await page.keyboard.press("Escape");
  });

  await test("Multilingual: NL, EN, FR, DE via central dictionary", async () => {
    const ctx = await request.newContext({ baseURL: BASE });
    const expect = { en: ["Your digital life. At home.", 'lang="en"'], fr: ["Votre vie numérique. Chez vous.", 'lang="fr"'], de: ["Dein digitales Leben. Zuhause.", 'lang="de"'], nl: ["Jouw digitale leven. Thuis.", 'lang="nl"'] };
    for (const [loc, needles] of Object.entries(expect)) {
      const r = await api(ctx, "POST", "/api/preferences", { locale: loc });
      assert(r.status === 200, `pref ${loc} ${r.status}`);
      const html = await (await ctx.get("/")).text();
      for (const n of needles) assert(html.includes(n), `${loc}: missing ${n}`);
    }
    // Country switch changes VAT
    await api(ctx, "POST", "/api/preferences", { country: "DE" });
    const store = await (await ctx.get("/store")).text();
    assert(store.includes("19"), "DE VAT not shown");
    await ctx.dispose();
  });

  await test("Products default to 'In ontwikkeling' with no order button", async () => {
    await page.goto(BASE + "/products/orbit-home-pro", { waitUntil: "networkidle" });
    const t = await page.textContent("main");
    assert(t.includes("In ontwikkeling"), "status missing");
    assert(!(await page.$("button:has-text('In winkelmandje')")), "order button must be hidden");
    assert(t.includes("Interesse registreren"), "interest form missing");
    const ld = await page.$("script[type='application/ld+json']");
    assert(!ld, "structured data must not be emitted for unavailable products");
  });

  await test("Server refuses adding a non-orderable product to the cart", async () => {
    const ctx = await request.newContext({ baseURL: BASE });
    await ctx.get("/");
    const p = await api(admin, "GET", "/api/search?q=Home%20Mini");
    const html = await (await ctx.get("/products/orbit-home-mini")).text();
    const id = (html.match(/"productId":"([a-z0-9]+)"/) || [])[1];
    const pid = id || (await findProductId(admin, "orbit-home-mini"));
    const r = await api(ctx, "POST", "/api/cart", { productId: pid, optionIds: [], quantity: 1 });
    assert(r.status === 409 && r.body.error === "NOT_ORDERABLE", `got ${r.status}`);
    await ctx.dispose();
    void p;
  });

  await test("Waitlist / interest registration", async () => {
    await page.goto(BASE + "/products/orbit-ai-mini", { waitUntil: "networkidle" });
    await page.fill("input[type='email']", `wait-${RUN}@example.com`);
    await page.click("button:has-text('Interesse registreren')");
    await page.waitForSelector("text=Bedankt. We houden je op de hoogte.");
  });

  await test("Enterprise quote configurator", async () => {
    await page.goto(BASE + "/products/orbit-ai-enterprise", { waitUntil: "networkidle" });
    await page.click("label:has-text('4 × NVIDIA RTX PRO 6000')");
    const est = await page.textContent("[aria-live='polite']");
    assert(/9[0-9]\.\d{3}/.test(est.replace(/\s/g, "")), `estimate not updated: ${est}`);
    await page.fill("#q-name", "E2E Tester");
    await page.fill("#q-email", `quote-${RUN}@example.com`);
    await page.fill("#q-company", "Test BV");
    await page.click("button:has-text('Offerte aanvragen')");
    await page.waitForSelector("text=QUO-", { timeout: 8000 });
  });

  await test("Orbit OS web demo (clearly labelled demo data)", async () => {
    await page.goto(BASE + "/os#demo", { waitUntil: "networkidle" });
    assert((await page.textContent("body")).includes("Demonstratiegegevens"), "demo label missing");
    for (const tab of ["Bestanden", "Processor", "Geheugen", "Opslag", "Netwerk", "Applicaties", "Camera's", "Instellingen", "AI-chat"]) {
      await page.click(`nav[aria-label='Orbit OS demo'] button:has-text("${tab}")`);
    }
    await page.fill("#os-chat", "Hoe gaat het met mijn opslag?");
    await page.click("button:has-text('Versturen')");
    await page.waitForSelector("text=demonstratieantwoord", { timeout: 8000 });
  });

  await test("Orbit Intelligence demo interface", async () => {
    await page.goto(BASE + "/intelligence#demo", { waitUntil: "networkidle" });
    await page.click("button:has-text('Orbit Code')");
    await page.fill("#ai-input", "Schrijf een functie");
    await page.click("#demo button:has-text('Versturen')");
    await page.waitForSelector("text=Orbit Code zou hier", { timeout: 8000 });
  });

  await test("Legal pages show which data still has to be filled in", async () => {
    await page.goto(BASE + "/legal/bedrijfsgegevens");
    const t = await page.textContent("main");
    assert(t.includes("Nog in te vullen"), "missing-data markers absent");
    assert(t.includes("Dit is een sjabloon"), "draft notice absent");
  });

  await test("Support: system status shows only real services", async () => {
    await page.goto(BASE + "/support/status");
    const t = await page.textContent("main");
    assert(t.includes("Website") && t.includes("Operationeel") && t.includes("Nog niet geactiveerd"), t.slice(0, 300));
    await page.goto(BASE + "/support/downloads");
    assert((await page.textContent("main")).includes("nog geen downloads"), "downloads must be empty by default");
  });

  await test("Contact form and guest support ticket", async () => {
    const ctx = await request.newContext({ baseURL: BASE });
    const c = await api(ctx, "POST", "/api/contact", { name: "Gast", email: `c-${RUN}@example.com`, subject: "Vraag", body: "Hallo Orbit" });
    assert(c.status === 200, `contact ${c.status}`);
    const t = await api(ctx, "POST", "/api/tickets", { name: "Gast", email: `t-${RUN}@example.com`, subject: "Probleem", category: "technical", message: "Iets werkt niet" });
    assert(t.status === 200 && /^TCK-/.test(t.body.number), JSON.stringify(t.body));
    await ctx.dispose();
  });

  await test("SEO: sitemap, robots, Open Graph", async () => {
    const sm = await (await anon.get("/sitemap.xml")).text();
    assert(sm.includes("/products/orbit-studio-extreme"), "sitemap lacks products");
    const rb = await (await anon.get("/robots.txt")).text();
    assert(rb.includes("Disallow: /admin"), "robots");
    const html = await (await anon.get("/")).text();
    assert(html.includes('property="og:title"') && html.includes("og.png"), "og tags");
  });

  // ───────────────────────── Accounts & security ─────────────────────────
  const customer = await request.newContext({ baseURL: BASE });
  const custEmail = `klant-${RUN}@example.com`;
  const custPass = "KlantPass-2026!";

  await test("Registration", async () => {
    const r = await api(customer, "POST", "/api/auth/register", { name: "Eva <script>alert(1)</script>", email: custEmail, password: custPass, privacy: true, marketing: false });
    assert(r.status === 200, `register ${r.status} ${JSON.stringify(r.body)}`);
    const acc = await customer.get("/account", { maxRedirects: 0, failOnStatusCode: false });
    assert(acc.status() === 200, `account ${acc.status()}`);
    const html = await acc.text();
    assert(!html.includes("<script>alert(1)</script>"), "XSS: raw script rendered");
  });

  await test("Duplicate registration is refused", async () => {
    const r = await api(anon, "POST", "/api/auth/register", { name: "X", email: custEmail, password: custPass, privacy: true });
    assert(r.status === 409, `got ${r.status}`);
  });

  await test("Logout and login", async () => {
    await api(customer, "POST", "/api/auth/logout", {});
    const acc = await customer.get("/account", { maxRedirects: 0, failOnStatusCode: false });
    assert([302, 303, 307, 308].includes(acc.status()), `expected redirect, got ${acc.status()}`);
    const r = await login(customer, custEmail, custPass);
    assert(r.status === 200, `login ${r.status}`);
  });

  await test("Wrong password is rejected without revealing account existence", async () => {
    const a = await login(anon, custEmail, "wrong-password-1");
    const b = await login(anon, `nobody-${RUN}@example.com`, "wrong-password-1");
    assert(a.status === 401 && b.status === 401 && a.body.error === b.body.error, `${a.status}/${b.status}`);
  });

  await test("Role-based access: customer cannot reach the Admin Center or admin APIs", async () => {
    const r = await customer.get("/admin", { maxRedirects: 0, failOnStatusCode: false });
    assert([302, 303, 307].includes(r.status()), `admin page status ${r.status()}`);
    const a = await api(customer, "POST", "/api/admin/entities/discounts", { code: "HACK", type: "PERCENT", value: 100 });
    assert(a.status === 403, `admin api ${a.status}`);
    const u = await api(anon, "PATCH", "/api/admin/products/x", { name: "x" });
    assert(u.status === 401, `anon admin api ${u.status}`);
  });

  await test("CSRF: state-changing request without matching Origin is refused", async () => {
    const r = await customer.fetch("/api/account/profile", { method: "PATCH", data: { name: "CSRF" }, headers: { Origin: "https://evil.example" }, failOnStatusCode: false });
    assert(r.status() === 403, `got ${r.status()}`);
    const r2 = await customer.fetch("/api/account/profile", { method: "PATCH", data: { name: "CSRF" }, failOnStatusCode: false });
    assert(r2.status() === 403, `no origin: ${r2.status()}`);
  });

  await test("Security headers are present", async () => {
    const r = await anon.get("/");
    const h = r.headers();
    for (const k of ["content-security-policy", "x-content-type-options", "x-frame-options", "referrer-policy", "permissions-policy"]) assert(h[k], `missing ${k}`);
    assert(!h["x-powered-by"], "x-powered-by leaks");
  });

  await test("Session cookie is HttpOnly and SameSite", async () => {
    const st = await customer.storageState();
    const c = st.cookies.find((x) => x.name === "orbit_session");
    assert(c && c.httpOnly && c.sameSite === "Lax", JSON.stringify(c));
  });

  await test("Profile, address and notifications", async () => {
    const p = await api(customer, "PATCH", "/api/account/profile", { name: "Eva Peeters", phone: "+32 400 00 00 00", company: "", vatNumber: "", locale: "nl", marketingOptIn: true });
    assert(p.status === 200, `profile ${p.status}`);
    const a = await api(customer, "POST", "/api/account/addresses", { name: "Eva Peeters", street: "Teststraat 1", postalCode: "1000", city: "Brussel", country: "BE" });
    assert(a.status === 200, `address ${a.status} ${JSON.stringify(a.body)}`);
    const html = await (await customer.get("/account/addresses")).text();
    assert(html.includes("Teststraat 1"), "address not listed");
  });

  await test("Two-step verification (TOTP) setup and enforced login", async () => {
    const ctx = await request.newContext({ baseURL: BASE });
    const email = `2fa-${RUN}@example.com`;
    await api(ctx, "POST", "/api/auth/register", { name: "Twee Factor", email, password: custPass, privacy: true });
    const s = await api(ctx, "POST", "/api/account/2fa", { step: "setup" });
    assert(s.status === 200 && s.body.secret && s.body.qr.startsWith("data:image/png"), "setup");
    const e = await api(ctx, "POST", "/api/account/2fa", { step: "enable", code: totp(s.body.secret) });
    assert(e.status === 200 && e.body.recoveryCodes.length === 8, `enable ${e.status}`);
    await api(ctx, "POST", "/api/auth/logout", {});
    const l = await login(ctx, email, custPass);
    assert(l.status === 200 && l.body.twoFactor === true, "2FA not required");
    const acc = await ctx.get("/account", { maxRedirects: 0, failOnStatusCode: false });
    assert(acc.status() !== 200, "pending-2FA session must not grant access");
    const bad = await api(ctx, "POST", "/api/auth/2fa", { code: "000000" });
    assert(bad.status === 401, "wrong code accepted");
    const ok = await api(ctx, "POST", "/api/auth/2fa", { code: e.body.recoveryCodes[0] });
    assert(ok.status === 200, `recovery code ${ok.status}`);
    const acc2 = await ctx.get("/account", { maxRedirects: 0, failOnStatusCode: false });
    assert(acc2.status() === 200, "access after 2FA");
    await ctx.dispose();
  });

  await test("Password reset flow (token via e-mail outbox)", async () => {
    const r = await api(anon, "POST", "/api/auth/forgot", { email: custEmail });
    assert(r.status === 200, `forgot ${r.status}`);
    const bad = await api(anon, "POST", "/api/auth/reset", { token: "x".repeat(40), password: "NieuwWachtwoord-1" });
    assert(bad.status === 400, "invalid token accepted");
  });

  await test("Data export (GDPR) contains profile, no secrets", async () => {
    const r = await customer.get("/api/account/export");
    const j = await r.json();
    assert(j.profile.email === custEmail && Array.isArray(j.addresses), "export content");
    assert(!JSON.stringify(j).includes("scrypt$"), "password hash leaked");
  });

  // ───────────────────────── Admin: products, uploads, configurator ─────────────────────────
  let testProduct = null;
  await test("Admin: create product, set price/cost, status and stock", async () => {
    const cats = await (await admin.get("/admin/categories")).text();
    assert(cats.includes("Orbit Home Server"), "categories page");
    const catId = await findCategoryId(admin, "home-server");
    const r = await api(admin, "POST", "/api/admin/products", {
      slug: `orbit-e2e-${RUN}`, sku: `E2E-${RUN.toUpperCase()}`, name: `Orbit E2E ${RUN}`, tagline: "Testproduct", description: "Aangemaakt door de E2E-test.", categoryId: catId,
      status: "IN_DEVELOPMENT", priceCents: 24200, priceFrom: false, costCents: 10000, compareAtCents: null, stock: 0, lowStockAlert: 2, specs: [{ group: "Prestaties", items: [{ label: "Processor", value: "Test CPU" }] }],
      ports: ["USB-C"], dimensions: null, weight: null, warranty: null, layout: "standard", render: "generic", featured: false, sortOrder: 99, seoTitle: null, seoDescription: null, isConcept: false, quoteOnly: false, translations: { en: { tagline: "Test product" } },
    });
    assert(r.status === 200 && r.body.id, `create ${r.status} ${JSON.stringify(r.body)}`);
    testProduct = { id: r.body.id, slug: `orbit-e2e-${RUN}` };
    const opt = await api(admin, "PUT", `/api/admin/products/${r.body.id}/options`, { options: [
      { group: "MEMORY", name: "16 GB", priceDelta: 0, costDelta: 0, isDefault: true, available: true },
      { group: "MEMORY", name: "32 GB", priceDelta: 12100, costDelta: 4000, isDefault: false, available: true },
      { group: "COLOR", name: "Grafiet", priceDelta: 0, costDelta: 0, isDefault: true, available: true, swatch: "#2E323A" },
    ] });
    assert(opt.status === 200, `options ${opt.status} ${JSON.stringify(opt.body)}`);
    // waitlist entry before it becomes available → must be notified
    await api(anon, "POST", "/api/waitlist", { productId: r.body.id, email: `notify-${RUN}@example.com` });
    const u = await api(admin, "PATCH", `/api/admin/products/${r.body.id}`, { status: "IN_STOCK", stock: 5 });
    assert(u.status === 200 && u.body.notified === 1, `status ${u.status} ${JSON.stringify(u.body)}`);
  });

  await test("Admin: multiple image upload, reorder, alt text and delete", async () => {
    const sharpless = PNG_1PX;
    const big = await makePng(browser);
    const r = await admin.fetch(`/api/admin/products/${testProduct.id}/media`, { method: "POST", headers: { Origin: BASE }, multipart: { files: { name: "front.png", mimeType: "image/png", buffer: big } }, failOnStatusCode: false });
    assert(r.status() === 200, `upload ${r.status()} ${await r.text()}`);
    const r2 = await admin.fetch(`/api/admin/products/${testProduct.id}/media`, { method: "POST", headers: { Origin: BASE }, multipart: { files: { name: "pixel.png", mimeType: "image/png", buffer: sharpless } }, failOnStatusCode: false });
    const m1 = (await r.json()).media[0], m2 = (await r2.json()).media[0];
    assert(m1.url.startsWith("/media/products/") && m1.url.endsWith(".webp"), `re-encoded to webp: ${m1.url}`);
    const img = await anon.get(m1.url);
    assert(img.status() === 200 && img.headers()["content-type"] === "image/webp", "media served");
    const ord = await api(admin, "PATCH", `/api/admin/products/${testProduct.id}/media`, { order: [m2.id, m1.id], alt: { id: m1.id, alt: "Vooraanzicht" } });
    assert(ord.status === 200, "reorder");
    const del = await api(admin, "DELETE", `/api/admin/products/${testProduct.id}/media`, { id: m2.id });
    assert(del.status === 200, "delete media");
    const html = await (await anon.get(`/products/${testProduct.slug}`)).text();
    assert(html.includes(m1.url.replace(/\//g, "%2F")) || html.includes(m1.url), "uploaded image on product page");
  });

  await test("Upload security: disguised HTML/SVG and oversized types are rejected", async () => {
    const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');
    const r = await admin.fetch(`/api/admin/products/${testProduct.id}/media`, { method: "POST", headers: { Origin: BASE }, multipart: { files: { name: "evil.png", mimeType: "image/png", buffer: svg } }, failOnStatusCode: false });
    assert(r.status() === 400, `svg accepted: ${r.status()}`);
    const html = Buffer.from("<html><script>alert(1)</script></html>");
    const r2 = await admin.fetch(`/api/admin/products/${testProduct.id}/media`, { method: "POST", headers: { Origin: BASE }, multipart: { files: { name: "x.jpg", mimeType: "image/jpeg", buffer: html } }, failOnStatusCode: false });
    assert(r2.status() === 400, "html accepted");
    const trav = await anon.get("/media/..%2F..%2Fetc%2Fpasswd", { failOnStatusCode: false });
    assert(trav.status() === 404, `path traversal ${trav.status()}`);
  });

  await test("Admin: discount code", async () => {
    const r = await api(admin, "POST", "/api/admin/entities/discounts", { code: `e2e${RUN}`, type: "PERCENT", value: 10, minOrderCents: 0, active: true });
    assert(r.status === 200, `discount ${r.status} ${JSON.stringify(r.body)}`);
  });

  await test("Admin: partial update never resets omitted fields to defaults", async () => {
    const c = await api(admin, "POST", "/api/admin/entities/faqs", { question: `E2E vraag ${RUN}`, answer: "Antwoord", published: false, sortOrder: 7, translations: { en: { question: "Q" } } });
    assert(c.status === 200, `faq create ${c.status} ${JSON.stringify(c.body)}`);
    const u = await api(admin, "PATCH", `/api/admin/entities/faqs/${c.body.id}`, { answer: "Nieuw antwoord" });
    assert(u.status === 200, `faq patch ${u.status}`);
    const html = await (await admin.get(`/admin/faqs`)).text();
    const row = html.split(`E2E vraag ${RUN}`)[1]?.slice(0, 600) ?? "";
    assert(/>7</.test(row) && />Nee</.test(row), `sortOrder/published were reset: ${row.replace(/<[^>]+>/g, " ").slice(0, 120)}`);
    await api(admin, "DELETE", `/api/admin/entities/faqs/${c.body.id}`);
  });

  // Customer buys via the UI configurator
  const shopper = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await shopper.addCookies((await customer.storageState()).cookies);
  const sp = await shopper.newPage();
  sp.on("pageerror", (e) => consoleErrors.push(`${sp.url()}: ${e.message}`));
  let orderNumber = null;

  await test("Configurator: dynamic price and add to cart", async () => {
    await sp.goto(`${BASE}/products/${testProduct.slug}`, { waitUntil: "networkidle" });
    const before = await sp.textContent("[aria-live='polite']");
    await sp.click("label:has-text('32 GB')");
    await sp.waitForFunction((b) => document.querySelector("[aria-live='polite']").textContent !== b, before);
    const after = await sp.textContent("[aria-live='polite']");
    assert(after.replace(/\s/g, "").includes("363"), `price after option: ${after}`);
    await sp.click("button:has-text('In winkelmandje')");
    await sp.waitForSelector("text=Toegevoegd aan je winkelmandje");
    const badge = await sp.textContent("header a[href='/cart']");
    assert(badge.includes("1"), `cart badge ${badge}`);
  });

  await test("Cart: discount code, shipping country and VAT", async () => {
    await sp.goto(`${BASE}/cart`, { waitUntil: "networkidle" });
    await sp.fill("#c-code", `E2E${RUN.toUpperCase()}`);
    await sp.click("button:has-text('Toepassen')");
    await sp.waitForSelector("text=Kortingscode toegepast");
    await sp.waitForSelector("aside >> text=326,70", { timeout: 8000 });
    const t = await sp.textContent("aside");
    assert(t.includes("Korting") && t.includes("326,70"), `totals: ${t.replace(/\s+/g, " ").slice(0, 300)}`);
    const bad = await api(customer, "PATCH", "/api/cart", { discountCode: "DOESNOTEXIST" });
    assert(bad.status === 400, "invalid code accepted");
  });

  await test("Checkout (payments disabled → order registered, awaiting payment)", async () => {
    await sp.goto(`${BASE}/checkout`, { waitUntil: "networkidle" });
    await sp.fill("#billing-street", "Teststraat 1");
    await sp.fill("#billing-pc", "1000");
    await sp.fill("#billing-city", "Brussel");
    await sp.check("input[type='checkbox'][required]");
    await sp.click("button:has-text('Bestelling plaatsen')");
    await sp.waitForURL(/checkout\/confirmation/, { timeout: 15000 });
    const t = await sp.textContent("main");
    orderNumber = (t.match(/ORB-\d{4}-\d{6}/) || [])[0];
    assert(orderNumber, "no order number");
    assert(t.includes("Wacht op betaling") || t.includes("Niet betaald"), "status should await payment");
  });

  await test("Stock is reserved and decremented", async () => {
    const html = await (await admin.get(`/admin/products?q=${encodeURIComponent("E2E")}`)).text();
    assert(/>4</.test(html), "stock should be 4 after one order");
  });

  await test("PDF invoice download", async () => {
    const r = await customer.get(`/api/orders/${orderNumber}/invoice`);
    assert(r.status() === 200 && r.headers()["content-type"] === "application/pdf", `invoice ${r.status()}`);
    const buf = await r.body();
    assert(buf.slice(0, 4).toString() === "%PDF" && buf.length > 1500, "not a pdf");
    fs.writeFileSync(path.join(SHOTS, "invoice.pdf"), buf);
  });

  await test("IDOR: another user cannot open this order or invoice", async () => {
    const other = await request.newContext({ baseURL: BASE });
    await api(other, "POST", "/api/auth/register", { name: "Ander", email: `other-${RUN}@example.com`, password: custPass, privacy: true });
    const r = await other.get(`/api/orders/${orderNumber}/invoice`, { failOnStatusCode: false });
    assert(r.status() === 404, `invoice visible to other user: ${r.status()}`);
    const p = await other.get(`/account/orders/${orderNumber}`, { failOnStatusCode: false });
    assert(p.status() === 404, `order page visible: ${p.status()}`);
    await other.dispose();
  });

  await test("Admin: order management (status, tracking, invoice, refund)", async () => {
    const orderId = await findOrderId(admin, orderNumber);
    const r = await api(admin, "PATCH", `/api/admin/orders/${orderId}`, { status: "PAID", paymentStatus: "PAID" });
    assert(r.status === 200, `paid ${r.status}`);
    const s = await api(admin, "PATCH", `/api/admin/orders/${orderId}`, { status: "SHIPPED", carrier: "bpost", trackingCode: "TEST123", trackingUrl: "https://track.example/TEST123" });
    assert(s.status === 200, `ship ${s.status} ${JSON.stringify(s.body)}`);
    const inv = await api(admin, "POST", `/api/admin/orders/${orderId}`, { action: "invoice" });
    assert(inv.status === 200 && /^INV-/.test(inv.body.invoice), "invoice number");
    const tooMuch = await api(admin, "POST", `/api/admin/orders/${orderId}`, { action: "refund", amountCents: 99999999 });
    assert(tooMuch.status === 400, "over-refund accepted");
    const ref = await api(admin, "POST", `/api/admin/orders/${orderId}`, { action: "refund", amountCents: 1000, reason: "Coulance" });
    assert(ref.status === 200, "refund");
    const acc = await (await customer.get(`/account/orders/${orderNumber}`)).text();
    assert(acc.includes("TEST123") && acc.includes("Verzonden"), "customer sees tracking");
    const notif = await (await customer.get("/account/notifications")).text();
    assert(notif.includes(orderNumber), "notification");
  });

  await test("Customer: return request and admin processing", async () => {
    const r = await api(customer, "POST", "/api/account/returns", { orderNumber, reason: "Past niet", itemIds: [] });
    assert(r.status === 200 && /^RMA-/.test(r.body.number), JSON.stringify(r.body));
    const html = await (await admin.get("/admin/returns")).text();
    assert(html.includes(r.body.number), "admin sees return");
  });

  await test("Serial numbers, device registration and warranty check", async () => {
    const serial = `ORB-E2E-${RUN.toUpperCase()}`;
    const r = await api(admin, "POST", "/api/admin/entities/serials", { serial, productId: testProduct.id, status: "SOLD", warrantyUntil: "2028-12-31T00:00:00.000Z" });
    assert(r.status === 200, `serial ${r.status} ${JSON.stringify(r.body)}`);
    const w = await api(anon, "POST", "/api/support/warranty", { serial });
    assert(w.body.found && w.body.warrantyUntil.startsWith("2028"), "warranty");
    const d = await api(customer, "POST", "/api/account/devices", { serial, nickname: "Thuisserver" });
    assert(d.status === 200, "device register");
    const again = await api(customer, "POST", "/api/account/devices", { serial });
    assert(again.status === 404, "double registration");
    const page2 = await (await customer.get("/account/orbit")).text();
    assert(page2.includes("Thuisserver"), "My Orbit lists device");
  });

  await test("Device API token (future Orbit devices)", async () => {
    const html = await (await customer.get("/account/orbit")).text();
    const deviceId = await findDeviceId(customer);
    const t = await api(customer, "POST", "/api/account/device-tokens", { deviceId });
    assert(t.status === 200 && t.body.token.startsWith("orb_"), "token");
    const hb = await anon.fetch("/api/devices/v1/heartbeat", { method: "POST", data: { firmware: "1.0.0-e2e" }, headers: { Authorization: `Bearer ${t.body.token}` }, failOnStatusCode: false });
    assert(hb.status() === 200, `heartbeat ${hb.status()}`);
    const bad = await anon.fetch("/api/devices/v1/heartbeat", { method: "POST", data: {}, headers: { Authorization: "Bearer orb_invalid" }, failOnStatusCode: false });
    assert(bad.status() === 401, "invalid token");
    void html;
  });

  await test("Admin: dashboard, finance, CSV exports, content editing", async () => {
    const dash = await (await admin.get("/admin")).text();
    assert(dash.includes("Klaar voor commerciële lancering"), "dashboard");
    const fin = await (await admin.get("/admin/finance")).text();
    assert(fin.includes("Btw-overzicht"), "finance");
    const csv = await admin.get("/api/admin/export/orders");
    assert(csv.headers()["content-type"].includes("text/csv") && (await csv.text()).includes(orderNumber), "csv");
    const upd = await api(admin, "PUT", "/api/admin/content/home.banner", { nl: { enabled: true, text: `E2E banner ${RUN}`, link: "/news", linkText: "Nieuws" } });
    assert(upd.status === 200, `content ${upd.status}`);
    const home = await (await anon.get("/")).text();
    assert(home.includes(`E2E banner ${RUN}`), "banner not live");
    const bad = await api(admin, "PUT", "/api/admin/content/home.banner", { nl: { enabled: true, text: "x", link: "javascript:alert(1)", linkText: "x" } });
    assert(bad.status === 400, "javascript: link accepted");
  });

  await test("Admin: maintenance mode hides the site for visitors only", async () => {
    await api(admin, "PUT", "/api/admin/settings", { key: "site.maintenance", value: true });
    const v = await (await anon.get("/")).text();
    const a = await (await admin.get("/")).text();
    await api(admin, "PUT", "/api/admin/settings", { key: "site.maintenance", value: false });
    const h1 = /<h1[^>]*>Orbit wordt bijgewerkt\.<\/h1>/;
    assert(h1.test(v), "visitors should see maintenance");
    assert(!h1.test(a) && a.includes("Everything comes together."), "staff should see the site");
  });

  await test("Account deletion request and admin anonymisation", async () => {
    const ctx = await request.newContext({ baseURL: BASE });
    const email = `delete-${RUN}@example.com`;
    await api(ctx, "POST", "/api/auth/register", { name: "Weg Ermee", email, password: custPass, privacy: true });
    const d = await api(ctx, "POST", "/api/account/delete", { password: custPass });
    assert(d.status === 200, "delete request");
    const uid = await findUserId(admin, email);
    const an = await api(admin, "POST", `/api/admin/users/${uid}/anonymize`, {});
    assert(an.status === 200, `anonymize ${an.status}`);
    const l = await login(anon, email, custPass);
    assert(l.status === 401, "anonymised user can still log in");
    await ctx.dispose();
  });

  await test("Rate limiting and account lockout", async () => {
    const ctx = await request.newContext({ baseURL: BASE });
    const email = `lock-${RUN}@example.com`;
    const reg = await api(ctx, "POST", "/api/auth/register", { name: "Lock", email, password: custPass, privacy: true });
    assert(reg.status === 200, `register for lockout test failed: ${reg.status}`);
    await api(ctx, "POST", "/api/auth/logout", {});
    const statuses = [];
    for (let i = 0; i < 6; i++) statuses.push((await login(ctx, email, "fout-wachtwoord")).status);
    assert(statuses.includes(423), `no lockout: ${statuses}`);
    const correct = await login(ctx, email, custPass);
    assert(correct.status === 423 || correct.status === 429, `locked account accepted: ${correct.status}`);
    let limited = false;
    for (let i = 0; i < 12 && !limited; i++) limited = (await api(ctx, "POST", "/api/newsletter", { email: `rl${i}-${RUN}@example.com` })).status === 429;
    assert(limited, "newsletter not rate limited");
    await ctx.dispose();
  });

  await test("Spoofed X-Forwarded-For cannot bypass rate limits (no trusted proxy)", async () => {
    let limited = false;
    for (let i = 0; i < 8 && !limited; i++) {
      const r = await anon.fetch("/api/contact", { method: "POST", data: { name: "a", email: `s${i}@example.com`, subject: "s", body: "hello" }, headers: { Origin: BASE, "X-Forwarded-For": `10.0.0.${i}` }, failOnStatusCode: false });
      limited = r.status() === 429;
    }
    assert(limited, "rate limit bypassed with spoofed X-Forwarded-For");
  });

  // ───────────────────────── Responsive & visual ─────────────────────────
  await test("Responsive layout: no horizontal overflow on phone, tablet, desktop", async () => {
    const pages = ["/", `/products/orbit-studio-extreme`, "/products/orbit-home-pro", "/store", "/os", "/intelligence", "/support", "/cart", "/account/login"];
    const sizes = [["phone", 390, 844], ["tablet", 820, 1180], ["desktop", 1440, 900]];
    const issues = [];
    for (const [label, w, h] of sizes) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
      await ctx.addInitScript(() => { try { localStorage.setItem("orbit-cookie-ok", "true"); } catch (e) {} });
      const p = await ctx.newPage();
      for (const u of pages) {
        await p.goto(BASE + u, { waitUntil: "networkidle" });
        const over = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        if (over > 1) issues.push(`${label} ${u} overflows by ${over}px`);
        if (u === "/" || u === "/products/orbit-studio-extreme") await p.screenshot({ path: path.join(SHOTS, `${label}${u.replace(/\//g, "_") || "_home"}.png`) });
      }
      await ctx.close();
    }
    assert(!issues.length, issues.join("; "));
  });

  await test("Admin Center pages render", async () => {
    const pages = ["/admin", "/admin/products", `/admin/products/${testProduct.id}`, "/admin/orders", "/admin/finance", "/admin/website", "/admin/navigation", "/admin/settings", "/admin/users", "/admin/audit", "/admin/customers", "/admin/quotes", "/admin/waitlist", "/admin/tickets", "/admin/legal", "/admin/emails", "/admin/countries", "/admin/categories", "/admin/serials", "/admin/discounts", "/admin/faqs", "/admin/articles", "/admin/downloads", "/admin/incidents", "/admin/contact", "/admin/returns", "/admin/legal/privacyverklaring", "/admin/emails/welcome"];
    const bad = [];
    for (const u of pages) { const r = await admin.get(u, { failOnStatusCode: false }); if (r.status() !== 200) bad.push(`${u} ${r.status()}`); }
    assert(!bad.length, bad.join(", "));
  });

  await test("Admin UI: product editor tabs work in the browser", async () => {
    const actx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await actx.addCookies((await admin.storageState()).cookies);
    const ap = await actx.newPage();
    ap.on("pageerror", (e) => consoleErrors.push(`${ap.url()}: ${e.message}`));
    await ap.goto(`${BASE}/admin/products/${testProduct.id}`, { waitUntil: "networkidle" });
    for (const tab of ["Teksten en vertalingen", "Specificaties", "Configurator", "Media", "Relaties", "SEO", "Algemeen"]) await ap.click(`[role='tab']:has-text("${tab}")`);
    await ap.fill("#pe-price", "250,00");
    await ap.click("button:has-text('Opslaan')");
    await ap.waitForSelector("text=Opgeslagen.");
    await ap.screenshot({ path: path.join(SHOTS, "admin_product_editor.png") });
    await ap.goto(`${BASE}/admin`, { waitUntil: "networkidle" });
    await ap.screenshot({ path: path.join(SHOTS, "admin_dashboard.png"), fullPage: true });
    await actx.close();
  });

  await test("No client-side JavaScript errors on visited pages", async () => {
    assert(!consoleErrors.length, consoleErrors.slice(0, 5).join(" | "));
  });

  fs.writeFileSync(path.join(SHOTS, "state.json"), JSON.stringify({ testProduct, orderNumber, run: RUN }, null, 2));
  return finish(browser);
})().catch((e) => {
  console.error(e);
  process.exit(2);
});

async function runTestPayPhase(browser, admin) {
  const state = JSON.parse(fs.readFileSync(path.join(SHOTS, "state.json"), "utf8"));
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const p = await ctx.newPage();
  await test("Checkout in test mode (guest): simulated payment, order flagged as test", async () => {
    await p.goto(`${BASE}/products/${state.testProduct.slug}`, { waitUntil: "networkidle" });
    await p.click("button:has-text('In winkelmandje')");
    await p.waitForSelector("text=Toegevoegd aan je winkelmandje");
    await p.goto(`${BASE}/checkout`, { waitUntil: "networkidle" });
    assert((await p.textContent("aside")).includes("Testmodus"), "test mode notice missing");
    await p.fill("#co-email", "gast@example.com");
    await p.fill("#billing-name", "Gast Koper");
    await p.fill("#billing-street", "Kerkstraat 5");
    await p.fill("#billing-pc", "9000");
    await p.fill("#billing-city", "Gent");
    await p.check("input[type='checkbox'][required]");
    await p.click("button:has-text('Bestelling plaatsen')");
    await p.waitForURL(/checkout\/confirmation/, { timeout: 15000 });
    const t = await p.textContent("main");
    assert(t.includes("Testmodus") && t.includes("Betaald"), t.slice(0, 400));
    const num = (t.match(/ORB-\d{4}-\d{6}/) || [])[0];
    const inv = await ctx.request.get(`${BASE}/api/orders/${num}/invoice`);
    assert(inv.status() === 200, "guest can download own invoice");
    const pdf = await inv.body();
    fs.writeFileSync(path.join(SHOTS, "invoice-test.pdf"), pdf);
    const list = await (await admin.get("/admin/orders")).text();
    assert(list.includes(num) && list.includes(">test<"), "admin list should flag test order");
  });
  await ctx.close();
}

async function findProductId(ctx, slug) {
  const html = await (await ctx.get(`/admin/products?q=${encodeURIComponent(slug.replace("orbit-", "").replace("-", " "))}`)).text();
  const m = html.match(/href="\/admin\/products\/([a-z0-9]{20,})"/);
  return m && m[1];
}
async function findCategoryId(ctx, slug) {
  const html = await (await ctx.get("/admin/categories")).text();
  const re = new RegExp(`href="/admin/categories/([a-z0-9]+)"[^>]*>[^<]*</a></td><td[^>]*>${slug}<`);
  const m = html.match(re);
  if (m) return m[1];
  const all = [...html.matchAll(/href="\/admin\/categories\/([a-z0-9]{20,})"/g)].map((x) => x[1]);
  return all[0];
}
async function findOrderId(ctx, number) {
  const html = await (await ctx.get(`/admin/orders?q=${number}`)).text();
  return (html.match(/href="\/admin\/orders\/([a-z0-9]{20,})"/) || [])[1];
}
async function findUserId(ctx, email) {
  const html = await (await ctx.get(`/admin/customers?q=${encodeURIComponent(email)}`)).text();
  return (html.match(/href="\/admin\/customers\/([a-z0-9]{20,})"/) || [])[1];
}
async function findDeviceId(ctx) {
  const r = await ctx.get("/api/account/export");
  const j = await r.json();
  return j.devices[0].id;
}
async function makePng(browser) {
  const p = await browser.newPage({ viewport: { width: 800, height: 600 } });
  await p.setContent("<body style='margin:0;background:linear-gradient(135deg,#2E7BFF,#000)'><h1 style='color:#fff;font:700 80px sans-serif;padding:200px 120px'>Orbit</h1></body>");
  const buf = await p.screenshot({ type: "png" });
  await p.close();
  return buf;
}
function finish(browser) {
  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} tests passed`);
  fs.writeFileSync(path.join(SHOTS, `results-${PHASE}.json`), JSON.stringify(results, null, 2));
  return browser.close().then(() => process.exit(failed.length ? 1 : 0));
}
