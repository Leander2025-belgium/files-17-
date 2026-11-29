"use client";
import { useRouter } from "next/navigation";
import { useI18n } from "@/components/i18n-provider";

export function StoreFilters({ categories, params }: { categories: { slug: string; name: string }[]; params: Record<string, string | undefined> }) {
  const { t } = useI18n();
  const router = useRouter();
  const sp = { get: (k: string) => params[k] ?? null, toString: () => new URLSearchParams(Object.entries(params).filter(([, v]) => v) as [string, string][]).toString() };
  const set = (k: string, v: string) => {
    const p = new URLSearchParams(sp.toString());
    if (v) p.set(k, v);
    else p.delete(k);
    router.replace(`/store${p.toString() ? `?${p}` : ""}`, { scroll: false });
  };
  const statuses = Object.entries(t.status);
  return (
    <form className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5" role="search" aria-label={t.shop.filters} onSubmit={(e) => e.preventDefault()}>
      <div className="lg:col-span-1">
        <label htmlFor="f-q" className="label">{t.common.search}</label>
        <input id="f-q" defaultValue={sp.get("q") ?? ""} onChange={(e) => set("q", e.target.value)} className="field !py-2.5" placeholder={t.common.search} maxLength={80} />
      </div>
      <div>
        <label htmlFor="f-cat" className="label">{t.shop.category}</label>
        <select id="f-cat" value={sp.get("category") ?? ""} onChange={(e) => set("category", e.target.value)} className="field !py-2.5">
          <option value="">{t.shop.allCategories}</option>
          {categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
        </select>
      </div>
      <div>
        <label htmlFor="f-status" className="label">{t.shop.availability}</label>
        <select id="f-status" value={sp.get("status") ?? ""} onChange={(e) => set("status", e.target.value)} className="field !py-2.5">
          <option value="">{t.shop.allStatuses}</option>
          <option value="orderable">{t.shop.orderableOnly}</option>
          {statuses.map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>
      <div>
        <label htmlFor="f-max" className="label">{t.shop.maxPrice}</label>
        <select id="f-max" value={sp.get("max") ?? ""} onChange={(e) => set("max", e.target.value)} className="field !py-2.5">
          <option value="">—</option>
          {[500, 1000, 2500, 5000, 15000, 100000].map((v) => <option key={v} value={v}>€ {v.toLocaleString("nl-BE")}</option>)}
        </select>
      </div>
      <div>
        <label htmlFor="f-sort" className="label">{t.shop.sort}</label>
        <select id="f-sort" value={sp.get("sort") ?? ""} onChange={(e) => set("sort", e.target.value)} className="field !py-2.5">
          <option value="">{t.shop.sortFeatured}</option>
          <option value="price-asc">{t.shop.sortPriceAsc}</option>
          <option value="price-desc">{t.shop.sortPriceDesc}</option>
          <option value="name">{t.shop.sortName}</option>
        </select>
      </div>
    </form>
  );
}
