"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/client";

export function NotifyWaitlistButton({ productId, disabled }: { productId: string; disabled?: boolean }) {
  const router = useRouter();
  const [msg, setMsg] = useState("");
  return (
    <span className="inline-flex items-center gap-2">
      <button type="button" disabled={disabled} className="btn-secondary btn-sm" onClick={async () => { const r = await api<{ notified: number }>("/api/admin/waitlist", { productId }); setMsg(r.ok ? `${r.data.notified} verwittigd` : r.error); router.refresh(); }}>Wachtlijst verwittigen</button>
      {msg && <span className="text-xs text-muted">{msg}</span>}
    </span>
  );
}
