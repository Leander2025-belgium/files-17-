"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useI18n } from "@/components/i18n-provider";
import { readLocal, writeLocal } from "@/lib/client";

// Orbit only uses functional cookies, so no consent is legally required; this is an informational notice.
export function CookieNotice() {
  const { t } = useI18n();
  const [show, setShow] = useState(false);
  useEffect(() => {
    setShow(!readLocal("orbit-cookie-ok", false));
  }, []);
  if (!show) return null;
  return (
    <div className="fixed inset-x-3 bottom-3 z-40 mx-auto max-w-xl rounded-2xl border border-line bg-surface/95 p-4 text-sm shadow-2xl backdrop-blur sm:inset-x-auto sm:right-4" role="region" aria-label="Cookies">
      <p className="text-muted">{t.cookie.body}</p>
      <div className="mt-3 flex items-center gap-3">
        <button type="button" className="btn-primary btn-sm" onClick={() => { writeLocal("orbit-cookie-ok", true); setShow(false); }}>{t.cookie.ok}</button>
        <Link href="/legal/cookiebeleid" className="link">{t.cookie.more}</Link>
      </div>
    </div>
  );
}
