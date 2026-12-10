import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export const submitGokuVoiceRequest = createServerFn({ method: "POST" })
  .inputValidator((input) => z.object({ prompt: z.string().trim().min(5).max(4000) }).strict().parse(input))
  .handler(async ({ data }) => {
    const { requireOldUser, lovableDb } = await import("./wallet.server");
    const identity = await requireOldUser();
    const db = lovableDb();
    const { data: requestId, error } = await db.rpc("submit_goku_voice_request", {
      _uid: identity.userId,
      _prompt: data.prompt,
    });
    if (error) {
      if (error.message.includes("pro_membership_required")) {
        throw new Error("استنساخ صوت غوكو متاح لأعضاء PRO فقط");
      }
      if (error.message.includes("insufficient_credits")) {
        throw new Error("رصيدك غير كافٍ. تحتاج إلى 10 كريدت");
      }
      throw new Error("تعذّر إرسال الطلب، حاول مرة أخرى");
    }
    if (typeof requestId !== "string") throw new Error("تعذّر إنشاء الطلب");
    return { requestId };
  });