import type { Metadata } from "next";
import Link from "next/link";
import { getT } from "@/lib/i18n/server";
import { ContactForm } from "@/components/site/support-forms";

export const metadata: Metadata = { title: "Contact" };

export default async function ContactPage() {
  const { t } = await getT();
  return (
    <div className="shell py-16">
      <h1 className="type-display text-display-md">{t.support.contact}</h1>
      <p className="mt-3 max-w-xl text-muted">{t.support.contactBody}</p>
      <div className="mt-10"><ContactForm /></div>
      <p className="mt-10 text-sm text-muted"><Link href="/legal/contact" className="link">{t.legal.contact}</Link></p>
    </div>
  );
}
