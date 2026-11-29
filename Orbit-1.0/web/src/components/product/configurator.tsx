"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { useI18n } from "@/components/i18n-provider";
import { api, money, regross } from "@/lib/client";
import { IconCheck, IconMinus, IconPlus } from "@/components/ui/icons";

export type Option = { id: string; group: string; name: string; description: string | null; priceDelta: number; isDefault: boolean; swatch: string | null };

const ORDER = ["PROCESSOR", "MEMORY", "STORAGE", "GRAPHICS", "NETWORK", "COLOR", "ACCESSORY", "WARRANTY"];

/** Premium configurator: one choice per group (accessories are multi-select); price updates live. */
export function Configurator({
  productId, options, basePrice, baseVat, purchasable, priceFrom, concept = true, dark = false, maxQty = 10,
}: { productId: string; options: Option[]; basePrice: number; baseVat: number; purchasable: boolean; priceFrom: boolean; concept?: boolean; dark?: boolean; maxQty?: number }) {
  const { t, locale, vatRate } = useI18n();
  const router = useRouter();
  const groups = ORDER.filter((g) => options.some((o) => o.group === g));
  const initial = useMemo(() => {
    const m: Record<string, string[]> = {};
    for (const g of groups) {
      if (g === "ACCESSORY") m[g] = [];
      else {
        const d = options.find((o) => o.group === g && o.isDefault) ?? options.find((o) => o.group === g);
        m[g] = d ? [d.id] : [];
      }
    }
    return m;
  }, [groups, options]);
  const [sel, setSel] = useState<Record<string, string[]>>(initial);
  const [qty, setQty] = useState(1);
  const [state, setState] = useState<"idle" | "busy" | "added" | "error">("idle");

  const chosen = Object.values(sel).flat().map((id) => options.find((o) => o.id === id)!).filter(Boolean);
  const unit = regross(basePrice + chosen.reduce((s, o) => s + o.priceDelta, 0), baseVat, vatRate);
  const delta = (o: Option) => regross(o.priceDelta, baseVat, vatRate);

  const pick = (g: string, id: string) =>
    setSel((s) => (g === "ACCESSORY" ? { ...s, [g]: s[g].includes(id) ? s[g].filter((x) => x !== id) : [...s[g], id] } : { ...s, [g]: [id] }));

  const add = async () => {
    setState("busy");
    const r = await api<{ count: number }>("/api/cart", { productId, optionIds: chosen.map((o) => o.id), quantity: qty });
    if (r.ok) {
      window.dispatchEvent(new CustomEvent("orbit-cart", { detail: r.data.count }));
      setState("added");
      router.refresh();
    } else setState("error");
  };

  const card = dark ? "border-white/15 hover:border-white/40" : "border-line hover:border-fg/30";
  const active = "border-electric ring-1 ring-electric";

  return (
    <div>
      {groups.map((g) => {
        const list = options.filter((o) => o.group === g);
        return (
          <fieldset key={g} className="mt-8 first:mt-0">
            <legend className="type-wide text-lg">{t.product.groups[g as keyof typeof t.product.groups] ?? g}</legend>
            <div className={`mt-3 grid gap-2 ${g === "COLOR" ? "grid-cols-2 sm:grid-cols-3" : ""}`}>
              {list.map((o) => {
                const on = sel[g]?.includes(o.id);
                return (
                  <label key={o.id} className={`flex cursor-pointer items-center gap-3 rounded-2xl border px-4 py-3.5 transition-colors ${on ? active : card}`}>
                    <input type={g === "ACCESSORY" ? "checkbox" : "radio"} name={`opt-${g}`} checked={!!on} onChange={() => pick(g, o.id)} className="sr-only" />
                    {o.swatch ? (
                      <span className="h-6 w-6 shrink-0 rounded-full border border-black/10 shadow-inner" style={{ background: o.swatch }} aria-hidden />
                    ) : (
                      <span className={`grid h-5 w-5 shrink-0 place-items-center rounded-full border ${on ? "border-electric bg-electric-600 text-white" : dark ? "border-white/30" : "border-line"}`} aria-hidden>
                        {on && <IconCheck className="h-3.5 w-3.5" />}
                      </span>
                    )}
                    <span className="flex-1 text-[15px]">{o.name}</span>
                    <span className={`text-sm ${dark ? "text-silver-400" : "text-muted"}`}>{o.priceDelta === 0 ? (g === "ACCESSORY" ? "" : t.product.included) : `+ ${money(delta(o), locale)}`}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        );
      })}

      <div className={`sticky bottom-0 mt-10 border-t pt-6 ${dark ? "border-white/15 bg-void/90" : "border-line bg-bg/90"} backdrop-blur`}>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className={`text-sm ${dark ? "text-silver-400" : "text-muted"}`}>{t.product.total}</p>
            <motion.p key={unit * qty} initial={{ opacity: 0.4, y: 4 }} animate={{ opacity: 1, y: 0 }} className="type-wide text-3xl" aria-live="polite">
              {priceFrom ? `${t.common.from} ` : ""}{money(unit * qty, locale)}
            </motion.p>
            <p className={`text-xs ${dark ? "text-silver-400" : "text-muted"}`}>{t.common.inclVat} ({vatRate}%)</p>
            {concept && <p className={`text-xs ${dark ? "text-silver-400" : "text-muted"}`}>{t.common.indicativePrice}</p>}
          </div>
          {purchasable && (
            <div className="flex items-center gap-3">
              <div className={`flex items-center rounded-full border ${dark ? "border-white/20" : "border-line"}`}>
                <button type="button" className="grid h-11 w-11 place-items-center" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="−"><IconMinus className="h-4 w-4" /></button>
                <span className="w-8 text-center tabular-nums" aria-label={t.common.quantity}>{qty}</span>
                <button type="button" className="grid h-11 w-11 place-items-center" onClick={() => setQty((q) => Math.min(maxQty, q + 1))} aria-label="+"><IconPlus className="h-4 w-4" /></button>
              </div>
              <button type="button" className="btn-primary" onClick={add} disabled={state === "busy"}>{t.product.addToCart}</button>
            </div>
          )}
        </div>
        <AnimatePresence>
          {state === "added" && (
            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="mt-3 text-sm text-emerald-500" role="status">
              {t.product.added}. <a href="/cart" className="link">{t.cart.title}</a>
            </motion.p>
          )}
          {state === "error" && <p className="mt-3 text-sm text-red-500" role="alert">{t.product.notOrderable}</p>}
        </AnimatePresence>
      </div>
    </div>
  );
}
