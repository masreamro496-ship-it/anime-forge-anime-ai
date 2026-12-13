import { createServerFn } from "@tanstack/react-start";
import { lovableDb } from "@/lib/wallet.server";

// كل الاتصال بالداتابيز هنا عبر Lovable Cloud بمعالج keyedFetch الصحيح
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function getDb(): any {
  return lovableDb();
}

const REQUESTS_TABLE = "lv_purchase_requests";
const PROOF_BUCKET = "payment-proofs";
const REVIEW_FUNCTION = "lv_review_purchase";

const CREDITS_STEP = 50;
const PRICE_PER_STEP_EGP = 10;
const MAX_CREDITS = 5000;
const MAX_PROOF_SIZE = 5 * 1024 * 1024; // 5MB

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

export type SubmitPurchaseInput = {
  userId: string;
  userEmail: string | null;
  credits: number;
  method: "vodafone_cash" | "we_pay";
  transactionNumber: string;
  fileBase64: string;
  fileType: string;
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

function base64ToUint8Array(base64: string): Uint8Array {
  const clean = base64.includes(",") ? base64.split(",")[1] : base64;
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function resolveProofUrl(value: string | null): Promise<string | null> {
  if (!value) return null;
  if (/^https?:\/\//i.test(value)) return value;
  const db = getDb();
  const path = value.replace(new RegExp(`^${PROOF_BUCKET}/`), "");
  const { data } = await db.storage.from(PROOF_BUCKET).createSignedUrl(path, 3600);
  return (data?.signedUrl as string | undefined) ?? null;
}

/* ---------- دوال المستخدمين (إرسال طلب شراء كريديت) ---------- */

export const submitCreditPurchaseRequest = createServerFn({ method: "POST" })
  .inputValidator((d: SubmitPurchaseInput) => d)
  .handler(async ({ data }) => {
    const userId = typeof data.userId === "string" ? data.userId.trim() : "";
    if (!userId) {
      throw new Error("لازم تسجّل دخولك الأول.");
    }

    const credits = Number(data.credits);
    if (
      !Number.isInteger(credits) ||
      credits < CREDITS_STEP ||
      credits > MAX_CREDITS ||
      credits % CREDITS_STEP !== 0
    ) {
      throw new Error(`عدد الكريديت لازم يكون من مضاعفات ${CREDITS_STEP}.`);
    }

    if (data.method !== "vodafone_cash" && data.method !== "we_pay") {
      throw new Error("طريقة الدفع غير صحيحة.");
    }

    const txn = typeof data.transactionNumber === "string" ? data.transactionNumber.trim() : "";
    if (txn.length < 4 || txn.length > 40) {
      throw new Error("اكتب رقم العملية صح (من 4 إلى 40 حرف/رقم).");
    }

    if (!data.fileBase64 || !data.fileType || !data.fileType.startsWith("image/")) {
      throw new Error("لازم ترفع صورة التحويل.");
    }

    const fileBytes = base64ToUint8Array(data.fileBase64);
    if (fileBytes.byteLength === 0 || fileBytes.byteLength > MAX_PROOF_SIZE) {
      throw new Error("حجم الصورة غير صالح (الحد الأقصى 5MB).");
    }

    const db = getDb();
    const ext = (data.fileType.split("/")[1] || "jpg").replace(/[^a-z0-9]/gi, "").toLowerCase() || "jpg";
    const proofPath = `${userId}/${Date.now()}.${ext}`;
    const amountEgp = (credits / CREDITS_STEP) * PRICE_PER_STEP_EGP;

    const { error: uploadError } = await db.storage
      .from(PROOF_BUCKET)
      .upload(proofPath, fileBytes, { contentType: data.fileType, upsert: false });

    if (uploadError) {
      console.error("Server upload proof failed:", uploadError);
      throw new Error(`فشل رفع صورة الإيصال: ${uploadError.message}`);
    }

    // بدائل أسماء الأعمدة في حال اختلافها داخل جدول lv_purchase_requests
    const columnAliases: Record<string, string[]> = {
      user_email: ["email"],
      credits: ["credit_amount", "credits_amount", "package_credits"],
      amount_egp: ["price_egp", "amount", "price"],
      method: ["payment_method"],
      transaction_number: ["transaction_id", "tx_number", "reference", "reference_number"],
      proof_path: ["receipt_path", "proof_url", "receipt_url", "screenshot_path", "image_path"],
    };
    const optionalColumns = new Set(["user_email", "email"]);

    const payload: Record<string, unknown> = {
      user_id: userId,
      ...(data.userEmail?.trim() ? { user_email: data.userEmail.trim() } : {}),
      credits,
      amount_egp: amountEgp,
      method: data.method,
      transaction_number: txn,
      proof_path: proofPath,
      status: "pending",
    };

    let insertError: { code?: string; message?: string } | null = null;

    for (let attempt = 0; attempt < 10; attempt += 1) {
      const res = await db.from(REQUESTS_TABLE).insert(payload);
      insertError = res.error;
      if (!insertError) break;

      const missingColMatch = insertError.message?.match(/Could not find the '([^']+)' column/);
      const missingCol = missingColMatch?.[1];
      if (!missingCol || !(missingCol in payload)) break;

      const value = payload[missingCol];
      delete payload[missingCol];

      const nextAlias = columnAliases[missingCol]?.shift();
      if (nextAlias) {
        payload[nextAlias] = value;
      } else if (!optionalColumns.has(missingCol)) {
        break;
      }
    }

    if (insertError) {
      await db.storage.from(PROOF_BUCKET).remove([proofPath]);
      if (insertError.code === "23505") {
        throw new Error("رقم العملية ده اتسجّل قبل كده. راجع الرقم أو كلّم الإدارة.");
      }
      console.error("Server insert request failed:", insertError);
      throw new Error(`فشل تسجيل الطلب: ${insertError.message}`);
    }

    return { ok: true as const };
  });

/* ---------- دوال الإدارة ---------- */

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
    const db = getDb();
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

    const db = getDb();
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

    const db = getDb();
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
