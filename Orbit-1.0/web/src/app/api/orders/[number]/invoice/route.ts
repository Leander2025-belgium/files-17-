import { NextResponse } from "next/server";
import { findAccessibleOrder } from "@/lib/order-access";
import { ensureInvoice } from "@/lib/orders";
import { renderInvoicePdf } from "@/lib/invoice";
import { db } from "@/lib/db";
import { log, errMeta } from "@/lib/logger";

export const runtime = "nodejs";

export async function GET(_req: Request, { params }: { params: Promise<{ number: string }> }) {
  const { number } = await params;
  const order = await findAccessibleOrder(number);
  if (!order) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  try {
    const invoice = await ensureInvoice(order.id);
    const fresh = await db.order.findUniqueOrThrow({ where: { id: order.id }, include: { items: true } });
    const pdf = await renderInvoicePdf(fresh, invoice);
    return new NextResponse(new Uint8Array(pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="Orbit-${invoice.number}.pdf"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (e) {
    log.error("invoice.failed", { number, ...errMeta(e) });
    return NextResponse.json({ error: "INTERNAL" }, { status: 500 });
  }
}
