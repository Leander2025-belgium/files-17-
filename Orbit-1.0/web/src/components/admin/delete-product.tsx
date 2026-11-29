"use client";
import { useRouter } from "next/navigation";
import { api } from "@/lib/client";

export function DeleteProduct({ id }: { id: string }) {
  const router = useRouter();
  return (
    <button type="button" className="btn border border-red-500/40 text-red-500 btn-sm hover:bg-red-500/10" onClick={async () => {
      if (!confirm("Dit product definitief verwijderen?")) return;
      const r = await api(`/api/admin/products/${id}`, undefined, "DELETE");
      if (r.ok) { router.push("/admin/products"); router.refresh(); }
      else alert(r.error === "HAS_ORDERS" ? "Dit product heeft bestellingen. Zet de status op ‘Niet meer beschikbaar’ in plaats van te verwijderen." : `Fout: ${r.error}`);
    }}>Verwijderen</button>
  );
}
