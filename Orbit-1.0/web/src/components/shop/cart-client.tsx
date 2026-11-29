"use client";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useI18n, fmt } from "@/components/i18n-provider";
import { api, money } from "@/lib/client";
import { IconMinus, IconPlus, IconTrash } from "@/components/ui/icons";
import type { CartView } from "@/lib/cart";

export function Summary({ cart }: { cart: CartView }) {
  const { t, locale } = useI18n();
  const tt = cart.totals;
  return (
    <dl className="space-y-2 text-[15px]">
      <div className="flex justify-between"><dt className="text-muted">{t.cart.subtotal}</dt><dd>{money(tt.subtotalGross, locale)}</dd></div>
      {tt.discountGross > 0 && <div className="flex justify-between text-emerald-600 dark:text-emerald-400"><dt>{t.cart.discount} ({cart.discountCode})</dt><dd>− {money(tt.discountGross, locale)}</dd></div>}
      <div className="flex justify-between"><dt className="text-muted">{t.cart.shipping} ({cart.country.name})</dt><dd>{tt.shippingGross === 0 ? t.cart.free : money(tt.shippingGross, locale)}</dd></div>
      <div className="flex justify-between border-t border-line pt-3 text-lg font-semibold"><dt>{t.cart.totalIncl}</dt><dd>{money(tt.total, locale)}</dd></div>
      <div className="flex justify-between text-sm text-muted"><dt>{fmt(t.cart.vat, { rate: tt.vatRate })}</dt><dd>{money(tt.vat, locale)}</dd></div>
    </dl>
  );
}

export function CartClient({ cart, countries }: { cart: CartView; countries: { code: string; name: string }[] }) {
  const { t, locale } = useI18n();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [code, setCode] = useState(cart.discountCode ?? "");
  const [codeMsg, setCodeMsg] = useState<string | null>(null);
  const patch = async (body: unknown) => {
    setBusy(true);
    const r = await api<{ count: number }>("/api/cart", body, "PATCH");
    setBusy(false);
    if (r.ok) window.dispatchEvent(new CustomEvent("orbit-cart", { detail: r.data.count }));
    router.refresh();
    return r;
  };

  if (!cart.lines.length)
    return (
      <div className="rounded-xl3 border border-dashed border-line p-12 text-center">
        <p className="text-lg">{t.cart.empty}</p>
        <Link href="/store" className="btn-primary mt-6">{t.cart.emptyCta}</Link>
      </div>
    );

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,4fr)]" aria-busy={busy}>
      <div>
        {cart.removedUnavailable && <p className="mb-4 rounded-2xl border border-amber-500/40 p-4 text-sm" role="status">{t.cart.unavailableItems}</p>}
        <ul className="divide-y divide-line border-y border-line">
          {cart.lines.map((l) => (
            <li key={l.id} className="flex gap-4 py-6">
              <Link href={`/products/${l.slug}`} className="relative h-24 w-28 shrink-0 rounded-2xl bg-surface"><Image src={l.image} alt="" fill sizes="112px" className="object-contain p-2" /></Link>
              <div className="flex-1">
                <div className="flex flex-wrap justify-between gap-2">
                  <Link href={`/products/${l.slug}`} className="type-wide text-lg hover:text-accent">{l.name}</Link>
                  <p className="font-semibold">{money(l.lineGross, locale)}</p>
                </div>
                <ul className="mt-1 text-sm text-muted">{l.options.map((o) => <li key={o.id}>{o.name}</li>)}</ul>
                <div className="mt-3 flex items-center gap-4">
                  <div className="flex items-center rounded-full border border-line">
                    <button type="button" className="grid h-9 w-9 place-items-center" onClick={() => patch({ itemId: l.id, quantity: l.quantity - 1 })} aria-label="−" disabled={busy}><IconMinus className="h-4 w-4" /></button>
                    <span className="w-7 text-center tabular-nums" aria-label={t.common.quantity}>{l.quantity}</span>
                    <button type="button" className="grid h-9 w-9 place-items-center" onClick={() => patch({ itemId: l.id, quantity: l.quantity + 1 })} aria-label="+" disabled={busy}><IconPlus className="h-4 w-4" /></button>
                  </div>
                  <button type="button" className="inline-flex items-center gap-1 text-sm text-muted hover:text-red-500" onClick={() => patch({ itemId: l.id, quantity: 0 })} disabled={busy}><IconTrash className="h-4 w-4" />{t.cart.remove}</button>
                  <span className="text-sm text-muted">{money(l.unitGross, locale)} {t.product.perUnit}</span>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>
      <aside className="panel h-fit space-y-6 p-6 lg:sticky lg:top-24">
        <div>
          <label htmlFor="c-country" className="label">{t.cart.shipTo}</label>
          <select id="c-country" className="field" value={cart.country.code} onChange={async (e) => { await api("/api/preferences", { country: e.target.value }); router.refresh(); }}>
            {countries.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
          </select>
        </div>
        <form onSubmit={async (e) => { e.preventDefault(); const r = await patch({ discountCode: code || null }); setCodeMsg(r.ok ? (code ? t.cart.discountApplied : null) : t.cart.discountInvalid); }}>
          <label htmlFor="c-code" className="label">{t.cart.discountCode}</label>
          <div className="flex gap-2">
            <input id="c-code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} className="field !py-2.5" maxLength={40} autoComplete="off" />
            <button className="btn-secondary btn-sm shrink-0" disabled={busy}>{t.cart.apply}</button>
          </div>
          {codeMsg && <p className="mt-2 text-sm text-muted" role="status">{codeMsg}</p>}
          {cart.discountCode && !cart.discountValid && <p className="mt-2 text-sm text-amber-600" role="status">{cart.totals.discountRejected === "MIN_ORDER" ? t.cart.discountMinOrder : t.cart.discountInvalid}</p>}
        </form>
        <Summary cart={cart} />
        <Link href="/checkout" className="btn-primary w-full">{t.cart.checkout}</Link>
      </aside>
    </div>
  );
}
