"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useI18n } from "@/components/i18n-provider";
import { api } from "@/lib/client";
import { Summary } from "./cart-client";
import type { CartView } from "@/lib/cart";

type Addr = { name: string; company: string; street: string; postalCode: string; city: string; country: string; phone: string; vatNumber: string };

export function CheckoutForm({ cart, countries, prefill, mode, signedIn }: {
  cart: CartView; countries: { code: string; name: string }[]; prefill: { email: string; address: Addr }; mode: "disabled" | "test" | "stripe" | "mollie"; signedIn: boolean;
}) {
  const { t } = useI18n();
  const router = useRouter();
  const [email, setEmail] = useState(prefill.email);
  const [billing, setBilling] = useState<Addr>({ ...prefill.address, country: cart.country.code });
  const [same, setSame] = useState(true);
  const [shipping, setShipping] = useState<Addr>({ ...prefill.address, country: cart.country.code });
  const [note, setNote] = useState("");
  const [terms, setTerms] = useState(false);
  const [state, setState] = useState<"idle" | "busy" | "error">("idle");
  const [err, setErr] = useState("");

  const shipCountry = same ? billing.country : shipping.country;
  const changeCountry = async (code: string, which: "billing" | "shipping") => {
    if (which === "billing") setBilling((b) => ({ ...b, country: code }));
    else setShipping((s) => ({ ...s, country: code }));
    if (which === "shipping" || same) {
      await api("/api/preferences", { country: code });
      router.refresh();
    }
  };

  const fields = (a: Addr, set: (a: Addr) => void, which: "billing" | "shipping") => (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2"><label className="label" htmlFor={`${which}-name`}>{t.common.name}</label><input id={`${which}-name`} required className="field" autoComplete={`${which} name`} value={a.name} onChange={(e) => set({ ...a, name: e.target.value })} /></div>
      <div><label className="label" htmlFor={`${which}-company`}>{t.common.company} <span className="text-muted">({t.common.optional})</span></label><input id={`${which}-company`} className="field" autoComplete={`${which} organization`} value={a.company} onChange={(e) => set({ ...a, company: e.target.value })} /></div>
      {which === "billing" ? (
        <div><label className="label" htmlFor="billing-vat">{t.checkout.vatNumber} <span className="text-muted">({t.common.optional})</span></label><input id="billing-vat" className="field" value={a.vatNumber} onChange={(e) => set({ ...a, vatNumber: e.target.value })} /></div>
      ) : (
        <div><label className="label" htmlFor="shipping-phone">{t.common.phone} <span className="text-muted">({t.common.optional})</span></label><input id="shipping-phone" className="field" autoComplete="shipping tel" value={a.phone} onChange={(e) => set({ ...a, phone: e.target.value })} /></div>
      )}
      <div className="sm:col-span-2"><label className="label" htmlFor={`${which}-street`}>{t.checkout.street}</label><input id={`${which}-street`} required className="field" autoComplete={`${which} street-address`} value={a.street} onChange={(e) => set({ ...a, street: e.target.value })} /></div>
      <div><label className="label" htmlFor={`${which}-pc`}>{t.checkout.postalCode}</label><input id={`${which}-pc`} required className="field" autoComplete={`${which} postal-code`} value={a.postalCode} onChange={(e) => set({ ...a, postalCode: e.target.value })} /></div>
      <div><label className="label" htmlFor={`${which}-city`}>{t.checkout.city}</label><input id={`${which}-city`} required className="field" autoComplete={`${which} address-level2`} value={a.city} onChange={(e) => set({ ...a, city: e.target.value })} /></div>
      <div className="sm:col-span-2"><label className="label" htmlFor={`${which}-country`}>{t.common.country}</label>
        <select id={`${which}-country`} className="field" value={a.country} onChange={(e) => changeCountry(e.target.value, which)}>
          {countries.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
        </select>
      </div>
    </div>
  );

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setState("busy");
    const r = await api<{ number: string; redirectUrl?: string }>("/api/checkout", { email, billing, shipping: same ? billing : shipping, note, terms });
    if (r.ok) {
      window.dispatchEvent(new CustomEvent("orbit-cart", { detail: 0 }));
      if (r.data.redirectUrl) window.location.href = r.data.redirectUrl;
      else router.push(`/checkout/confirmation?order=${encodeURIComponent(r.data.number)}`);
      return;
    }
    setState("error");
    setErr(r.status === 429 ? t.common.tooManyRequests : r.error === "VALIDATION" ? t.common.errorGeneric : r.error === "EMPTY_CART" ? t.cart.empty : r.error === "OUT_OF_STOCK" || r.error === "NOT_ORDERABLE" ? t.cart.unavailableItems : t.common.errorGeneric);
  };

  return (
    <form onSubmit={submit} className="grid gap-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,4fr)]">
      <div className="space-y-10">
        {!signedIn && <p className="rounded-2xl border border-line p-4 text-sm text-muted">{t.checkout.guestNotice} <Link href="/account/login?next=/checkout" className="link">{t.nav.signIn}</Link></p>}
        <fieldset>
          <legend className="type-wide mb-4 text-xl">{t.checkout.contact}</legend>
          <label className="label" htmlFor="co-email">{t.common.email}</label>
          <input id="co-email" type="email" required className="field" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </fieldset>
        <fieldset>
          <legend className="type-wide mb-4 text-xl">{t.checkout.billing}</legend>
          {fields(billing, setBilling, "billing")}
        </fieldset>
        <fieldset>
          <legend className="type-wide mb-4 text-xl">{t.checkout.shipping}</legend>
          <label className="mb-4 flex items-center gap-3 text-sm"><input type="checkbox" checked={same} onChange={(e) => { setSame(e.target.checked); if (e.target.checked) changeCountry(billing.country, "billing"); }} className="h-4 w-4 accent-electric" />{t.checkout.sameAsBilling}</label>
          {!same && fields(shipping, setShipping, "shipping")}
        </fieldset>
        <div>
          <label className="label" htmlFor="co-note">{t.checkout.note} <span className="text-muted">({t.common.optional})</span></label>
          <textarea id="co-note" rows={3} className="field" maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} />
        </div>
      </div>
      <aside className="panel h-fit space-y-6 p-6 lg:sticky lg:top-24">
        <ul className="space-y-2 text-sm">{cart.lines.map((l) => <li key={l.id} className="flex justify-between gap-3"><span>{l.quantity} × {l.name}</span></li>)}</ul>
        <Summary cart={cart} />
        <div>
          <h2 className="mb-2 font-semibold">{t.checkout.payment}</h2>
          <p className="text-sm text-muted">{mode === "disabled" ? t.checkout.paymentsDisabled : mode === "test" ? t.checkout.paymentsTest : t.checkout.paymentsOnline}</p>
        </div>
        <label className="flex items-start gap-3 text-sm">
          <input type="checkbox" required checked={terms} onChange={(e) => setTerms(e.target.checked)} className="mt-0.5 h-4 w-4 accent-electric" />
          <span>{t.checkout.terms} <Link href="/legal/algemene-voorwaarden" className="link" target="_blank">{t.legal.terms}</Link> · <Link href="/legal/herroepingsrecht" className="link" target="_blank">{t.legal.withdrawal}</Link></span>
        </label>
        <button className="btn-primary w-full" disabled={state === "busy" || !cart.lines.length || shipCountry !== cart.country.code}>{mode === "stripe" || mode === "mollie" ? t.checkout.placeOrderPay : t.checkout.placeOrder}</button>
        {state === "error" && <p className="text-sm text-red-500" role="alert">{err}</p>}
      </aside>
    </form>
  );
}
