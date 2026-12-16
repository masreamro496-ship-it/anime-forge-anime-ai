import { useState, useEffect, type ReactNode, type CSSProperties, type MouseEvent } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useAuth } from "@/hooks/use-auth";
import { getFeatureStatus, startFreeTrial, unlockFeature } from "@/lib/wallet.functions";
import { Button } from "@/components/ui/button";
import { featureAccessError } from "@/lib/feature-access";

// 🔧 وضع الصيانة: true = الدخول مجاني وبدون فحص المحفظة، false = النظام الطبيعي
const MAINTENANCE_FREE = true;

const MAINTENANCE_MSG =
  "🔧 صيانة مؤقتة لنظام المحفظة: نظام الرصيد والكريدت قيد التحديث الشامل حالياً، وسيعمل بالكامل بعد يومين فور اكتمال قاعدة البيانات الجديدة. يسعدنا إتاحة الأداة مجاناً لتجربتها الآن!";

export type FeatureKey = "ai_chat" | "keys" | "art4k" | "dubbing" | "draw2d" | "world_cup";

export const FEATURES: Record<FeatureKey, { cost: number; label: string; period: string }> = {
  ai_chat: { cost: 30, label: "شات برمجي", period: "ساعة" },
  keys: { cost: 30, label: "إنشاء مفاتيح", period: "ساعة" },
  art4k: { cost: 30, label: "توليد جودة أنمي صورية خيالية", period: "ساعة" },
  dubbing: { cost: 30, label: "دبلجة الفيديوهات", period: "ساعة" },
  draw2d: { cost: 30, label: "ارسم بسهولة وأنميشن 2D", period: "ساعة" },
  world_cup: { cost: 10, label: "لعبة كأس العالم", period: "شهر كامل" },
};

// الأدوات اللي بتتحسب بالساعة: 30 كريدت لكل ساعة بلا حد أقصى
const HOURLY: FeatureKey[] = ["ai_chat", "keys", "art4k", "dubbing", "draw2d"];
const PER_HOUR = 30;

function fmt(ts: string) {
  try {
    return new Date(ts).toLocaleString("ar-EG", { dateStyle: "short", timeStyle: "short" });
  } catch {
    return ts;
  }
}

const NO_CREDIT_MSG = "معاكش كريدت يكفي 😅 لازم تجمع الكريدت المطلوب الأول";

