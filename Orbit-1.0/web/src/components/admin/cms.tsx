"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/client";

type Loc = "nl" | "en" | "fr" | "de";
const LOCS: Loc[] = ["nl", "en", "fr", "de"];

function Msg({ m }: { m: { ok: boolean; text: string } | null }) {
  return m ? <p className={`text-sm ${m.ok ? "text-emerald-500" : "text-red-500"}`} role={m.ok ? "status" : "alert"}>{m.text}</p> : null;
}

/** Edits a localized content block: { nl: {...}, en: {...}, fr: {...}, de: {...} }. */
export function ContentEditor({ blockKey, fields, value }: { blockKey: string; fields: { name: string; label: string; long?: boolean; bool?: boolean }[]; value: Record<string, Record<string, unknown>> | null }) {
  const router = useRouter();
  const [loc, setLoc] = useState<Loc>("nl");
  const [v, setV] = useState<Record<string, Record<string, unknown>>>(() => Object.fromEntries(LOCS.map((l) => [l, { ...(value?.[l] ?? {}) }])));
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  return (
    <form className="space-y-4" onSubmit={async (e) => {
      e.preventDefault();
      const clean = Object.fromEntries(LOCS.map((l) => [l, Object.fromEntries(Object.entries(v[l]).filter(([, x]) => x !== "" && x !== undefined))]));
      const r = await api(`/api/admin/content/${blockKey}`, clean, "PUT");
      setMsg(r.ok ? { ok: true, text: "Opgeslagen en live." } : { ok: false, text: r.fields?.map((f) => `${f.path}: ${f.message}`).join(" · ") || r.error });
      if (r.ok) router.refresh();
    }}>
      <div className="flex gap-1">{LOCS.map((l) => <button key={l} type="button" onClick={() => setLoc(l)} className={`rounded-full px-3 py-1 text-xs uppercase ${loc === l ? "bg-electric-600 text-white" : "bg-raised"}`}>{l}</button>)}</div>
      {fields.map((f) => (
        <div key={f.name}>
          {f.bool ? (
            <label className="flex items-center gap-3 text-sm"><input type="checkbox" className="h-4 w-4 accent-electric" checked={!!v[loc][f.name]} onChange={(e) => setV({ ...v, [loc]: { ...v[loc], [f.name]: e.target.checked } })} />{f.label}</label>
          ) : (
            <>
              <label className="label" htmlFor={`${blockKey}-${loc}-${f.name}`}>{f.label} ({loc.toUpperCase()})</label>
              {f.long ? (
                <textarea id={`${blockKey}-${loc}-${f.name}`} rows={3} className="field" value={String(v[loc][f.name] ?? "")} onChange={(e) => setV({ ...v, [loc]: { ...v[loc], [f.name]: e.target.value } })} placeholder={loc !== "nl" ? String(v.nl[f.name] ?? "") : undefined} />
              ) : (
                <input id={`${blockKey}-${loc}-${f.name}`} className="field" value={String(v[loc][f.name] ?? "")} onChange={(e) => setV({ ...v, [loc]: { ...v[loc], [f.name]: e.target.value } })} placeholder={loc !== "nl" ? String(v.nl[f.name] ?? "") : undefined} />
              )}
            </>
          )}
        </div>
      ))}
      <p className="text-xs text-muted">Leeg in een vertaling = Nederlandse tekst (of de standaardtekst) wordt gebruikt.</p>
      <div className="flex items-center gap-3"><button className="btn-primary">Opslaan</button><Msg m={msg} /></div>
    </form>
  );
}

type NavItem = { key: string; href: string; category?: string; visible: boolean; label?: string };
export function NavEditor({ items: initial }: { items: NavItem[] }) {
  const router = useRouter();
  const [items, setItems] = useState<NavItem[]>(initial);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const upd = (i: number, p: Partial<NavItem>) => setItems(items.map((x, j) => (j === i ? { ...x, ...p } : x)));
  return (
    <div className="space-y-4">
      <ul className="space-y-2">
        {items.map((it, i) => (
          <li key={i} className="grid items-center gap-2 rounded-2xl border border-line p-3 md:grid-cols-[auto_1fr_1fr_1fr_auto]">
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4 accent-electric" checked={it.visible} onChange={(e) => upd(i, { visible: e.target.checked })} />Zichtbaar</label>
            <input aria-label="Label" className="field !py-1.5" value={it.label ?? ""} placeholder={`Standaardlabel (${it.key})`} onChange={(e) => upd(i, { label: e.target.value || undefined })} />
            <input aria-label="Link" className="field !py-1.5" value={it.href} onChange={(e) => upd(i, { href: e.target.value })} />
            <input aria-label="Categorie voor dropdown" className="field !py-1.5" value={it.category ?? ""} placeholder="Categorie-slug (dropdown)" onChange={(e) => upd(i, { category: e.target.value || undefined })} />
            <span className="flex gap-1 text-sm">
              <button type="button" aria-label="Omhoog" className="px-2" onClick={() => i > 0 && setItems(items.map((x, j) => (j === i - 1 ? items[i] : j === i ? items[i - 1] : x)))}>↑</button>
              <button type="button" aria-label="Omlaag" className="px-2" onClick={() => i < items.length - 1 && setItems(items.map((x, j) => (j === i + 1 ? items[i] : j === i ? items[i + 1] : x)))}>↓</button>
              <button type="button" className="px-2 text-red-500" onClick={() => setItems(items.filter((_, j) => j !== i))}>×</button>
            </span>
          </li>
        ))}
      </ul>
      <button type="button" className="btn-secondary btn-sm" onClick={() => setItems([...items, { key: `custom${items.length}`, href: "/", visible: true, label: "Nieuw" }])}>Item toevoegen</button>
      <div className="flex items-center gap-3"><button type="button" className="btn-primary" onClick={async () => { const r = await api("/api/admin/content/nav.items", { items }, "PUT"); setMsg(r.ok ? { ok: true, text: "Navigatie opgeslagen." } : { ok: false, text: r.fields?.map((f) => `${f.path}: ${f.message}`).join(" · ") || r.error }); if (r.ok) router.refresh(); }}>Opslaan</button><Msg m={msg} /></div>
    </div>
  );
}

