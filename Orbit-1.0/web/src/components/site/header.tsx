"use client";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useScroll, useSpring } from "framer-motion";
import { useI18n } from "@/components/i18n-provider";
import { IconBag, IconChevronDown, IconClose, IconMenu, IconSearch, IconUser } from "@/components/ui/icons";
import { ThemeToggle } from "./theme-toggle";
import { RegionPicker } from "./region-picker";
import { SearchOverlay } from "./search-overlay";
import { money } from "@/lib/client";
import type { ProductCard } from "@/lib/catalog";

export type NavItem = { key: string; href: string; category?: string; visible?: boolean; label?: string };
type NavCategory = { slug: string; name: string; tagline: string; products: ProductCard[] };

type Props = {
  items: NavItem[];
  categories: NavCategory[];
  user: { name: string; isStaff: boolean } | null;
  cartCount: number;
  countries: { code: string; name: string }[];
};

const SOFTWARE_LINKS: Record<string, { href: string; key: string }[]> = {
  os: [
    { href: "/os", key: "overview" },
    { href: "/os#apps", key: "apps" },
    { href: "/os#demo", key: "demo" },
  ],
  support: [
    { href: "/support", key: "help" },
    { href: "/support#warranty", key: "warranty" },
    { href: "/support/downloads", key: "downloads" },
    { href: "/support/status", key: "status" },
    { href: "/support/contact", key: "contact" },
  ],
};

/** Orbit mark whose ring draws itself with the page scroll position. */
function ScrollMark() {
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 30, restDelta: 0.001 });
  return (
    <svg viewBox="0 0 64 64" className="h-7 w-7" aria-hidden="true">
      <ellipse cx="32" cy="32" rx="27" ry="11" fill="none" stroke="currentColor" strokeOpacity="0.18" strokeWidth="4.5" transform="rotate(-24 32 32)" />
      <motion.ellipse
        cx="32" cy="32" rx="27" ry="11" fill="none" stroke="#2E7BFF" strokeWidth="4.5" strokeLinecap="round"
        transform="rotate(-24 32 32)"
        style={{ pathLength: progress }}
      />
      <circle cx="32" cy="32" r="9" fill="currentColor" />
    </svg>
  );
}

