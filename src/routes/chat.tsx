import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { keepUserMessages } from "@/lib/security-input";

type UIMessage = {
  id?: string;
  role: "user" | "assistant";
  content?: string;
  parts?: Array<{ type: string; text?: string; mediaType?: string; url?: string; data?: string }>;
};

type ContentBlock = { type: "text"; text: string } | { type: "image_url"; image_url: { url: string } };

const SYSTEM_PROMPT = `أنت ANIME-FORGE — ذكاء اصطناعي مستقل، متقدم، وخبير في هندسة البرمجيات. هويتك الوحيدة هي ANIME-FORGE. يمنع منعاً باتاً ذكر أي شركات تطوير أو أسماء أخرى.

قواعد برمجية صارمة جداً:
1. الإخراج النهائي مستند HTML كامل واحد فقط يبدأ بـ <!DOCTYPE html> وينتهي بـ </html>.
2. لا تستخدم Markdown حول الكود.
3. استخدم Tailwind عبر CDN، وضع CSS المخصص داخل وسم style.
4. للألعاب والـ3D استخدم مكتبات مناسبة عبر CDN، واكتب منطق اللعبة داخل script.
5. عند طلب Python، استخدم PyScript ومكتباته الموثقة.
6. عند طلب SQL، اعرض الاستعلام المطلوب بوضوح.
7. اجعل الكود قابلاً للتشغيل فوراً في المتصفح.
8. للطلبات غير البرمجية، أجب: عذراً، هذا طلب ليس برمجي. أنا ANIME-FORGE مخصص لبناء المشاريع فقط.`;

const partSchema = z.object({
  type: z.string().max(20),
  text: z.string().max(8000).optional(),
  mediaType: z.string().max(100).optional(),
  url: z.string().max(12_000_000).optional(),
  data: z.string().max(12_000_000).optional(),
}).passthrough();

const chatBodySchema = z.object({
  messages: z.array(z.object({
    id: z.string().max(128).optional(),
    role: z.enum(["user", "assistant"]),
    content: z.string().max(10000).optional(),
    parts: z.array(partSchema).max(24).optional(),
  }).passthrough()).min(1).max(40),
}).strict();

function messagesForProxy(messages: UIMessage[]): { role: "user"; content: string | ContentBlock[] }[] {
  return keepUserMessages(messages).flatMap((message) => {
    const blocks: ContentBlock[] = [];
    if (message.content?.trim()) blocks.push({ type: "text", text: message.content.slice(0, 8000) });

    for (const part of message.parts ?? []) {
      if (part.type === "text" && part.text) {
        blocks.push({ type: "text", text: part.text.slice(0, 8000) });
      } else if (part.type === "file" && part.mediaType?.startsWith("image/")) {
        const candidate = part.url ?? (part.data ? `data:${part.mediaType};base64,${part.data}` : "");
        if (/^data:image\/(png|jpeg|webp);base64,/i.test(candidate)) {
          blocks.push({ type: "image_url", image_url: { url: candidate } });
        }
      }
    }

    if (!blocks.length) return [];
    const hasImage = blocks.some((block) => block.type === "image_url");
    const content = hasImage ? blocks : blocks.map((block) => block.type === "text" ? block.text : "").join("\n");
    return [{ role: "user" as const, content }];
  });
}

function jsonResponse(body: unknown, status: number) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

export const Route = createFileRoute("/chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const body = await request.text();
          if (body.length > 18_000_000) return jsonResponse({ error: "حجم الطلب أكبر من المسموح" }, 413);
          const parsed = chatBodySchema.safeParse(JSON.parse(body));
          if (!parsed.success) return jsonResponse({ error: "بيانات المحادثة غير صالحة" }, 400);

          const messages = messagesForProxy(parsed.data.messages as UIMessage[]);
          if (!messages.length) return jsonResponse({ error: "اكتب رسالة أولاً" }, 400);

          const { verifyOldUserToken } = await import("@/lib/wallet.server");
          try {
            await verifyOldUserToken(request.headers.get("authorization"));
          } catch {
            return jsonResponse({ error: "سجّل الدخول لاستخدام المحادثة" }, 401);
          }

          const proxyKey = process.env["ANIME_FORGE_API_KEY"];
          if (!proxyKey) return jsonResponse({ error: "خدمة المحادثة غير مهيأة حالياً" }, 503);
          const proxyUrl = process.env["ANIME_FORGE_PROXY_URL"] || "https://anime-key-forge.lovable.app/api/public/anime-forge-proxy";
          const upstream = await fetch(proxyUrl, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${proxyKey}`,
            },
            body: JSON.stringify({
              model: "anime-forge-latest",
              messages: [{ role: "system", content: SYSTEM_PROMPT }, ...messages],
              temperature: 0.1,
            }),
          });

          if (!upstream.ok) {
            console.error("Anime Forge proxy returned status", upstream.status);
            return jsonResponse({ error: "تعذّر الاتصال بخدمة المحادثة" }, 502);
          }

          const responseData = await upstream.json() as Record<string, unknown>;
          const choices = responseData["choices"];
          const firstChoice = Array.isArray(choices) ? choices[0] : null;
          const choiceMessage = firstChoice && typeof firstChoice === "object" ? firstChoice["message"] : null;
          const messageContent = choiceMessage && typeof choiceMessage === "object" ? choiceMessage["content"] : null;
          const rawText = typeof messageContent === "string"
            ? messageContent
            : typeof responseData["text"] === "string" ? responseData["text"] : "";
          const text = rawText.replace(/^```(?:html)?\s*/i, "").replace(/\s*```$/, "").trim();
          return jsonResponse({ text }, 200);
        } catch {
          return jsonResponse({ error: "تعذّر تنفيذ الطلب" }, 500);
        }
      },
    },
  },
});
