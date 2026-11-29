"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/client";

const ORDER: [string, string][] = [["PENDING", "In afwachting"], ["AWAITING_PAYMENT", "Wacht op betaling"], ["PAID", "Betaald"], ["PROCESSING", "In behandeling"], ["SHIPPED", "Verzonden"], ["DELIVERED", "Geleverd"], ["CANCELLED", "Geannuleerd"], ["REFUNDED", "Terugbetaald"]];
const PAY: [string, string][] = [["UNPAID", "Niet betaald"], ["PENDING", "In behandeling"], ["PAID", "Betaald"], ["FAILED", "Mislukt"], ["REFUNDED", "Terugbetaald"], ["PARTIALLY_REFUNDED", "Deels terugbetaald"]];

export function OrderActions({ order }: { order: { id: string; status: string; paymentStatus: string; carrier: string | null; trackingCode: string | null; trackingUrl: string | null; adminNote: string | null; totalCents: number; refunded: number } }) {
  const router = useRouter();
  const [v, setV] = useState({ status: order.status, paymentStatus: order.paymentStatus, carrier: order.carrier ?? "", trackingCode: order.trackingCode ?? "", trackingUrl: order.trackingUrl ?? "", adminNote: order.adminNote ?? "" });
  const [refund, setRefund] = useState({ amount: "", reason: "" });
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const run = async (url: string, body: unknown, method: string, ok: string) => {
    const r = await api(url, body, method);
    setMsg(r.ok ? { ok: true, text: ok } : { ok: false, text: r.fields?.map((f) => f.message).join(" · ") || ({ REFUND_TOO_HIGH: "Bedrag hoger dan het nog terug te betalen totaal.", ORDER_CANCELLED: "Een geannuleerde bestelling kan niet heropend worden." } as Record<string, string>)[r.error] || r.error });
    if (r.ok) router.refresh();
  };
  return (
    <div className="space-y-6">
      <form className="grid gap-4 md:grid-cols-2" onSubmit={(e) => { e.preventDefault(); if (v.status === "CANCELLED" && order.status !== "CANCELLED" && !confirm("Bestelling annuleren? Voorraad wordt teruggezet en de klant krijgt een e-mail.")) return; run(`/api/admin/orders/${order.id}`, v, "PATCH", "Bestelling bijgewerkt. De klant ontvangt een e-mail bij een statuswijziging."); }}>
        <div><label className="label" htmlFor="o-status">Bestelstatus</label><select id="o-status" className="field" value={v.status} onChange={(e) => setV({ ...v, status: e.target.value })}>{ORDER.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
        <div><label className="label" htmlFor="o-pay">Betalingsstatus</label><select id="o-pay" className="field" value={v.paymentStatus} onChange={(e) => setV({ ...v, paymentStatus: e.target.value })}>{PAY.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
        <div><label className="label" htmlFor="o-carrier">Vervoerder</label><input id="o-carrier" className="field" value={v.carrier} onChange={(e) => setV({ ...v, carrier: e.target.value })} placeholder="bpost, PostNL, DHL…" /></div>
        <div><label className="label" htmlFor="o-track">Track-and-tracecode</label><input id="o-track" className="field" value={v.trackingCode} onChange={(e) => setV({ ...v, trackingCode: e.target.value })} /></div>
        <div className="md:col-span-2"><label className="label" htmlFor="o-turl">Track-and-tracelink (https)</label><input id="o-turl" className="field" value={v.trackingUrl} onChange={(e) => setV({ ...v, trackingUrl: e.target.value })} /></div>
        <div className="md:col-span-2"><label className="label" htmlFor="o-note">Interne notitie</label><textarea id="o-note" rows={3} className="field" value={v.adminNote} onChange={(e) => setV({ ...v, adminNote: e.target.value })} /></div>
        <div className="flex flex-wrap gap-3 md:col-span-2">
          <button className="btn-primary">Opslaan</button>
          <button type="button" className="btn-secondary" onClick={() => run(`/api/admin/orders/${order.id}`, { action: "invoice" }, "POST", "Factuur aangemaakt.")}>Factuur genereren</button>
        </div>
      </form>
      <form className="rounded-2xl border border-line p-5" onSubmit={(e) => { e.preventDefault(); const c = Math.round(parseFloat(refund.amount.replace(",", ".")) * 100); if (!c || !confirm(`Terugbetaling van € ${(c / 100).toFixed(2)} registreren?`)) return; run(`/api/admin/orders/${order.id}`, { action: "refund", amountCents: c, reason: refund.reason }, "POST", "Terugbetaling geregistreerd."); }}>
        <p className="font-medium">Terugbetaling registreren</p>
        <p className="mt-1 text-xs text-muted">Voer de terugbetaling zelf uit via je betaalprovider of overschrijving; hier wordt ze geboekt. Reeds terugbetaald: € {(order.refunded / 100).toFixed(2)} van € {(order.totalCents / 100).toFixed(2)}.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <input aria-label="Bedrag" inputMode="decimal" className="field !py-2 w-32" placeholder="€" value={refund.amount} onChange={(e) => setRefund({ ...refund, amount: e.target.value })} />
          <input aria-label="Reden" className="field !py-2 min-w-0 flex-1" placeholder="Reden" value={refund.reason} onChange={(e) => setRefund({ ...refund, reason: e.target.value })} />
          <button className="btn-secondary btn-sm">Registreren</button>
        </div>
      </form>
      {msg && <p className={`text-sm ${msg.ok ? "text-emerald-500" : "text-red-500"}`} role={msg.ok ? "status" : "alert"}>{msg.text}</p>}
    </div>
  );
}
