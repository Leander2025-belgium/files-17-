"use client";
import { useEffect } from "react";
import { useI18n } from "@/components/i18n-provider";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const { t } = useI18n();
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <main className="grid min-h-[60vh] place-items-center px-6 text-center">
      <div>
        <h1 className="type-display text-display-sm">{t.common.errorGeneric}</h1>
        {error.digest && <p className="mt-2 text-xs text-muted">Ref: {error.digest}</p>}
        <button type="button" className="btn-primary mt-6" onClick={reset}>{t.common.back}</button>
      </div>
    </main>
  );
}
