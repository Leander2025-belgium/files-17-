"use client";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

// Cookie-less, anonymous page view counter (path + day only; no IP, no identifiers).
export function PageTracker() {
  const pathname = usePathname();
  useEffect(() => {
    if (!pathname || pathname.startsWith("/admin")) return;
    const body = JSON.stringify({ path: pathname });
    try {
      if (navigator.sendBeacon) navigator.sendBeacon("/api/track", new Blob([body], { type: "application/json" }));
      else fetch("/api/track", { method: "POST", body, headers: { "Content-Type": "application/json" }, keepalive: true });
    } catch {
      /* ignore */
    }
  }, [pathname]);
  return null;
}
