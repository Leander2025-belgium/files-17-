"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/client";

export function TicketReply({ id, status, priority }: { id: string; status: string; priority: string }) {
  const router = useRouter();
  const [v, setV] = useState({ message: "", status, priority });
  const [msg, setMsg] = useState("");
  return (
    <form className="grid gap-4" onSubmit={async (e) => { e.preventDefault(); const r = await api(`/api/admin/tickets/${id}`, v); setMsg(r.ok ? "Opgeslagen. De klant ontvangt een e-mail bij een antwoord." : r.error); if (r.ok) { setV({ ...v, message: "" }); router.refresh(); } }}>
      <div><label className="label" htmlFor="tr-msg">Antwoord</label><textarea id="tr-msg" rows={6} className="field" value={v.message} onChange={(e) => setV({ ...v, message: e.target.value })} /></div>
      <div className="flex flex-wrap gap-3">
        <select aria-label="Status" className="field !w-auto" value={v.status} onChange={(e) => setV({ ...v, status: e.target.value })}>{[["OPEN", "Open"], ["PENDING", "Wacht op klant"], ["ANSWERED", "Beantwoord"], ["CLOSED", "Gesloten"]].map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
        <select aria-label="Prioriteit" className="field !w-auto" value={v.priority} onChange={(e) => setV({ ...v, priority: e.target.value })}>{[["LOW", "Laag"], ["NORMAL", "Normaal"], ["HIGH", "Hoog"]].map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
        <button className="btn-primary">Versturen</button>
      </div>
      {msg && <p className="text-sm text-muted" role="status">{msg}</p>}
    </form>
  );
}
