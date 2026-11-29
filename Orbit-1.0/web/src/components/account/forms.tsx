"use client";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useI18n, fmt } from "@/components/i18n-provider";
import { api } from "@/lib/client";

function useAction() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const run = async <T,>(url: string, body: unknown, method = "POST", okText?: string, errText?: (e: string, s: number) => string) => {
    setBusy(true);
    setMsg(null);
    const r = await api<T>(url, body, method);
    setBusy(false);
    if (r.ok) {
      if (okText) setMsg({ ok: true, text: okText });
      router.refresh();
    } else setMsg({ ok: false, text: errText ? errText(r.error, r.status) : r.error });
    return r;
  };
  const Msg = () => (msg ? <p className={`text-sm ${msg.ok ? "text-emerald-600 dark:text-emerald-400" : "text-red-500"}`} role={msg.ok ? "status" : "alert"}>{msg.text}</p> : null);
  return { busy, run, Msg, setMsg };
}

export function LogoutButton({ className = "btn-secondary btn-sm" }: { className?: string }) {
  const { t } = useI18n();
  const router = useRouter();
  return (
    <button type="button" className={className} onClick={async () => { await api("/api/auth/logout", {}); router.push("/"); router.refresh(); }}>
      {t.nav.signOut}
    </button>
  );
}

export function ProfileForm({ user }: { user: { name: string; phone: string | null; company: string | null; vatNumber: string | null; locale: string; marketingOptIn: boolean; email: string } }) {
  const { t } = useI18n();
  const a = useAction();
  const [v, setV] = useState({ name: user.name, phone: user.phone ?? "", company: user.company ?? "", vatNumber: user.vatNumber ?? "", locale: user.locale as "nl" | "en" | "fr" | "de", marketingOptIn: user.marketingOptIn });
  return (
    <form className="grid max-w-2xl gap-4 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); a.run("/api/account/profile", v, "PATCH", t.account.profileSaved, () => t.common.errorGeneric); }}>
      <div className="sm:col-span-2"><label className="label" htmlFor="p-email">{t.common.email}</label><input id="p-email" className="field opacity-70" value={user.email} disabled /></div>
      <div className="sm:col-span-2"><label className="label" htmlFor="p-name">{t.common.name}</label><input id="p-name" required className="field" value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} /></div>
      <div><label className="label" htmlFor="p-phone">{t.common.phone}</label><input id="p-phone" className="field" value={v.phone} onChange={(e) => setV({ ...v, phone: e.target.value })} /></div>
      <div><label className="label" htmlFor="p-company">{t.common.company}</label><input id="p-company" className="field" value={v.company} onChange={(e) => setV({ ...v, company: e.target.value })} /></div>
      <div><label className="label" htmlFor="p-vat">{t.checkout.vatNumber}</label><input id="p-vat" className="field" value={v.vatNumber} onChange={(e) => setV({ ...v, vatNumber: e.target.value })} /></div>
      <div><label className="label" htmlFor="p-locale">{t.common.language}</label><select id="p-locale" className="field" value={v.locale} onChange={(e) => setV({ ...v, locale: e.target.value as typeof v.locale })}><option value="nl">Nederlands</option><option value="en">English</option><option value="fr">Français</option><option value="de">Deutsch</option></select></div>
      <label className="flex items-center gap-3 text-sm sm:col-span-2"><input type="checkbox" checked={v.marketingOptIn} onChange={(e) => setV({ ...v, marketingOptIn: e.target.checked })} className="h-4 w-4 accent-electric" />{t.account.marketing}</label>
      <div className="flex items-center gap-4 sm:col-span-2"><button className="btn-primary" disabled={a.busy}>{t.common.save}</button><a.Msg /></div>
    </form>
  );
}

type AddressRow = { id: string; label: string | null; name: string; company: string | null; street: string; postalCode: string; city: string; country: string; phone: string | null; isDefault: boolean };

