import type { Metadata } from "next";
import { LinePage } from "@/components/site/line-page";
export const metadata: Metadata = { title: "Orbit Display", alternates: { canonical: "/display" } };
export default function Page() {
  return <LinePage category="display" heroSlug="orbit-display-ultra" bodyKey="displayBody" />;
}
