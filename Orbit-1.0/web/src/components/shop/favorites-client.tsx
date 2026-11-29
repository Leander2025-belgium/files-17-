"use client";
import { useEffect } from "react";
import Link from "next/link";
import { useI18n } from "@/components/i18n-provider";
import { ProductCard } from "./product-card";
import { useLocalList } from "./use-collections";
import { api, writeLocal, readLocal } from "@/lib/client";
import type { ProductCard as Card } from "@/lib/catalog";

export function FavoritesClient({ products, signedIn }: { products: Card[]; signedIn: boolean }) {
  const { t } = useI18n();
  const fav = useLocalList("orbit-favorites");
  // When signed in: merge local favourites into the account, then adopt the account list.
  useEffect(() => {
    if (!signedIn) return;
    (async () => {
      const r = await api<{ slugs: string[] }>("/api/favorites", { merge: readLocal<string[]>("orbit-favorites", []) });
      if (r.ok) writeLocal("orbit-favorites", r.data.slugs);
    })();
  }, [signedIn]);
  const list = products.filter((p) => fav.list.includes(p.slug));
  if (!list.length)
    return (
      <div className="rounded-xl3 border border-dashed border-line p-10 text-center">
        <p className="text-muted">{t.shop.favoritesEmpty}</p>
        <Link href="/store" className="btn-secondary mt-4">{t.cart.emptyCta}</Link>
      </div>
    );
  return <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{list.map((p) => <ProductCard key={p.id} p={p} />)}</div>;
}
