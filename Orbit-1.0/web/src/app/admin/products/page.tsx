import Link from "next/link";
import Image from "next/image";
import { requirePermission } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { productImage } from "@/lib/catalog";
import { formatMoney, marginPercent, grossToNet } from "@/lib/money";
import { getSetting } from "@/lib/settings";
import { isPurchasable } from "@/lib/status";
import { AdminHeader, Table, Td, Pill } from "@/components/admin/ui";

const STATUS_NL: Record<string, string> = { IN_DEVELOPMENT: "In ontwikkeling", COMING_SOON: "Binnenkort", WAITLIST: "Interesselijst", PREORDER: "Pre-order", IN_STOCK: "Op voorraad", SOLD_OUT: "Uitverkocht", DISCONTINUED: "Stopgezet", ON_REQUEST: "Op aanvraag" };

export default async function Products({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; category?: string }> }) {
  await requirePermission("products.manage");
  const sp = await searchParams;
  const bv = Number(await getSetting("shop.baseVatRate")) || 21;
  const products = await db.product.findMany({
    where: {
      ...(sp.q ? { OR: [{ name: { contains: sp.q, mode: "insensitive" } }, { sku: { contains: sp.q, mode: "insensitive" } }] } : {}),
      ...(sp.status && STATUS_NL[sp.status] ? { status: sp.status as never } : {}),
      ...(sp.category ? { category: { slug: sp.category } } : {}),
    },
    include: { category: true, media: { orderBy: { sortOrder: "asc" }, take: 1 }, _count: { select: { waitlist: true, options: true } } },
    orderBy: [{ category: { sortOrder: "asc" } }, { sortOrder: "asc" }],
  });
  const cats = await db.category.findMany({ orderBy: { sortOrder: "asc" } });
  return (
    <div>
      <AdminHeader title="Producten" description={`${products.length} producten. Alleen producten met status Pre-order of Op voorraad zijn bestelbaar.`} actions={<Link href="/admin/products/new" className="btn-primary btn-sm">Product toevoegen</Link>} />
      <form className="mb-4 flex flex-wrap gap-2">
        <input name="q" defaultValue={sp.q} placeholder="Zoek op naam of SKU" className="field !py-2 max-w-xs" aria-label="Zoeken" />
        <select name="status" defaultValue={sp.status ?? ""} className="field !py-2 max-w-[200px]" aria-label="Status"><option value="">Alle statussen</option>{Object.entries(STATUS_NL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <select name="category" defaultValue={sp.category ?? ""} className="field !py-2 max-w-[220px]" aria-label="Categorie"><option value="">Alle categorieën</option>{cats.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}</select>
        <button className="btn-secondary btn-sm">Filteren</button>
      </form>
      <Table head={["", "Product", "Status", "Prijs incl. btw", "Kostprijs", "Marge", "Voorraad", "Opties", "Interesse"]} empty={!products.length}>
        {products.map((p) => {
          const net = grossToNet(p.priceCents, bv);
          return (
            <tr key={p.id} className="hover:bg-surface/60">
              <Td><span className="relative block h-10 w-12"><Image src={productImage(p)} alt="" fill sizes="48px" className="object-contain" /></span></Td>
              <Td><Link href={`/admin/products/${p.id}`} className="font-medium hover:text-accent">{p.name}</Link><span className="block text-xs text-muted">{p.sku} — {p.category.name}</span></Td>
              <Td><Pill tone={isPurchasable(p) ? "ok" : p.status === "DISCONTINUED" ? "bad" : "neutral"}>{STATUS_NL[p.status]}</Pill></Td>
              <Td className="tabular-nums">{p.priceFrom ? "vanaf " : ""}{formatMoney(p.priceCents)}</Td>
              <Td className="tabular-nums">{p.costCents ? formatMoney(p.costCents) : <span className="text-muted">niet ingevuld</span>}</Td>
              <Td className="tabular-nums">{p.costCents ? `${marginPercent(net, p.costCents)}%` : "—"}</Td>
              <Td className={`tabular-nums ${p.status === "IN_STOCK" && p.stock <= p.lowStockAlert ? "text-amber-500" : ""}`}>{p.stock}</Td>
              <Td className="tabular-nums">{p._count.options}</Td>
              <Td className="tabular-nums">{p._count.waitlist}</Td>
            </tr>
          );
        })}
      </Table>
    </div>
  );
}
