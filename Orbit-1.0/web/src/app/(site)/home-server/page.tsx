import type { Metadata } from "next";
import { LinePage } from "@/components/site/line-page";
export const metadata: Metadata = { title: "Orbit Home Server", alternates: { canonical: "/home-server" } };
export default function Page() {
  return <LinePage category="home-server" heroSlug="orbit-home-pro" bodyKey="homeServerBody" />;
}
