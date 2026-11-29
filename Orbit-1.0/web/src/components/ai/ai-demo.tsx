"use client";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/components/i18n-provider";
import { api } from "@/lib/client";

const MODULES = ["chat", "code", "create", "voice", "search", "memory", "agent", "docs", "control"] as const;
type Mod = (typeof MODULES)[number];
type Msg = { role: "user" | "assistant"; content: string };

export function AiDemo({ provider }: { provider: "demo" | "ollama" }) {
  const { t, locale } = useI18n();
  const [mod, setMod] = useState<Mod>("chat");
  const [threads, setThreads] = useState<Record<string, Msg[]>>({});
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const msgs = threads[mod] ?? [];
  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [msgs.length]);

  const send = async () => {
    const q = input.trim();
    if (!q || busy) return;
    const next = [...msgs, { role: "user" as const, content: q }];
    setThreads((th) => ({ ...th, [mod]: next }));
    setInput("");
    setBusy(true);
    const r = await api<{ reply: string }>("/api/ai/chat", { module: mod, locale, messages: next.slice(-10) });
    setThreads((th) => ({ ...th, [mod]: [...next, { role: "assistant", content: r.ok ? r.data.reply : r.status === 429 ? t.common.tooManyRequests : t.common.errorGeneric }] }));
    setBusy(false);
  };

  return (
    <div className="grid overflow-hidden rounded-[28px] border border-white/10 bg-graphite-900 text-silver-100 md:grid-cols-[240px_1fr]">
      <nav className="no-scrollbar flex gap-1 overflow-x-auto border-b border-white/10 p-2 md:flex-col md:border-b-0 md:border-r" aria-label={t.ai.modulesTitle}>
        {MODULES.map((m) => (
          <button key={m} type="button" onClick={() => setMod(m)} aria-current={mod === m} className={`flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm ${mod === m ? "bg-white/10 text-white" : "text-silver-400 hover:bg-white/5 hover:text-white"}`}>
            <Image src={`/icons/apps/${m === "control" ? "control" : m}.svg`} alt="" width={24} height={24} />
            Orbit {m.charAt(0).toUpperCase() + m.slice(1)}
          </button>
        ))}
      </nav>
      <div className="flex h-[520px] flex-col">
        <div className="flex items-center justify-between border-b border-white/10 px-4 py-3 text-sm">
          <span className="font-medium">Orbit {mod.charAt(0).toUpperCase() + mod.slice(1)}</span>
          <span className={`rounded-full border px-2.5 py-0.5 text-xs ${provider === "ollama" ? "border-emerald-400/40 text-emerald-300" : "border-amber-400/40 text-amber-300"}`}>{provider === "ollama" ? t.ai.providerOllama : t.ai.providerDemo}</span>
        </div>
        <div className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
          {msgs.length === 0 && <p className="max-w-md text-sm text-silver-400">{t.ai.modules[mod]}</p>}
          {msgs.map((m, i) => (
            <div key={i} className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-sm ${m.role === "user" ? "ml-auto bg-electric-600 text-white" : "bg-white/10"}`}>{m.content}</div>
          ))}
          {busy && <div className="w-16 rounded-2xl bg-white/10 px-4 py-2.5 text-sm">…</div>}
          <div ref={end} />
        </div>
        <form className="flex gap-2 border-t border-white/10 p-3" onSubmit={(e) => { e.preventDefault(); send(); }}>
          <label htmlFor="ai-input" className="sr-only">{t.ai.placeholder}</label>
          <input id="ai-input" value={input} onChange={(e) => setInput(e.target.value)} maxLength={1000} placeholder={t.ai.placeholder} className="flex-1 rounded-full border border-white/15 bg-white/5 px-4 py-2.5 text-sm text-white placeholder:text-silver-500 focus:border-electric focus:outline-none" />
          <button className="btn-primary btn-sm" disabled={busy}>{t.ai.send}</button>
        </form>
      </div>
    </div>
  );
}
