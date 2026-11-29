"use client";
import { useState } from "react";
import { useI18n } from "@/components/i18n-provider";
import { api } from "@/lib/client";

export function Newsletter() {
  const { t, locale } = useI18n();
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "done" | "error">("idle");
  return (
    <form
      className="mt-8 flex max-w-lg flex-wrap gap-3"
      onSubmit={async (e) => {
        e.preventDefault();
        setState("busy");
        const r = await api("/api/newsletter", { email, locale });
        setState(r.ok ? "done" : "error");
      }}
    >
      <label htmlFor="nl-email" className="sr-only">{t.common.email}</label>
      <input id="nl-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t.common.email} className="field !rounded-full min-w-0 flex-1 basis-60" autoComplete="email" disabled={state === "done"} />
      <button className="btn-primary shrink-0" disabled={state === "busy" || state === "done"}>{t.home.newsletterCta}</button>
      <p className="sr-only" aria-live="polite">{state === "done" ? t.home.newsletterThanks : ""}</p>
      {state === "done" && <p className="text-sm text-accent">{t.home.newsletterThanks}</p>}
      {state === "error" && <p className="text-sm text-red-500">{t.common.errorGeneric}</p>}
    </form>
  );
}
