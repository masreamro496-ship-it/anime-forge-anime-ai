import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useAuth } from "@/hooks/use-auth";
import { useEffect, useRef, useState } from "react";
import {
  Sparkles,
  Play,
  Music,
  Wand2,
  User,
  DollarSign,
  Upload,
  Rocket,
  Film,
  MessageCircle,
  Palette,
  Smartphone,
  LogIn,
  ChevronDown,
  Code2,
  Shield,
  Download,
  Cpu,
  Gamepad2,
  RotateCcw,
  Moon,
  Crown,
} from "lucide-react";
import { InstallAppButton } from "@/components/InstallAppButton";
import { GlobalLanguageSelector } from "@/components/LanguageSwitcher";
import gameComingSoon from "@/assets/world-cup-game.jpg";
import { PaidFeatureGate } from "@/components/PaidFeatureGate";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { adminCountPending } from "@/lib/credit-admin.functions";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      {
        title:
          "انمي فورج | Anime Forge — مشاهدة انمي مترجم اونلاين، توليد أنمي بالذكاء الاصطناعي، شورتس، دبلجة، ألعاب",
      },
      {
        name: "description",
        content:
          "انمي فورج (Anime Forge): أفضل منصة عربية لمشاهدة انمي مترجم اونلاين بجودة 4K، توليد وصناعة حلقات وأفلام أنمي بالذكاء الاصطناعي، شورتس أنمي، دبلجة عربية، بيع وشراء مشاريع أنمي، ألعاب كأس العالم، ودردشة مباشرة. ابدأ الآن مجاناً على anime-forge-anime-ai.lovable.app",
      },
      {
        name: "keywords",
        content:
          "انمي فورج, Anime Forge, انمي, مشاهدة انمي, مشاهدة انمي مترجم, انمي مترجم اونلاين, انمي اون لاين, تحميل انمي, انمي بالذكاء الاصطناعي, توليد انمي AI, صناعة انمي, حلقات انمي, افلام انمي, افلام انمي مترجمة, شورتس انمي, دبلجة انمي, دبلجة انمي عربي, بيع مشاريع انمي, شراء مشاريع انمي, كأس العالم انمي, العاب انمي, دردشة انمي, مانجا انمي, صور انمي بالذكاء الاصطناعي, انمي 4K, انمي فورج تسجيل دخول, anime forge site, anime ai generator arabic, مواقع مشاهدة انمي عربي",
      },
      { name: "robots", content: "index, follow, max-image-preview:large, max-snippet:-1" },
      { name: "author", content: "انمي فورج - Anime Forge" },
      { name: "language", content: "Arabic" },
      { name: "revisit-after", content: "1 days" },

      { property: "og:site_name", content: "انمي فورج — Anime Forge" },
      {
        property: "og:title",
        content: "انمي فورج | Anime Forge — مشاهدة وصناعة الأنمي بالذكاء الاصطناعي",
      },
      {
        property: "og:description",
        content:
          "شاهد وصنع وبيع أنمي بالذكاء الاصطناعي: حلقات، أفلام، شورتس، دبلجة عربية، وألعاب — كل شيء في مكان واحد على انمي فورج.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://anime-forge-anime-ai.lovable.app" },
      { property: "og:locale", content: "ar_AR" },

      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "انمي فورج | Anime Forge — مشاهدة وصناعة الأنمي بالذكاء الاصطناعي" },
      {
        name: "twitter:description",
        content: "منصة الأنمي العربية الأولى: توليد أنمي بالـ AI، مشاهدة حلقات وأفلام، شورتس، دبلجة وألعاب.",
      },
    ],
    links: [{ rel: "canonical", href: "https://anime-forge-anime-ai.lovable.app/" }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: "انمي فورج — Anime Forge",
          alternateName: [
            "Anime Forge",
            "انمي فورج",
            "موقع انمي فورج",
            "منصة انمي فورج",
            "Anime Forge AI",
          ],
          url: "https://anime-forge-anime-ai.lovable.app/",
          inLanguage: "ar",
          description:
            "منصة انمي فورج لمشاهدة وصناعة وبيع الأنمي بالذكاء الاصطناعي: حلقات، أفلام، شورتس، دبلجة، وألعاب.",
          potentialAction: {
            "@type": "SearchAction",
            target: "https://anime-forge-anime-ai.lovable.app/anime-market?q={search_term_string}",
            "query-input": "required name=search_term_string",
          },
        }),
      },
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Organization",
          name: "انمي فورج - Anime Forge",
          alternateName: "Anime Forge",
          url: "https://anime-forge-anime-ai.lovable.app/",
          logo: "https://anime-forge-anime-ai.lovable.app/favicon.ico",
          sameAs: [
            "https://www.tiktok.com/@animeforge_ar",
            "https://youtube.com/@khalidhaider-animation",
            "https://x.com/animenowforge1",
          ],
          description:
            "انمي فورج منصة عربية لتوليد ومشاهدة وبيع محتوى الأنمي بالذكاء الاصطناعي.",
        }),
      },
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            {
              "@type": "ListItem",
              position: 1,
              name: "انمي فورج",
              item: "https://anime-forge-anime-ai.lovable.app/",
            },
          ],
        }),
      },
    ],
  }),
  component: Landing,
});

/* =========================================================
   نشيطين حاليًا — عدد الزوار الحقيقيين المتصلين دلوقتي
   بيستخدم Supabase Realtime Presence: كل زائر بيتسجّل بمعرّف ثابت
   في المتصفح (نفس الشخص بأكتر من تبويب = يتحسب مرة واحدة)،
   ولما يقفل الموقع بيتشال تلقائياً. مفيش أرقام وهمية.
   ========================================================= */

function useLiveVisitors() {
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    let visitorId = "";
    try {
      visitorId = localStorage.getItem("af_visitor_id") || "";
      if (!visitorId) {
        visitorId =
          typeof crypto !== "undefined" && "randomUUID" in crypto
            ? crypto.randomUUID()
            : Math.random().toString(36).slice(2) + Date.now().toString(36);
        localStorage.setItem("af_visitor_id", visitorId);
      }
    } catch {
      visitorId = Math.random().toString(36).slice(2) + Date.now().toString(36);
    }

    const channel = supabase.channel("site-live-visitors", {
      config: { presence: { key: visitorId } },
    });

    channel
      .on("presence", { event: "sync" }, () => {
        setCount(Object.keys(channel.presenceState()).length);
      })
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          await channel.track({ joined_at: Date.now() });
        }
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  return count;
}

/* =========================================================
   المطورين حاليًا — بيتحسب بس المطوّر المسجّل دخول بإيميله
   كل الزوار بيشوفوا العدد، لكن اللي بيعمل track هو حساب المطوّر بس.
   ========================================================= */

const LIVE_DEVELOPER_EMAIL = "khalidassdapdop@gmail.com";

