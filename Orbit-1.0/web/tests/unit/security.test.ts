import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword, passwordPolicy } from "@/lib/auth/password";
import { base32Decode, base32Encode, generateSecret, hotp, totp, verifyTotp, generateRecoveryCodes } from "@/lib/auth/totp";
import { renderMarkdown, fillPlaceholders, escapeHtml } from "@/lib/markdown";
import { csv } from "@/lib/admin/finance";

describe("password hashing", () => {
  it("hashes with scrypt and verifies", async () => {
    const h = await hashPassword("correct horse battery");
    expect(h.startsWith("scrypt$")).toBe(true);
    expect(await verifyPassword("correct horse battery", h)).toBe(true);
    expect(await verifyPassword("wrong", h)).toBe(false);
    expect(await hashPassword("x".repeat(12))).not.toBe(await hashPassword("x".repeat(12)));
  });
  it("rejects malformed hashes and enforces policy", async () => {
    expect(await verifyPassword("a", "plain")).toBe(false);
    expect(passwordPolicy("short")).toBe("TOO_SHORT");
    expect(passwordPolicy("long-enough-pw")).toBeNull();
  });
});

describe("TOTP (RFC 6238)", () => {
  it("matches the RFC 4226 HOTP test vectors", () => {
    const secret = base32Encode(Buffer.from("12345678901234567890"));
    expect([0, 1, 2, 9].map((c) => hotp(secret, c))).toEqual(["755224", "287082", "359152", "520489"]);
  });
  it("round-trips base32 and verifies with ±1 step drift", () => {
    const s = generateSecret();
    expect(base32Encode(base32Decode(s))).toBe(s);
    const now = Date.now();
    expect(verifyTotp(s, totp(s, now - 30_000), now)).toBe(true);
    expect(verifyTotp(s, totp(s, now - 120_000), now)).toBe(false);
    expect(verifyTotp(s, "abc", now)).toBe(false);
  });
  it("generates unique recovery codes", () => {
    const c = generateRecoveryCodes(8);
    expect(new Set(c).size).toBe(8);
  });
});

describe("markdown rendering is XSS-safe", () => {
  it("escapes HTML and script injection", () => {
    const out = renderMarkdown('<script>alert(1)</script>\n\n<img src=x onerror=alert(1)>');
    expect(out).not.toContain("<script>");
    expect(out).not.toContain("<img");
    expect(out).toContain("&lt;script&gt;");
  });
  it("blocks javascript: links but allows https and relative", () => {
    expect(renderMarkdown("[x](javascript:alert(1))")).not.toContain("href");
    expect(renderMarkdown("[x](https://example.com)")).toContain('href="https://example.com"');
    expect(renderMarkdown("[x](/support)")).toContain('href="/support"');
  });
  it("renders headings, lists and missing-data markers", () => {
    const out = renderMarkdown("## Titel\n\n- a\n- b\n\n[[IN TE VULLEN: adres]]");
    expect(out).toContain("<h3>Titel</h3>");
    expect(out).toContain("<li>a</li>");
    expect(out).toContain('<mark class="legal-missing">');
  });
  it("fills business placeholders and marks missing ones", () => {
    const out = fillPlaceholders("{{business.name}} {{business.vatNumber}}", { name: "Orbit BV", vatNumber: "" }, "Nog in te vullen");
    expect(out).toBe("Orbit BV [[Nog in te vullen: vatNumber]]");
    expect(escapeHtml(`"'<>&`)).toBe("&quot;&#39;&lt;&gt;&amp;");
  });
});

describe("CSV export", () => {
  it("neutralises spreadsheet formula injection and quotes separators", () => {
    const out = csv([["=HYPERLINK(1)", "a;b", "+1", "ok"]]);
    expect(out).toContain("'=HYPERLINK(1)");
    expect(out).toContain('"a;b"');
    expect(out).toContain("'+1");
  });
});
