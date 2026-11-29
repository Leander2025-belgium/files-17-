"use client";
import { useState } from "react";
import { useI18n, fmt } from "@/components/i18n-provider";
import { api } from "@/lib/client";

function useForm() {
  const [state, setState] = useState<"idle" | "busy" | "done" | "error" | "rate">("idle");
  const [msg, setMsg] = useState("");
  return { state, setState, msg, setMsg };
}

export function InterestForm({ productId, dark = false }: { productId: string; dark?: boolean }) {
  const { t, locale, country } = useI18n();
  const f = useForm();
  const [email, setEmail] = useState("");
  if (f.state === "done") return <p className="rounded-2xl border border-emerald-500/40 p-4 text-emerald-600 dark:text-emerald-400" role="status">{t.product.interestThanks}</p>;
  return (
    <form
      className="flex flex-wrap gap-3"
      onSubmit={async (e) => {
        e.preventDefault();
        f.setState("busy");
        const r = await api("/api/waitlist", { productId, email, locale, country });
        f.setState(r.ok ? "done" : r.status === 429 ? "rate" : "error");
      }}
    >
      <label htmlFor={`wl-${productId}`} className="sr-only">{t.common.email}</label>
      <input id={`wl-${productId}`} type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t.common.email} className={`field min-w-0 flex-1 basis-56 !rounded-full ${dark ? "!border-white/20 !bg-white/5 !text-white" : ""}`} />
      <button className="btn-primary" disabled={f.state === "busy"}>{t.product.interest}</button>
      {f.state === "error" && <p className="w-full text-sm text-red-500" role="alert">{t.common.errorGeneric}</p>}
      {f.state === "rate" && <p className="w-full text-sm text-red-500" role="alert">{t.common.tooManyRequests}</p>}
    </form>
  );
}

export function QuoteForm({ productId, configuration, dark = false, submitLabel }: { productId?: string; configuration?: Record<string, unknown>; dark?: boolean; submitLabel?: string }) {
  const { t, country } = useI18n();
  const f = useForm();
  const [v, setV] = useState({ name: "", email: "", company: "", phone: "", quantity: 1, message: "" });
  const field = `field ${dark ? "!border-white/20 !bg-white/5 !text-white" : ""}`;
  if (f.state === "done") return <p className="rounded-2xl border border-emerald-500/40 p-4 text-emerald-600 dark:text-emerald-400" role="status">{f.msg}</p>;
  return (
    <form
      className="grid gap-4 sm:grid-cols-2"
      onSubmit={async (e) => {
        e.preventDefault();
        f.setState("busy");
        const r = await api<{ number: string }>("/api/quotes", { ...v, productId, country, configuration: configuration ?? {} });
        if (r.ok) {
          f.setMsg(fmt(t.product.quoteThanks, { number: r.data.number }));
          f.setState("done");
        } else f.setState(r.status === 429 ? "rate" : "error");
      }}
    >
      <div><label className="label" htmlFor="q-name">{t.common.name}</label><input id="q-name" required className={field} value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} autoComplete="name" /></div>
      <div><label className="label" htmlFor="q-email">{t.common.email}</label><input id="q-email" type="email" required className={field} value={v.email} onChange={(e) => setV({ ...v, email: e.target.value })} autoComplete="email" /></div>
      <div><label className="label" htmlFor="q-company">{t.common.company} <span className="text-muted">({t.common.optional})</span></label><input id="q-company" className={field} value={v.company} onChange={(e) => setV({ ...v, company: e.target.value })} autoComplete="organization" /></div>
      <div><label className="label" htmlFor="q-phone">{t.common.phone} <span className="text-muted">({t.common.optional})</span></label><input id="q-phone" className={field} value={v.phone} onChange={(e) => setV({ ...v, phone: e.target.value })} autoComplete="tel" /></div>
      <div><label className="label" htmlFor="q-qty">{t.common.quantity}</label><input id="q-qty" type="number" min={1} max={1000} className={field} value={v.quantity} onChange={(e) => setV({ ...v, quantity: Number(e.target.value) || 1 })} /></div>
      <div className="sm:col-span-2"><label className="label" htmlFor="q-msg">{t.common.message}</label><textarea id="q-msg" rows={4} className={field} value={v.message} onChange={(e) => setV({ ...v, message: e.target.value })} /></div>
      <div className="sm:col-span-2">
        <button className="btn-primary" disabled={f.state === "busy"}>{submitLabel ?? t.product.quote}</button>
        {f.state === "error" && <p className="mt-2 text-sm text-red-500" role="alert">{t.common.errorGeneric}</p>}
        {f.state === "rate" && <p className="mt-2 text-sm text-red-500" role="alert">{t.common.tooManyRequests}</p>}
      </div>
    </form>
  );
}
