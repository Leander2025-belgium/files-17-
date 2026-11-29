"use client";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useI18n, fmt } from "@/components/i18n-provider";
import { IconClose, IconSearch } from "@/components/ui/icons";
import { api, money } from "@/lib/client";

type Result = { products: { slug: string; name: string; image: string; priceCents: number; status: string }[]; articles: { slug: string; title: string; type: string }[] };

export function SearchOverlay({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t, locale } = useI18n();
  const router = useRouter();
  const [q, setQ] = useState("");
  const [res, setRes] = useState<Result | null>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) setTimeout(() => input.current?.focus(), 50);
    else {
      setQ("");
      setRes(null);
    }
  }, [open]);

  useEffect(() => {
    if (q.trim().length < 2) {
      setRes(null);
      return;
    }
    const id = setTimeout(async () => {
      const r = await api<Result>(`/api/search?q=${encodeURIComponent(q.trim())}`);
      if (r.ok) setRes(r.data);
    }, 180);
    return () => clearTimeout(id);
  }, [q]);

  const quick = [
    { href: "/store", label: t.nav.allProducts },
    { href: "/os#demo", label: t.os.demoTitle },
    { href: "/support", label: t.support.title },
    { href: "/support/status", label: t.support.systemStatus },
  ];

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[70] bg-bg/80 backdrop-blur-xl" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} role="dialog" aria-modal="true" aria-label={t.search.title}>
          <motion.div className="shell max-w-3xl pt-20" initial={{ y: -16 }} animate={{ y: 0 }} onClick={(e) => e.stopPropagation()}>
            <form
              role="search"
              onSubmit={(e) => {
                e.preventDefault();
                if (q.trim()) {
                  router.push(`/search?q=${encodeURIComponent(q.trim())}`);
                  onClose();
                }
              }}
              className="flex items-center gap-3 border-b border-line pb-3"
            >
              <IconSearch className="h-6 w-6 text-muted" />
              <input
                ref={input}
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={t.search.placeholder}
                aria-label={t.search.placeholder}
                className="type-wide w-full bg-transparent text-2xl placeholder:text-muted/60 focus:outline-none sm:text-3xl"
                maxLength={80}
              />
              <button type="button" onClick={onClose} className="btn-ghost h-10 w-10 !min-h-0 !px-0" aria-label={t.common.close}>
                <IconClose />
              </button>
            </form>
            <div className="mt-6 max-h-[65vh] overflow-y-auto">
              {!res && (
                <div>
                  <p className="text-sm text-muted">{t.search.quickLinks}</p>
                  <ul className="mt-2 space-y-1">
                    {quick.map((l) => (
                      <li key={l.href}><Link onClick={onClose} href={l.href} className="block rounded-xl px-3 py-2 hover:bg-raised">{l.label}</Link></li>
                    ))}
                  </ul>
                </div>
              )}
              {res && res.products.length === 0 && res.articles.length === 0 && <p className="text-muted">{fmt(t.search.noResults, { q })}</p>}
              {res && res.products.length > 0 && (
                <section>
                  <h2 className="text-sm text-muted">{t.search.products}</h2>
                  <ul className="mt-2 grid gap-1">
                    {res.products.map((p) => (
                      <li key={p.slug}>
                        <Link onClick={onClose} href={`/products/${p.slug}`} className="flex items-center gap-4 rounded-xl px-3 py-2 hover:bg-raised">
                          <span className="relative h-12 w-16 shrink-0"><Image src={p.image} alt="" fill sizes="64px" className="object-contain" /></span>
                          <span className="flex-1 font-medium">{p.name}</span>
                          <span className="text-sm text-muted">{money(p.priceCents, locale)}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              {res && res.articles.length > 0 && (
                <section className="mt-6">
                  <h2 className="text-sm text-muted">{t.search.articles}</h2>
                  <ul className="mt-2 grid gap-1">
                    {res.articles.map((a) => (
                      <li key={a.slug}>
                        <Link onClick={onClose} href={a.type === "NEWS" || a.type === "ANNOUNCEMENT" ? `/news/${a.slug}` : `/support/articles/${a.slug}`} className="block rounded-xl px-3 py-2 hover:bg-raised">{a.title}</Link>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
