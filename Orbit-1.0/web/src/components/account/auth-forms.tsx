"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useI18n } from "@/components/i18n-provider";
import { api, readLocal } from "@/lib/client";

function safeNext(v: string | null) {
  return v && v.startsWith("/") && !v.startsWith("//") ? v : "/account";
}

export function LoginForm() {
  const { t } = useI18n();
  const router = useRouter();
  const sp = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"login" | "2fa">("login");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const done = async (role?: string) => {
    await api("/api/favorites", { merge: readLocal<string[]>("orbit-favorites", []) });
    const next = sp.get("next");
    router.push(next ? safeNext(next) : role && role !== "CUSTOMER" ? "/admin" : "/account");
    router.refresh();
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr("");
    if (step === "login") {
      const r = await api<{ twoFactor?: boolean; role?: string }>("/api/auth/login", { email, password });
      setBusy(false);
      if (!r.ok) return setErr(r.status === 423 ? t.account.locked : r.status === 429 ? t.common.tooManyRequests : t.account.invalidLogin);
      if (r.data.twoFactor) return setStep("2fa");
      return done(r.data.role);
    }
    const r = await api<{ role?: string }>("/api/auth/2fa", { code });
    setBusy(false);
    if (!r.ok) return setErr(r.status === 429 ? t.common.tooManyRequests : t.account.totpInvalid);
    done(r.data.role);
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      {step === "login" ? (
        <>
          <div><label className="label" htmlFor="l-email">{t.common.email}</label><input id="l-email" type="email" required autoComplete="email" className="field" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
          <div><label className="label" htmlFor="l-pw">{t.common.password}</label><input id="l-pw" type="password" required autoComplete="current-password" className="field" value={password} onChange={(e) => setPassword(e.target.value)} /></div>
        </>
      ) : (
        <div>
          <h2 className="type-wide text-xl">{t.account.totpTitle}</h2>
          <p className="mt-1 text-sm text-muted">{t.account.totpPrompt}</p>
          <label className="label mt-4" htmlFor="l-code">{t.account.totpCode}</label>
          <input id="l-code" inputMode="numeric" autoComplete="one-time-code" required autoFocus className="field tracking-[0.3em]" value={code} onChange={(e) => setCode(e.target.value)} maxLength={12} />
          <p className="mt-2 text-xs text-muted">{t.account.recoveryHint}</p>
        </div>
      )}
      {err && <p className="text-sm text-red-500" role="alert">{err}</p>}
      <button className="btn-primary w-full" disabled={busy}>{step === "login" ? t.nav.signIn : t.common.next}</button>
      {step === "login" && (
        <div className="flex flex-wrap justify-between gap-2 text-sm">
          <Link href="/account/forgot" className="link">{t.account.forgot}</Link>
          <span className="text-muted">{t.account.noAccount} <Link href="/account/register" className="link">{t.nav.register}</Link></span>
        </div>
      )}
    </form>
  );
}

