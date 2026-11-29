import { requirePermission } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { can } from "@/lib/rbac";
import { getSetting } from "@/lib/settings";
import { AdminHeader } from "@/components/admin/ui";
import { ProductEditor } from "@/components/admin/product-editor";

export default async function NewProduct() {
  const user = await requirePermission("products.manage");
  const cats = await db.category.findMany({ orderBy: { sortOrder: "asc" } });
  return (
    <div>
      <AdminHeader title="Nieuw product" description="Nieuwe producten starten standaard met de status ‘In ontwikkeling’." />
      <ProductEditor
        product={{ slug: "", sku: "", name: "", tagline: "", description: "", categoryId: cats[0]?.id ?? "", status: "IN_DEVELOPMENT", priceCents: 0, priceFrom: false, costCents: 0, compareAtCents: null, stock: 0, lowStockAlert: 3, specs: [], ports: [], dimensions: null, weight: null, warranty: null, layout: "standard", render: "generic", featured: false, sortOrder: 0, seoTitle: null, seoDescription: null, isConcept: true, quoteOnly: false, translations: {} }}
        categories={cats.map((c) => ({ id: c.id, name: c.name }))} options={[]} media={[]} allProducts={[]} compatible={[]} canPrice={can(user.role, "pricing.manage")} baseVat={Number(await getSetting("shop.baseVatRate")) || 21}
      />
    </div>
  );
}
