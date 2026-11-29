"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/client";

export type FieldDef = {
  name: string;
  label: string;
  type: "text" | "textarea" | "number" | "money" | "select" | "checkbox" | "date" | "translations" | "markdown";
  options?: { value: string; label: string }[];
  help?: string;
  required?: boolean;
  rows?: number;
  transFields?: { name: string; label: string; long?: boolean }[];
  colSpan?: 1 | 2;
};

type Values = Record<string, unknown>;

function toInput(f: FieldDef, v: unknown) {
  if (f.type === "money") return v == null || v === "" ? "" : (Number(v) / 100).toFixed(2);
  if (f.type === "date") return v ? String(v).slice(0, 10) : "";
  return v ?? (f.type === "checkbox" ? false : "");
}

export function EntityForm({ entity, id, fields, initial = {}, redirectTo, deletable = false, submitLabel = "Opslaan" }: {
  entity: string; id?: string; fields: FieldDef[]; initial?: Values; redirectTo?: string; deletable?: boolean; submitLabel?: string;
}) {
  const router = useRouter();
  const [v, setV] = useState<Values>(() => Object.fromEntries(fields.map((f) => [f.name, f.type === "translations" ? (initial[f.name] ?? {}) : toInput(f, initial[f.name])])));
  const [tab, setTab] = useState<"en" | "fr" | "de">("en");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const payload = () => {
    const out: Values = {};
    for (const f of fields) {
      const val = v[f.name];
      if (f.type === "money") out[f.name] = val === "" ? null : Math.round(parseFloat(String(val).replace(",", ".")) * 100);
      else if (f.type === "number") out[f.name] = val === "" ? null : Number(val);
      else if (f.type === "date") out[f.name] = val ? new Date(String(val)).toISOString() : null;
      else out[f.name] = val;
    }
    return out;
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const r = await api<{ id?: string }>(id ? `/api/admin/entities/${entity}/${encodeURIComponent(id)}` : `/api/admin/entities/${entity}`, payload(), id ? "PATCH" : "POST");
    setBusy(false);
    if (r.ok) {
      setMsg({ ok: true, text: "Opgeslagen." });
      if (redirectTo) router.push(redirectTo);
      router.refresh();
    } else {
      setMsg({ ok: false, text: r.fields?.length ? r.fields.map((x) => `${x.path}: ${x.message}`).join(" · ") : r.error === "DUPLICATE" ? "Deze waarde bestaat al." : `Fout: ${r.error}` });
    }
  };

  const del = async () => {
    if (!id || !confirm("Definitief verwijderen?")) return;
    const r = await api(`/api/admin/entities/${entity}/${encodeURIComponent(id)}`, undefined, "DELETE");
    if (r.ok) {
      router.push(redirectTo ?? ".");
      router.refresh();
    } else setMsg({ ok: false, text: r.error === "IN_USE" ? "Kan niet verwijderd worden: nog in gebruik." : `Fout: ${r.error}` });
  };

  return (
    <form onSubmit={save} className="grid gap-5 md:grid-cols-2">
      {fields.map((f) => {
        const idAttr = `f-${entity}-${f.name}`;
        const span = f.colSpan === 2 || ["textarea", "markdown", "translations"].includes(f.type) ? "md:col-span-2" : "";
        if (f.type === "checkbox")
          return (
            <label key={f.name} className={`flex items-center gap-3 text-sm ${span}`}>
              <input type="checkbox" checked={!!v[f.name]} onChange={(e) => setV({ ...v, [f.name]: e.target.checked })} className="h-4 w-4 accent-electric" />
              {f.label}
            </label>
          );
        if (f.type === "translations") {
          const tv = (v[f.name] ?? {}) as Record<string, Record<string, string>>;
          return (
            <fieldset key={f.name} className={`rounded-2xl border border-line p-4 ${span}`}>
              <legend className="px-1 text-sm font-medium">{f.label}</legend>
              <div className="mb-3 flex gap-1" role="tablist">
                {(["en", "fr", "de"] as const).map((l) => (
                  <button key={l} type="button" role="tab" aria-selected={tab === l} onClick={() => setTab(l)} className={`rounded-full px-3 py-1 text-xs uppercase ${tab === l ? "bg-electric-600 text-white" : "bg-raised"}`}>{l}</button>
                ))}
              </div>
              <div className="grid gap-3">
                {f.transFields!.map((tf) => (
                  <div key={tf.name}>
                    <label className="label" htmlFor={`${idAttr}-${tab}-${tf.name}`}>{tf.label} ({tab.toUpperCase()})</label>
                    {tf.long ? (
                      <textarea id={`${idAttr}-${tab}-${tf.name}`} rows={tf.name === "body" ? 10 : 3} className="field font-mono text-sm" value={tv[tab]?.[tf.name] ?? ""} onChange={(e) => setV({ ...v, [f.name]: { ...tv, [tab]: { ...(tv[tab] ?? {}), [tf.name]: e.target.value } } })} />
                    ) : (
                      <input id={`${idAttr}-${tab}-${tf.name}`} className="field" value={tv[tab]?.[tf.name] ?? ""} onChange={(e) => setV({ ...v, [f.name]: { ...tv, [tab]: { ...(tv[tab] ?? {}), [tf.name]: e.target.value } } })} />
                    )}
                  </div>
                ))}
              </div>
              <p className="mt-2 text-xs text-muted">Leeg laten = Nederlandse tekst wordt getoond.</p>
            </fieldset>
          );
        }
        return (
          <div key={f.name} className={span}>
            <label className="label" htmlFor={idAttr}>{f.label}{f.required ? " *" : ""}</label>
            {f.type === "textarea" || f.type === "markdown" ? (
              <textarea id={idAttr} rows={f.rows ?? (f.type === "markdown" ? 14 : 4)} className={`field ${f.type === "markdown" ? "font-mono text-sm" : ""}`} value={String(v[f.name] ?? "")} onChange={(e) => setV({ ...v, [f.name]: e.target.value })} required={f.required} />
            ) : f.type === "select" ? (
              <select id={idAttr} className="field" value={String(v[f.name] ?? "")} onChange={(e) => setV({ ...v, [f.name]: e.target.value })} required={f.required}>
                {!f.required && <option value="">—</option>}
                {f.options!.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            ) : (
              <input id={idAttr} type={f.type === "number" ? "number" : f.type === "date" ? "date" : "text"} inputMode={f.type === "money" ? "decimal" : undefined} step={f.type === "number" ? "any" : undefined} className="field" value={String(v[f.name] ?? "")} onChange={(e) => setV({ ...v, [f.name]: e.target.value })} required={f.required} />
            )}
            {f.help && <p className="mt-1 text-xs text-muted">{f.help}</p>}
          </div>
        );
      })}
      <div className="flex flex-wrap items-center gap-3 md:col-span-2">
        <button className="btn-primary" disabled={busy}>{submitLabel}</button>
        {deletable && id && <button type="button" onClick={del} className="btn border border-red-500/40 text-red-500 hover:bg-red-500/10">Verwijderen</button>}
        {msg && <p className={`text-sm ${msg.ok ? "text-emerald-500" : "text-red-500"}`} role={msg.ok ? "status" : "alert"}>{msg.text}</p>}
      </div>
    </form>
  );
}