export function RegisterForm() {
  const { t } = useI18n();
  const router = useRouter();
  const [v, setV] = useState({ name: "", email: "", password: "", confirm: "", privacy: false, marketing: false });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="space-y-5"
      onSubmit={async (e) => {
        e.preventDefault();
        if (v.password !== v.confirm) return setErr(t.account.passwordMismatch);
        setBusy(true);
        const r = await api("/api/auth/register", { name: v.name, email: v.email, password: v.password, privacy: v.privacy, marketing: v.marketing });
        setBusy(false);
        if (!r.ok) return setErr(r.error === "EMAIL_TAKEN" ? t.account.emailTaken : r.status === 429 ? t.common.tooManyRequests : r.error === "VALIDATION" || r.error === "WEAK_PASSWORD" ? t.account.passwordHint : t.common.errorGeneric);
        await api("/api/favorites", { merge: readLocal<string[]>("orbit-favorites", []) });
        router.push("/account");
        router.refresh();
      }}
    >
      <div><label className="label" htmlFor="r-name">{t.common.name}</label><input id="r-name" required autoComplete="name" className="field" value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} /></div>
      <div><label className="label" htmlFor="r-email">{t.common.email}</label><input id="r-email" type="email" required autoComplete="email" className="field" value={v.email} onChange={(e) => setV({ ...v, email: e.target.value })} /></div>
      <div><label className="label" htmlFor="r-pw">{t.common.password}</label><input id="r-pw" type="password" required minLength={10} autoComplete="new-password" className="field" value={v.password} onChange={(e) => setV({ ...v, password: e.target.value })} aria-describedby="r-pw-hint" /><p id="r-pw-hint" className="mt-1 text-xs text-muted">{t.account.passwordHint}</p></div>
      <div><label className="label" htmlFor="r-pw2">{t.account.passwordConfirm}</label><input id="r-pw2" type="password" required minLength={10} autoComplete="new-password" className="field" value={v.confirm} onChange={(e) => setV({ ...v, confirm: e.target.value })} /></div>
      <label className="flex items-start gap-3 text-sm"><input type="checkbox" required checked={v.privacy} onChange={(e) => setV({ ...v, privacy: e.target.checked })} className="mt-0.5 h-4 w-4 accent-electric" /><span>{t.account.acceptPrivacy} <Link href="/legal/privacyverklaring" className="link" target="_blank">{t.legal.privacy}</Link></span></label>
      <label className="flex items-start gap-3 text-sm"><input type="checkbox" checked={v.marketing} onChange={(e) => setV({ ...v, marketing: e.target.checked })} className="mt-0.5 h-4 w-4 accent-electric" />{t.account.marketing}</label>
      {err && <p className="text-sm text-red-500" role="alert">{err}</p>}
      <button className="btn-primary w-full" disabled={busy}>{t.nav.register}</button>
      <p className="text-sm text-muted">{t.account.haveAccount} <Link href="/account/login" className="link">{t.nav.signIn}</Link></p>
    </form>
  );
}

export function ForgotForm() {
  const { t } = useI18n();
  const [email, setEmail] = useState("");
  const [done, setDone] = useState(false);
  if (done) return <p className="rounded-2xl border border-line p-4" role="status">{t.account.forgotSent}</p>;
  return (
    <form className="space-y-5" onSubmit={async (e) => { e.preventDefault(); await api("/api/auth/forgot", { email }); setDone(true); }}>
      <p className="text-muted">{t.account.forgotBody}</p>
      <div><label className="label" htmlFor="f-email">{t.common.email}</label><input id="f-email" type="email" required autoComplete="email" className="field" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
      <button className="btn-primary w-full">{t.common.send}</button>
    </form>
  );
}

export function ResetForm() {
  const { t } = useI18n();
  const sp = useSearchParams();
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [state, setState] = useState<"idle" | "done" | "error" | "mismatch">("idle");
  if (state === "done") return <div className="space-y-4" role="status"><p>{t.account.resetDone}</p><Link href="/account/login" className="btn-primary">{t.nav.signIn}</Link></div>;
  return (
    <form className="space-y-5" onSubmit={async (e) => {
      e.preventDefault();
      if (pw !== pw2) return setState("mismatch");
      const r = await api("/api/auth/reset", { token: sp.get("token") ?? "", password: pw });
      setState(r.ok ? "done" : "error");
    }}>
      <div><label className="label" htmlFor="rs-pw">{t.account.newPassword}</label><input id="rs-pw" type="password" required minLength={10} autoComplete="new-password" className="field" value={pw} onChange={(e) => setPw(e.target.value)} /><p className="mt-1 text-xs text-muted">{t.account.passwordHint}</p></div>
      <div><label className="label" htmlFor="rs-pw2">{t.account.passwordConfirm}</label><input id="rs-pw2" type="password" required minLength={10} autoComplete="new-password" className="field" value={pw2} onChange={(e) => setPw2(e.target.value)} /></div>
      {state === "error" && <p className="text-sm text-red-500" role="alert">{t.account.resetInvalid}</p>}
      {state === "mismatch" && <p className="text-sm text-red-500" role="alert">{t.account.passwordMismatch}</p>}
      <button className="btn-primary w-full">{t.common.save}</button>
    </form>
  );
}
