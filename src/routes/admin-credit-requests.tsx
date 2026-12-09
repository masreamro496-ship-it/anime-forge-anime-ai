import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { ArrowRight, Check, LogIn, RefreshCw, ShieldAlert, Sparkles, X } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/admin-credit-requests")({
  head: () => ({
    meta: [
      { title: "طلبات الكريديت | لوحة الإدارة" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AdminCreditRequestsPage,
});

// نفس إيميل الأدمن الموجود في ملف الـ SQL (الأمان الحقيقي في الداتابيز)
const ADMIN_EMAIL = "khalidassdapdop@gmail.com";
const REQUESTS_TABLE = "credit_purchase_requests";
const PROOF_BUCKET = "payment-proofs";

type RequestStatus = "pending" | "approved" | "rejected";

type CreditRequest = {
  id: string;
  user_id: string;
  user_email: string | null;
  credits: number;
  amount_egp: number;
  method: "vodafone_cash" | "we_pay";
  transaction_number: string;
  proof_path: string;
  status: RequestStatus;
  admin_note: string | null;
  created_at: string;
  reviewed_at: string | null;
};

const METHOD_LABELS: Record<CreditRequest["method"], string> = {
  vodafone_cash: "فودافون كاش",
  we_pay: "WE Pay",
};

const FILTERS: { id: RequestStatus; label: string }[] = [
  { id: "pending", label: "جديدة" },
  { id: "approved", label: "اتقبلت" },
  { id: "rejected", label: "اترفضت" },
];

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;

function AdminCreditRequestsPage() {
  const { user } = useAuth();
  const isAdmin = user?.email?.toLowerCase() === ADMIN_EMAIL;

  const [filter, setFilter] = useState<RequestStatus>("pending");
  const [requests, setRequests] = useState<CreditRequest[]>([]);
  const [proofUrls, setProofUrls] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [newRequestAlert, setNewRequestAlert] = useState(false);

  const load = useCallback(async () => {
    const { data, error: fetchError } = await db
      .from(REQUESTS_TABLE)
      .select("*")
      .eq("status", filter)
      .order("created_at", { ascending: false })
      .limit(100);

    if (fetchError) {
      setError(`مقدرناش نجيب الطلبات: ${fetchError.message}`);
      setLoading(false);
      return;
    }

    const rows = (data ?? []) as CreditRequest[];
    setRequests(rows);
    setError(null);
    setLoading(false);

    if (rows.length > 0) {
      const { data: signed } = await db.storage
        .from(PROOF_BUCKET)
        .createSignedUrls(
          rows.map((r) => r.proof_path),
          3600,
        );
      const map: Record<string, string> = {};
      (signed ?? []).forEach((item: { path: string | null; signedUrl: string | null }) => {
        if (item.path && item.signedUrl) map[item.path] = item.signedUrl;
      });
      setProofUrls(map);
    } else {
      setProofUrls({});
    }
  }, [filter]);

  // تحميل + تحديث لحظي لما يوصل طلب جديد + تحديث احتياطي كل 30 ثانية
  useEffect(() => {
    if (!isAdmin) return;
    setLoading(true);
    load();

    const channel = supabase
      .channel("admin-credit-requests-live")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: REQUESTS_TABLE }, () => {
        setNewRequestAlert(true);
        load();
      })
      .subscribe();
    const timer = window.setInterval(load, 30000);

    return () => {
      window.clearInterval(timer);
      supabase.removeChannel(channel);
    };
  }, [isAdmin, load]);

  async function approve(request: CreditRequest) {
    const ok = window.confirm(
      `تأكد إن التحويل وصلك فعلاً.\nقبول ${request.credits} كريديت (${request.amount_egp} جنيه) وإضافتهم لحساب المستخدم؟`,
    );
    if (!ok) return;

    setBusyId(request.id);
    setError(null);
    const { error: rpcError } = await db.rpc("approve_credit_purchase", { request_id: request.id });
    setBusyId(null);

    if (rpcError) {
      setError(`فشل القبول: ${rpcError.message}`);
      return;
    }
    load();
  }

  async function reject(request: CreditRequest) {
    const reason = window.prompt("سبب الرفض (اختياري):");
    if (reason === null) return;

    setBusyId(request.id);
    setError(null);
    const { error: updateError } = await db
      .from(REQUESTS_TABLE)
      .update({ status: "rejected", admin_note: reason.trim() || null, reviewed_at: new Date().toISOString() })
      .eq("id", request.id)
      .eq("status", "pending");
    setBusyId(null);

    if (updateError) {
      setError(`فشل الرفض: ${updateError.message}`);
      return;
    }
    load();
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

      <main className="container mx-auto max-w-3xl px-4 py-8">
        {!user && (
          <div className="rounded-2xl border-2 border-gold bg-gold/10 p-6 text-center">
            <p className="text-base font-black">سجّل دخولك بحساب الأدمن</p>
            <Link
              to="/login"
              search={{ redirect: "/admin-credit-requests" }}
              className="mt-4 inline-flex items-center gap-2 rounded-2xl bg-gradient-gold px-6 py-3 text-sm font-black text-gold-foreground shadow-gold"
            >
              <LogIn className="h-4 w-4" /> تسجيل الدخول
            </Link>
          </div>
        )}

        {user && !isAdmin && (
          <div className="rounded-2xl border-2 border-red-500/70 bg-red-500/10 p-6 text-center">
            <ShieldAlert className="mx-auto h-9 w-9 text-red-400" />
            <p className="mt-2 text-base font-black text-red-400">الصفحة دي للإدارة بس</p>
          </div>
        )}

        {isAdmin && (
          <>
            <div className="flex items-center justify-between gap-3">
              <h1 className="text-2xl font-black text-gradient-gold">طلبات شراء الكريديت</h1>
              <button
                type="button"
                onClick={() => {
                  setNewRequestAlert(false);
                  setLoading(true);
                  load();
                }}
                className="flex items-center gap-1 rounded-lg border border-border bg-card px-3 py-2 text-xs font-bold"
              >
                <RefreshCw className="h-3.5 w-3.5" /> تحديث
              </button>
            </div>

            {newRequestAlert && (
              <p
                aria-live="polite"
                className="mt-4 rounded-xl border-2 border-red-500 bg-red-500/15 px-4 py-3 text-center text-sm font-black text-red-400 animate-pulse"
              >
                🔔 وصل طلب كريديت جديد!
              </p>
            )}

            <div className="mt-4 grid grid-cols-3 gap-2" role="group" aria-label="فلتر الطلبات">
              {FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilter(f.id)}
                  aria-pressed={filter === f.id}
                  className={`rounded-xl border-2 px-3 py-2 text-sm font-black transition-colors ${
                    filter === f.id
                      ? "border-gold bg-gold/20 text-gold"
                      : "border-border bg-background/40 hover:border-gold/60"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {error && (
              <p role="alert" className="mt-4 rounded-xl border border-red-500/60 bg-red-500/10 px-4 py-3 text-sm font-bold text-red-400">
                {error}
              </p>
            )}

            <div className="mt-5 space-y-4">
              {loading && <p className="text-center text-sm text-muted-foreground">جاري التحميل...</p>}

              {!loading && requests.length === 0 && !error && (
                <p className="rounded-2xl border border-border bg-card p-6 text-center text-sm text-muted-foreground">
                  مفيش طلبات هنا.
                </p>
              )}

              {requests.map((r) => (
                <article key={r.id} className="rounded-2xl border border-border bg-card p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-lg font-black text-gradient-gold">
                        {r.credits} كريديت · {r.amount_egp} جنيه
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {new Date(r.created_at).toLocaleString("ar-EG")}
                      </p>
                    </div>
                    <span className="rounded-full border border-gold/60 bg-gold/10 px-3 py-1 text-xs font-black text-gold">
                      {METHOD_LABELS[r.method]}
                    </span>
                  </div>

                  <dl className="mt-3 space-y-1 text-sm">
                    <div className="flex flex-wrap gap-x-2">
                      <dt className="font-bold text-muted-foreground">رقم العملية:</dt>
                      <dd dir="ltr" className="font-black">
                        {r.transaction_number}
                      </dd>
                    </div>
                    <div className="flex flex-wrap gap-x-2">
                      <dt className="font-bold text-muted-foreground">المستخدم:</dt>
                      <dd dir="ltr" className="break-all font-bold">
                        {r.user_email ?? r.user_id}
                      </dd>
                    </div>
                    {r.admin_note && (
                      <div className="flex flex-wrap gap-x-2">
                        <dt className="font-bold text-muted-foreground">ملاحظة:</dt>
                        <dd className="font-bold">{r.admin_note}</dd>
                      </div>
                    )}
                  </dl>

                  {proofUrls[r.proof_path] ? (
                    <a href={proofUrls[r.proof_path]} target="_blank" rel="noopener noreferrer" className="mt-3 block">
                      <img
                        src={proofUrls[r.proof_path]}
                        alt="صورة إيصال التحويل"
                        loading="lazy"
                        className="max-h-72 w-full rounded-xl border border-border object-contain bg-background/40"
                      />
                      <span className="mt-1 block text-center text-xs text-muted-foreground">اضغط لفتح الصورة كاملة</span>
                    </a>
                  ) : (
                    <p className="mt-3 text-xs text-muted-foreground">مقدرناش نحمّل صورة الإيصال.</p>
                  )}

                  {r.status === "pending" && (
                    <div className="mt-4 grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={busyId === r.id}
                        onClick={() => approve(r)}
                        className="flex items-center justify-center gap-1 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-black text-white disabled:opacity-50"
                      >
                        <Check className="h-4 w-4" /> قبول وإضافة الكريديت
                      </button>
                      <button
                        type="button"
                        disabled={busyId === r.id}
                        onClick={() => reject(r)}
                        className="flex items-center justify-center gap-1 rounded-xl border-2 border-red-500/70 bg-red-500/10 px-4 py-3 text-sm font-black text-red-400 disabled:opacity-50"
                      >
                        <X className="h-4 w-4" /> رفض
                      </button>
                    </div>
                  )}
                </article>
              ))}
            </div>
          </>
        )}
      </main>
    </div>
  );
}
