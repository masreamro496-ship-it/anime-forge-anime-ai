import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

type SubmitInput = {
  prompt: string;
  startImagePath: string; // path inside gen-inputs (private) — we'll sign a URL
  endImagePath: string;
  startImageBucket?: string;
  endImageBucket?: string;
  durationSeconds: number;
};

type SubmitResult = {
  requestId: string;
  status: "processing" | "failed";
  message: string;
  taskId?: string;
};

const NOVITA_ENDPOINT = "https://api.novita.ai/v3/async/seedance-v1.5-pro-i2v";

export const submitNovitaVideo = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({
    prompt: z.string().trim().min(5).max(4000),
    startImagePath: z.string().min(1).max(500).refine((path) => !path.includes("..") && !path.startsWith("/")),
    endImagePath: z.string().min(1).max(500).refine((path) => !path.includes("..") && !path.startsWith("/")),
    startImageBucket: z.literal("gen-inputs").optional(),
    endImageBucket: z.literal("gen-inputs").optional(),
    durationSeconds: z.number().int().min(1).max(15),
  }).strict().parse(input))
  .handler(async ({ data, context }): Promise<SubmitResult> => {
    const { supabase } = context;
    const ownerPrefix = `${context.userId}/`;
    if (!data.startImagePath.startsWith(ownerPrefix) || !data.endImagePath.startsWith(ownerPrefix)) {
      throw new Error("يمكن استخدام الصور التي رفعتها إلى حسابك فقط");
    }
    const apiKey = process.env["NOVITA_API_KEY"];
    if (!apiKey) throw new Error("خدمة إنشاء الفيديو غير مهيأة حالياً");

    // RLS only signs files the authenticated user can read.
    let imageUrl: string | undefined;
    try {
      const { data: signed } = await supabase.storage
        .from(data.startImageBucket ?? "gen-inputs")
        .createSignedUrl(data.startImagePath, 60 * 60);
      imageUrl = signed?.signedUrl;
    } catch {
      imageUrl = undefined;
    }
    if (!imageUrl) throw new Error("تعذّر الوصول إلى صورة البداية الخاصة بك");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    type NovitaRpcClient = {
      rpc: (name: string, args: Record<string, string | number>) => Promise<{
        data: unknown;
        error: { message: string } | null;
      }>;
    };
    const adminDb = supabaseAdmin as unknown as NovitaRpcClient;
    const { data: reservedId, error: reserveError } = await adminDb.rpc("reserve_novita_video", {
      _uid: context.userId,
      _prompt: data.prompt,
      _start_image: data.startImagePath,
      _end_image: data.endImagePath,
      _duration: data.durationSeconds,
    });
    if (reserveError) {
      if (reserveError.message.includes("insufficient_credits")) {
        throw new Error("تحتاج إلى 25 كريدت لبدء إنشاء الفيديو");
      }
      throw new Error("تعذّر حجز الكريدت لطلب الفيديو");
    }
    if (typeof reservedId !== "string") throw new Error("تعذّر إنشاء طلب الفيديو");

    // Map duration to Novita allowed values (5 or 10 commonly; clamp)
    const novitaDuration = data.durationSeconds <= 5 ? 5 : data.durationSeconds <= 8 ? 8 : 10;

    let status: "processing" | "failed" = "failed";
    let taskId: string | undefined;
    let adminNotes = "";

    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 30_000);
      let resp: Response;
      try {
        resp = await fetch(NOVITA_ENDPOINT, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            fps: 24,
            seed: 42,
            image: imageUrl,
            ratio: "adaptive",
            prompt: data.prompt,
            duration: novitaDuration,
            watermark: false,
            resolution: "720p",
            camera_fixed: false,
            service_tier: "default",
            generate_audio: true,
            execution_expires_after: 172800,
          }),
          signal: controller.signal,
        });
      } finally {
        clearTimeout(timer);
      }

      if (!resp.ok) {
        adminNotes = `Novita request failed (${resp.status})`;
      } else {
        try {
          const json = await resp.json() as { task_id?: string; task?: { task_id?: string }; id?: string };
          taskId = json.task_id ?? json.task?.task_id ?? json.id;
          if (taskId) status = "processing";
          else adminNotes = "Novita returned no task identifier";
        } catch {
          adminNotes = "Novita returned an unreadable response";
        }
      }
    } catch {
      adminNotes = "Novita request failed";
    }

    const { error: finalizeError } = await adminDb.rpc("finalize_novita_video", {
      _uid: context.userId,
      _request_id: reservedId,
      _provider_task_id: taskId ?? "",
      _status: status,
      _admin_notes: adminNotes || "",
    });
    if (finalizeError) {
      console.error("Novita request finalization failed", finalizeError.message);
      throw new Error("تم استلام الطلب لكن تعذّر تحديث حالته؛ تواصل مع الإدارة");
    }

    return {
      requestId: reservedId,
      status,
      taskId,
      message:
        status === "processing"
          ? "جار العمل — سيتم تجهيز الفيديو خلال دقائق"
          : "فشل الطلب وتم إرجاع الكريدت، حاول مرة أخرى",
    };
  });
