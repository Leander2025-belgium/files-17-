import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getT } from "@/lib/i18n/server";
import { getCurrentUser } from "@/lib/auth/session";
import { RegisterForm } from "@/components/account/auth-forms";
import { OrbitMark } from "@/components/ui/logo";

export const metadata: Metadata = { title: "Orbit Account", robots: { index: false } };

export default async function Page() {
  const { t } = await getT();
  if (await getCurrentUser()) redirect("/account");
  return (
    <div className="shell grid min-h-[70vh] place-items-center py-16">
      <div className="w-full max-w-md">
        <OrbitMark className="h-12 w-12" />
        <h1 className="type-display mt-6 text-display-sm">{t.account.registerTitle}</h1>
        <div className="mt-8"><Suspense><RegisterForm /></Suspense></div>
      </div>
    </div>
  );
}
