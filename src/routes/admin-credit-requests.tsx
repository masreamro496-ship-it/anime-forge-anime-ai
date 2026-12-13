import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight, Check, Loader2, LogOut, RefreshCw, Shield, Sparkles, X } from "lucide-react";
import {
  adminListRequests,
  adminLogin,
  adminReviewRequest,
  type AdminRequest,
  type RequestStatus,
} from "@/lib/credit-admin.functions";

export const Route = createFileRoute("/admin-credit-requests")({
  head: () => ({
    meta: [
      { title: "طلبات الكريديت | لوحة الإدارة" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AdminCreditRequestsPage,
});

// لازم يطابق المفتاح المستخدم في الصفحة الرئيسية
const SESSION_KEY = "af_credit_admin_pw";

const METHOD_LABELS: Record<string, string> = {
  vodafone_cash: "فودافون كاش",
  we_pay: "WE Pay",
};

const FILTERS: { id: RequestStatus; label: string }[] = [
  { id: "pending", label: "جديدة" },
  { id: "approved", label: "اتقبلت" },
  { id: "rejected", label: "اترفضت" },
];

function readStoredPassword() {
  try {
    return sessionStorage.getItem(SESSION_KEY) || "";
  } catch {
    return "";
  }
}

function storePassword(value: string) {
  try {
    sessionStorage.setItem(SESSION_KEY, value);
  } catch {
    /* المتصفح مانع التخزين: الدخول هيفضل لحد ما تقفل الصفحة */
  }
}

function clearStoredPassword() {
  try {
    sessionStorage.removeItem(SESSION_KEY);
  } catch {
    /* تجاهل */
  }
}

function AdminCreditRequestsPage() {
  const loginFn = useServerFn(adminLogin);
  const listFn = useServerFn(adminListRequests);
  const reviewFn = useServerFn(adminReviewRequest);

  // نحتفظ بآخر نسخة من الدوال عشان منحطهاش في الـ dependencies
  const listRef = useRef(listFn);
  listRef.current = listFn;

  // ---------- دخول كأدمن ----------
  const [password, setPassword] = useState("");
  const [checking, setChecking] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [input, setInput] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  useEffect(() => {
    const stored = readStoredPassword();
    if (!stored) {
      setChecking(false);
      return;
    }
    loginFn({ data: { password: stored } })
      .then(() => setPassword(stored))
      .catch(() => clearStoredPassword())
      .finally(() => setChecking(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    const typed = input.trim();
    if (!typed) return;
    setLoggingIn(true);
    setLoginError(null);
    try {
      await loginFn({ data: { password: typed } });
      storePassword(typed);
      setPassword(typed);
      setInput("");
    } catch (err) {
      setLoginError((err as Error).message || "كلمة السر غلط");
    } finally {
      setLoggingIn(false);
    }
  }

  function handleLogout() {
    clearStoredPassword();
    setPassword("");
    setRequests([]);
    setShowForm(false);
  }

  // ---------- الطلبات ----------
  const [filter, setFilter] = useState<RequestStatus>("pending");
  const [requests, setRequests] = useState<AdminRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [newRequestAlert, setNewRequestAlert] = useState(false);
  const seenPendingRef = useRef<Set<string> | null>(null);

  const load = useCallback(async () => {
    if (!password) return;
    try {
      const rows = await listRef.current({ data: { password, status: filter } });
      setRequests(rows);
      setError(null);

      if (filter === "pending") {
        const ids = rows.map((r) => r.id);
        const seen = seenPendingRef.current;
        if (seen && ids.some((id) => !seen.has(id))) {
          setNewRequestAlert(true);
        }
        seenPendingRef.current = new Set(ids);
      }
    } catch (err) {
      setError(`مقدرناش نجيب الطلبات: ${(err as Error).message}`);
    } finally {
      setLoading(false);
    }
  }, [password, filter]);

  // تحميل + تحديث تلقائي كل 15 ثانية (وتنبيه لو وصل طلب جديد)
  useEffect(() => {
    if (!password) return;
    setLoading(true);
    seenPendingRef.current = null;
    load();
    const timer = window.setInterval(load, 15000);
    return () => window.clearInterval(timer);
  }, [password, load]);

  async function approve(request: AdminRequest) {
    const ok = window.confirm(
      `تأكد إن التحويل وصلك فعلاً.\nقبول ${request.credits ?? "؟"} كريديت (${request.amount_egp ?? "؟"} جنيه) وإضافتهم لحساب المستخدم؟`,
    );
    if (!ok) return;

    setBusyId(request.id);
    setError(null);
    try {
      await reviewFn({ data: { password, requestId: request.id, approve: true } });
      await load();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusyId(null);
    }
  }

  async function reject(request: AdminRequest) {
    const reason = window.prompt("سبب الرفض (اختياري):");
    if (reason === null) return;

    setBusyId(request.id);
    setError(null);
    try {
      await reviewFn({ data: { password, requestId: request.id, approve: false, note: reason } });
      await load();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusyId(null);
    }
  }

  const isAdmin = Boolean(password);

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
        {checking && <p className="text-center text-sm text-muted-foreground">جاري التحقق...</p>}

        {!checking && !isAdmin && (
          <div className="rounded-2xl border-2 border-gold bg-gold/10 p-6 text-center">
            <p className="text-base font-black">لوحة طلبات الكريديت للإدارة فقط</p>

            <button
              type="button"
              onClick={() => setShowForm((v) => !v)}
              aria-expanded={showForm}
              className="mx-auto mt-4 inline-flex items-center gap-2 rounded-2xl border-2 border-gold bg-gold/10 px-6 py-2.5 text-sm font-black text-gold transition-transform hover:scale-[1.03]"
            >
              <Shield className="h-4 w-4" /> دخول كأدمن
            </button>

            {showForm && (
              <form onSubmit={handleLogin} className="mx-auto mt-4 flex max-w-xs items-center gap-2">
                <input
                  type="password"
                  dir="ltr"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="كلمة السر"
                  aria-label="كلمة سر الأدمن"
                  autoFocus
                  autoCapitalize="none"
                  autoCorrect="off"
                  className="min-w-0 flex-1 rounded-xl border border-gold/50 bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-gold"
                />
                <button
                  type="submit"
                  disabled={loggingIn}
                  className="flex items-center gap-1 rounded-xl bg-gradient-gold px-4 py-2 text-sm font-black text-gold-foreground disabled:opacity-60"
                >
                  {loggingIn && <Loader2 className="h-4 w-4 animate-spin" />}
                  دخول
                </button>
              </form>
            )}

            {loginError && (
              <p role="alert" className="mt-3 text-xs font-bold text-red-400">
                {loginError}
              </p>
            )}
          </div>
        )}

        {!checking && isAdmin && (
          <>
            <div className="flex items-center justify-between gap-3">
              <h1 className="text-2xl font-black text-gradient-gold">طلبات شراء الكريديت</h1>
              <div className="flex items-center gap-2">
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
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex items-center gap-1 rounded-lg border border-border bg-card px-3 py-2 text-xs font-bold"
                >
                  <LogOut className="h-3.5 w-3.5" /> خروج
                </button>
              </div>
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
              <p
                role="alert"
                className="mt-4 rounded-xl border border-red-500/60 bg-red-500/10 px-4 py-3 text-sm font-bold text-red-400"
              >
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
                        {r.credits ?? "—"} كريديت · {r.amount_egp ?? "—"} جنيه
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {r.created_at ? new Date(r.created_at).toLocaleString("ar-EG") : "—"}
                      </p>
                    </div>
                    <span className="rounded-full border border-gold/60 bg-gold/10 px-3 py-1 text-xs font-black text-gold">
                      {r.method ? (METHOD_LABELS[r.method] ?? r.method) : "—"}
                    </span>
                  </div>

                  <dl className="mt-3 space-y-1 text-sm">
                    <div className="flex flex-wrap gap-x-2">
                      <dt className="font-bold text-muted-foreground">رقم العملية:</dt>
                      <dd dir="ltr" className="font-black">
                        {r.transaction_number ?? "—"}
                      </dd>
                    </div>
                    <div className="flex flex-wrap gap-x-2">
                      <dt className="font-bold text-muted-foreground">المستخدم:</dt>
                      <dd dir="ltr" className="break-all font-bold">
                        {r.user_email ?? r.user_id ?? "—"}
                      </dd>
                    </div>
                    {r.admin_note && (
                      <div className="flex flex-wrap gap-x-2">
                        <dt className="font-bold text-muted-foreground">ملاحظة:</dt>
                        <dd className="font-bold">{r.admin_note}</dd>
                      </div>
                    )}
                  </dl>

                  {r.proof_url ? (
                    <a href={r.proof_url} target="_blank" rel="noopener noreferrer" className="mt-3 block">
                      <img
                        src={r.proof_url}
                        alt="صورة إيصال التحويل"
                        loading="lazy"
                        className="max-h-72 w-full rounded-xl border border-border bg-background/40 object-contain"
                      />
                      <span className="mt-1 block text-center text-xs text-muted-foreground">
                        اضغط لفتح الصورة كاملة
                      </span>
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