export function AddressManager({ addresses, countries }: { addresses: AddressRow[]; countries: { code: string; name: string }[] }) {
  const { t } = useI18n();
  const a = useAction();
  const [open, setOpen] = useState(addresses.length === 0);
  const [v, setV] = useState({ label: "", name: "", company: "", street: "", postalCode: "", city: "", country: countries[0]?.code ?? "BE", phone: "" });
  return (
    <div className="space-y-6">
      {addresses.length === 0 && <p className="text-muted">{t.account.addressesEmpty}</p>}
      <ul className="grid gap-4 sm:grid-cols-2">
        {addresses.map((ad) => (
          <li key={ad.id} className="panel p-5 text-sm">
            {ad.isDefault && <p className="mb-2 text-xs text-accent">{t.account.addressDefault}</p>}
            <p className="font-semibold">{ad.label || ad.name}</p>
            <p className="text-muted">{ad.name}{ad.company ? `, ${ad.company}` : ""}<br />{ad.street}<br />{ad.postalCode} {ad.city}, {ad.country}</p>
            <div className="mt-3 flex gap-3">
              {!ad.isDefault && <button type="button" className="link" onClick={() => a.run("/api/account/addresses", { id: ad.id }, "PATCH")}>{t.account.addressDefault}</button>}
              <button type="button" className="text-red-500 hover:underline" onClick={() => a.run("/api/account/addresses", { id: ad.id }, "DELETE")}>{t.common.delete}</button>
            </div>
          </li>
        ))}
      </ul>
      {!open ? (
        <button type="button" className="btn-secondary" onClick={() => setOpen(true)}>{t.account.addressNew}</button>
      ) : (
        <form className="panel grid gap-4 p-6 sm:grid-cols-2" onSubmit={async (e) => { e.preventDefault(); const r = await a.run("/api/account/addresses", v, "POST", undefined, () => t.common.errorGeneric); if (r.ok) { setOpen(false); setV({ ...v, label: "", street: "", postalCode: "", city: "" }); } }}>
          <div><label className="label" htmlFor="a-label">Label <span className="text-muted">({t.common.optional})</span></label><input id="a-label" className="field" value={v.label} onChange={(e) => setV({ ...v, label: e.target.value })} /></div>
          <div><label className="label" htmlFor="a-name">{t.common.name}</label><input id="a-name" required className="field" value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} /></div>
          <div className="sm:col-span-2"><label className="label" htmlFor="a-street">{t.checkout.street}</label><input id="a-street" required className="field" value={v.street} onChange={(e) => setV({ ...v, street: e.target.value })} /></div>
          <div><label className="label" htmlFor="a-pc">{t.checkout.postalCode}</label><input id="a-pc" required className="field" value={v.postalCode} onChange={(e) => setV({ ...v, postalCode: e.target.value })} /></div>
          <div><label className="label" htmlFor="a-city">{t.checkout.city}</label><input id="a-city" required className="field" value={v.city} onChange={(e) => setV({ ...v, city: e.target.value })} /></div>
          <div><label className="label" htmlFor="a-country">{t.common.country}</label><select id="a-country" className="field" value={v.country} onChange={(e) => setV({ ...v, country: e.target.value })}>{countries.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}</select></div>
          <div><label className="label" htmlFor="a-phone">{t.common.phone}</label><input id="a-phone" className="field" value={v.phone} onChange={(e) => setV({ ...v, phone: e.target.value })} /></div>
          <div className="flex items-center gap-3 sm:col-span-2"><button className="btn-primary" disabled={a.busy}>{t.common.save}</button><button type="button" className="btn-ghost" onClick={() => setOpen(false)}>{t.common.cancel}</button><a.Msg /></div>
        </form>
      )}
    </div>
  );
}

