import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { ArrowRight, Check, Loader2, LogIn, LogOut, RefreshCw, ShieldAlert, Sparkles, X } from "lucide-react";
import type { User } from "@supabase/supabase-js";
import { supabase2 } from "@/integrations/supabase/client";

export const Route = createFileRoute("/admin-credit-requests")({
  head: () => ({
    meta: [
      { title: "طلبات الكريديت | لوحة الإدارة" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AdminCreditRequestsPage,
});

const REQUESTS_TABLE = "lv_purchase_requests";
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

function AdminCreditRequestsPage() {
  // ---------- تسجيل دخول الأدمن (القاعدة التانية) ----------
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function checkAdmin(u: User | null) {
      if (!u) {
        if (active) {
          setIsAdmin(false);
          setAuthLoading(false);
        }
        return;
      }
      const { data } = await supabase2
        .from("lv_admins")
        .select("user_id")
        .eq("user_id", u.id)
        .maybeSingle();
      if (active) {
        setIsAdmin(!!data);
        setAuthLoading(false);
      }
    }

    supabase2.auth.getSession().then(({ data }) => {
      if (!active) return;
      const u = data.session?.user ?? null;
      setUser(u);
      checkAdmin(u);
    });

    const { data: sub } = supabase2.auth.onAuthStateChange((_event, session) => {
      const u = session?.user ?? null;
      setUser(u);
      // نأجّل الاستعلام عشان منعملش استدعاء جوه الـ callback مباشرة
      setTimeout(() => checkAdmin(u), 0);
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoggingIn(true);
    setLoginError(null);
    const { error: signInError } = await supabase2.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    setLoggingIn(false);
    if (signInError) {
      setLoginError("الإيميل أو كلمة السر غلط");
    }
  }

  async function handleLogout() {
    await supabase2.auth.signOut();
    setRequests([]);
  }

  // ---------- الطلبات ----------
  const [filter, setFilter] = useState<RequestStatus>("pending");
  const [requests, setRequests] = useState<CreditRequest[]>([]);
  const [proofUrls, setProofUrls] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [newRequestAlert, setNewRequestAlert] = useState(false);

  const load = useCallback(async () => {
    const { data, error: fetchError } = await supabase2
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
      const { data: signed } = await supabase2.storage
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

    const channel = supabase2
      .channel("admin-credit-requests-live")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: REQUESTS_TABLE }, () => {
        setNewRequestAlert(true);
        load();
      })
      .subscribe();
    const timer = window.setInterval(load, 30000);

    return () => {
      window.clearInterval(timer);
      supabase2.removeChannel(channel);
    };
  }, [isAdmin, load]);

  async function approve(request: CreditRequest) {
    const ok = window.confirm(
      `تأكد إن التحويل وصلك فعلاً.\nقبول ${request.credits} كريديت (${request.amount_egp} جنيه) وإضافتهم لحساب المستخدم؟`,
    );
    if (!ok) return;

    setBusyId(request.id);
    setError(null);
    const { error: rpcError } = await supabase2.rpc("lv_review_purchase", {
      p_request_id: request.id,
      p_approve: true,
      p_note: null,
    });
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
    const { error: rpcError } = await supabase2.rpc("lv_review_purchase", {
      p_request_id: request.id,
      p_approve: false,
      p_note: reason.trim() || null,
    });
    setBusyId(null);

    if (rpcError) {
      setError(`فشل الرفض: ${rpcError.message}`);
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
        {authLoading && (
          <p className="text-center text-sm text-muted-foreground">جاري التحقق من الحساب...</p>
        )}

        {!authLoading && !user && (
          <form
            onSubmit={handleLogin}
            className="space-y-4 rounded-2xl border-2 border-gold bg-gold/10 p-6"
          >
            <p className="text-center text-base font-black">سجّل دخولك بحساب الأدمن</p>
            <input
              type="email"
              dir="ltr"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="الإيميل"
              required
              className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-gold"
            />
            <input
              type="password"
              dir="ltr"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="كلمة السر"
              required
              className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-gold"
            />
            {loginError && (
              <p role="alert" className="text-center text-sm font-bold text-red-400">
                {loginError}
              </p>
            )}
            <button
              type="submit"
              disabled={loggingIn}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-gold px-6 py-3 text-sm font-black text-gold-foreground shadow-gold disabled:opacity-60"
            >
              {loggingIn ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4" />}
              تسجيل الدخول
            </button>
          </form>
        )}

        {!authLoading && user && !isAdmin && (
          <div className="rounded-2xl border-2 border-red-500/70 bg-red-500/10 p-6 text-center">
            <ShieldAlert className="mx-auto h-9 w-9 text-red-400" />
            <p className="mt-2 text-base font-black text-red-400">الصفحة دي للإدارة بس</p>
            <button
              type="button"
              onClick={handleLogout}
              className="mt-4 inline-flex items-center gap-1 rounded-lg border border-border bg-card px-3 py-2 text-xs font-bold"
            >
              <LogOut className="h-3.5 w-3.5" /> تسجيل خروج
            </button>
          </div>
        )}

        {!authLoading && isAdmin && (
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
                className="mt-4 rounded-xl border border-red-500/60 bg-red-500/10 px-4 py-3 text-sm font-bold