export function SettingForm({ settingKey, fields, value, submitLabel = "Opslaan" }: { settingKey: string; fields: { name: string; label: string; type?: "text" | "number" | "checkbox" | "textarea"; help?: string }[]; value: unknown; submitLabel?: string }) {
  const router = useRouter();
  const single = fields.length === 1 && fields[0].name === "__value";
  const [v, setV] = useState<Record<string, unknown>>(() => (single ? { __value: value } : { ...(value as object) }));
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  return (
    <form className="grid gap-4 md:grid-cols-2" onSubmit={async (e) => {
      e.preventDefault();
      const out = single ? v.__value : v;
      const r = await api("/api/admin/settings", { key: settingKey, value: out }, "PUT");
      setMsg(r.ok ? { ok: true, text: "Opgeslagen." } : { ok: false, text: r.fields?.map((f) => `${f.path}: ${f.message}`).join(" · ") || r.error });
      if (r.ok) router.refresh();
    }}>
      {fields.map((f) => (
        <div key={f.name} className={f.type === "textarea" ? "md:col-span-2" : ""}>
          {f.type === "checkbox" ? (
            <label className="flex items-center gap-3 text-sm"><input type="checkbox" className="h-4 w-4 accent-electric" checked={!!v[f.name]} onChange={(e) => setV({ ...v, [f.name]: e.target.checked })} />{f.label}</label>
          ) : (
            <>
              <label className="label" htmlFor={`s-${settingKey}-${f.name}`}>{f.label}</label>
              {f.type === "textarea" ? (
                <textarea id={`s-${settingKey}-${f.name}`} rows={3} className="field" value={String(v[f.name] ?? "")} onChange={(e) => setV({ ...v, [f.name]: e.target.value })} />
              ) : (
                <input id={`s-${settingKey}-${f.name}`} type={f.type === "number" ? "number" : "text"} step="any" className="field" value={String(v[f.name] ?? "")} onChange={(e) => setV({ ...v, [f.name]: f.type === "number" ? Number(e.target.value) : e.target.value })} />
              )}
            </>
          )}
          {f.help && <p className="mt-1 text-xs text-muted">{f.help}</p>}
        </div>
      ))}
      <div className="flex items-center gap-3 md:col-span-2"><button className="btn-primary">{submitLabel}</button><Msg m={msg} /></div>
    </form>
  );
}

export function UserActions({ id, role, locked, totp, isSelf, canManageRoles, canAnonymize }: { id: string; role: string; locked: boolean; totp: boolean; isSelf: boolean; canManageRoles: boolean; canAnonymize: boolean }) {
  const router = useRouter();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const run = async (url: string, body: unknown, ok: string) => {
    const r = await api(url, body, url.endsWith("anonymize") ? "POST" : "PATCH");
    const errs: Record<string, string> = { LAST_ADMIN: "Er moet minstens één beheerder overblijven.", CANNOT_CHANGE_OWN_ROLE: "Je kan je eigen rol niet wijzigen.", DEMOTE_STAFF_FIRST: "Zet de rol eerst op Klant.", CANNOT_LOCK_SELF: "Je kan jezelf niet blokkeren." };
    setMsg(r.ok ? { ok: true, text: ok } : { ok: false, text: errs[r.error] ?? r.error });
    if (r.ok) router.refresh();
  };
  return (
    <div className="space-y-4">
      {canManageRoles && (
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor={`role-${id}`} className="text-sm">Rol</label>
          <select id={`role-${id}`} disabled={isSelf} defaultValue={role} className="field !w-auto !py-1.5" onChange={(e) => run(`/api/admin/users/${id}`, { role: e.target.value }, "Rol gewijzigd. De gebruiker moet opnieuw inloggen.")}>
            {[["CUSTOMER", "Klant"], ["SUPPORT", "Support"], ["EDITOR", "Redacteur"], ["MANAGER", "Manager"], ["ADMIN", "Beheerder"]].map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
          {!isSelf && <button type="button" className="btn-secondary btn-sm" onClick={() => run(`/api/admin/users/${id}`, { locked: !locked }, locked ? "Account gedeblokkeerd." : "Account geblokkeerd.")}>{locked ? "Deblokkeren" : "Blokkeren"}</button>}
          {totp && <button type="button" className="btn-secondary btn-sm" onClick={() => confirm("Tweestapsverificatie resetten?") && run(`/api/admin/users/${id}`, { reset2fa: true }, "2FA gereset.")}>2FA resetten</button>}
        </div>
      )}
      {canAnonymize && !isSelf && role === "CUSTOMER" && (
        <button type="button" className="btn border border-red-500/40 text-red-500 btn-sm hover:bg-red-500/10" onClick={() => confirm("Persoonsgegevens definitief verwijderen/anonimiseren? Bestellingen en facturen blijven bewaard (wettelijke bewaarplicht) maar worden losgekoppeld. Dit kan niet ongedaan gemaakt worden.") && run(`/api/admin/users/${id}/anonymize`, {}, "Gebruiker geanonimiseerd.")}>Anonimiseren (verwijderen)</button>
      )}
      <Msg m={msg} />
    </div>
  );
}