export function PasswordForm() {
  const { t } = useI18n();
  const a = useAction();
  const [v, setV] = useState({ current: "", next: "" });
  return (
    <form className="grid max-w-md gap-4" onSubmit={async (e) => { e.preventDefault(); const r = await a.run("/api/account/password", v, "POST", t.account.passwordChanged, (err) => (err === "WRONG_PASSWORD" ? t.account.invalidLogin : t.account.passwordHint)); if (r.ok) setV({ current: "", next: "" }); }}>
      <div><label className="label" htmlFor="pw-cur">{t.account.currentPassword}</label><input id="pw-cur" type="password" required autoComplete="current-password" className="field" value={v.current} onChange={(e) => setV({ ...v, current: e.target.value })} /></div>
      <div><label className="label" htmlFor="pw-new">{t.account.newPassword}</label><input id="pw-new" type="password" required minLength={10} autoComplete="new-password" className="field" value={v.next} onChange={(e) => setV({ ...v, next: e.target.value })} /><p className="mt-1 text-xs text-muted">{t.account.passwordHint}</p></div>
      <div className="flex items-center gap-4"><button className="btn-primary" disabled={a.busy}>{t.common.save}</button><a.Msg /></div>
    </form>
  );
}

export function TwoFactorPanel({ enabled }: { enabled: boolean }) {
  const { t } = useI18n();
  const a = useAction();
  const [setup, setSetup] = useState<{ secret: string; qr: string } | null>(null);
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [codes, setCodes] = useState<string[] | null>(null);
  if (codes)
    return (
      <div className="panel max-w-lg p-6">
        <h3 className="font-semibold">{t.account.recoveryCodes}</h3>
        <p className="mt-1 text-sm text-muted">{t.account.recoveryCodesBody}</p>
        <ul className="mt-4 grid grid-cols-2 gap-2 font-mono text-sm">{codes.map((c) => <li key={c} className="rounded-lg bg-raised px-3 py-1.5">{c}</li>)}</ul>
      </div>
    );
  if (enabled)
    return (
      <div className="max-w-md space-y-4">
        <p className="text-emerald-600 dark:text-emerald-400">{t.account.totpEnabled}</p>
        <form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); a.run("/api/account/2fa", { step: "disable", code, password }, "POST", t.common.saved, () => t.account.totpInvalid); }}>
          <input type="password" required placeholder={t.account.currentPassword} aria-label={t.account.currentPassword} className="field" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
          <input inputMode="numeric" required placeholder={t.account.totpCode} aria-label={t.account.totpCode} className="field" value={code} onChange={(e) => setCode(e.target.value)} maxLength={6} />
          <div className="flex items-center gap-4"><button className="btn-secondary" disabled={a.busy}>{t.account.totpDisable}</button><a.Msg /></div>
        </form>
      </div>
    );
  return (
    <div className="max-w-lg space-y-4">
      {!setup ? (
        <button type="button" className="btn-primary" disabled={a.busy} onClick={async () => { const r = await a.run<{ secret: string; qr: string }>("/api/account/2fa", { step: "setup" }); if (r.ok) setSetup(r.data); }}>{t.account.totpEnable}</button>
      ) : (
        <div className="panel p-6">
          <p className="text-sm">{t.account.totpScan}</p>
          <Image src={setup.qr} alt="QR" width={220} height={220} unoptimized className="mt-4 rounded-xl bg-white p-2" />
          <p className="mt-3 text-xs text-muted">{t.account.totpManual}</p>
          <code className="mt-1 block break-all rounded-lg bg-raised px-3 py-2 text-sm">{setup.secret}</code>
          <form className="mt-4 flex gap-3" onSubmit={async (e) => { e.preventDefault(); const r = await a.run<{ recoveryCodes: string[] }>("/api/account/2fa", { step: "enable", code }, "POST", undefined, () => t.account.totpInvalid); if (r.ok) setCodes(r.data.recoveryCodes); }}>
            <label htmlFor="tf-code" className="sr-only">{t.account.totpCode}</label>
            <input id="tf-code" inputMode="numeric" required className="field" placeholder="123456" value={code} onChange={(e) => setCode(e.target.value)} maxLength={6} />
            <button className="btn-primary" disabled={a.busy}>{t.common.save}</button>
          </form>
          <div className="mt-2"><a.Msg /></div>
        </div>
      )}
    </div>
  );
}

