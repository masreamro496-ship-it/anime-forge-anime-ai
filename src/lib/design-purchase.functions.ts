import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

type PurchaseRpcClient = {
  rpc: (name: string, args: Record<string, string>) => Promise<{
    data: unknown;
    error: { message: string } | null;
  }>;
};

export const purchaseDesignWithCredits = createServerFn({ method: "POST" })
  .inputValidator((input) => z.object({ listingId: z.string().uuid() }).strict().parse(input))
  .handler(async ({ data }) => {
    const { requireOldUser } = await import("./wallet.server");
    const { userId } = await requireOldUser().catch(() => {
      throw new Error("سجّل دخولك أولاً");
    });
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const db = supabaseAdmin as unknown as PurchaseRpcClient;
    const { data: result, error } = await db.rpc("lv_purchase_design", {
      _uid: userId,
      _listing_id: data.listingId,
    });

    if (error) {
      const message = error.message.toLowerCase();
      if (message.includes("insufficient_credits")) throw new Error("رصيدك من الكريدت مش كافي");
      if (message.includes("listing_not_available")) throw new Error("التصميم غير متاح حالياً");
      if (message.includes("cannot_buy_own_listing")) throw new Error("لا يمكنك شراء تصميمك الخاص");
      throw new Error("تعذّر إتمام الشراء الآن");
    }

    if (!result || typeof result !== "object" || !("purchase_id" in result) || typeof result.purchase_id !== "string") {
      throw new Error("تعذّر تأكيد عملية الشراء");
    }
    const copiedProjectId = "copied_project_id" in result && typeof result.copied_project_id === "string"
      ? result.copied_project_id
      : null;
    return { purchaseId: result.purchase_id, copiedProjectId };
  });