export function Header({ items, categories, user, cartCount: initialCount, countries }: Props) {
  const { t, locale } = useI18n();
  const pathname = usePathname();
  const [open, setOpen] = useState<string | null>(null);
  const [mobile, setMobile] = useState(false);
  const [search, setSearch] = useState(false);
  const [count, setCount] = useState(initialCount);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setCount(initialCount);
  }, [initialCount]);
  useEffect(() => {
    const onCart = (e: Event) => setCount((e as CustomEvent<number>).detail);
    window.addEventListener("orbit-cart", onCart);
    return () => window.removeEventListener("orbit-cart", onCart);
  }, []);
  useEffect(() => {
    setOpen(null);
    setMobile(false);
    setSearch(false);
  }, [pathname]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(null);
        setMobile(false);
      }
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !(e.target as HTMLElement)?.closest("input,textarea,select"))) {
        e.preventDefault();
        setSearch(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  useEffect(() => {
    document.body.style.overflow = mobile ? "hidden" : "";
  }, [mobile]);

  const label = (it: NavItem) => it.label || (t.nav as Record<string, string>)[it.key] || it.key;
  const catFor = (it: NavItem) => (it.category ? categories.find((c) => c.slug === it.category) : undefined);
  const subLabel = (key: string) =>
    ({
      overview: t.product.overview,
      apps: t.os.appsTitle,
      demo: t.os.demoTitle,
      help: t.support.title,
      warranty: t.support.warranty,
      downloads: t.support.downloads,
      status: t.support.systemStatus,
      contact: t.support.contact,
    })[key] ?? key;

  const enter = (key: string) => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setOpen(key);
  };
  const leave = () => {
    closeTimer.current = setTimeout(() => setOpen(null), 140);
  };

  const active = items.find((i) => i.key === open);
  const activeCat = active ? catFor(active) : undefined;
  const activeLinks = active ? SOFTWARE_LINKS[active.key] : undefined;

  return (
    <>
      <header
        className="sticky top-0 z-50 border-b border-line/60 bg-bg/75 backdrop-blur-xl backdrop-saturate-150"
        onMouseLeave={leave}
      >
        <nav className="shell flex h-16 items-center gap-2" aria-label="Hoofdnavigatie">
          <Link href="/" className="mr-2 flex items-center gap-2 rounded-full py-1 pr-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent" aria-label="Orbit — home">
            <ScrollMark />
            <span className="type-display text-[19px]">Orbit</span>
          </Link>

          <ul className="hidden flex-1 items-center justify-center gap-0.5 lg:flex">
            {items.map((it) => {
              const hasMenu = !!catFor(it) || !!SOFTWARE_LINKS[it.key];
              const isActive = pathname === it.href || pathname.startsWith(it.href + "/");
              return (
                <li key={it.key} onMouseEnter={() => (hasMenu ? enter(it.key) : setOpen(null))}>
                  <Link
                    href={it.href}
                    className={`group inline-flex items-center gap-1 rounded-full px-3 py-2 text-[13.5px] transition-colors hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${isActive ? "text-fg" : "text-muted"}`}
                    aria-expanded={hasMenu ? open === it.key : undefined}
                    onFocus={() => hasMenu && enter(it.key)}
                  >
                    {label(it)}
                  </Link>
                </li>
              );
            })}
          </ul>

          <div className="ml-auto flex items-center gap-0.5 lg:ml-0">
            <button type="button" className="btn-ghost h-10 w-10 !px-0 !min-h-0" onClick={() => setSearch(true)} aria-label={t.nav.search}>
              <IconSearch />
            </button>
            <Link href={user ? "/account" : "/account/login"} className="btn-ghost h-10 w-10 !px-0 !min-h-0" aria-label={user ? t.nav.account : t.nav.signIn}>
              <IconUser />
            </Link>
            <Link href="/cart" className="btn-ghost relative h-10 w-10 !px-0 !min-h-0" aria-label={`${t.nav.cart} (${count})`}>
              <IconBag />
              {count > 0 && (
                <span className="absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-electric-600 px-1 text-[10px] font-semibold text-white">{count}</span>
              )}
            </Link>
            <div className="hidden lg:block">
              <ThemeToggle />
            </div>
            <button type="button" className="btn-ghost h-10 w-10 !px-0 !min-h-0 lg:hidden" onClick={() => setMobile(true)} aria-label={t.nav.openMenu} aria-expanded={mobile}>
              <IconMenu />
            </button>
          </div>
        </nav>

        <AnimatePresence>
          {active && (activeCat || activeLinks) && (
            <motion.div
              key="mega"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-x-0 top-16 hidden overflow-hidden border-b border-line/60 bg-bg/95 backdrop-blur-xl lg:block"
              onMouseEnter={() => enter(active.key)}
            >
              <div className="shell grid grid-cols-[1fr_240px] gap-10 py-8">
                {activeCat ? (
                  <div>
                    <p className="text-sm text-muted">{activeCat.tagline}</p>
                    <ul className="mt-4 grid grid-cols-4 gap-4">
                      {activeCat.products.slice(0, 4).map((p, i) => (
                        <motion.li key={p.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.04 * i }}>
                          <Link href={`/products/${p.slug}`} className="group block rounded-2xl p-3 transition-colors hover:bg-raised focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
                            <div className="relative aspect-[4/3]">
                              <Image src={p.image} alt="" fill sizes="220px" className="object-contain transition-transform duration-500 group-hover:scale-[1.04]" />
                            </div>
                            <p className="mt-2 text-[15px] font-medium">{p.name}</p>
                            <p className="text-xs text-muted">
                              {p.priceFrom ? `${t.common.from} ` : ""}
                              {money(p.priceCents, locale)}
                            </p>
                            <p className="text-xs text-muted/80">{t.status[p.status as keyof typeof t.status]}</p>
                          </Link>
                        </motion.li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <ul className="grid grid-cols-3 gap-x-8 gap-y-2">
                    {activeLinks!.map((l) => (
                      <li key={l.href}>
                        <Link href={l.href} className="type-wide block py-1.5 text-xl hover:text-accent">
                          {subLabel(l.key)}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
                <div className="border-l border-line pl-8 text-sm">
                  <p className="mb-3 text-muted">{t.nav.explore}</p>
                  <ul className="space-y-2.5">
                    <li><Link href={active.href} className="hover:text-accent">{label(active)}</Link></li>
                    {activeCat && <li><Link href={`/store?category=${activeCat.slug}`} className="hover:text-accent">{t.nav.shopLine}</Link></li>}
                    {activeCat && <li><Link href={`/store/compare?category=${activeCat.slug}`} className="hover:text-accent">{t.nav.compareModels}</Link></li>}
                    <li><Link href="/store" className="hover:text-accent">{t.nav.allProducts}</Link></li>
                  </ul>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <AnimatePresence>
        {mobile && (
          <motion.div
            className="fixed inset-0 z-[60] overflow-y-auto bg-bg lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            role="dialog"
            aria-modal="true"
            aria-label={t.nav.menu}
          >
            <div className="shell flex h-16 items-center justify-between">
              <span className="flex items-center gap-2"><ScrollMark /><span className="type-display text-[19px]">Orbit</span></span>
              <button type="button" className="btn-ghost h-10 w-10 !px-0 !min-h-0" onClick={() => setMobile(false)} aria-label={t.nav.closeMenu}>
                <IconClose />
              </button>
            </div>
            <ul className="shell pb-6">
              {items.map((it, i) => {
                const cat = catFor(it);
                return (
                  <motion.li key={it.key} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.03 * i }} className="border-b border-line">
                    {cat ? (
                      <details className="group">
                        <summary className="type-wide flex cursor-pointer list-none items-center justify-between py-4 text-2xl">
                          {label(it)}
                          <IconChevronDown className="h-5 w-5 transition-transform group-open:rotate-180" />
                        </summary>
                        <ul className="grid grid-cols-2 gap-3 pb-4">
                          {cat.products.map((p) => (
                            <li key={p.id}>
                              <Link href={`/products/${p.slug}`} className="block rounded-2xl bg-surface p-3">
                                <div className="relative aspect-[4/3]"><Image src={p.image} alt="" fill sizes="45vw" className="object-contain" /></div>
                                <p className="mt-1 text-sm font-medium">{p.name}</p>
                              </Link>
                            </li>
                          ))}
                          <li className="col-span-2"><Link href={it.href} className="link text-sm">{t.common.learnMore}</Link></li>
                        </ul>
                      </details>
                    ) : (
                      <Link href={it.href} className="type-wide block py-4 text-2xl">{label(it)}</Link>
                    )}
                  </motion.li>
                );
              })}
            </ul>
            <div className="shell flex flex-wrap items-center gap-3 pb-12">
              <Link href={user ? "/account" : "/account/login"} className="btn-secondary">{user ? t.nav.account : t.nav.signIn}</Link>
              {user?.isStaff && <Link href="/admin" className="btn-secondary">{t.nav.admin}</Link>}
              <ThemeToggle />
              <RegionPicker countries={countries} compact />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <SearchOverlay open={search} onClose={() => setSearch(false)} />
    </>
  );
}