export function SignOutEverywhere() {
  const { t } = useI18n();
  const router = useRouter();
  return <button type="button" className="btn-secondary" onClick={async () => { await api("/api/account/sessions", undefined, "DELETE"); router.push("/account/login"); router.refresh(); }}>{t.account.sessions}</button>;
}

export function DeleteRequest() {
  const { t } = useI18n();
  const a = useAction();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const word = t.account.deleteConfirm.split(" ").find((w) => w === w.toUpperCase() && w.length > 3) ?? "VERWIJDER";
  return (
    <form className="grid max-w-md gap-3" onSubmit={(e) => { e.preventDefault(); a.run("/api/account/delete", { password }, "POST", t.account.deleteRequested, () => t.account.invalidLogin); }}>
      <input type="password" required placeholder={t.account.currentPassword} aria-label={t.account.currentPassword} className="field" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
      <label className="text-sm" htmlFor="del-confirm">{t.account.deleteConfirm}</label>
      <input id="del-confirm" required className="field" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
      <div className="flex items-center gap-4"><button className="btn border border-red-500/50 text-red-500 hover:bg-red-500/10" disabled={a.busy || confirm.trim() !== word}>{t.account.deleteAccount}</button><a.Msg /></div>
    </form>
  );
}

export function DeviceRegister() {
  const { t } = useI18n();
  const a = useAction();
  const [v, setV] = useState({ serial: "", nickname: "" });
  return (
    <form className="flex flex-wrap items-end gap-3" onSubmit={async (e) => { e.preventDefault(); const r = await a.run("/api/account/devices", v, "POST", t.common.saved, () => t.account.serialUnknown); if (r.ok) setV({ serial: "", nickname: "" }); }}>
      <div className="min-w-0 flex-1 basis-48"><label className="label" htmlFor="d-serial">{t.account.serial}</label><input id="d-serial" required className="field uppercase" value={v.serial} onChange={(e) => setV({ ...v, serial: e.target.value })} maxLength={60} /></div>
      <div className="min-w-0 flex-1 basis-48"><label className="label" htmlFor="d-nick">{t.account.nickname}</label><input id="d-nick" className="field" value={v.nickname} onChange={(e) => setV({ ...v, nickname: e.target.value })} maxLength={60} /></div>
      <button className="btn-primary" disabled={a.busy}>{t.account.registerDevice}</button>
      <div className="w-full"><a.Msg /></div>
    </form>
  );
}

export function DeviceTokenButton({ deviceId }: { deviceId: string }) {
  const { t } = useI18n();
  const [token, setToken] = useState<string | null>(null);
  return token ? (
    <div className="mt-3 rounded-xl border border-amber-500/40 p-3 text-xs"><p>{t.account.tokenCreated}</p><code className="mt-1 block break-all">{token}</code></div>
  ) : (
    <button type="button" className="link mt-3 text-sm" onClick={async () => { const r = await api<{ token: string }>("/api/account/device-tokens", { deviceId }); if (r.ok) setToken(r.data.token); }}>{t.account.createToken}</button>
  );
}

export function MarkRead({ id, all = false }: { id?: string; all?: boolean }) {
  const { t } = useI18n();
  const a = useAction();
  return <button type="button" className="link text-sm" disabled={a.busy} onClick={() => a.run("/api/account/notifications", all ? { all: true } : { id })}>{t.account.markRead}</button>;
}

