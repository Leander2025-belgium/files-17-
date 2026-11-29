import Link from "next/link";
import { getT } from "@/lib/i18n/server";
import { fmt } from "@/lib/i18n";
import { OrbitLogo } from "@/components/ui/logo";
import { RegionPicker } from "./region-picker";
import { ThemeToggle } from "./theme-toggle";

export async function Footer({ tagline, note, countries }: { tagline?: string; note?: string; countries: { code: string; name: string }[] }) {
  const { t } = await getT();
  const cols: { title: string; links: [string, string][] }[] = [
    { title: t.footer.products, links: [["/home-server", t.nav.homeServer], ["/studio", t.nav.studio], ["/intelligence", t.nav.intelligence], ["/display", t.nav.display], ["/ecosystem", t.nav.ecosystem]] },
    { title: t.footer.software, links: [["/os", "Orbit OS"], ["/os#demo", t.os.demoTitle], ["/intelligence#software", t.ai.modulesTitle]] },
    { title: t.footer.shopHelp, links: [["/store", t.nav.store], ["/store/compare", t.shop.compare], ["/support", t.support.title], ["/support/status", t.support.systemStatus], ["/support/contact", t.support.contact], ["/account", t.nav.account]] },
    { title: t.footer.company, links: [["/news", t.footer.news], ["/legal/bedrijfsgegevens", t.legal.company], ["/legal/contact", t.legal.contact]] },
    { title: t.footer.legal, links: [["/legal/algemene-voorwaarden", t.legal.terms], ["/legal/privacyverklaring", t.legal.privacy], ["/legal/cookiebeleid", t.legal.cookies], ["/legal/retourbeleid", t.legal.returns], ["/legal/garantiebeleid", t.legal.warranty], ["/legal/verzendvoorwaarden", t.legal.shipping], ["/legal/herroepingsrecht", t.legal.withdrawal], ["/legal/productveiligheid", t.legal.safety]] },
  ];
  return (
    <footer className="mt-24 border-t border-line bg-surface/40">
      <div className="shell py-14">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <OrbitLogo />
            <p className="type-wide mt-4 text-2xl">{t.common.slogan}</p>
            {tagline && <p className="mt-1 text-sm text-muted">{tagline}</p>}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <RegionPicker countries={countries} />
            <ThemeToggle />
          </div>
        </div>
        <div className="mt-12 grid grid-cols-2 gap-8 sm:grid-cols-3 lg:grid-cols-5">
          {cols.map((c) => (
            <nav key={c.title} aria-label={c.title}>
              <h2 className="text-sm font-semibold">{c.title}</h2>
              <ul className="mt-3 space-y-2 text-sm text-muted">
                {c.links.map(([href, label]) => (
                  <li key={href}><Link href={href} className="hover:text-fg">{label}</Link></li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className="mt-12 border-t border-line pt-6 text-xs text-muted">
          <p>{note || t.common.conceptNotice}</p>
          <p className="mt-2">{fmt(t.common.copyright, { year: new Date().getFullYear() })}</p>
        </div>
      </div>
    </footer>
  );
}
