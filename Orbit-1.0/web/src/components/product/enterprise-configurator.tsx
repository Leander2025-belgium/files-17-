"use client";
import { useState } from "react";
import { useI18n } from "@/components/i18n-provider";
import { money, regross } from "@/lib/client";
import { QuoteForm } from "./interest-forms";

type Choice = { id: string; label: string; delta: number };
const GROUPS: { key: string; label: (t: ReturnType<typeof useI18n>["t"]) => string; choices: Choice[] }[] = [
  { key: "gpu", label: (t) => t.product.groups.GRAPHICS, choices: [
    { id: "2x6000", label: "2 × NVIDIA RTX PRO 6000 Blackwell (192 GB)", delta: 0 },
    { id: "4x6000", label: "4 × NVIDIA RTX PRO 6000 Blackwell (384 GB)", delta: 2400000 },
  ] },
  { key: "memory", label: (t) => t.product.groups.MEMORY, choices: [
    { id: "512", label: "512 GB ECC", delta: 0 },
    { id: "1024", label: "1 TB ECC", delta: 450000 },
  ] },
  { key: "storage", label: (t) => t.product.groups.STORAGE, choices: [
    { id: "16", label: "16 TB NVMe SSD", delta: 0 },
    { id: "32", label: "32 TB NVMe SSD", delta: 260000 },
    { id: "64", label: "64 TB NVMe SSD", delta: 720000 },
  ] },
  { key: "network", label: (t) => t.product.groups.NETWORK, choices: [
    { id: "25", label: "25 Gbit Ethernet", delta: 0 },
    { id: "100", label: "100 Gbit Ethernet", delta: 180000 },
  ] },
];

/** Professional quote configurator for Orbit AI Enterprise. The estimate is indicative; the quote is binding. */
export function EnterpriseConfigurator({ productId, basePrice, baseVat }: { productId: string; basePrice: number; baseVat: number }) {
  const { t, locale, vatRate } = useI18n();
  const [sel, setSel] = useState<Record<string, string>>(Object.fromEntries(GROUPS.map((g) => [g.key, g.choices[0].id])));
  const [users, setUsers] = useState(25);
  const [units, setUnits] = useState(1);
  const [deployment, setDeployment] = useState("onPrem");
  const [support, setSupport] = useState("standard");
  const [useCase, setUseCase] = useState("");
  const delta = GROUPS.reduce((s, g) => s + (g.choices.find((c) => c.id === sel[g.key])?.delta ?? 0), 0);
  const estimate = regross((basePrice + delta) * units, baseVat, vatRate);
  const config = {
    ...Object.fromEntries(GROUPS.map((g) => [g.key, g.choices.find((c) => c.id === sel[g.key])?.label])),
    users, units, deployment, support, useCase, estimateCents: estimate,
  };
  const sel2 = "field !border-white/20 !bg-white/5 !text-white";
  return (
    <div className="grid gap-12 lg:grid-cols-2">
      <div className="space-y-8">
        {GROUPS.map((g) => (
          <fieldset key={g.key}>
            <legend className="type-wide text-lg">{g.label(t)}</legend>
            <div className="mt-3 grid gap-2">
              {g.choices.map((c) => (
                <label key={c.id} className={`flex cursor-pointer items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 ${sel[g.key] === c.id ? "border-electric ring-1 ring-electric" : "border-white/15 hover:border-white/40"}`}>
                  <input type="radio" className="sr-only" name={`ent-${g.key}`} checked={sel[g.key] === c.id} onChange={() => setSel({ ...sel, [g.key]: c.id })} />
                  <span>{c.label}</span>
                  <span className="text-sm text-silver-400">{c.delta ? `+ ${money(regross(c.delta, baseVat, vatRate), locale)}` : t.product.included}</span>
                </label>
              ))}
            </div>
          </fieldset>
        ))}
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="label !text-white" htmlFor="ent-users">{t.enterprise.users}</label><input id="ent-users" type="number" min={1} max={10000} value={users} onChange={(e) => setUsers(Math.max(1, Number(e.target.value) || 1))} className={sel2} /></div>
          <div><label className="label !text-white" htmlFor="ent-units">{t.enterprise.units}</label><input id="ent-units" type="number" min={1} max={100} value={units} onChange={(e) => setUnits(Math.min(100, Math.max(1, Number(e.target.value) || 1)))} className={sel2} /></div>
          <div><label className="label !text-white" htmlFor="ent-dep">{t.enterprise.deployment}</label>
            <select id="ent-dep" value={deployment} onChange={(e) => setDeployment(e.target.value)} className={sel2}><option value="onPrem">{t.enterprise.onPrem}</option><option value="rack">{t.enterprise.rack}</option></select></div>
          <div><label className="label !text-white" htmlFor="ent-sup">{t.enterprise.support}</label>
            <select id="ent-sup" value={support} onChange={(e) => setSupport(e.target.value)} className={sel2}><option value="standard">{t.enterprise.supportStandard}</option><option value="priority">{t.enterprise.supportPriority}</option></select></div>
          <div className="sm:col-span-2"><label className="label !text-white" htmlFor="ent-use">{t.enterprise.useCase}</label><input id="ent-use" value={useCase} onChange={(e) => setUseCase(e.target.value)} maxLength={300} className={sel2} /></div>
        </div>
      </div>
      <div className="lg:sticky lg:top-24 lg:self-start">
        <div className="rounded-xl3 border border-white/15 bg-white/[0.03] p-6">
          <p className="text-sm text-silver-400">{t.enterprise.estimate}</p>
          <p className="type-wide mt-1 text-4xl" aria-live="polite">{money(estimate, locale)}</p>
          <p className="mt-1 text-xs text-silver-400">{t.common.inclVat} ({vatRate}%). {t.enterprise.estimateNote}</p>
          <div className="mt-8">
            <QuoteForm productId={productId} configuration={config} dark submitLabel={t.enterprise.submit} />
          </div>
        </div>
      </div>
    </div>
  );
}
