import { createServerFn } from "@tanstack/react-start";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

// كل الاتصال بالداتابيز هنا بصلاحية السيرفر (القاعدة الأولى)
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabaseAdmin as any;

const REQUESTS_TABLE = "lv_purchase_requests";
const PROOF_BUCKET = "payment-proofs";
const REVIEW_FUNCTION = "lv_review_purchase";

export type RequestStatus = "pending" | "approved" | "rejected";

export type AdminRequest = {
  id: string;
  user_id: string | null;
  user_email: string | null;
  credits: number | null;
  amount_egp: number | null;
  method: string | null;
  transaction_number: string | null;
  proof_url: string | null;
  status: string;
  admin_note: string | null;
  created_at: string | null;
};

/* ---------- كلمة سر الأدمن (بتتفحص على السيرفر بس) ---------- */

let failedAttempts = 0;
let lockedUntil = 0;

function safeEqual(a: string, b: string) {
  let diff = a.length ^ b.length;
  const len = Math.max(a.length, b.length);
  for (let i = 0; i < len; i += 1) {
    diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  }
  return diff === 0;
}

function assertAdmin(password: unknown) {
  const now = Date.now();
  if (now < lockedUntil) {
    throw new Error("محاولات غلط كتير، استنى دقيقة وجرّب تاني");
  }

  // الكلمة الافتراضية hhnow — تقدر تغيّرها من غير تعديل الكود
  // بإضافة سر اسمه ADMIN_PANEL_PASSWORD في إعدادات المشروع
  const expected = (process.env.ADMIN_PANEL_PASSWORD || "hhnow").trim().toLowerCase();
  const given = typeof password === "string" ? password.trim().toLowerCase() : "";

  if (!safeEqual(given, expected)) {
    failedAttempts += 1;
    if (failedAttempts >= 5) {
      lockedUntil = now + 60_000;
      failedAttempts = 0;
    }
    throw new Error("كلمة السر غلط");
  }
  failedAttempts = 0;
}

/* ---------- أدوات مساعدة ---------- */

type Row = Record<string, unknown>;

function firstValue(row: Row, keys: string[]): unknown {
  for (const key of keys) {
    const value = row[key];
    if (value !== undefined && value !== null && value !== "") return value;
  }
  return null;
}

function toStr(value: unknown): string | null {
  return value === null || value === undefined ? null : String(value);
}

function toNum(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

async function resolveProofUrl(value: string | null): Promise<string | null> {
  if (!value) return null;
  if (/^https?:\/\//i.test(value)) return value;
  const path = value.replace(new RegExp(`^${PROOF_BUCKET}/`), "");
  const { data } = await db.storage.from(PROOF_BUCKET).createSignedUrl(path, 3600);
  return (data?.signedUrl as string | undefined) ?? null;
}

/* ---------- الدوال ---------- */

// تسجيل دخول الأدمن (تحقق من كلمة السر)
export const adminLogin = createServerFn({ method: "POST" })
  .inputValidator((d: { password: string }) => d)
  .handler(async ({ data }) => {
    assertAdmin(data.password);
    return { ok: true as const };
  });

// عدد الطلبات الجديدة (للتنبيه في الصفحة الرئيسية)
export const adminCountPending = createServerFn({ method: "POST" })
  .inputValidator((d: { password: string }) => d)
  .handler(async ({ data }) => {
    assertAdmin(data.password);
    const { count, error } = await db
      .from(REQUESTS_TABLE)
      .select("id", { count: "exact", head: true })
      .eq("status", "pending");
    if (error) {
      console.error("adminCountPending failed:", error);
      throw new Error(`تعذر عدّ الطلبات: ${error.message}`);
    }
    return (count as number | null) ?? 0;
  });

// قائمة الطلبات حسب الحالة
export const adminListRequests = createServerFn({ method: "POST" })
  .inputValidator((d: { password: string; status: RequestStatus }) => d)
  .handler(async ({ data }) => {
    assertAdmin(data.password);
    if (!["pending", "approved", "rejected"].includes(data.status)) {
      throw new Error("حالة غير صالحة");
    }

    const { data: rows, error } = await db
      .from(REQUESTS_TABLE)
      .select("*")
      .eq("status", data.status)
      .order("created_at", { ascending: false })
      .limit(100);

    if (error) {
      console.error("adminListRequests failed:", error);
      throw new Error(error.message);
    }

    const result: AdminRequest[] = await Promise.all(
      ((rows ?? []) as Row[]).map(async (row) => {
        const proofRaw = toStr(
          firstValue(row, ["proof_path", "receipt_path", "proof_url", "receipt_url", "screenshot_path", "image_path"]),
        );
        return {
          id: String(row.id),
          user_id: toStr(firstValue(row, ["user_id"])),
          user_email: toStr(firstValue(row, ["user_email", "email"])),
          credits: toNum(firstValue(row, ["credits", "credit_amount", "credits_amount", "package_credits"])),
          amount_egp: toNum(firstValue(row, ["amount_egp", "price_egp", "amount", "price"])),
          method: toStr(firstValue(row, ["method", "payment_method"])),
          transaction_number: toStr(
            firstValue(row, ["transaction_number", "transaction_id", "tx_number", "reference", "reference_number"]),
          ),
          proof_url: await resolveProofUrl(proofRaw),
          status: String(row.status ?? data.status),
          admin_note: toStr(firstValue(row, ["admin_note", "note"])),
          created_at: toStr(firstValue(row, ["created_at"])),
        };
      }),
    );

    return result;
  });

// قبول أو رفض طلب (القبول بيضيف الكريديت تلقائياً عن طريق الدالة)
export const adminReviewRequest = createServerFn({ method: "POST" })
  .inputValidator((d: { password: string; requestId: string; approve: boolean; note?: string | null }) => d)
  .handler(async ({ data }) => {
    assertAdmin(data.password);
    if (!data.requestId) throw new Error("طلب غير صالح");
    if (typeof data.approve !== "boolean") throw new Error("قرار غير صالح");

    // أسماء المعاملات هنا لو الدالة عندك بتستقبل أسماء مختلفة عدّلها
    const { error } = await db.rpc(REVIEW_FUNCTION, {
      p_request_id: data.requestId,
      p_approve: data.approve,
      p_note: data.note?.trim() || null,
    });

    if (error) {
      console.error("adminReviewRequest failed:", error);
      if (error.code === "PGRST202") {
        throw new Error("الدالة lv_review_purchase مش بنفس أسماء المعاملات المتوقعة، ابعت أسماء معاملاتها");
      }
      throw new Error(`فشل ${data.approve ? "القبول" : "الرفض"}: ${error.message}`);
    }

    return { ok: true as const };
  });
