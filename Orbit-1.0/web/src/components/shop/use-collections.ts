"use client";
import { useCallback, useEffect, useState } from "react";
import { readLocal, writeLocal, api } from "@/lib/client";

// Favourites (synced to the account when signed in) and comparison list (local only, max 4).
export function useLocalList(key: "orbit-favorites" | "orbit-compare", max = 50) {
  const [list, setList] = useState<string[]>([]);
  useEffect(() => {
    setList(readLocal<string[]>(key, []));
    const on = (e: Event) => {
      if ((e as CustomEvent).detail === key) setList(readLocal<string[]>(key, []));
    };
    window.addEventListener("orbit-storage", on);
    return () => window.removeEventListener("orbit-storage", on);
  }, [key]);
  const toggle = useCallback(
    (slug: string) => {
      const cur = readLocal<string[]>(key, []);
      const has = cur.includes(slug);
      if (!has && cur.length >= max) return { ok: false as const, full: true };
      const next = has ? cur.filter((s) => s !== slug) : [...cur, slug];
      writeLocal(key, next);
      setList(next);
      if (key === "orbit-favorites") api("/api/favorites", { slug, on: !has }).catch(() => {});
      return { ok: true as const, on: !has };
    },
    [key, max],
  );
  const clear = useCallback(() => {
    writeLocal(key, []);
    setList([]);
  }, [key]);
  return { list, toggle, clear, has: (s: string) => list.includes(s) };
}
