import Link from "next/link";
import { notFound } from "next/navigation";
import { requirePermission } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { can } from "@/lib/rbac";
import { getSetting } from "@/lib/settings";
import { AdminHeader } from "@/components/admin/ui";
import { ProductEditor, type ProductData } from "@/components/admin/product-editor";
import { DeleteProduct } from "@/components/admin/delete-product";

export default async function EditProduct({ params }: { params: Promise<{ id: string }> }) {
  const user = await requirePermission("products.manage");
  const { id } = await params;
  const p = await db.product.findUnique({ where: { id }, include: { options: { orderBy: [{ sortOrder: "asc" }] }, media: { orderBy: { sortOrder: "asc" } }, compatibleTo: { select: { id: true } } } });
  if (!p) notFound();
  const [cats, all] = await Promise.all([db.category.findMany({ orderBy: { sortOrder: "asc" } }), db.product.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } })]);
  const data: ProductData = {
    id: p.id, slug: p.slug, sku: p.sku, name: p.name, tagline: p.tagline, description: p.description, categoryId: p.categoryId, status: p.status,
    priceCents: p.priceCents, priceFrom: p.priceFrom, costCents: p.costCents, compareAtCents: p.compareAtCents, stock: p.stock, lowStockAlert: p.lowStockAlert,
    specs: p.specs as ProductData["specs"], ports: p.ports as string[], dimensions: p.dimensions, weight: p.weight, warranty: p.warranty, layout: p.layout, render: p.render,
    featured: p.featured, sortOrder: p.sortOrder, seoTitle: p.seoTitle, seoDescription: p.seoDescription, isConcept: p.isConcept, quoteOnly: p.quoteOnly,
    translations: p.translations as ProductData["translations"],
  };
  return (
    <div>
      <AdminHeader title={p.name} description={`${p.sku} — laatst gewijzigd ${p.updatedAt.toLocaleString("nl-BE")}`} actions={<><Link href={`/products/${p.slug}`} className="btn-secondary btn-sm" target="_blank">Bekijk op website</Link><DeleteProduct id={p.id} /></>} />
      <ProductEditor product={data} categories={cats.map((c) => ({ id: c.id, name: c.name }))} options={p.options.map((o) => ({ id: o.id, group: o.group, name: o.name, description: o.description, priceDelta: o.priceDelta, costDelta: o.costDelta, isDefault: o.isDefault, available: o.available, swatch: o.swatch }))}
        media={p.media.map((m) => ({ id: m.id, type: m.type, url: m.url, alt: m.alt }))} allProducts={all} compatible={p.compatibleTo.map((c) => c.id)} canPrice={can(user.role, "pricing.manage")} baseVat={Number(await getSetting("shop.baseVatRate")) || 21} />
    </div>
  );
}
