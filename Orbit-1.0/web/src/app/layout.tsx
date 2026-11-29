import type { Metadata, Viewport } from "next";
import "./globals.css";
import { getLocale, getCountryCode } from "@/lib/i18n/server";
import { getDictionary } from "@/lib/i18n";
import { I18nProvider } from "@/components/i18n-provider";
import { getCountry } from "@/lib/catalog";
import { env } from "@/lib/env";

export async function generateMetadata(): Promise<Metadata> {
  const t = getDictionary(await getLocale());
  return {
    metadataBase: new URL(env.siteUrl),
    title: { default: t.meta.title, template: "%s — Orbit" },
    description: t.meta.description,
    applicationName: "Orbit",
    icons: { icon: "/favicon.svg" },
    openGraph: { type: "website", siteName: "Orbit", title: t.meta.title, description: t.meta.description, images: ["/og.png"] },
    twitter: { card: "summary_large_image", title: t.meta.title, description: t.meta.description, images: ["/og.png"] },
  };
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#000000" },
    { media: "(prefers-color-scheme: light)", color: "#F5F6F8" },
  ],
  width: "device-width",
  initialScale: 1,
};

const themeScript = `try{var t=localStorage.getItem('orbit-theme');if(t==='light'){document.documentElement.classList.remove('dark')}else{document.documentElement.classList.add('dark')}}catch(e){}`;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  const countryCode = await getCountryCode();
  let country = { code: countryCode, name: countryCode, vatRate: 21 };
  try {
    country = await getCountry(countryCode);
  } catch {
    /* database not reachable yet — render with defaults */
  }
  const t = getDictionary(locale);
  return (
    <html lang={locale} className="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-screen">
        <I18nProvider value={{ t, locale, country: country.code, vatRate: country.vatRate, countryName: country.name }}>{children}</I18nProvider>
      </body>
    </html>
  );
}
