import type { Metadata } from "next";
import Image from "next/image";
import { getT } from "@/lib/i18n/server";
import { OsDemo } from "@/components/os/os-demo";
import { OrbitStage } from "@/components/product/orbit-stage";

export const metadata: Metadata = { title: "Orbit OS", alternates: { canonical: "/os" } };

const APPS = ["drive", "photos", "intelligence", "protect", "home", "media", "connect", "store", "backup", "control", "virtual", "developer"] as const;

export default async function OsPage() {
  const { t } = await getT();
  return (
    <div className="dark bg-graphite-900 text-fg">
      <section className="shell grid min-h-[80svh] items-center gap-10 py-16 lg:grid-cols-2">
        <div>
          <h1 className="type-display text-display-lg">{t.os.title}</h1>
          <p className="type-wide mt-4 text-display-sm text-silver-300">{t.os.subtitle}</p>
          <p className="mt-5 max-w-lg text-[17px] text-silver-400">{t.os.body}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href="#demo" className="btn-primary">{t.os.demoTitle}</a>
            <a href="#apps" className="btn border border-white/25 text-white hover:border-white/60">{t.os.appsTitle}</a>
          </div>
        </div>
        <OrbitStage src="/products/renders/orbit-os.svg" alt="Orbit OS" priority />
      </section>

      <section id="apps" className="shell scroll-mt-20 py-20">
        <h2 className="type-display text-display-md">{t.os.appsTitle}</h2>
        <ul className="mt-12 grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3 lg:grid-cols-4">
          {APPS.map((a) => (
            <li key={a} className="flex gap-4">
              <Image src={`/icons/apps/${a}.svg`} alt="" width={56} height={56} className="h-14 w-14 shrink-0" />
              <div>
                <h3 className="font-semibold">Orbit {a.charAt(0).toUpperCase() + a.slice(1)}</h3>
                <p className="mt-1 text-sm text-silver-400">{t.os.apps[a]}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section id="demo" className="shell scroll-mt-20 py-20">
        <h2 className="type-display text-display-md">{t.os.demoTitle}</h2>
        <p className="mt-4 max-w-2xl rounded-2xl border border-amber-400/30 bg-amber-400/5 p-4 text-sm text-amber-200">{t.os.demoNotice}</p>
        <div className="mt-10"><OsDemo /></div>
      </section>
    </div>
  );
}
