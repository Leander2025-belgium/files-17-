import Link from "next/link";
import { getT } from "@/lib/i18n/server";
import { OrbitMark } from "@/components/ui/logo";

export default async function NotFound() {
  const { t } = await getT();
  return (
    <main className="grid min-h-screen place-items-center px-6 text-center">
      <div>
        <OrbitMark className="mx-auto h-16 w-16" animated />
        <h1 className="type-display mt-8 text-display-md">{t.common.notFoundTitle}</h1>
        <p className="mt-4 text-muted">{t.common.notFoundBody}</p>
        <Link href="/" className="btn-primary mt-8">{t.common.toHome}</Link>
      </div>
    </main>
  );
}
