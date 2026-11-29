"use client";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useI18n } from "@/components/i18n-provider";
import { api } from "@/lib/client";

// All values below are fictional demonstration data, generated in the browser.
type Tab = "dashboard" | "files" | "cpu" | "memory" | "storage" | "network" | "apps" | "chat" | "cameras" | "settings";
const TABS: Tab[] = ["dashboard", "files", "cpu", "memory", "storage", "network", "apps", "chat", "cameras", "settings"];
const TAB_ICON: Record<Tab, string> = { dashboard: "control", files: "drive", cpu: "developer", memory: "memory", storage: "backup", network: "connect", apps: "store", chat: "intelligence", cameras: "protect", settings: "control" };

function useSeries(len = 40, base = 30, spread = 18, ms = 1200) {
  const [s, setS] = useState<number[]>(() => Array.from({ length: len }, (_, i) => base + Math.sin(i / 3) * spread * 0.5));
  useEffect(() => {
    const id = setInterval(() => setS((prev) => [...prev.slice(1), Math.max(2, Math.min(98, prev[prev.length - 1] + (Math.random() - 0.5) * spread))]), ms);
    return () => clearInterval(id);
  }, [spread, ms]);
  return s;
}

function Spark({ data, h = 64, color = "#2E7BFF" }: { data: number[]; h?: number; color?: string }) {
  const w = 300;
  const pts = data.map((v, i) => `${(i / (data.length - 1)) * w},${h - (v / 100) * h}`).join(" ");
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full" preserveAspectRatio="none" style={{ height: h }} aria-hidden>
      <polygon points={`0,${h} ${pts} ${w},${h}`} fill={color} opacity="0.12" />
      <polyline points={pts} fill="none" stroke={color} strokeWidth="2" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

function Ring({ value, label }: { value: number; label: string }) {
  const c = 2 * Math.PI * 34;
  return (
    <div className="flex items-center gap-4">
      <svg viewBox="0 0 80 80" className="h-20 w-20 -rotate-90" aria-hidden>
        <circle cx="40" cy="40" r="34" fill="none" stroke="currentColor" strokeOpacity="0.12" strokeWidth="8" />
        <circle cx="40" cy="40" r="34" fill="none" stroke="#2E7BFF" strokeWidth="8" strokeLinecap="round" strokeDasharray={`${(value / 100) * c} ${c}`} style={{ transition: "stroke-dasharray .6s" }} />
      </svg>
      <div><p className="type-wide text-2xl tabular-nums">{Math.round(value)}%</p><p className="text-xs text-silver-400">{label}</p></div>
    </div>
  );
}

const Tile = ({ children, className = "" }: { children: React.ReactNode; className?: string }) => (
  <div className={`rounded-2xl border border-white/10 bg-white/[0.04] p-4 ${className}`}>{children}</div>
);

const FILES: Record<string, { name: string; size: string; kind: "dir" | "file" }[]> = {
  "/": [
    { name: "Documenten", size: "", kind: "dir" },
    { name: "Foto's", size: "", kind: "dir" },
    { name: "Media", size: "", kind: "dir" },
    { name: "Back-ups", size: "", kind: "dir" },
    { name: "notities.md", size: "4 KB", kind: "file" },
  ],
  "/Documenten": [
    { name: "Offerte-renovatie.pdf", size: "1,2 MB", kind: "file" },
    { name: "Belastingen-2026.xlsx", size: "88 KB", kind: "file" },
    { name: "Reisplan.docx", size: "240 KB", kind: "file" },
  ],
  "/Foto's": [
    { name: "Zomer-2026", size: "", kind: "dir" },
    { name: "IMG_0412.heic", size: "3,4 MB", kind: "file" },
    { name: "IMG_0413.heic", size: "3,1 MB", kind: "file" },
  ],
  "/Media": [{ name: "Films", size: "", kind: "dir" }, { name: "Muziek", size: "", kind: "dir" }],
  "/Back-ups": [{ name: "laptop-2026-11-28.orbitbak", size: "84 GB", kind: "file" }, { name: "telefoon-2026-11-29.orbitbak", size: "21 GB", kind: "file" }],
};

const L = {
  nl: { cams: ["Voordeur", "Oprit", "Tuin", "Garage"], set: ["Automatische updates", "Orbit Connect — toegang op afstand", "Orbit Intelligence lokaal", "Donkere modus"], vols: ["NVMe 0 — systeem", "NVMe 1 — data", "Back-uppool"], mem: ["Apps", "Cache"], root: "Orbit Drive" },
  en: { cams: ["Front door", "Driveway", "Garden", "Garage"], set: ["Automatic updates", "Orbit Connect — remote access", "Orbit Intelligence on device", "Dark mode"], vols: ["NVMe 0 — system", "NVMe 1 — data", "Backup pool"], mem: ["Apps", "Cache"], root: "Orbit Drive" },
  fr: { cams: ["Porte d'entrée", "Allée", "Jardin", "Garage"], set: ["Mises à jour automatiques", "Orbit Connect — accès à distance", "Orbit Intelligence en local", "Mode sombre"], vols: ["NVMe 0 — système", "NVMe 1 — données", "Pool de sauvegarde"], mem: ["Apps", "Cache"], root: "Orbit Drive" },
  de: { cams: ["Haustür", "Einfahrt", "Garten", "Garage"], set: ["Automatische Updates", "Orbit Connect — Fernzugriff", "Orbit Intelligence lokal", "Dunkler Modus"], vols: ["NVMe 0 — System", "NVMe 1 — Daten", "Backup-Pool"], mem: ["Apps", "Cache"], root: "Orbit Drive" },
} as const;

const APPS = ["drive", "photos", "intelligence", "protect", "home", "media", "connect", "store", "backup", "control", "virtual", "developer"] as const;

export function OsDemo() {
  const { t, locale } = useI18n();
  const d = t.os.demo;
  const l = L[(locale as keyof typeof L)] ?? L.nl;
  const [tab, setTab] = useState<Tab>("dashboard");
  const cpu = useSeries(40, 28, 16);
  const mem = useSeries(40, 46, 6, 2000);
  const down = useSeries(40, 40, 30, 900);
  const up = useSeries(40, 15, 14, 900);
  const cores = useSeries(8, 30, 40, 800);
  const [path, setPath] = useState("/");
  const [running, setRunning] = useState<Record<string, boolean>>(() => Object.fromEntries(APPS.map((a, i) => [a, i < 9])));
  const [settings, setSettings] = useState({ updates: true, remote: false, ai: true, theme: true });
  const [chat, setChat] = useState<{ role: "user" | "assistant"; content: string }[]>([{ role: "assistant", content: d.chatWelcome }]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const chatEnd = useRef<HTMLDivElement>(null);
  const [uptime, setUptime] = useState(1_209_600);
  useEffect(() => {
    const id = setInterval(() => setUptime((u) => u + 1), 1000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    chatEnd.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [chat]);

  const last = (s: number[]) => s[s.length - 1];
  const fmtUp = (s: number) => `${Math.floor(s / 86400)}d ${Math.floor((s % 86400) / 3600)}u ${Math.floor((s % 3600) / 60)}m`;
  const send = async () => {
    const q = input.trim();
    if (!q || busy) return;
    const next = [...chat, { role: "user" as const, content: q }];
    setChat(next);
    setInput("");
    setBusy(true);
    const r = await api<{ reply: string }>("/api/ai/chat", { module: "chat", locale, messages: next.filter((m, i) => i > 0).slice(-10) });
    setChat([...next, { role: "assistant", content: r.ok ? r.data.reply : t.common.errorGeneric }]);
    setBusy(false);
  };

  return (
    <div className="dark overflow-hidden rounded-[28px] border border-white/10 bg-graphite-900 text-silver-100 shadow-[0_40px_120px_rgba(0,0,0,0.6)]">
      <div className="flex items-center gap-3 border-b border-white/10 px-4 py-3">
        <span className="flex gap-1.5" aria-hidden><span className="h-3 w-3 rounded-full bg-white/15" /><span className="h-3 w-3 rounded-full bg-white/15" /><span className="h-3 w-3 rounded-full bg-white/15" /></span>
        <span className="text-sm font-medium">Orbit OS</span>
        <span className="ml-auto rounded-full border border-amber-400/40 px-2.5 py-0.5 text-xs text-amber-300">{t.common.demoData}</span>
      </div>
      <div className="grid min-h-[560px] md:grid-cols-[210px_1fr]">
        <nav className="no-scrollbar flex gap-1 overflow-x-auto border-b border-white/10 p-2 md:flex-col md:border-b-0 md:border-r" aria-label="Orbit OS demo">
          {TABS.map((k) => (
            <button key={k} type="button" onClick={() => setTab(k)} aria-current={tab === k} className={`flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm transition-colors ${tab === k ? "bg-white/10 text-white" : "text-silver-400 hover:bg-white/5 hover:text-white"}`}>
              <Image src={`/icons/apps/${TAB_ICON[k]}.svg`} alt="" width={22} height={22} />
              {d[k]}
            </button>
          ))}
        </nav>
        <div className="relative p-4 sm:p-6">
          <AnimatePresence mode="wait">
            <motion.div key={tab} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
              <h3 className="type-wide mb-5 text-xl">{d[tab]}</h3>

              {tab === "dashboard" && (
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  <Tile><Ring value={last(cpu)} label={d.cpu} /></Tile>
                  <Tile><Ring value={last(mem)} label={d.memory} /></Tile>
                  <Tile><Ring value={63} label={d.storage} /></Tile>
                  <Tile className="sm:col-span-2"><p className="text-xs text-silver-400">{d.network}</p><Spark data={down} /><p className="mt-2 text-sm tabular-nums">↓ {(last(down) * 9.4).toFixed(0)} Mbit/s  ↑ {(last(up) * 4.1).toFixed(0)} Mbit/s</p></Tile>
                  <Tile><p className="text-xs text-silver-400">{d.uptime}</p><p className="type-wide mt-2 text-xl tabular-nums">{fmtUp(uptime)}</p><p className="mt-4 text-xs text-silver-400">{d.temperature}</p><p className="type-wide text-xl tabular-nums">{(41 + last(cpu) / 8).toFixed(0)} °C</p></Tile>
                </div>
              )}

              {tab === "files" && (
                <div>
                  <p className="mb-3 text-sm text-silver-400">
                    {path !== "/" && <button type="button" className="mr-2 text-electric-300 hover:underline" onClick={() => setPath("/")}>{l.root}</button>}
                    {path}
                  </p>
                  <ul className="divide-y divide-white/10 rounded-2xl border border-white/10">
                    {(FILES[path] ?? []).map((f) => (
                      <li key={f.name}>
                        <button type="button" disabled={f.kind !== "dir" || !FILES[`/${f.name}`]} onClick={() => setPath(`/${f.name}`)} className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm enabled:hover:bg-white/5">
                          <span aria-hidden className={`grid h-8 w-8 place-items-center rounded-lg ${f.kind === "dir" ? "bg-electric/20 text-electric-300" : "bg-white/10"}`}>{f.kind === "dir" ? "▤" : "▢"}</span>
                          <span className="flex-1">{f.name}</span>
                          <span className="text-silver-400">{f.size}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {tab === "cpu" && (
                <div className="grid gap-4">
                  <Tile><p className="text-xs text-silver-400">AMD Ryzen 7 7840U — {d.cpu}</p><Spark data={cpu} h={110} /></Tile>
                  <div className="grid grid-cols-4 gap-3 sm:grid-cols-8">
                    {cores.map((v, i) => (
                      <div key={i} className="text-center">
                        <div className="relative mx-auto h-28 w-6 overflow-hidden rounded-full bg-white/10"><div className="absolute inset-x-0 bottom-0 rounded-full bg-electric transition-all duration-700" style={{ height: `${v}%` }} /></div>
                        <p className="mt-1 text-xs text-silver-400">#{i + 1}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {tab === "memory" && (
                <div className="grid gap-4">
                  <Tile>
                    <p className="text-sm">{(32 * last(mem) / 100).toFixed(1)} GB / 32 GB {d.used.toLowerCase()}</p>
                    <div className="mt-3 flex h-4 overflow-hidden rounded-full bg-white/10">
                      <div className="bg-electric transition-all" style={{ width: `${last(mem) * 0.7}%` }} />
                      <div className="bg-electric-300/60 transition-all" style={{ width: `${last(mem) * 0.3}%` }} />
                    </div>
                    <ul className="mt-2 flex gap-4 text-xs text-silver-400"><li><span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-electric" />{l.mem[0]}</li><li><span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-electric-300/60" />{l.mem[1]}</li><li><span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-white/20" />{d.free}</li></ul>
                  </Tile>
                  <Tile><Spark data={mem} h={110} color="#7DB2FF" /></Tile>
                </div>
              )}

              {tab === "storage" && (
                <ul className="grid gap-3">
                  {([[l.vols[0], 18, "2 TB"], [l.vols[1], 71, "4 TB"], [l.vols[2], 54, "8 TB"]] as const).map(([n, v, s]) => (
                    <li key={n}><Tile>
                      <div className="flex justify-between text-sm"><span>{n}</span><span className="text-silver-400">{v}% {d.used.toLowerCase()} — {s}</span></div>
                      <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-electric" style={{ width: `${v}%` }} /></div>
                    </Tile></li>
                  ))}
                </ul>
              )}

              {tab === "network" && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <Tile><p className="text-xs text-silver-400">{d.download}</p><Spark data={down} h={90} /><p className="mt-2 tabular-nums">{(last(down) * 9.4).toFixed(0)} Mbit/s</p></Tile>
                  <Tile><p className="text-xs text-silver-400">{d.upload}</p><Spark data={up} h={90} color="#7DB2FF" /><p className="mt-2 tabular-nums">{(last(up) * 4.1).toFixed(0)} Mbit/s</p></Tile>
                  <Tile className="sm:col-span-2">
                    <ul className="space-y-2 text-sm">
                      <li className="flex justify-between"><span>eth0 — 2,5 Gbit</span><span className="text-emerald-400">{d.online}</span></li>
                      <li className="flex justify-between"><span>eth1 — 2,5 Gbit</span><span className="text-emerald-400">{d.online}</span></li>
                      <li className="flex justify-between"><span>wlan0 — Wifi 6E</span><span className="text-silver-400">{d.offline}</span></li>
                    </ul>
                  </Tile>
                </div>
              )}

              {tab === "apps" && (
                <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {APPS.map((a) => (
                    <li key={a} className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-3">
                      <Image src={`/icons/apps/${a}.svg`} alt="" width={40} height={40} />
                      <span className="flex-1 text-sm">Orbit {a.charAt(0).toUpperCase() + a.slice(1)}</span>
                      <button type="button" onClick={() => setRunning((r) => ({ ...r, [a]: !r[a] }))} className={`rounded-full px-2.5 py-1 text-xs ${running[a] ? "bg-emerald-500/15 text-emerald-300" : "bg-white/10 text-silver-400"}`} aria-pressed={running[a]}>
                        {running[a] ? d.running : d.stopped}
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              {tab === "chat" && (
                <div className="flex h-[440px] flex-col rounded-2xl border border-white/10">
                  <div className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
                    {chat.map((m, i) => (
                      <div key={i} className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-sm ${m.role === "user" ? "ml-auto bg-electric-600 text-white" : "bg-white/10"}`}>{m.content}</div>
                    ))}
                    {busy && <div className="w-16 rounded-2xl bg-white/10 px-4 py-2.5 text-sm">…</div>}
                    <div ref={chatEnd} />
                  </div>
                  <form className="flex gap-2 border-t border-white/10 p-3" onSubmit={(e) => { e.preventDefault(); send(); }}>
                    <label htmlFor="os-chat" className="sr-only">{d.chatPlaceholder}</label>
                    <input id="os-chat" value={input} onChange={(e) => setInput(e.target.value)} maxLength={500} placeholder={d.chatPlaceholder} className="flex-1 rounded-full border border-white/15 bg-white/5 px-4 py-2.5 text-sm text-white placeholder:text-silver-500 focus:border-electric focus:outline-none" />
                    <button className="btn-primary btn-sm" disabled={busy}>{t.ai.send}</button>
                  </form>
                </div>
              )}

              {tab === "cameras" && (
                <div className="grid gap-3 sm:grid-cols-2">
                  {l.cams.map((c, i) => (
                    <div key={c} className="relative aspect-video overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-graphite-700 to-graphite-900">
                      <div className="absolute inset-0 opacity-30 [background:repeating-linear-gradient(0deg,rgba(255,255,255,.06)_0_2px,transparent_2px_4px)]" />
                      <motion.div className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/5 to-transparent" animate={{ x: ["-100%", "300%"] }} transition={{ duration: 4 + i, repeat: Infinity, ease: "linear" }} />
                      <span className="absolute left-3 top-3 flex items-center gap-1.5 text-xs"><span className="h-2 w-2 rounded-full bg-red-500" />{c}</span>
                      <span className="absolute bottom-3 left-3 text-[11px] text-silver-400">{d.noSignal}</span>
                    </div>
                  ))}
                </div>
              )}

              {tab === "settings" && (
                <div className="max-w-lg space-y-2">
                  {([["updates", l.set[0]], ["remote", l.set[1]], ["ai", l.set[2]], ["theme", l.set[3]]] as const).map(([k, label]) => (
                    <label key={k} className="flex cursor-pointer items-center justify-between rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm">
                      {label}
                      <input type="checkbox" className="peer sr-only" checked={settings[k]} onChange={() => setSettings((s) => ({ ...s, [k]: !s[k] }))} />
                      <span className={`relative h-6 w-11 rounded-full transition-colors ${settings[k] ? "bg-electric" : "bg-white/15"}`} aria-hidden><span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all ${settings[k] ? "left-[22px]" : "left-0.5"}`} /></span>
                    </label>
                  ))}
                  <p className="pt-2 text-xs text-silver-400">{d.settingsNote}</p>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