export function PaidFeatureGate({
  featureKey,
  href,
  to,
  className,
  style,
  children,
}: {
  featureKey: FeatureKey;
  href?: string;
  to?: string;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  const { user } = useAuth();
  const userId = user?.id;
  const navigate = useNavigate();
  const qc = useQueryClient();
  const statusFn = useServerFn(getFeatureStatus);
  const unlockFn = useServerFn(unlockFeature);
  const trialFn = useServerFn(startFreeTrial);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [paying, setPaying] = useState(false);
  const [hours, setHours] = useState(1);
  const [balance, setBalance] = useState<number | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [active, setActive] = useState(false);
  const [trialUsed, setTrialUsed] = useState(true);
  const [reload, setReload] = useState(0);
  const hourly = HOURLY.includes(featureKey);
  const meta = FEATURES[featureKey];
  const total = hourly ? PER_HOUR * hours : meta.cost;

  const go = () => {
    setOpen(false);
    if (href) window.open(href, "_blank", "noopener,noreferrer");
    else if (to) navigate({ to: to as "/world-cup" });
  };

  // تحميل حالة الأداة والرصيد أول ما صفحة الدفع تفتح (متعطّل وقت الصيانة)
  useEffect(() => {
    if (MAINTENANCE_FREE) return;
    if (!open || !userId) return;
    let cancelled = false;
    setLoading(true);
    setReady(false);
    setActive(false);
    setStatusError(null);
    statusFn({ data: { key: featureKey } })
      .catch(() => null)
      .then((s) => {
        if (cancelled) return;
        setLoading(false);
        if (!s || !s.ok) {
          setStatusError(featureAccessError(s?.error));
          return;
        }
        if (s.active) {
          // اللينك الخارجي محتاج ضغطة مباشرة، وإلا المتصفح بيمنع فتحه
          if (href) setActive(true);
          else go();
          return;
        }
        setBalance(s.balance);
        setTrialUsed(s.trialUsed);
        setReady(true);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, userId, featureKey, reload]);

  // قفل سكرول الصفحة طول ما صفحة الدفع مفتوحة
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  const onClick = (e: MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setHours(1);
    setBalance(null);
    setStatusError(null);
    setReady(false);
    setActive(false);
    setLoading(false);
    setTrialUsed(true);
    setOpen(true);
  };

  const unlocked = (message: string) => {
    qc.invalidateQueries({ queryKey: ["profile"] });
    toast.success(message);
    if (href) setActive(true);
    else go();
  };

  const pay = async () => {
    if (!ready || paying) return;
    setPaying(true);
    const res = await unlockFn({ data: { key: featureKey, hours: hourly ? hours : 1 } }).catch(() => null);
    setPaying(false);
    if (!res || !res.ok) {
      toast.error(res?.error === "insufficient_credits" ? NO_CREDIT_MSG : featureAccessError(res?.error));
      return;
    }
    unlocked(`تم خصم ${total} كريدت ✅ متاحة حتى ${fmt(res.expires_at)}`);
  };

  const freeTrial = async () => {
    if (!ready || paying) return;
    setPaying(true);
    const res = await trialFn({ data: { key: featureKey } }).catch(() => null);
    setPaying(false);
    if (!res || !res.ok) {
      if (res?.error === "trial_used") {
        setTrialUsed(true);
        toast.error("استخدمت التجربة المجانية للأداة دي قبل كده");
      } else toast.error(featureAccessError(res?.error));
      return;
    }
    unlocked(`🎁 التجربة المجانية شغالة لحد ${fmt(res.expires_at)}`);
  };

  const modal = (
    <div
      dir="rtl"
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-background/90 p-4"
      onClick={(e) => {
        e.stopPropagation();
        if (!paying) setOpen(false);
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={meta.label}
        className="max-h-[90dvh] w-full max-w-sm overflow-y-auto overscroll-contain rounded-lg border-2 border-gold bg-card p-6 text-center shadow-gold"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="text-lg font-black text-gradient-gold">{meta.label}</h3>

        {MAINTENANCE_FREE ? (
          <>
            <p className="mt-4 text-sm font-bold leading-7 text-foreground/90">{MAINTENANCE_MSG}</p>
            <Button type="button" onClick={go} className="mt-5 w-full rounded-xl py-3 text-base font-black">
              🎁 ادخل مجاناً الآن
            </Button>
          </>
        ) : active ? (
          <>
            <p className="mt-3 text-sm font-bold">الأداة مفعّلة ✅</p>
            <Button type="button" onClick={go} className="mt-4 w-full rounded-xl py-3 text-base font-black">
              ادخل دلوقتي
            </Button>
          </>
        ) : (
          <>
            <p className="mt-1 text-xs text-muted-foreground">
              {!user ? (
                "سجّل الدخول لعرض رصيدك"
              ) : loading ? (
                "جاري تحميل الرصيد..."
              ) : balance !== null ? (
                <>
                  رصيدك: <b className="text-gold">{balance} كريدت</b>
                </>
              ) : null}
            </p>

            {statusError && (
              <div role="alert" className="mt-3 text-sm text-destructive">
                <p>{statusError}</p>
                <Button type="button" variant="outline" className="mt-2" onClick={() => setReload((n) => n + 1)}>
                  إعادة تحميل الرصيد
                </Button>
                <Button type="button" variant="link" onClick={() => navigate({ to: "/login" })}>
                  تسجيل الدخول
                </Button>
              </div>
            )}

            {!trialUsed && (
              <button
                type="button"
                onClick={freeTrial}
                disabled={paying}
                className="mt-4 w-full rounded-xl border-2 border-gold bg-gold/15 py-3 text-base font-black text-gold disabled:opacity-60"
              >
                {paying ? "جاري التفعيل..." : "🎁 تجربة مجانية لمدة ساعة فقط"}
              </button>
            )}

            {hourly ? (
              <>
                <p className="mt-3 text-sm leading-7 text-foreground/85">
                  كل ساعة بـ <b className="text-gold">{PER_HOUR} كريدت</b> — اختار عدد الساعات اللي تحبها (بلا حد).
                </p>
                <div className="mt-4 flex items-center justify-center gap-3">
                  <button type="button" onClick={() => setHours((h) => Math.max(1, h - 1))} className="h-10 w-10 rounded-full border-2 border-gold text-xl font-black text-gold">−</button>
                  <input
                    type="number"
                    min={1}
                    value={hours}
                    onChange={(e) => setHours(Math.max(1, Math.floor(Number(e.target.value) || 1)))}
                    className="w-20 rounded-lg border border-border bg-background py-2 text-center text-lg font-black"
                  />
                  <button type="button" onClick={() => setHours((h) => h + 1)} className="h-10 w-10 rounded-full border-2 border-gold text-xl font-black text-gold">+</button>
                </div>
                <div className="mt-2 flex flex-wrap justify-center gap-1.5">
                  {[1, 2, 3, 5, 10, 24].map((h) => (
                    <button key={h} type="button" onClick={() => setHours(h)} className={`rounded-full border px-2.5 py-1 text-[11px] font-bold ${hours === h ? "border-gold bg-gold/15 text-gold" : "border-border"}`}>
                      {h} س = {h * PER_HOUR}
                    </button>
                  ))}
                </div>
                <p className="mt-3 text-sm font-bold">{hours} ساعة = <b className="text-gold">{total} كريدت</b></p>
              </>
            ) : (
              <p className="mt-3 text-sm leading-7 text-foreground/85">
                لازم تدفع <b className="text-gold">{meta.cost} كريدت</b> عشان تدخل لمدة <b>{meta.period}</b>.
              </p>
            )}

            <Button
              type="button"
              onClick={pay}
              disabled={paying || !ready}
              className="mt-5 w-full rounded-xl bg-primary py-3 text-base font-black text-primary-foreground disabled:opacity-60"
            >
              {paying ? "جاري الخصم..." : `ادفع ${total} كريدت وادخل`}
            </Button>
            {!user && (
              <Button type="button" className="mt-3 w-full" onClick={() => navigate({ to: "/login" })}>
                تسجيل الدخول
              </Button>
            )}
          </>
        )}

        <button
          type="button"
          onClick={() => setOpen(false)}
          disabled={paying}
          className="mt-2 w-full rounded-xl border border-border py-2 text-sm font-bold"
        >
          إلغاء
        </button>
      </div>
    </div>
  );

  return (
    <>
      <Button variant="ghost" type="button" onClick={onClick} className={`h-auto whitespace-normal ${className ?? ""}`} style={style}>
        {children}
      </Button>

      {/* الـ portal بيحط صفحة الدفع على body مباشرة، فتظهر في نص الشاشة دايماً */}
      {open && createPortal(modal, document.body)}
    </>
  );
}
