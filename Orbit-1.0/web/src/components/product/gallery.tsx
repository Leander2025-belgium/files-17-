"use client";
import Image from "next/image";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useI18n } from "@/components/i18n-provider";
import { IconClose, IconPlay, IconZoom } from "@/components/ui/icons";
import { OrbitStage } from "./orbit-stage";

export type Media = { id: string; type: string; url: string; alt: string | null };

function embedUrl(url: string) {
  const yt = /(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]{6,})/.exec(url);
  if (yt) return `https://www.youtube-nocookie.com/embed/${yt[1]}`;
  const vm = /vimeo\.com\/(\d+)/.exec(url);
  if (vm) return `https://player.vimeo.com/video/${vm[1]}`;
  return null;
}

/** Product gallery: cinematic stage, thumbnails, zoom lightbox with panning, video support. */
export function Gallery({ name, media, fallback, dark = false }: { name: string; media: Media[]; fallback: string; dark?: boolean }) {
  const { t } = useI18n();
  const items: Media[] = media.length ? media : [{ id: "render", type: "IMAGE", url: fallback, alt: name }];
  const [i, setI] = useState(0);
  const [zoom, setZoom] = useState(false);
  const [pan, setPan] = useState({ x: 50, y: 50, scaled: false });
  const cur = items[Math.min(i, items.length - 1)];

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (!zoom) return;
      if (e.key === "Escape") setZoom(false);
      if (e.key === "ArrowRight") setI((v) => (v + 1) % items.length);
      if (e.key === "ArrowLeft") setI((v) => (v - 1 + items.length) % items.length);
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [zoom, items.length]);

  const renderMain = (m: Media) => {
    if (m.type === "VIDEO") return <video key={m.id} src={m.url} controls playsInline preload="metadata" className="aspect-video w-full rounded-2xl bg-black" aria-label={m.alt ?? name} />;
    if (m.type === "EMBED") {
      const src = embedUrl(m.url);
      return src ? <iframe key={m.id} src={src} title={m.alt ?? name} className="aspect-video w-full rounded-2xl" allow="fullscreen; picture-in-picture" loading="lazy" /> : null;
    }
    return <OrbitStage key={m.id} src={m.url} alt={m.alt ?? name} priority={i === 0} ring={i === 0} />;
  };

  return (
    <div>
      <div className="relative">
        <AnimatePresence mode="wait">
          <motion.div key={cur.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
            {renderMain(cur)}
          </motion.div>
        </AnimatePresence>
        {cur.type === "IMAGE" && (
          <button type="button" onClick={() => setZoom(true)} className={`absolute bottom-2 right-2 inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs backdrop-blur ${dark ? "border-white/20 bg-black/50 text-white" : "border-line bg-bg/70"}`}>
            <IconZoom className="h-4 w-4" /> {t.product.zoom}
          </button>
        )}
      </div>
      {items.length > 1 && (
        <ul className="no-scrollbar mt-4 flex gap-2 overflow-x-auto" aria-label={t.product.gallery}>
          {items.map((m, idx) => (
            <li key={m.id}>
              <button type="button" onClick={() => setI(idx)} aria-current={idx === i} aria-label={`${t.product.gallery} ${idx + 1}`} className={`relative grid h-16 w-20 place-items-center overflow-hidden rounded-xl border ${idx === i ? "border-electric" : dark ? "border-white/15" : "border-line"}`}>
                {m.type === "IMAGE" ? <Image src={m.url} alt="" fill sizes="80px" className="object-contain p-1" /> : <IconPlay className="h-6 w-6" />}
              </button>
            </li>
          ))}
        </ul>
      )}
      <AnimatePresence>
        {zoom && cur.type === "IMAGE" && (
          <motion.div className="fixed inset-0 z-[80] bg-black/95" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="dialog" aria-modal="true" aria-label={t.product.zoom}>
            <button type="button" onClick={() => setZoom(false)} className="absolute right-4 top-4 z-10 grid h-11 w-11 place-items-center rounded-full bg-white/10 text-white" aria-label={t.common.close}>
              <IconClose />
            </button>
            <div
              className={`relative h-full w-full overflow-hidden ${pan.scaled ? "cursor-zoom-out" : "cursor-zoom-in"}`}
              onClick={() => setPan((p) => ({ ...p, scaled: !p.scaled }))}
              onPointerMove={(e) => {
                const r = e.currentTarget.getBoundingClientRect();
                setPan((p) => ({ ...p, x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 }));
              }}
            >
              <Image src={cur.url} alt={cur.alt ?? name} fill sizes="100vw" className="object-contain transition-transform duration-300" style={{ transform: pan.scaled ? "scale(2.4)" : "scale(1)", transformOrigin: `${pan.x}% ${pan.y}%` }} />
            </div>
            {items.length > 1 && <p className="absolute bottom-4 left-1/2 -translate-x-1/2 text-sm text-white/70">{i + 1} / {items.length}</p>}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
