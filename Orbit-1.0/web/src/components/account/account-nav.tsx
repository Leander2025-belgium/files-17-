"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useI18n } from "@/components/i18n-provider";

const ITEMS = [
  ["/account", "overview"], ["/account/orbit", "myOrbit"], ["/account/orders", "orders"], ["/account/quotes", "quotes"], ["/account/returns", "returns"],
  ["/account/favorites", "favorites"], ["/account/tickets", "tickets"], ["/account/notifications", "notifications"], ["/account/profile", "profile"],
  ["/account/addresses", "addresses"], ["/account/security", "security"], ["/account/privacy", "privacy"],
] as const;

export function AccountNav({ unread }: { unread: number }) {
  const { t } = useI18n();
  const path = usePathname();
  return (
    <nav aria-label={t.account.title} className="no-scrollbar -mx-4 flex gap-1 overflow-x-auto px-4 lg:mx-0 lg:flex-col lg:px-0">
      {ITEMS.map(([href, key]) => {
        const active = href === "/account" ? path === href : path.startsWith(href);
        return (
          <Link key={href} href={href} aria-current={active ? "page" : undefined} className={`flex shrink-0 items-center justify-between gap-3 rounded-full px-4 py-2 text-sm transition-colors lg:rounded-xl ${active ? "bg-raised text-fg" : "text-muted hover:text-fg"}`}>
            {t.account.menu[key]}
            {key === "notifications" && unread > 0 && <span className="rounded-full bg-electric-600 px-1.5 text-[11px] text-white">{unread}</span>}
          </Link>
        );
      })}
    </nav>
  );
}
