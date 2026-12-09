import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Coins,
  Copy,
  Crown,
  LogIn,
  Sparkles,
  Upload,
} from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/subscriptions")({
  head: () => ({
    meta: [
      { title: "اشتراكات وباقات كريديت | انمي فورج" },
      {
        name: "description",
        content: "اشتري كريديت انمي فورج: كل 50 كريديت بـ 10 جنيه، الدفع عبر فودافون كاش أو WE Pay.",
      },
    ],
    links: [{ rel: "canonical", href: "https://anime-forge-anime-ai.lovable.app/subscriptions" }],
  }),
  component: SubscriptionsPage,
});

/* =========================================================
   ✏️ إعدادات الشراء — عدّلها من هنا بس
   ========================================================= */

const CREDITS_STEP = 50; // كل 50 كريديت
const PRICE_PER_STEP_EGP = 10; // = 10 جنيه
const MAX_CREDITS = 5000;
const QUICK_AMOUNTS = [50, 100, 250, 500, 1000];
const MAX_PROOF_SIZE = 5 * 1024 * 1024; // 5MB

type PaymentMethod = "vodafone_cash" | "we_pay";

const PAYMENT_METHODS: { id: PaymentMethod; label: string; number: string }[] = [
  { id: "vodafone_cash", label: "فودافون كاش", number: "01080390782" },
  { id: "we_pay", label: "WE Pay", number: "01557190809" },
];

const PROOF_BUCKET = "payment-proofs";
const REQUESTS_TABLE = "credit_purchase_requests";

