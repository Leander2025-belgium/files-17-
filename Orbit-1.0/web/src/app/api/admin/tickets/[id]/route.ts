import { z } from "zod";
import { route, ApiError } from "@/lib/api";
import { db } from "@/lib/db";
import { queueEmail, notify } from "@/lib/email";
import { cleanText } from "@/lib/security";
import { audit } from "@/lib/audit";

export const POST = route(
  { permission: "support.manage", body: z.object({ message: z.string().max(10_000).optional(), status: z.enum(["OPEN", "PENDING", "ANSWERED", "CLOSED"]).optional(), priority: z.enum(["LOW", "NORMAL", "HIGH"]).optional() }) },
  async ({ user, body, params }) => {
    const tk = await db.ticket.findUnique({ where: { id: params.id }, include: { user: true } });
    if (!tk) throw new ApiError(404, "NOT_FOUND");
    if (body.message?.trim()) {
      await db.ticketMessage.create({ data: { ticketId: tk.id, fromStaff: true, author: user!.name, body: cleanText(body.message, 10_000) } });
      await queueEmail("ticketReply", tk.email, { name: tk.name, number: tk.number, message: body.message }, tk.user?.locale ?? "nl");
      await notify(tk.userId, `Ticket ${tk.number}`, "Er is een nieuw antwoord van Orbit Support.", `/account/tickets/${tk.id}`);
    }
    await db.ticket.update({ where: { id: tk.id }, data: { status: body.status ?? (body.message ? "ANSWERED" : tk.status), priority: body.priority ?? tk.priority } });
    await audit("admin.ticket.update", { userId: user!.id, entity: "Ticket", entityId: tk.id });
    return { ok: true };
  },
);