function useLiveDevelopers(isDeveloper: boolean) {
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    const presenceKey = isDeveloper
      ? LIVE_DEVELOPER_EMAIL
      : `viewer-${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;

    const channel = supabase.channel("site-live-developers", {
      config: { presence: { key: presenceKey } },
    });

    channel
      .on("presence", { event: "sync" }, () => {
        setCount(Object.keys(channel.presenceState()).length);
      })
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED" && isDeveloper) {
          await channel.track({ joined_at: Date.now() });
        }
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [isDeveloper]);

  return count;
}

function LiveVisitorsBadge() {
  const { user } = useAuth();
  const visitors = useLiveVisitors();

  const email = ((user as { email?: string | null } | null)?.email || "").trim().toLowerCase();
  const isDeveloper = email === LIVE_DEVELOPER_EMAIL;
  const developers = useLiveDevelopers(isDeveloper);

  return (
    <div className="container mx-auto px-4 pt-4">
      <div className="flex flex-wrap items-center justify-center gap-2">
        {/* 🟢 نشيطين حاليًا */}
        <div
          className="inline-flex items-center gap-2 rounded-full border border-emerald-500/50 bg-emerald-500/10 px-3 py-1.5 text-xs font-black text-emerald-400"
          aria-live="polite"
        >
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
          </span>
          <span>نشيطين حاليًا</span>
          <span className="min-w-[1.5ch] text-center text-sm text-foreground">
            {visitors === null ? "…" : visitors}
          </span>
        </div>

        {/* 🟡 المطورين حاليًا */}
        <div
          className="inline-flex items-center gap-2 rounded-full border border-yellow-400/60 bg-yellow-400/10 px-3 py-1.5 text-xs font-black text-yellow-400"
          aria-live="polite"
        >
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-yellow-300 opacity-75" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-yellow-400" />
          </span>
          <span>المطورين حاليًا</span>
          <span className="min-w-[1.5ch] text-center text-sm text-foreground">
            {developers === null ? "…" : developers}
          </span>
        </div>
      </div>
    </div>
  );
}

/* =========================================================
   تابعنا — أيقونات السوشيال (SVG مباشرة عشان مفيش اعتماد على نسخة lucide)
   ========================================================= */

function TikTokIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M19.6 6.7a4.8 4.8 0 0 1-3.8-4.2V2h-3.4v13.4a2.9 2.9 0 1 1-2-2.8V9.1a6.3 6.3 0 1 0 5.4 6.3V8.9a8.2 8.2 0 0 0 4.8 1.5V7a4.8 4.8 0 0 1-1-.3z" />
    </svg>
  );
}

function YouTubeIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2C0 8.1 0 12 0 12s0 3.9.5 5.8a3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1c.5-1.9.5-5.8.5-5.8s0-3.9-.5-5.8zM9.6 15.6V8.4l6.2 3.6-6.2 3.6z" />
    </svg>
  );
}

function XIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231 5.451-6.231zm-1.161 17.52h1.833L7.084 4.126H5.117L17.083 19.77z" />
    </svg>
  );
}

const SOCIAL_LINKS = [
  {
    name: "تيك توك",
    handle: "@animeforge_ar",
    href: "https://www.tiktok.com/@animeforge_ar",
    Icon: TikTokIcon,
    color: "#ec4899",
  },
  {
    name: "يوتيوب",
    handle: "@khalidhaider-animation",
    href: "https://youtube.com/@khalidhaider-animation?si=NeSVE0dkRutgLJjB",
    Icon: YouTubeIcon,
    color: "#ef4444",
  },
  {
    name: "تويتر (X)",
    handle: "@animenowforge1",
    href: "https://x.com/animenowforge1",
    Icon: XIcon,
    color: "#38bdf8",
  },
];

function FollowUsSection() {
  return (
    <div className="col-span-full">
      <div className="rounded-2xl border-2 border-gold/60 bg-gradient-to-br from-gold/15 via-primary/5 to-transparent p-4 text-center sm:p-5">
        <h2 className="text-lg font-black text-gradient-gold sm:text-xl">تابعنا</h2>

        <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
          {SOCIAL_LINKS.map(({ name, handle, href, Icon, color }) => (
            <a
              key={name}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 rounded-xl border-2 bg-card px-3 py-3 text-sm font-black transition-transform hover:scale-[1.02]"
              style={{ borderColor: color, color }}
            >
              <Icon className="h-5 w-5 shrink-0" />
              <span className="flex flex-col items-start leading-tight">
                <span>{name}</span>
                <span dir="ltr" className="text-[11px] font-bold text-muted-foreground">
                  {handle}
                </span>
              </span>
            </a>
          ))}
        </div>

        <p className="mt-4 text-sm font-black text-foreground">تابعنا لتلقي كل شيء</p>
        <p className="mt-1 text-xs font-bold leading-6 text-muted-foreground sm:text-sm">
          وتحديث رمضان سنعمل بث مباشر في قناة <span className="text-gold">khalidhaider</span> على يوتيوب
        </p>
      </div>
    </div>
  );
}

/* =========================================================
   تحديث رمضان 2026 — زر ذهبي + عدّاد تنازلي لأول أيام رمضان 2027
   ========================================================= */

// أول يوم رمضان 2027 (تقريباً 8 فبراير 2027 بتوقيت القاهرة).
// لو الإعلان الرسمي اختلف يوم، غيّر التاريخ هنا بس.
const RAMADAN_2027_START = new Date("2027-02-08T00:00:00+02:00").getTime();

function getTimeLeft() {
  const diff = Math.max(0, RAMADAN_2027_START - Date.now());
  const totalSeconds = Math.floor(diff / 1000);
  return {
    days: Math.floor(totalSeconds / 86400),
    hours: Math.floor((totalSeconds % 86400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
    finished: diff === 0,
  };
}

/* 🔐 دخول الأدمن — مؤقتاً من غير قاعدة بيانات (كلمة السر في الكود) */
const RAMADAN_ADMIN_PASSWORD = "hhnow";

function RamadanAdminLogin() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  function handleSubmit(event: { preventDefault: () => void }) {
    event.preventDefault();
    if (password.trim().toLowerCase() !== RAMADAN_ADMIN_PASSWORD) return setError("كلمة السر غلط");
    try {
      sessionStorage.setItem("af_ramadan_admin", "1");
    } catch {
      return setError("المتصفح مانع حفظ الدخول، جرّب من غير وضع التصفح الخفي");
    }
    navigate({ to: "/ramadan" });
  }

  return (
    <div className="mt-3">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="mx-auto inline-flex items-center gap-2 rounded-2xl border-2 border-gold bg-gold/10 px-6 py-2.5 text-sm font-black text-gold transition-transform hover:scale-[1.03]"
      >
        <Shield className="h-4 w-4" /> دخول أدمن
      </button>

      {open && (
        <form onSubmit={handleSubmit} className="mx-auto mt-3 flex max-w-xs items-center gap-2">
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="كلمة السر"
            aria-label="كلمة سر الأدمن"
            autoFocus
            className="min-w-0 flex-1 rounded-xl border border-gold/50 bg-background px-3 py-2 text-sm"
          />
          <Button type="submit" className="bg-gradient-gold font-black text-gold-foreground">
            دخول
          </Button>
        </form>
      )}
      {error && <p role="alert" className="mt-2 text-xs font-bold text-red-400">{error}</p>}
    </div>
  );
}

function RamadanUpdateSection() {
  const [showSoon, setShowSoon] = useState(false);
  // نبدأ بـ null عشان نتجنب اختلاف الـ SSR عن المتصفح (hydration)
  const [timeLeft, setTimeLeft] = useState<ReturnType<typeof getTimeLeft> | null>(null);

  useEffect(() => {
    setTimeLeft(getTimeLeft());
    const timer = window.setInterval(() => setTimeLeft(getTimeLeft()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const units = [
    { label: "يوم", value: timeLeft?.days },
    { label: "ساعة", value: timeLeft?.hours },
    { label: "دقيقة", value: timeLeft?.minutes },
    { label: "ثانية", value: timeLeft?.seconds },
  ];

  return (
    <section className="cv-auto container mx-auto px-4 pb-6">
      <div className="rounded-3xl border-2 border-gold bg-gradient-to-br from-gold/20 via-primary/10 to-transparent p-6 text-center shadow-gold sm:p-8">
        <button
          type="button"
          onClick={() => setShowSoon(true)}
          className="mx-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-gold px-8 py-4 text-base font-black text-gold-foreground shadow-gold transition-transform hover:scale-[1.03]"
        >
          <Moon className="h-5 w-5 fill-current" />
          تحديث رمضان 2026
        </button>

        {showSoon && !timeLeft?.finished && (
          <p aria-live="polite" className="mt-4 text-2xl font-black text-gradient-gold animate-pulse">
            قريباً 🌙
          </p>
        )}

        {/* قبل رمضان: دخول أدمن — بعد ما العداد يخلص: دخول كلاعب للكل */}
        {timeLeft?.finished ? (
          <div className="mt-3">
            <Link
              to="/ramadan"
              className="inline-flex items-center gap-2 rounded-2xl bg-gradient-gold px-8 py-3 text-base font-black text-gold-foreground shadow-gold transition-transform hover:scale-[1.03]"
            >
              <Gamepad2 className="h-5 w-5" /> دخول كلاعب
            </Link>
          </div>
        ) : (
          <RamadanAdminLogin />
        )}

        <p className="mt-4 text-sm font-bold text-foreground">
          قناة <span className="text-gold">khalidhaider</span> على يوتيوب
        </p>
        <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
          الحفلة هتقوم في أول أيام رمضان 2027
        </p>

        <div className="mx-auto mt-5 grid max-w-sm grid-cols-4 gap-2" dir="rtl" aria-label="العد التنازلي لنزول التحديث">
          {units.map(({ label, value }) => (
            <div key={label} className="rounded-xl border border-gold/50 bg-background/40 px-2 py-3">
              <div className="text-2xl font-black text-gold tabular-nums">
                {value === undefined ? "--" : String(value).padStart(2, "0")}
              </div>
              <div className="mt-0.5 text-[11px] font-bold text-muted-foreground">{label}</div>
            </div>
          ))}
        </div>

        {timeLeft?.finished && (
          <p className="mt-4 text-base font-black text-gradient-gold">بدأت الحفلة! 🎉</p>
        )}
      </div>
    </section>
  );
}

/* =========================================================
   لعبة X و O (Tic-Tac-Toe) — لعبة كاملة تحدد الفائز أو التعادل
   ========================================================= */

const WIN_LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

function calculateWinner(squares: (string | null)[]) {
  for (const [a, b, c] of WIN_LINES) {
    if (squares[a] && squares[a] === squares[b] && squares[a] === squares[c]) {
      return { winner: squares[a], line: [a, b, c] };
    }
  }
  return null;
}

type GameMode = "robot" | "friend";

function getBestRobotMove(squares: (string | null)[]) {
  let bestScore = Number.NEGATIVE_INFINITY;
  const bestMoves: number[] = [];

  for (let index = 0; index < squares.length; index += 1) {
    if (squares[index] !== null) continue;

    const nextBoard = squares.slice();
    nextBoard[index] = "O";
    const score = getMinimaxScore(nextBoard, false, 1);

    if (score > bestScore) {
      bestScore = score;
      bestMoves.length = 0;
      bestMoves.push(index);
    } else if (score === bestScore) {
      bestMoves.push(index);
    }
  }

  if (bestMoves.length === 0) return null;
  return bestMoves[Math.floor(Math.random() * bestMoves.length)] ?? null;
}

function getMinimaxScore(squares: (string | null)[], isRobotTurn: boolean, depth: number): number {
  const winner = calculateWinner(squares)?.winner;
  if (winner === "O") return 10 - depth;
  if (winner === "X") return depth - 10;
  if (squares.every((cell) => cell !== null)) return 0;

  let bestScore = isRobotTurn ? Number.NEGATIVE_INFINITY : Number.POSITIVE_INFINITY;
  const turn = isRobotTurn ? "O" : "X";

  for (let index = 0; index < squares.length; index += 1) {
    if (squares[index] !== null) continue;

    const nextBoard = squares.slice();
    nextBoard[index] = turn;
    const score = getMinimaxScore(nextBoard, !isRobotTurn, depth + 1);
    bestScore = isRobotTurn ? Math.max(bestScore, score) : Math.min(bestScore, score);
  }

  return bestScore;
}

function TicTacToe() {
  const [board, setBoard] = useState<(string | null)[]>(Array(9).fill(null));
  const [isXNext, setIsXNext] = useState(true);
  const [scores, setScores] = useState({ X: 0, O: 0, draw: 0 });
  const [gameMode, setGameMode] = useState<GameMode>("robot");

  const result = calculateWinner(board);
  const winner = result?.winner ?? null;
  const winLine = result?.line ?? [];
  const isDraw = !winner && board.every((cell) => cell !== null);
  const isRobotThinking = gameMode === "robot" && !isXNext && !winner && !isDraw;

  useEffect(() => {
    if (!isRobotThinking) return;

    const timer = window.setTimeout(() => {
      const move = getBestRobotMove(board);
      if (move === null) return;

      const nextBoard = board.slice();
      nextBoard[move] = "O";
      const nextResult = calculateWinner(nextBoard);

      if (nextResult?.winner === "O") {
        setScores((current) => ({ ...current, O: current.O + 1 }));
      } else if (nextBoard.every((cell) => cell !== null)) {
        setScores((current) => ({ ...current, draw: current.draw + 1 }));
      }

      setBoard(nextBoard);
      setIsXNext(true);
    }, 240);

    return () => window.clearTimeout(timer);
  }, [board, isRobotThinking]);

  function handleClick(index: number) {
    if (board[index] || winner || isDraw || isRobotThinking) return;
    const nextBoard = board.slice();
    nextBoard[index] = isXNext ? "X" : "O";
    setBoard(nextBoard);

    const res = calculateWinner(nextBoard);
    if (res?.winner) {
      setScores((s) => ({ ...s, [res.winner as "X" | "O"]: s[res.winner as "X" | "O"] + 1 }));
    } else if (nextBoard.every((cell) => cell !== null)) {
      setScores((s) => ({ ...s, draw: s.draw + 1 }));
    }

    setIsXNext(!isXNext);
  }

  function resetBoard(nextMode = gameMode) {
    setGameMode(nextMode);
    setBoard(Array(9).fill(null));
    setIsXNext(true);
  }

  let statusText: string;
  if (winner) {
    statusText = gameMode === "robot"
      ? winner === "X" ? "مبروك! كسبت الروبوت" : "الروبوت كسب الجولة"
      : `الفائز هو: ${winner}`;
  } else if (isDraw) {
    statusText = "تعادل! جولة قوية من الطرفين";
  } else if (isRobotThinking) {
    statusText = "الروبوت بيحلّل أفضل حركة...";
  } else if (gameMode === "robot") {
    statusText = "دورك — أنت X";
  } else {
    statusText = `دور اللاعب: ${isXNext ? "X" : "O"}`;
  }

  return (
    <div className="mx-auto w-full max-w-sm rounded-lg border border-border bg-card p-4 text-center shadow-card sm:p-5">
      <div className="mb-4 grid grid-cols-2 gap-2" role="group" aria-label="اختيار طريقة اللعب">
        <Button
          type="button"
          variant={gameMode === "robot" ? "default" : "outline"}
          className={gameMode === "robot" ? "bg-gradient-gold font-black text-gold-foreground" : "font-bold"}
          onClick={() => resetBoard("robot")}
          aria-pressed={gameMode === "robot"}
        >
          <Cpu className="h-4 w-4" /> ضد الروبوت
        </Button>
        <Button
          type="button"
          variant={gameMode === "friend" ? "default" : "outline"}
          className={gameMode === "friend" ? "bg-gradient-gold font-black text-gold-foreground" : "font-bold"}
          onClick={() => resetBoard("friend")}
          aria-pressed={gameMode === "friend"}
        >
          <User className="h-4 w-4" /> مع صديق
        </Button>
      </div>

      {gameMode === "robot" && (
        <div className="mb-3 inline-flex items-center gap-2 rounded-md border border-gold/50 bg-gold/10 px-3 py-1.5 text-xs font-black text-gold">
          <Cpu className="h-4 w-4" /> HARD — أعلى مستوى
        </div>
      )}

      <div className="mb-3 flex items-center justify-between text-xs font-black">
        <span className="text-gold">X: {scores.X}</span>
        <span className="text-muted-foreground">تعادل: {scores.draw}</span>
        <span className="text-gold">{gameMode === "robot" ? "الروبوت" : "O"}: {scores.O}</span>
      </div>

      <p
        aria-live="polite"
        className={`mb-4 min-h-7 text-base font-black ${
          winner ? "text-gold animate-pulse" : isDraw ? "text-muted-foreground" : "text-foreground"
        }`}
      >
        {statusText}
      </p>

      <div className="mx-auto grid w-full max-w-[260px] grid-cols-3 gap-2">
        {board.map((cell, i) => {
          const isWinningCell = winLine.includes(i);
          return (
            <Button
              key={i}
              type="button"
              variant="outline"
              onClick={() => handleClick(i)}
              disabled={Boolean(cell) || Boolean(winner) || isDraw || isRobotThinking}
              aria-label={`الخانة ${i + 1}${cell ? `، ${cell}` : "، فارغة"}`}
              className={`h-auto aspect-square w-full rounded-md p-0 text-3xl font-black transition-transform hover:scale-[1.03] ${
                isWinningCell
                  ? "border-gold bg-gold/20 text-gold"
                  : "border-border bg-background/40 text-foreground"
              } ${cell ? "cursor-default" : "cursor-pointer"}`}
            >
              {cell}
            </Button>
          );
        })}
      </div>

      <Button
        type="button"
        onClick={() => resetBoard()}
        className="mt-5 bg-gradient-gold font-black text-gold-foreground shadow-gold"
      >
        <RotateCcw className="h-4 w-4" />
        جولة جديدة
      </Button>
    </div>
  );
}

function TicTacToeSection() {
  const [gameStarted, setGameStarted] = useState(false);

  return (
    <section className="cv-auto container mx-auto px-4 pb-10">
      <div className="rounded-3xl border-2 border-gold bg-gradient-to-br from-gold/20 via-primary/10 to-transparent p-6 text-center shadow-gold sm:p-8">
        <Gamepad2 className="mx-auto h-10 w-10 text-gold" />
        <h2 className="mt-3 text-2xl font-black text-gradient-gold sm:text-3xl">لعبة X و O</h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
          واجه روبوت XO بأقصى مستوى — يلعب بأفضل حركة ممكنة، أو تحدّى صديقك على نفس الجهاز
        </p>

        {!gameStarted ? (
          <Button
            type="button"
            onClick={() => setGameStarted(true)}
            className="mx-auto mt-6 h-auto bg-gradient-gold px-8 py-4 text-base font-black text-gold-foreground shadow-gold"
          >
            <Play className="h-5 w-5" /> تحدّى الروبوت
          </Button>
        ) : (
          <div className="mt-6">
            <TicTacToe />
          </div>
        )}
      </div>
    </section>
  );
}

/* =========================================================
   🔔 تنبيه الأدمن — بيظهر بس لو دخلت كأدمن من صفحة
   /admin-credit-requests في نفس التبويب، وفيه طلبات كريديت جديدة.
   العدّ بيتم على السيرفر وبيتفحص بكلمة السر.
   ========================================================= */

// لازم يطابق المفتاح المستخدم في صفحة /admin-credit-requests
const CREDIT_ADMIN_SESSION_KEY = "af_credit_admin_pw";

function AdminCreditRequestsAlert() {
  const countFn = useServerFn(adminCountPending);
  const countRef = useRef(countFn);
  countRef.current = countFn;

  const [pending, setPending] = useState<number | null>(null);

  useEffect(() => {
    let active = true;

    const refresh = async () => {
      let password = "";
      try {
        password = sessionStorage.getItem(CREDIT_ADMIN_SESSION_KEY) || "";
      } catch {
        /* تجاهل */
      }
      if (!password) {
        if (active) setPending(null);
        return;
      }
      try {
        const count = await countRef.current({ data: { password } });
        if (active) setPending(count);
      } catch {
        if (active) setPending(null);
      }
    };

    refresh();
    const timer = window.setInterval(refresh, 30000);

    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, []);

  if (pending === null) return null;

  return (
    <div className="container mx-auto px-4 pt-3">
      <Link
        to="/admin-credit-requests"
        className={`flex items-center justify-center gap-2 rounded-2xl border-2 px-4 py-3 text-sm font-black transition-transform hover:scale-[1.01] ${
          pending > 0
            ? "border-red-500 bg-red-500/15 text-red-400 animate-pulse"
            : "border-border bg-card text-muted-foreground"
        }`}
      >
        🔔 {pending > 0 ? `عندك ${pending} طلب كريديت جديد — افتح الطلبات` : "طلبات شراء الكريديت"}
      </Link>
    </div>
  );
}

function Landing() {
  const { user } = useAuth();
  const [showMore, setShowMore] = useState(false);

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-border/50 bg-background/95">
        <div className="container mx-auto flex items-center justify-between px-4 py-4">
          <div className="flex items-center gap-3">
            <Link to="/" className="flex items-center gap-2">
              <Sparkles className="h-6 w-6 text-gold" />
              <span className="text-xl font-black text-gradient-gold">انمي فورج</span>
            </Link>
            <GlobalLanguageSelector />
          </div>
          <nav className="flex items-center gap-2">
            <Link to="/audio" className="hidden sm:inline-flex rounded-lg border border-border bg-card px-3 py-2 text-xs font-bold">
              الصوتيات
            </Link>
            {user ? (
              <>
                <Link to="/profile" className="flex items-center gap-1 rounded-lg border border-gold/50 bg-gold/10 px-3 py-2 text-xs font-black text-gold">
                  <User className="h-3.5 w-3.5" /> PROFILE
                </Link>
                <Link to="/dashboard" className="rounded-lg bg-gradient-gold px-3 py-2 text-xs font-black text-gold-foreground shadow-gold">
                  لوحتي
                </Link>
              </>
            ) : (
              <Link to="/login" className="rounded-lg bg-gradient-gold px-4 py-2 text-sm font-bold text-gold-foreground shadow-gold">
                تسجيل الدخول
              </Link>
            )}
          </nav>
        </div>
      </header>

      {/* SEO: h1 مخفي بصرياً لتعزيز الكلمات المفتاحية دون التأثير على التصميم */}
      <h1 className="sr-only">
        انمي فورج Anime Forge — مشاهدة انمي مترجم اونلاين وتوليد أنمي بالذكاء الاصطناعي
      </h1>

      {/* 🟢 نشيطين حاليًا + 🟡 المطورين حاليًا — أول حاجة فوق */}
      <LiveVisitorsBadge />

      {/* 🔔 تنبيه طلبات الكريديت — للأدمن بس */}
      <AdminCreditRequestsAlert />

      {/* 🔑 كارت ترحيب صغير — يظهر للزائر غير المسجّل فقط */}
      {!user && (
        <section className="container mx-auto px-4 pt-5">
          <div className="flex justify-center">
            <Link
              to="/login"
              className="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-gold/10 px-4 py-1.5 text-xs font-bold text-gold transition-colors hover:border-gold"
            >
              <LogIn className="h-3.5 w-3.5" />
              أهلا بك، سجّل دخولك لعالم الأنمي
            </Link>
          </div>
        </section>
      )}

      {/* Big Gold CTA — Free Shorts */}
      <section className="cv-auto container mx-auto px-4 pt-6">
        <Link to="/free-shorts" className="block rounded-3xl border-2 border-gold bg-gradient-to-br from-gold/30 via-gold/10 to-transparent p-4 shadow-gold transition-transform hover:scale-[1.01] sm:p-5">
          <div className="flex items-center justify-between gap-4">
            <div className="min-w-0">
              <span className="inline-flex items-center gap-1 rounded-full bg-gold px-3 py-1 text-[10px] font-black text-gold-foreground">
                <Sparkles className="h-3 w-3" /> مجاني للجميع
              </span>
              <h2 className="mt-2 text-lg font-black text-gradient-gold sm:text-2xl">نشر فيديوهات شورتس القوية</h2>
              <p className="mt-1 text-xs text-muted-foreground sm:text-sm">30 ثانية كحد أقصى · تظهر لكل زوار الموقع · بدون كريديت</p>
            </div>
            <Upload className="h-9 w-9 shrink-0 text-gold sm:h-12 sm:w-12" />
          </div>
        </Link>
      </section>

      {/* Main Grid */}
      <section className="cv-auto container mx-auto px-4 pb-10">
        <div className="grid grid-cols-2 gap-2.5 sm:gap-3 md:grid-cols-3 lg:grid-cols-4">
          <Link to="/audio" className="group rounded-2xl border border-border bg-card p-3 sm:p-4 transition-colors hover:border-gold">
            <Music className="h-7 w-7 sm:h-8 sm:w-8 text-gold" />
            <h3 className="mt-2 text-sm font-black sm:text-base">مكتبة الصوتيات</h3>
            <p className="mt-1 text-[11px] leading-snug text-muted-foreground sm:text-xs">استمع مجاناً · التحميل 5 كريدت لكل ملف</p>
          </Link>

          <div aria-disabled="true" className="relative cursor-not-allowed overflow-hidden rounded-2xl border-2 border-border p-3 sm:p-4 opacity-60">
            <span className="absolute left-2 top-2 rounded-full bg-muted px-2 py-0.5 text-[9px] sm:text-[10px] font-black text-muted-foreground">مغلق الآن</span>
            <Wand2 className="h-7 w-7 sm:h-8 sm:w-8 text-muted-foreground" />
            <h3 className="mt-2 text-sm font-black sm:text-base text-muted-foreground">حذف العلامة المائية</h3>
            <p className="mt-1 text-[11px] leading-snug text-muted-foreground sm:text-xs">الخدمة مغلقة مؤقتاً</p>
          </div>

          {/* شات برمجي — مدفوع بالكريدت */}
          <PaidFeatureGate featureKey="ai_chat" href="https://anime-forge-ai-coder.lovable.app/login" className="group relative block w-full overflow-hidden rounded-2xl border-2 p-3 sm:p-4 text-right transition-transform hover:scale-[1.01]" style={{ borderColor: "#3b82f6", background: "linear-gradient(135deg, rgba(59,130,246,0.25), transparent)" }}>
            <span className="absolute left-2 top-2 rounded-full bg-red-500 px-2 py-0.5 text-[9px] sm:text-[10px] font-black text-white">New</span>
            <Rocket className="h-7 w-7 sm:h-8 sm:w-8" style={{ color: "#3b82f6" }} />
            <h3 className="mt-2 text-sm font-black sm:text-base" style={{ color: "#3b82f6" }}>شات برمجي</h3>
            <p className="mt-1 text-[11px] leading-snug text-muted-foreground sm:text-xs">30 كريدت لكل ساعة · زوّد الساعات براحتك</p>
          </PaidFeatureGate>

          <PaidFeatureGate featureKey="keys" href="https://anime-key-forge.lovable.app/" className="group relative block w-full overflow-hidden rounded-2xl border-2 p-3 sm:p-4 text-right transition-transform hover:scale-[1.01]" style={{ borderColor: "#a855f7", background: "linear-gradient(135deg, rgba(168,85,247,0.25), transparent)" }}>
            <span className="absolute left-2 top-2 rounded-full bg-white px-2 py-0.5 text-[9px] sm:text-[10px] font-black" style={{ color: "#a855f7" }}>جديد</span>
            <Sparkles className="h-7 w-7 sm:h-8 sm:w-8" style={{ color: "#a855f7" }} />
            <h3 className="mt-2 text-sm font-black sm:text-base" style={{ color: "#a855f7" }}>إنشاء مفاتيح</h3>
            <p className="mt-1 text-[11px] leading-snug text-muted-foreground sm:text-xs">30 كريدت لكل ساعة · ساعتين 60 · 3 ساعات 90 وهكذا</p>
          </PaidFeatureGate>

          <PaidFeatureGate featureKey="art4k" href="https://anime-forge-4k-art.lovable.app/" className="group relative block w-full overflow-hidden rounded-2xl border-2 p-3 sm:p-4 text-right transition-transform hover:scale-[1.01]" style={{ borderColor: "#f97316", background: "linear-gradient(135deg, rgba(249,115,22,0.25), transparent)" }}>
            <span className="absolute left-2 top-2 rounded-full bg-white px-2 py-0.5 text-[9px] sm:text-[10px] font-black" style={{ color: "#f97316" }}>جديد</span>
            <Wand2 className="h-7 w-7 sm:h-8 sm:w-8" style={{ color: "#f97316" }} />
            <h3 className="mt-2 text-sm font-black sm:text-base" style={{ color: "#f97316" }}>توليد جودة أنمي صورية خيالية</h3>
            <p className="mt-1 text-[11px] leading-snug text-muted-foreground sm:text-xs">30 كريدت لكل ساعة · زوّد الساعات براحتك</p>
          </PaidFeatureGate>

          <PaidFeatureGate featureKey="dubbing" href="https://anime-forge-dummling.lovable.app/" className="group relative block w-full overflow-hidden rounded-2xl border-2 p-3 sm:p-4 text-right transition-transform hover:scale-[1.01]" style={{ borderColor: "#22c55e", background: "linear-gradient(135deg, rgba(34,197,94,0.25), transparent)" }}>
            <span className="absolute left-2 top-2 rounded-full bg-white px-2 py-0.5 text-[9px] sm:text-[10px] font-black" style={{ color: "#22c55e" }}>جديد</span>
            <Film className="h-7 w-7 sm:h-8 sm:w-8" style={{ color: "#22c55e" }} />
            <h3 className="mt-2 text-sm font-black sm:text-base" style={{ color: "#22c55e" }}>دبلجة فيديوهات</h3>
            <p className="mt-1 text-[11px] leading-snug text-muted-foreground sm:text-xs">دبلجة من الإنجليزية أو الصينية أو اليابانية للعربية · 30 كريدت لكل ساعة</p>
          </PaidFeatureGate>

          <Link to="/anime-market" className="group relative overflow-hidden rounded-2xl border-2 p-3 sm:p-4 transition-transform hover:scale-[1.01]" style={{ borderColor: "#ec4899", background: "linear-gradient(135deg, rgba(236,72,153,0.25), transparent)" }}>
            <span className="absolute left-2 top-2 rounded-full bg-white px-2 py-0.5 text-[9px] sm:text-[10px] font-black" style={{ color: "#ec4899" }}>جديد</span>
            <Upload className="h-7 w-7 sm:h-8 sm:w-8" style={{ color: "#ec4899" }} />
            <h3 className="mt-2 text-sm font-black sm:text-base" style={{ color: "#ec4899" }}>نشر فيديوهات أنمي</h3>
            <p className="mt-1 text-[11px] leading-snug text-muted-foreground sm:text-xs">ارفع فيديو أنمي حتى 30 دقيقة، حدّد سعرك بالكريدت (حتى 100)، انشره وناس تشتريه — تحصل على 80% من كل بيعة</p>
          </Link>

          <Link to="/anime-market" className="group relative overflow-hidden rounded-2xl border-2 p-3 sm:p-4 transition-transform hover:scale-[1.01]" style={{ borderColor: "#eab308", background: "linear-gradient(135deg, rgba(234,179,8,0.25), transparent)" }}>
            <span className="absolute left-2 top-2 rounded-full bg-white px-2 py-0.5 text-[9px] sm:text-[10px] font-black" style={{ color: "#eab308" }}>جديد</span>
            <Film className="h-7 w-7 sm:h-8 sm:w-8" style={{ color: "#eab308" }} />
            <h3 className="mt-2 text-sm font-black sm:text-base" style={{ color: "#eab308" }}>أفلام أنمي</h3>
            <p className="mt-1 text-[11px] leading-snug text-muted-foreground sm:text-xs">ارفع فيلم أنمي حتى ساعتين بسعر يصل إلى 200 كريدت — عرض بجودة 480p ومشغّل احترافي مريح</p>
          </Link>

          <PaidFeatureGate featureKey="world_cup" to="/world-cup" className="group relative block w-full overflow-hidden rounded-2xl border-2 p-3 sm:p-4 text-right transition-transform hover:scale-[1.01]" style={{ borderColor: "#10b981", background: "linear-gradient(135deg, rgba(16,185,129,0.30), transparent)" }}>
            <span className="absolute left-2 top-2 rounded-full bg-red-500 px-2 py-0.5 text-[9px] sm:text-[10px] font-black text-white">HOT</span>
            <span className="text-2xl sm:text-3xl">⚽</span>
            <h3 className="mt-2 text-sm font-black sm:text-base" style={{ color: "#10b981" }}>كأس العالم</h3>
            <p className="mt-1 text-[11px] leading-snug text-muted-foreground sm:text-xs">ادفع 10 كريدت كل شهر للدخول واللعب · خمّن نتيجة الماتش واربح كريدت</p>
          </PaidFeatureGate>

          <Link to="/social" className="group relative overflow-hidden rounded-2xl border-2 p-3 sm:p-4 transition-transform hover:scale-[1.01]" style={{ borderColor: "#06b6d4", background: "linear-gradient(135deg, rgba(6,182,212,0.30), transparent)" }}>
            <span className="absolute left-2 top-2 rounded-full bg-emerald-500 px-2 py-0.5 text-[9px] sm:text-[10px] font-black text-white">LIVE</span>
            <MessageCircle className="h-7 w-7 sm:h-8 sm:w-8" style={{ color: "#06b6d4" }} />
            <h3 className="mt-2 text-sm font-black sm:text-base" style={{ color: "#06b6d4" }}>تواصل اجتماعي</h3>
            <p className="mt-1 text-[11px] leading-snug text-muted-foreground sm:text-xs">دردشة مباشرة مع كل الزوار · صور · صوت · ملفات · تُحذف بعد 10 ساعات</p>
          </Link>

          {/* كرت المهمات والمكافآت */}
          <Link to="/tasks" className="group relative overflow-hidden rounded-2xl border-2 border-purple-500/80 bg-slate-900 p-3 sm:p-4 transition-transform hover:scale-[1.01]">
            <span className="absolute left-2 top-2 rounded-full bg-purple-500 px-2 py-0.5 text-[9px] sm:text-[10px] font-black text-white animate-pulse">
              اربح كريديت
            </span>
            <h3 className="mt-2 text-sm font-black sm:text-base" style={{ color: "#a855f7" }}>
              مركز المهمات والمكافآت 🎯
            </h3>
            <p className="mt-1 text-[11px] leading-snug text-muted-foreground sm:text-xs">
              أكمل المهمات اليومية، شارك الموقع، واربح كريديت مجاني لحسابك فوراً
            </p>
          </Link>

          {/* رسم وأنميشن 2D */}
          <PaidFeatureGate
            featureKey="draw2d"
            href="https://speed-ink-dream.lovable.app"
            className="group relative block w-full overflow-hidden rounded-2xl border-2 border-pink-500/70 bg-gradient-to-br from-pink-500/20 to-rose-500/10 p-3 sm:p-4 text-right transition-transform hover:scale-[1.01]"
          >
            <span className="text-2xl sm:text-3xl">🎨</span>
            <h3 className="mt-2 text-sm font-black sm:text-base text-pink-400">ارسم بسهولة وأنميشن 2D</h3>
            <p className="mt-1 text-[11px] leading-snug text-muted-foreground sm:text-xs">
              30 كريدت لكل ساعة · وخلفيات أنمي رهيبة
            </p>
          </PaidFeatureGate>

          {/* زر المانجا */}
          <Link
            to="/manga"
            className="group relative block w-full overflow-hidden rounded-2xl border-2 border-amber-500/60 bg-gradient-to-br from-amber-500/15 to-orange-500/10 p-3 sm:p-4 text-right transition-transform hover:scale-[1.01]"
          >
            <span className="absolute left-2 top-2 rounded-full bg-green-600 px-2 py-0.5 text-[9px] sm:text-[10px] font-black text-white">
              متاح الآن
            </span>
            <span className="text-2xl sm:text-3xl">📖</span>
            <h3 className="mt-2 text-sm font-black sm:text-base text-amber-600">استوديو المانجا</h3>
            <p className="mt-1 text-[11px] leading-snug text-muted-foreground sm:text-xs">
              ارسم مانجا بالألوان · أقلام وفرش ومكتبة عناصر · لوحات وفقاعات حوار وأنميشن بالإطارات
            </p>
          </Link>

          {/* 🎡 عجلة الحظ — مقفولة مؤقتاً (عشان تفتحها تاني رجّع الـ Link لـ /wheel) */}
          <div
            aria-disabled="true"
            className="relative cursor-not-allowed overflow-hidden rounded-2xl border-2 border-border bg-card p-3 sm:p-4 opacity-60"
          >
            <span className="absolute left-2 top-2 rounded-full bg-muted px-2 py-0.5 text-[9px] sm:text-[10px] font-black text-muted-foreground">
              مغلق مؤقتاً
            </span>
            <span className="text-2xl sm:text-3xl grayscale">🎡</span>
            <h3 className="mt-2 text-sm font-black sm:text-base text-muted-foreground">عجلة الحظ</h3>
            <p className="mt-1 text-[11px] leading-snug text-muted-foreground sm:text-xs">
              مقفولة مؤقتاً وهتتفتح قريباً 🔒
            </p>
          </div>

          {/* جرافيك ديزاين */}
          <Link
            to="/graphic-design"
            className="group relative overflow-hidden rounded-2xl border-2 border-red-500/80 bg-gradient-to-br from-red-600/25 to-red-900/10 p-3 sm:p-4 transition-transform hover:scale-[1.01]"
          >
            <span className="absolute left-2 top-2 rounded-full bg-red-600 px-2 py-0.5 text-[9px] sm:text-[10px] font-black text-white animate-pulse">
              جديد
            </span>
            <span className="text-2xl sm:text-3xl">🖌️</span>
            <h3 className="mt-2 text-sm font-black sm:text-base text-red-500">جرافيك ديزاين</h3>
            <p className="mt-1 text-[11px] leading-snug text-muted-foreground sm:text-xs">
              اكسب فلوس من جرافيك ديزاين وبيع للناس، وبيع لوحات أنمي ولوحات وكتابة لوحات وشركات ونصوص
            </p>
          </Link>

          {/* استوديو النماذج — إنشاء نموذج ذكاء اصطناعي مخصص (جديد) */}
          <Link
            to="/model-studio"
            className="group relative overflow-hidden rounded-2xl border-2 p-3 sm:p-4 transition-transform hover:scale-[1.01]"
            style={{ borderColor: "#84cc16", background: "linear-gradient(135deg, rgba(132,204,22,0.25), transparent)" }}
          >
            <span
              className="absolute left-2 top-2 rounded-full bg-white px-2 py-0.5 text-[9px] sm:text-[10px] font-black"
              style={{ color: "#84cc16" }}
            >
              جديد
            </span>
            <Cpu className="h-7 w-7 sm:h-8 sm:w-8" style={{ color: "#84cc16" }} />
            <h3 className="mt-2 text-sm font-black sm:text-base" style={{ color: "#84cc16" }}>
              إنشاء نموذج ذكاء اصطناعي مخصص
            </h3>
            <p className="mt-1 text-[11px] leading-snug text-muted-foreground sm:text-xs">
              درّب نموذج شخصية خاص بك على السحابة (مثل Gemini)، وابيعه أو استخدمه في التوليد — 10 صور فقط واسم الشخصية
            </p>
          </Link>

          {/* 📣 تابعنا — فوق "المزيد من الخدمات" */}
          <FollowUsSection />

          {/* المزيد — قسم قابل للطي يجمع القرآن / تقديم إدارة / تقديم مطور */}
          <div className="col-span-full">
            <button
              onClick={() => setShowMore(!showMore)}
              className="flex w-full items-center justify-between rounded-2xl border-2 border-border bg-card px-4 py-3 text-sm font-black sm:text-base transition-colors hover:border-gold"
            >
              <span className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-gold" /> المزيد من الخدمات
              </span>
              <ChevronDown className={`h-5 w-5 transition-transform ${showMore ? "rotate-180" : ""}`} />
            </button>

            {showMore && (
              <div className="mt-3 grid gap-3 sm:grid-cols-3">
                <a
                  href="https://anime-forge-quran.lovable.app/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex flex-col items-center gap-2 rounded-2xl border border-border bg-card p-3 sm:p-4 text-center transition-colors hover:border-gold"
                >
                  <span className="text-2xl sm:text-3xl">📖</span>
                  <span className="font-black">قراءة القرآن الكريم</span>
                </a>

                <Link
                  to="/apply-admin"
                  className="flex flex-col items-center gap-2 rounded-2xl border border-border bg-card p-3 sm:p-4 text-center transition-colors hover:border-gold"
                >
                  <Shield className="h-7 w-7 text-gold" />
                  <span className="font-black">تقديم إدارة — 500 كريدت شهرياً</span>
                </Link>

                <Link
                  to="/apply-developer"
                  className="flex flex-col items-center gap-2 rounded-2xl border border-border bg-card p-3 sm:p-4 text-center transition-colors hover:border-gold"
                >
                  <Code2 className="h-7 w-7 text-gold" />
                  <span className="font-black">تقديم مطوّر — 25% من الأرباح</span>
                </Link>
              </div>
            )}
          </div>

          {/* 👑 اشتراكات وباقات كريديت — مفتوحة */}
          <div className="col-span-full">
            <Link
              to="/subscriptions"
              className="group relative block w-full overflow-hidden rounded-2xl border-2 border-gold bg-gradient-to-br from-gold/25 via-gold/10 to-transparent px-4 py-3 shadow-gold transition-transform hover:scale-[1.01]"
            >
              <span className="flex items-center gap-2 text-base font-black text-gradient-gold">
                <Crown className="h-6 w-6 text-gold" /> اشتراكات وباقات كريديت
              </span>
              <p className="mt-1 text-[11px] leading-snug text-muted-foreground sm:text-xs">
                اشحن كريديت أو اشترك في باقة — الدفع بفودافون كاش أو WE Pay
              </p>
            </Link>
          </div>
        </div>

        <div className="mx-auto mt-5 max-w-xl space-y-2.5">
          {/* زر تنزيل التطبيق على جهازك — أبيض (بنغيّر ألوان الزر الداخلي من هنا) */}
          <div className="[&_button]:!border-white [&_button]:!bg-white [&_button]:!bg-none [&_button]:!text-slate-900 [&_button]:!shadow-lg [&_button:hover]:!bg-white/90 [&_button_svg]:!text-slate-900">
            <InstallAppButton />
          </div>

          {/* تحميل تطبيق APK — أبيض */}
          <a
            href="/app-release.apk"
            download="AnimeForge.apk"
            className="w-full rounded-2xl border-2 border-white bg-white py-3 text-sm font-black text-slate-900 sm:text-base shadow-lg flex items-center justify-center gap-2 hover:scale-[1.01] hover:bg-white/90 transition"
          >
            <Download className="h-5 w-5 text-emerald-600" />
            تحميل تطبيق انمي فورج (APK) مباشرة على جهازك
          </a>

          {/* صنع شخصيات وأنميشن — أبيض */}
          <a
            href="https://anime-forge-glb-1440p.lovable.app/"
            target="_blank"
            rel="noopener noreferrer"
            className="w-full rounded-2xl border-2 border-white bg-white py-3 text-sm font-black text-slate-900 sm:text-base shadow-lg flex items-center justify-center gap-2 hover:scale-[1.01] hover:bg-white/90 transition"
          >
            <Palette className="h-5 w-5 text-fuchsia-600" />
            صنع شخصيات وأنميشن — مجاني بالكامل
          </a>

          {/* نزلت لعبة انمي فورج — كارت أبيض */}
          <a
            href="https://anime-forge-boxes-leguce.lovable.app/"
            target="_blank"
            rel="noopener noreferrer"
            className="block rounded-2xl border-2 border-white bg-white p-3 shadow-lg transition-transform hover:scale-[1.01]"
          >
            <div className="flex items-center gap-2 text-slate-900 font-black text-sm sm:text-base mb-2">
              <Smartphone className="h-5 w-5 text-sky-600" />
              نزلت لعبة انمي فورج وتحقيقات انمية وكأس العالم
            </div>
            <img
              src={gameComingSoon}
              alt="لعبة انمي فورج — تحقيقات أنمية وكأس العالم"
              className="w-full rounded-xl border border-slate-200"
              loading="lazy"
            />
            <p className="mt-2 text-xs text-slate-600">تعب لمدة شهرين</p>
          </a>
        </div>
      </section>

      {/* تخمين الشخصية */}
      <section className="cv-auto container mx-auto px-4 pb-6">
        <Link to="/guess-character" className="block rounded-3xl border-2 border-red-500/70 bg-gradient-to-br from-red-500/15 to-amber-500/10 p-6 text-center shadow-card transition-transform hover:scale-[1.01]">
          <span className="text-4xl">🕵️</span>
          <h2 className="mt-2 text-2xl font-black text-red-500">تخمين الشخصية</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">شوف جزء من وجه شخصية أنمي وخمّنها — كل إجابة صح = 1 كريدت · الشخصيات بترجع كل 5 دقايق</p>
          <span className="mt-4 inline-block rounded-2xl bg-red-500 px-8 py-3 text-base font-black text-white">العب دلوقتي</span>
        </Link>
      </section>

      {/* 🌙 تحديث رمضان 2026 — تحت لعبة تخمين الشخصية */}
      <RamadanUpdateSection />

      {/* لعبة X و O */}
      <TicTacToeSection />

      {/* Quick info */}
      <section className="cv-auto container mx-auto px-4 py-8">
        <div className="grid gap-4 md:grid-cols-3">
          {[
            { icon: Upload, title: "ارفع مشروعك", desc: "فيديو حتى دقيقتين (مجاني) أو 30 دقيقة (Pro)" },
            { icon: DollarSign, title: "حدّد سعرك", desc: "بالجنيه + رقم فودافون كاش" },
            { icon: Play, title: "وافق على التفعيل", desc: "بعد تحويل المشتري، تفعّل الفيديو له فوراً" },
          ].map(({ icon: Icon, title, desc }) => (
            <div key={title} className="rounded-2xl border border-border bg-card p-5 shadow-card">
              <Icon className="h-7 w-7 text-gold" />
              <h3 className="mt-3 text-base font-bold">{title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* نبذة + سياسة الاستخدام + بنود الخدمة */}
      <section className="cv-auto container mx-auto px-4 pb-10">
        <div className="grid gap-4 md:grid-cols-3">
          <article className="rounded-2xl border border-border bg-card p-5 shadow-card">
            <h2 className="text-lg font-black text-gradient-gold">نبذة عن انمي فورج Anime Forge</h2>
            <p className="mt-2 text-sm leading-7 text-foreground/85">
              انمي فورج (Anime Forge) منصة عربية متخصصة في مشاهدة انمي مترجم اونلاين وإنتاج وتوليد حلقات أنمي أصلية بالكامل
              بالذكاء الاصطناعي، بدءاً من الفكرة والتحريك وحتى الإخراج النهائي. نهدف لتقديم تجربة بصرية سينمائية فريدة
              لعشاق الأنمي بجودة عالية تصل إلى 4K Ultra HD، مع دبلجة عربية وشورتس أنمي وأفلام أنمي حصرية.
            </p>
          </article>

          <article className="rounded-2xl border border-border bg-card p-5 shadow-card">
            <h2 className="text-lg font-black text-gradient-gold">سياسة الاستخدام</h2>
            <ul className="mt-2 space-y-2 text-sm leading-7 text-foreground/85">
              <li><b>الملكية الفكرية:</b> جميع حلقات الأنمي والتصاميم والمحتوى المولد داخل المنصة إنتاج حصري ومملوك للموقع، وتُتاح للمشاهدة والاستخدام الشخصي فقط.</li>
              <li><b>جودة العرض:</b> نضمن توفير المحتوى بأعلى دقة ممكنة (4K)، مع الاعتماد على اتصال المستخدم بالإنترنت لضمان سلاسة البث.</li>
              <li><b>الاستخدام المقبول:</b> يُمنع منعاً باتاً تنزيل أو إعادة رفع أو استخدام أي جزء من الحلقات لأغراض تجارية أو إعادة توزيعها دون إذن كتابي مسبق.</li>
              <li><b>حدود المسؤولية:</b> المحتوى المعروض مخصص لأغراض الترفيه والاستعراض الفني، والموقع غير مسؤول عن أي استخدام غير مصرح به للمحتوى خارج المنصة الرسمية.</li>
            </ul>
          </article>

          <article className="rounded-2xl border border-border bg-card p-5 shadow-card">
            <h2 className="text-lg font-black text-gradient-gold">بنود الخدمة</h2>
            <ul className="mt-2 space-y-2 text-sm leading-7 text-foreground/85">
              <li><b>قبول الشروط:</b> باستخدامك لموقعنا أو الوصول إلى محتوانا، فإنك تقر بموافقتك على كافة الشروط والبنود الواردة هنا.</li>
              <li><b>حساب المستخدم:</b> في حال توفر ميزة إنشاء حساب، يقع على عاتق المستخدم مسؤولية الحفاظ على سرية بيانات دخوله، ولا نتحمل أي مسؤولية عن أي نشاط يتم عبر حسابه.</li>
              <li><b>تعديل الخدمات والشروط:</b> نحتفظ بالحق الكامل في تعديل أو تعليق أو إيقاف أي جزء من الخدمة أو تحديث هذه البنود في أي وقت دون إشعار مسبق.</li>
              <li><b>إنهاء الخدمة:</b> يحق لإدارة الموقع إيقاف أو حظر وصول أي مستخدم ينتهك سياسات الاستخدام أو يمارس سلوكاً يضر بالمنصة أو حقوقها.</li>
            </ul>
          </article>
        </div>
      </section>

      <footer className="border-t border-border/50 py-8 text-center text-sm text-muted-foreground">
        <div className="mb-3 flex items-center justify-center gap-2">
          <Link to="/legal" hash="policy" className="rounded-full border border-border px-3 py-1 text-[11px] font-bold hover:text-foreground">
            سياسة الاستخدام
          </Link>
          <Link to="/legal" hash="terms" className="rounded-full border border-border px-3 py-1 text-[11px] font-bold hover:text-foreground">
            بنود الخدمة
          </Link>
        </div>
        © {new Date().getFullYear()} منصة انمي فورج — جميع الحقوق محفوظة
      </footer>
    </div>
  );
}
