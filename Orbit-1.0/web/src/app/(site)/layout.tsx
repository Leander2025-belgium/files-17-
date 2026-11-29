import { getT, getCountryCode } from "@/lib/i18n/server";
import { getCountries, getCountry, getNavCategories } from "@/lib/catalog";
import { getContent, getLocalizedContent, getSetting } from "@/lib/settings";
import { getCurrentUser } from "@/lib/auth/session";
import { can } from "@/lib/rbac";
import { loadCart } from "@/lib/cart";
import { Header, type NavItem } from "@/components/site/header";
import { Footer } from "@/components/site/footer";
import { CookieNotice } from "@/components/site/cookie-notice";
import { PageTracker } from "@/components/site/page-tracker";

export const dynamic = "force-dynamic";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const { locale, t } = await getT();
  const countryCode = await getCountryCode();
  const [country, countries, user] = await Promise.all([getCountry(countryCode), getCountries(), getCurrentUser()]);
  const maintenance = await getSetting<boolean>("site.maintenance");
  const isStaff = !!user && can(user.role, "admin.access");

  if (maintenance && !isStaff) {
    const msg = await getSetting<string>("site.maintenanceMessage");
    return (
      <main className="grid min-h-screen place-items-center px-6 text-center">
        <div>
          <h1 className="type-display text-display-md">{t.common.maintenanceTitle}</h1>
          <p className="mx-auto mt-4 max-w-md text-muted">{msg || t.common.maintenanceBody}</p>
        </div>
      </main>
    );
  }

  const [navCats, navContent, cart, footer] = await Promise.all([
    getNavCategories(locale, country),
    getContent<{ items: NavItem[] }>("nav.items"),
    loadCart(country.code),
    getLocalizedContent<{ tagline: string; note: string }>("footer", locale),
  ]);
  const navItems = (navContent?.items ?? []).filter((i) => i.visible !== false);

  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-electric focus:px-4 focus:py-2 focus:text-white">
        {t.common.skipToContent}
      </a>
      <Header
        items={navItems}
        categories={navCats}
        user={user ? { name: user.name, isStaff } : null}
        cartCount={cart.count}
        countries={countries.map((c) => ({ code: c.code, name: c.name }))}
      />
      <main id="main" className="min-h-[60vh]">{children}</main>
      <Footer tagline={footer.tagline} note={footer.note} countries={countries.map((c) => ({ code: c.code, name: c.name }))} />
      <CookieNotice />
      <PageTracker />
    </>
  );
}
