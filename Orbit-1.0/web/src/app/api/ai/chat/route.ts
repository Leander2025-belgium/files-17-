import { z } from "zod";
import { route, ApiError } from "@/lib/api";
import { getAiProvider } from "@/lib/ai/provider";
import { log } from "@/lib/logger";

export const POST = route(
  {
    body: z.object({
      module: z.enum(["chat", "code", "create", "voice", "search", "memory", "agent", "docs", "control"]),
      locale: z.string().max(5).default("nl"),
      messages: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(2000) })).min(1).max(12),
    }),
    rate: { limit: 20, windowMs: 60_000 },
  },
  async ({ body }) => {
    const provider = getAiProvider();
    try {
      const reply = await provider.chat(body.messages, { module: body.module, locale: body.locale });
      return { reply, provider: provider.id };
    } catch (e) {
      log.warn("ai.provider_error", { provider: provider.id, error: String(e) });
      throw new ApiError(502, "AI_UNAVAILABLE");
    }
  },
);
