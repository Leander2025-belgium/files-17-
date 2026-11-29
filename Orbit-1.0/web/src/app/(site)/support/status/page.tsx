import type { Metadata } from "next";
import { getT } from "@/lib/i18n/server";
import { fmtDate } from "@/lib/i18n";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { paymentReadiness } from "@/lib/payments";

export const metadata: Metadata = { title: "Systeemstatus" };
export const dynamic = "force-dynamic";

type State = "operational" | "degraded" | "down" | "disabled";

// Live checks of services that actually exist in this installation — nothing is invented.
export default async function StatusPage() {
  const { t, locale } = await getT();
  const started = Date.now();
  let dbState: State = "operational";
  try {
    await db.$queryRaw`SELECT 1`;
    if (Date.now() - started > 1500) dbState = "degraded";
  } catch {
    dbState = "down";
  }
  const pay = await paymentReadiness();
  let aiState: State = "operational";
  if (env.aiProvider === "ollama") {
    try {
      const r = await fetch(`${env.ollamaUrl}/api/tags`, { signal: AbortSignal.timeout(2500) });
      aiState = r.ok ? "operational" : "degraded";
    } catch {
      aiState = "down";
    }
  }
  const incidents = await db.incident.findMany({ orderBy: { createdAt: "desc" }, take: 20 });
  const components: { name: string; state: State }[] = [
    { name: "Website", state: "operational" },
    { name: "Webshop", state: dbState },
    { name: "Orbit Account", state: dbState },
    { name: t.checkout.payment, state: pay.effective === "stripe" || pay.effective === "mollie" ? "operational" : "disabled" },
    { name: "E-mail", state: env.smtpHost ? "operational" : "disabled" },
    { name: `${t.ai.title} (${env.aiProvider === "ollama" ? t.ai.providerOllama : t.ai.providerDemo})`, state: aiState },
  ];
  const label: Record<State, string> = { operational: t.support.operational, degraded: t.support.degraded, down: t.support.down, disabled: t.support.disabled };
  const color: Record<State, string> = { operational: "bg-emerald-500", degraded: "bg-amber-500", down: "bg-red-500", disabled: "bg-silver-400" };
  return (
    <div className="shell max-w-3xl py-16">
      <h1 className="type-display text-display-md">{t.support.systemStatus}</h1>
      <p className="mt-3 text-muted">{t.support.statusBody}</p>
      <ul className="mt-10 divide-y divide-line rounded-xl3 border border-line">
        {components.map((c) => (
          <li key={c.name} className="flex items-center justify-between gap-4 px-5 py-4">
            <span>{c.name}</span>
            <span className="inline-flex items-center gap-2 text-sm"><span className={`h-2.5 w-2.5 rounded-full ${color[c.state]}`} aria-hidden />{label[c.state]}</span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-muted">{fmtDate(new Date(), locale, true)}</p>
      <h2 className="type-wide mt-14 text-2xl">{t.support.incidents}</h2>
      {incidents.length === 0 ? <p className="mt-4 text-muted">{t.support.noIncidents}</p> : (
        <ul className="mt-4 space-y-4">
          {incidents.map((i) => (
            <li key={i.id} className={`rounded-2xl border p-5 ${i.resolvedAt ? "border-line" : "border-amber-500/50"}`}>
              <p className="font-semibold">{i.title}</p>
              <p className="mt-1 text-sm text-muted">{fmtDate(i.createdAt, locale, true)}{i.resolvedAt ? ` — ${t.support.resolved} ${fmtDate(i.resolvedAt, locale, true)}` : ""}</p>
              <p className="mt-2 whitespace-pre-wrap text-sm">{i.body}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