function SubscriptionsPage() {
  const { user } = useAuth();

  const [creditsInput, setCreditsInput] = useState("50");
  const [method, setMethod] = useState<PaymentMethod>("vodafone_cash");
  const [transactionNumber, setTransactionNumber] = useState("");
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [proofPreview, setProofPreview] = useState<string | null>(null);
  const [copiedNumber, setCopiedNumber] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<{ credits: number; amount: number } | null>(null);

  const credits = Number.parseInt(creditsInput, 10);
  const creditsValid =
    Number.isInteger(credits) && credits >= CREDITS_STEP && credits <= MAX_CREDITS && credits % CREDITS_STEP === 0;
  const amount = creditsValid ? (credits / CREDITS_STEP) * PRICE_PER_STEP_EGP : 0;

  const selectedMethod = useMemo(() => PAYMENT_METHODS.find((m) => m.id === method)!, [method]);

  // معاينة صورة الإيصال + تنظيف الرابط المؤقت
  useEffect(() => {
    if (!proofFile) {
      setProofPreview(null);
      return;
    }
    const url = URL.createObjectURL(proofFile);
    setProofPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [proofFile]);

  async function copyNumber(number: string) {
    try {
      await navigator.clipboard.writeText(number);
      setCopiedNumber(number);
      window.setTimeout(() => setCopiedNumber((current) => (current === number ? null : current)), 1800);
    } catch {
      setError("مقدرناش ننسخ الرقم، انسخه يدوياً.");
    }
  }

  function handleFileChange(file: File | null) {
    setError(null);
    if (!file) {
      setProofFile(null);
      return;
    }
    if (!file.type.startsWith("image/")) {
      setError("لازم ترفع صورة (سكرين شوت التحويل).");
      return;
    }
    if (file.size > MAX_PROOF_SIZE) {
      setError("حجم الصورة كبير — الحد الأقصى 5MB.");
      return;
    }
    setProofFile(file);
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    if (!user) return;
    if (!creditsValid) {
      setError(`عدد الكريديت لازم يكون من مضاعفات ${CREDITS_STEP} (من ${CREDITS_STEP} إلى ${MAX_CREDITS}).`);
      return;
    }
    const txn = transactionNumber.trim();
    if (txn.length < 4 || txn.length > 40) {
      setError("اكتب رقم العملية صح (من 4 إلى 40 حرف/رقم).");
      return;
    }
    if (!proofFile) {
      setError("لازم ترفع صورة التحويل.");
      return;
    }

    setSubmitting(true);

    // الجداول الجديدة مش في types الـ Supabase الحالية لحد ما تتولّد من جديد
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const db = supabase as any;

    const ext = (proofFile.type.split("/")[1] || "jpg").replace(/[^a-z0-9]/gi, "").toLowerCase() || "jpg";
    const proofPath = `${user.id}/${Date.now()}.${ext}`;

    try {
      const { error: uploadError } = await db.storage
        .from(PROOF_BUCKET)
        .upload(proofPath, proofFile, { contentType: proofFile.type, upsert: false });
      if (uploadError) throw uploadError;

      const { error: insertError } = await db.from(REQUESTS_TABLE).insert({
        user_id: user.id,
        user_email: user.email ?? null,
        credits,
        amount_egp: amount,
        method,
        transaction_number: txn,
        proof_path: proofPath,
        status: "pending",
      });

      if (insertError) {
        // نمسح الصورة لو الطلب ما اتسجلش
        await db.storage.from(PROOF_BUCKET).remove([proofPath]);
        if (insertError.code === "23505") {
          setError("رقم العملية ده اتسجّل قبل كده. راجع الرقم أو كلّم الإدارة.");
          return;
        }
        throw insertError;
      }

      setSubmitted({ credits, amount });
      setTransactionNumber("");
      setProofFile(null);
    } catch (err) {
      console.error("credit purchase request failed:", err);
      const detail = (err as { message?: string } | null)?.message;
      setError(`حصلت مشكلة وإحنا بنبعت الطلب. جرّب تاني بعد شوية.${detail ? ` (${detail})` : ""}`);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-50 border-b border-border/50 bg-background/60 backdrop-blur-md">
        <div className="container mx-auto flex items-center justify-between px-4 py-4">
          <Link to="/" className="flex items-center gap-2">
            <Sparkles className="h-6 w-6 text-gold" />
            <span className="text-xl font-black text-gradient-gold">انمي فورج</span>
          </Link>
          <Link
            to="/"
            className="flex items-center gap-1 rounded-lg border border-border bg-card px-3 py-2 text-xs font-bold"
          >
            الرئيسية <ArrowRight className="h-3.5 w-3.5 rotate-180" />
          </Link>
        </div>
      </header>

      <main className="container mx-auto max-w-2xl px-4 py-8">
        <section className="text-center">
          <Crown className="mx-auto h-12 w-12 text-gold" />
          <h1 className="mt-3 text-3xl font-black text-gradient-gold md:text-4xl">اشتراكات وباقات كريديت</h1>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground md:text-base">
            كل <b className="text-gold">{CREDITS_STEP} كريديت</b> بـ <b className="text-gold">{PRICE_PER_STEP_EGP} جنيه</b>{" "}
            — حوّل المبلغ، ارفع صورة التحويل، وطلبك بيروح للإدارة مباشرة.
          </p>
        </section>

        {submitted && (
          <div
            aria-live="polite"
            className="mt-6 rounded-2xl border-2 border-emerald-500/70 bg-emerald-500/10 p-5 text-center"
          >
            <CheckCircle2 className="mx-auto h-9 w-9 text-emerald-400" />
            <p className="mt-2 text-base font-black text-emerald-400">اتبعت طلبك للإدارة ✅</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {submitted.credits} كريديت · {submitted.amount} جنيه — الإدارة هتراجع العملية وتتضاف الكريديت لحسابك بعد التأكيد.
            </p>
            <button
              type="button"
              onClick={() => setSubmitted(null)}
              className="mt-3 rounded-xl border border-emerald-500/60 px-4 py-2 text-xs font-black text-emerald-300"
            >
              طلب جديد
            </button>
          </div>
        )}

        {!submitted && !user && (
          <div className="mt-6 rounded-2xl border-2 border-gold bg-gold/10 p-6 text-center">
            <p className="text-base font-black">سجّل دخولك الأول عشان تقدر تشتري كريديت</p>
            <Link
              to="/login"
              search={{ redirect: "/subscriptions" }}
              className="mt-4 inline-flex items-center gap-2 rounded-2xl bg-gradient-gold px-6 py-3 text-sm font-black text-gold-foreground shadow-gold"
            >
              <LogIn className="h-4 w-4" /> تسجيل الدخول
            </Link>
          </div>
        )}

        {!submitted && user && (
          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            {/* 1) عدد الكريديت */}
            <div className="rounded-2xl border border-border bg-card p-5">
              <h2 className="flex items-center gap-2 text-base font-black">
                <Coins className="h-5 w-5 text-gold" /> 1) اختار عدد الكريديت
              </h2>

              <div className="mt-3 flex flex-wrap gap-2">
                {QUICK_AMOUNTS.map((value) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setCreditsInput(String(value))}
                    aria-pressed={credits === value}
                    className={`rounded-xl border-2 px-4 py-2 text-sm font-black transition-colors ${
                      credits === value
                        ? "border-gold bg-gold/20 text-gold"
                        : "border-border bg-background/40 text-foreground hover:border-gold/60"
                    }`}
                  >
                    {value}
                  </button>
                ))}
              </div>

              <label className="mt-4 block text-xs font-bold text-muted-foreground" htmlFor="credits">
                أو اكتب العدد (مضاعفات {CREDITS_STEP})
              </label>
              <input
                id="credits"
                inputMode="numeric"
                value={creditsInput}
                onChange={(e) => setCreditsInput(e.target.value.replace(/\D/g, "").slice(0, 5))}
                className="mt-1 w-full rounded-xl border border-border bg-background/60 px-4 py-3 text-base font-black outline-none focus:border-gold"
                placeholder="مثال: 150"
              />
              {!creditsValid && creditsInput !== "" && (
                <p className="mt-1 text-xs font-bold text-red-400">
                  العدد لازم يكون من مضاعفات {CREDITS_STEP} (من {CREDITS_STEP} إلى {MAX_CREDITS}).
                </p>
              )}

              <div className="mt-4 flex items-center justify-between rounded-xl border border-gold/50 bg-gold/10 px-4 py-3">
                <span className="text-sm font-bold">المبلغ المطلوب</span>
                <span className="text-xl font-black text-gradient-gold">{creditsValid ? `${amount} جنيه` : "—"}</span>
              </div>
            </div>

            {/* 2) طريقة الدفع */}
            <div className="rounded-2xl border border-border bg-card p-5">
              <h2 className="text-base font-black">2) حوّل المبلغ</h2>
              <div className="mt-3 grid grid-cols-2 gap-2" role="group" aria-label="طريقة الدفع">
                {PAYMENT_METHODS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMethod(m.id)}
                    aria-pressed={method === m.id}
                    className={`rounded-xl border-2 px-3 py-3 text-sm font-black transition-colors ${
                      method === m.id
                        ? "border-gold bg-gold/20 text-gold"
                        : "border-border bg-background/40 hover:border-gold/60"
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-border bg-background/60 px-4 py-3">
                <div className="min-w-0">
                  <p className="text-xs text-muted-foreground">حوّل على رقم {selectedMethod.label}</p>
                  <p dir="ltr" className="text-left text-lg font-black tracking-wider text-gold">
                    {selectedMethod.number}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => copyNumber(selectedMethod.number)}
                  className="flex shrink-0 items-center gap-1 rounded-lg border border-gold/60 bg-gold/10 px-3 py-2 text-xs font-black text-gold"
                >
                  <Copy className="h-3.5 w-3.5" />
                  {copiedNumber === selectedMethod.number ? "اتنسخ ✓" : "نسخ"}
                </button>
              </div>
            </div>

            {/* 3) إثبات التحويل */}
            <div className="rounded-2xl border border-border bg-card p-5">
              <h2 className="text-base font-black">3) ارفع إثبات التحويل</h2>

              <label className="mt-3 block text-xs font-bold text-muted-foreground" htmlFor="txn">
                رقم العملية
              </label>
              <input
                id="txn"
                value={transactionNumber}
                onChange={(e) => setTransactionNumber(e.target.value)}
                maxLength={40}
                dir="ltr"
                className="mt-1 w-full rounded-xl border border-border bg-background/60 px-4 py-3 text-left text-base font-bold outline-none focus:border-gold"
                placeholder="رقم العملية من رسالة التحويل"
                autoComplete="off"
              />

              <label
                htmlFor="proof"
                className="mt-4 flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-gold/60 bg-gold/5 px-4 py-6 text-center transition-colors hover:bg-gold/10"
              >
                {proofPreview ? (
                  <img src={proofPreview} alt="معاينة صورة التحويل" className="max-h-56 rounded-lg border border-border" />
                ) : (
                  <>
                    <Upload className="h-8 w-8 text-gold" />
                    <span className="text-sm font-black">اضغط لرفع صورة (سكرين شوت) التحويل</span>
                    <span className="text-xs text-muted-foreground">PNG / JPG / WEBP — حتى 5MB</span>
                  </>
                )}
              </label>
              <input
                id="proof"
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(e) => handleFileChange(e.target.files?.[0] ?? null)}
              />
              {proofFile && (
                <button
                  type="button"
                  onClick={() => setProofFile(null)}
                  className="mt-2 text-xs font-bold text-muted-foreground underline"
                >
                  تغيير الصورة
                </button>
              )}
            </div>

            {error && (
              <p role="alert" className="rounded-xl border border-red-500/60 bg-red-500/10 px-4 py-3 text-sm font-bold text-red-400">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting || !creditsValid || !proofFile || transactionNumber.trim().length < 4}
              className="w-full rounded-2xl bg-gradient-gold px-6 py-4 text-base font-black text-gold-foreground shadow-gold transition-transform hover:scale-[1.01] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:scale-100"
            >
              {submitting ? "جاري الإرسال..." : "إرسال الطلب للإدارة"}
            </button>
            <p className="pb-6 text-center text-xs text-muted-foreground">
              الكريديت بيتضاف لحسابك بعد ما الإدارة تراجع التحويل.
            </p>
          </form>
        )}
      </main>
    </div>
  );
}
