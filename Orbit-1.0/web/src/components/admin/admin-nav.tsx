"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

export type NavGroup = { title: string; items: { href: string; label: string; badge?: number }[] };

export function AdminNav({ groups }: { groups: NavGroup[] }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="btn-secondary btn-sm mb-4 lg:hidden" onClick={() => setOpen(!open)} aria-expanded={open}>Menu</button>
      <nav aria-label="Admin" className={`${open ? "block" : "hidden"} space-y-6 lg:block`}>
        {groups.map((g) => (
          <div key={g.title}>
            <p className="mb-1.5 px-3 text-xs text-muted">{g.title}</p>
            <ul>
              {g.items.map((i) => {
                const active = i.href === "/admin" ? path === "/admin" : path.startsWith(i.href);
                return (
                  <li key={i.href}>
                    <Link href={i.href} onClick={() => setOpen(false)} aria-current={active ? "page" : undefined} className={`flex items-center justify-between rounded-lg px-3 py-1.5 text-sm ${active ? "bg-raised font-medium text-fg" : "text-muted hover:text-fg"}`}>
                      {i.label}
                      {!!i.badge && <span className="rounded-full bg-electric-600 px-1.5 text-[11px] text-white">{i.badge}</span>}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
    </>
  );
}