export function TicketForm({ ticketId, signedIn = true, serialPrefill = "" }: { ticketId?: string; signedIn?: boolean; serialPrefill?: string }) {
  const { t } = useI18n();
  const a = useAction();
  const [v, setV] = useState({ name: "", email: "", subject: "", category: "general", serial: serialPrefill, message: "" });
  const [num, setNum] = useState<string | null>(null);
  if (num && !ticketId) return <p className="rounded-2xl border border-emerald-500/40 p-4 text-emerald-600 dark:text-emerald-400" role="status">{fmt(t.support.ticketCreated, { number: num })}</p>;
  return (
    <form className="grid gap-4 sm:grid-cols-2" onSubmit={async (e) => {
      e.preventDefault();
      const r = await a.run<{ number: string }>("/api/tickets", ticketId ? { ticketId, message: v.message } : v, "POST", ticketId ? t.common.sent : undefined, (_e, s) => (s === 429 ? t.common.tooManyRequests : t.common.errorGeneric));
      if (r.ok) { setNum(r.data.number); setV({ ...v, message: "" }); }
    }}>
      {!ticketId && (
        <>
          {!signedIn && (
            <>
              <div><label className="label" htmlFor="t-name">{t.common.name}</label><input id="t-name" required className="field" value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} autoComplete="name" /></div>
              <div><label className="label" htmlFor="t-email">{t.common.email}</label><input id="t-email" type="email" required className="field" value={v.email} onChange={(e) => setV({ ...v, email: e.target.value })} autoComplete="email" /></div>
            </>
          )}
          <div className="sm:col-span-2"><label className="label" htmlFor="t-subject">{t.account.subject}</label><input id="t-subject" required className="field" value={v.subject} onChange={(e) => setV({ ...v, subject: e.target.value })} maxLength={200} /></div>
          <div><label className="label" htmlFor="t-cat">{t.shop.category}</label><select id="t-cat" className="field" value={v.category} onChange={(e) => setV({ ...v, category: e.target.value })}>{Object.entries(t.support.categories).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
          <div><label className="label" htmlFor="t-serial">{t.account.serial} <span className="text-muted">({t.common.optional})</span></label><input id="t-serial" className="field" value={v.serial} onChange={(e) => setV({ ...v, serial: e.target.value })} maxLength={60} /></div>
        </>
      )}
      <div className="sm:col-span-2"><label className="label" htmlFor="t-msg">{t.common.message}</label><textarea id="t-msg" required rows={5} className="field" value={v.message} onChange={(e) => setV({ ...v, message: e.target.value })} maxLength={5000} /></div>
      <div className="flex items-center gap-4 sm:col-span-2"><button className="btn-primary" disabled={a.busy}>{ticketId ? t.account.reply : t.common.send}</button><a.Msg /></div>
    </form>
  );
}

export function ReturnForm({ orderNumber, items }: { orderNumber: string; items: { id: string; name: string; quantity: number }[] }) {
  const { t } = useI18n();
  const a = useAction();
  const [reason, setReason] = useState("");
  const [sel, setSel] = useState<string[]>(items.map((i) => i.id));
  const [num, setNum] = useState<string | null>(null);
  if (num) return <p className="rounded-2xl border border-emerald-500/40 p-4" role="status">{fmt(t.account.returnSent, { number: num })}</p>;
  return (
    <form className="space-y-4" onSubmit={async (e) => { e.preventDefault(); const r = await a.run<{ number: string }>("/api/account/returns", { orderNumber, reason, itemIds: sel }, "POST", undefined, () => t.common.errorGeneric); if (r.ok) setNum(r.data.number); }}>
      <fieldset className="space-y-2">
        {items.map((i) => (
          <label key={i.id} className="flex items-center gap-3 text-sm"><input type="checkbox" checked={sel.includes(i.id)} onChange={(e) => setSel(e.target.checked ? [...sel, i.id] : sel.filter((x) => x !== i.id))} className="h-4 w-4 accent-electric" />{i.quantity} × {i.name}</label>
        ))}
      </fieldset>
      <div><label className="label" htmlFor="ret-reason">{t.account.returnReason}</label><textarea id="ret-reason" required rows={3} className="field" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={2000} /></div>
      <div className="flex items-center gap-4"><button className="btn-secondary" disabled={a.busy || !sel.length}>{t.account.requestReturn}</button><a.Msg /></div>
    </form>
  );
}
