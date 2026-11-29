"use client";
import { useState } from "react";
import { useI18n, fmt } from "@/components/i18n-provider";
import { api } from "@/lib/client";

export function WarrantyCheck() {
  const { t, locale } = useI18n();
  const [serial, setSerial] = useState("");
  const [res, setRes] = useState<{ found: boolean; product?: string; warrantyUntil?: string | null } | null>(null);
  return (
    <div>
      <form className="flex flex-wrap gap-3" onSubmit={async (e) => { e.preventDefault(); const r = await api<{ found: boolean; product?: string; warrantyUntil?: string | null }>("/api/support/warranty", { serial }); setRes(r.ok ? r.data : { found: false }); }}>
        <label htmlFor="w-serial" className="sr-only">{t.account.serial}</label>
        <input id="w-serial" required value={serial} onChange={(e) => setSerial(e.target.value)} placeholder={t.account.serial} className="field min-w-0 flex-1 basis-56 !rounded-full uppercase" maxLength={60} />
        <button className="btn-primary">{t.support.check}</button>
      </form>
      {res && (
        <p className={`mt-4 text-sm ${res.found ? "text-emerald-600 dark:text-emerald-400" : "text-muted"}`} role="status">
          {res.found ? `${fmt(t.support.serialValid, { product: res.product ?? "" })} ${res.warrantyUntil ? fmt(t.account.warrantyUntil, { date: new Date(res.warrantyUntil).toLocaleDateString(locale === "en" ? "en-GB" : `${locale}-BE`) }) : t.account.warrantyUnknown}` : t.support.serialInvalid}
        </p>
      )}
    </div>
  );
}

export function ContactForm() {
  const { t } = useI18n();
  const [v, setV] = useState({ name: "", email: "", subject: "", body: "" });
  const [state, setState] = useState<"idle" | "busy" | "done" | "error" | "rate">("idle");
  if (state === "done") return <p className="rounded-2xl border border-emerald-500/40 p-4" role="status">{t.support.contactThanks}</p>;
  return (
    <form className="grid max-w-2xl gap-4 sm:grid-cols-2" onSubmit={async (e) => { e.preventDefault(); setState("busy"); const r = await api("/api/contact", v); setState(r.ok ? "done" : r.status === 429 ? "rate" : "error"); }}>
      <div><label className="label" htmlFor="c-name">{t.common.name}</label><input id="c-name" required className="field" value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} autoComplete="name" /></div>
      <div><label className="label" htmlFor="c-email">{t.common.email}</label><input id="c-email" type="email" required className="field" value={v.email} onChange={(e) => setV({ ...v, email: e.target.value })} autoComplete="email" /></div>
      <div className="sm:col-span-2"><label className="label" htmlFor="c-subject">{t.account.subject}</label><input id="c-subject" required className="field" value={v.subject} onChange={(e) => setV({ ...v, subject: e.target.value })} maxLength={200} /></div>
      <div className="sm:col-span-2"><label className="label" htmlFor="c-body">{t.common.message}</label><textarea id="c-body" required rows={6} className="field" value={v.body} onChange={(e) => setV({ ...v, body: e.target.value })} maxLength={5000} /></div>
      {/* Honeypot: bots fill every field; humans never see this one. */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden onChange={(e) => setV({ ...v, website: e.target.value } as typeof v)} />
      <div className="flex items-center gap-4 sm:col-span-2"><button className="btn-primary" disabled={state === "busy"}>{t.common.send}</button>
        {state === "error" && <p className="text-sm text-red-500" role="alert">{t.common.errorGeneric}</p>}
        {state === "rate" && <p className="text-sm text-red-500" role="alert">{t.common.tooManyRequests}</p>}
      </div>
    </form>
  );
}
