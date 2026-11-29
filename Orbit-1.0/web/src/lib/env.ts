// Central runtime configuration. Secrets come exclusively from environment variables.
export const env = {
  siteUrl: (process.env.ORBIT_SITE_URL || "http://localhost:8095").replace(/\/$/, ""),
  sessionSecret: process.env.ORBIT_SESSION_SECRET || "",
  uploadDir: process.env.ORBIT_UPLOAD_DIR || "/app/uploads",
  trustProxy: process.env.ORBIT_TRUST_PROXY === "true",
  secureCookies: process.env.ORBIT_SECURE_COOKIES
    ? process.env.ORBIT_SECURE_COOKIES === "true"
    : (process.env.ORBIT_SITE_URL || "").startsWith("https://"),
  paymentsProvider: (process.env.ORBIT_PAYMENTS_PROVIDER || "disabled") as "disabled" | "test" | "stripe" | "mollie",
  stripeSecretKey: process.env.STRIPE_SECRET_KEY || "",
  stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET || "",
  mollieApiKey: process.env.MOLLIE_API_KEY || "",
  aiProvider: (process.env.ORBIT_AI_PROVIDER || "demo") as "demo" | "ollama",
  ollamaUrl: (process.env.OLLAMA_URL || "http://host.docker.internal:11434").replace(/\/$/, ""),
  ollamaModel: process.env.OLLAMA_MODEL || "llama3.1:8b",
  smtpHost: process.env.SMTP_HOST || "",
};

export function requireSecret(): string {
  if (!env.sessionSecret || env.sessionSecret.length < 32) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("ORBIT_SESSION_SECRET is missing or too short (min. 32 characters).");
    }
    return "dev-only-insecure-secret-change-me-0123456789";
  }
  return env.sessionSecret;
}
