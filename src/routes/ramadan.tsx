// المسار: src/routes/ramadan.tsx
import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/ramadan")({
  head: () => ({
    meta: [{ title: "ليالي رمضان 🌙 — انمي فورج" }, { name: "robots", content: "noindex" }],
  }),
  component: RamadanPage,
});

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;

const CARD = "rounded-3xl border-2 border-gold/60 bg-card p-5 shadow-card";
const GOLD_BTN =
  "rounded-2xl bg-gradient-gold px-6 py-3 text-sm font-black text-gold-foreground shadow-gold transition-transform hover:scale-[1.03] disabled:opacity-50";

function shuffle<T>(items: T[]) {
  const list = items.slice();
  for (let i = list.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

/* ====================== الزينة ====================== */

const STYLES = `
@keyframes rm-swing { 0%,100% { transform: rotate(-6deg) } 50% { transform: rotate(6deg) } }
@keyframes rm-twinkle { 0%,100% { opacity: .2 } 50% { opacity: 1 } }
.rm-lantern { transform-origin: top center; animation: rm-swing 3.5s ease-in-out infinite }
.rm-star { position: absolute; animation: rm-twinkle 2.4s ease-in-out infinite }
@media (prefers-reduced-motion: reduce) { .rm-lantern, .rm-star { animation: none } }
`;

function Lantern({ color, rope, delay }: { color: string; rope: number; delay: number }) {
  return (
    <svg
      className="rm-lantern"
      style={{ animationDelay: `${delay}s` }}
      width="44"
      height={rope + 78}
      viewBox={`0 0 44 ${rope + 78}`}
      aria-hidden="true"
    >
      <line x1="22" y1="0" x2="22" y2={rope} stroke="#d4a017" strokeWidth="1.5" />
      <g transform={`translate(0 ${rope})`}>
        <circle cx="22" cy="4" r="4" fill="none" stroke="#f5c542" strokeWidth="2" />
        <path d="M12 20 Q22 4 32 20 Z" fill="#f5c542" />
        <path d="M12 20 L6 38 L12 60 H32 L38 38 L32 20 Z" fill={color} stroke="#f5c542" strokeWidth="2" />
        <path d="M17 20 L14 38 L17 60 M27 20 L30 38 L27 60" fill="none" stroke="#f5c542" />
        <ellipse cx="22" cy="42" rx="5" ry="9" fill="#fff3b0" opacity=".9" />
        <path d="M10 60 H34 L29 68 H15 Z" fill="#f5c542" />
        <line x1="22" y1="68" x2="22" y2="78" stroke="#f5c542" strokeWidth="2" />
      </g>
    </svg>
  );
}

function Decorations() {
  const flags = ["#ef4444", "#f5c542", "#22c55e", "#3b82f6", "#a855f7"];
  return (
    <div className="pointer-events-none relative overflow-hidden" aria-hidden="true">
      {/* حبل الزينة */}
      <div className="flex h-7 w-full justify-between border-t-2 border-gold/60">
        {Array.from({ length: 24 }, (_, i) => (
          <span
            key={i}
            className="h-6 w-4 shrink-0"
            style={{ background: flags[i % flags.length], clipPath: "polygon(0 0,100% 0,50% 100%)" }}
          />
        ))}
      </div>
      <div className="-mt-6 flex justify-around">
        <Lantern color="#b91c1c" rope={24} delay={0} />
        <Lantern color="#047857" rope={52} delay={0.6} />
        <Lantern color="#6d28d9" rope={32} delay={1.2} />
        <Lantern color="#1d4ed8" rope={60} delay={0.3} />
        <Lantern color="#c2410c" rope={28} delay={0.9} />
      </div>
      {[8, 19, 33, 47, 61, 74, 88].map((left, i) => (
        <span
          key={left}
          className="rm-star text-gold"
          style={{ left: `${left}%`, top: `${40 + ((i * 37) % 80)}px`, animationDelay: `${i * 0.35}s` }}
        >
          ✦
        </span>
      ))}
    </div>
  );
}

/* ====================== المسابقة ====================== */

const CATEGORIES = [
  { id: "prophet", label: "النبي محمد ﷺ", icon: "🕌" },
  { id: "quran", label: "القرآن الكريم", icon: "📖" },
  { id: "prophets", label: "قصص الأنبياء", icon: "⭐" },
  { id: "ramadan", label: "رمضان", icon: "🌙" },
  { id: "anime", label: "الأنمي", icon: "⚔️" },
  { id: "general", label: "معلومات عامة", icon: "🌍" },
];

type Question = { id: number; question: string; options: string[] };
type Verdict = {
  correct: boolean;
  answer: string;
  credits: number;
  applied: boolean;
  trial: boolean;
  capped: boolean;
};

function Quiz({ password, trial }: { password: string | null; trial: boolean }) {
  const { user } = useAuth();
  const [questions, setQuestions] = useState<Question[] | null>(null);
  const [category, setCategory] = useState("");
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState("");
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [score, setScore] = useState({ correct: 0, credits: 0 });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (!user && !trial) {
    return (
      <div className={`${CARD} text-center`}>
        <p className="mb-4 font-black">سجّل دخولك عشان تجاوب وتكسب هدايا الكريديت 🎁</p>
        <Link to="/login" search={{ redirect: "/ramadan" }} className={`${GOLD_BTN} inline-block`}>
          تسجيل الدخول
        </Link>
      </div>
    );
  }

  async function start(id: string) {
    if (busy) return;
    setBusy(true);
    setError("");
    const { data, error: rpcError } = await db.rpc("ramadan_get_questions", {
      p_category: id,
      p_password: password,
    });
    setBusy(false);
    if (rpcError) return setError("مقدرناش نجيب الأسئلة، جرّب تاني");
    if (!data?.length) return setError("خلّصت كل أسئلة القسم ده 👏 اختار قسم تاني");
    setCategory(id);
    setQuestions((data as Question[]).map((q) => ({ ...q, options: shuffle(q.options) })));
    setIndex(0);
    setPicked("");
    setVerdict(null);
    setScore({ correct: 0, credits: 0 });
  }

  async function choose(question: Question, choice: string) {
    if (picked || busy) return;
    setPicked(choice);
    setBusy(true);
    setError("");
    const { data, error: rpcError } = await db.rpc("ramadan_answer", {
      p_question_id: question.id,
      p_choice: choice,
      p_password: password,
    });
    setBusy(false);
    if (rpcError) {
      if (String(rpcError.message).includes("already_answered")) {
        setError("السؤال ده اتجاوب قبل كده");
        setIndex((i) => i + 1);
      } else {
        setError("الإجابة ما وصلتش، اختار تاني");
      }
      setPicked("");
      return;
    }
    const result = data as Verdict;
    setVerdict(result);
    setScore((s) => ({
      correct: s.correct + (result.correct ? 1 : 0),
      credits: s.credits + result.credits,
    }));
  }

  const current = questions?.[index];

  if (!questions) {
    return (
      <div className={CARD}>
        <h2 className="text-center text-xl font-black text-gradient-gold">اختار القسم</h2>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              disabled={busy}
              onClick={() => start(c.id)}
              className="rounded-2xl border border-gold/40 bg-background/40 p-4 font-black hover:border-gold"
            >
              <span className="block text-3xl">{c.icon}</span>
              {c.label}
            </button>
          ))}
        </div>
        {error && <p role="alert" className="mt-3 text-center text-sm font-bold text-gold">{error}</p>}
      </div>
    );
  }

  if (!current) {
    return (
      <div className={`${CARD} text-center`}>
        <p className="text-5xl">🎉</p>
        <p className="mt-2 text-xl font-black">
          جاوبت صح {score.correct} من {questions.length}
        </p>
        <p className="mt-1 text-gold font-black">
          {trial ? "وضع تجربة — مفيش كريديت" : `هديتك: ${score.credits} كريديت 🎁`}
        </p>
        <div className="mt-4 flex flex-wrap justify-center gap-3">
          <button type="button" className={GOLD_BTN} onClick={() => start(category)}>
            أسئلة تانية
          </button>
          <button type="button" className="rounded-2xl border border-gold px-6 py-3 text-sm font-black" onClick={() => setQuestions(null)}>
            قسم تاني
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={CARD}>
      <p className="text-xs font-bold text-muted-foreground">
        سؤال {index + 1} من {questions.length}
      </p>
      <h2 className="mt-2 text-lg font-black">{current.question}</h2>
      <div className="mt-4 grid gap-2">
        {current.options.map((option) => {
          let tone = "border-border bg-background/40 hover:border-gold";
          if (verdict && option === verdict.answer) tone = "border-emerald-500 bg-emerald-500/20";
          else if (verdict && option === picked) tone = "border-red-500 bg-red-500/20";
          else if (option === picked) tone = "border-gold bg-gold/10";
          return (
            <button
              key={option}
              type="button"
              disabled={Boolean(picked)}
              onClick={() => choose(current, option)}
              className={`rounded-xl border-2 px-4 py-3 text-right text-sm font-bold ${tone}`}
            >
              {option}
            </button>
          );
        })}
      </div>
      {error && <p role="alert" className="mt-3 text-sm font-bold text-red-400">{error}</p>}
      {verdict && (
        <div className="mt-4 text-center" aria-live="polite">
          <p className="font-black">
            {!verdict.correct && "معلش، الإجابة الصح بالأخضر"}
            {verdict.correct && verdict.trial && "إجابة صح ✅"}
            {verdict.correct && verdict.capped && "صح ✅ — وصلت لأقصى هدايا النهارده، ارجع بكرة"}
            {verdict.correct && verdict.credits > 0 && verdict.applied && `صح! كسبت ${verdict.credits} كريديت 🎁`}
            {verdict.correct && verdict.credits > 0 && !verdict.applied && `صح! هديتك (${verdict.credits} كريديت) اتسجلت وهتتضاف لرصيدك 🎁`}
          </p>
          <button
            type="button"
            className={`${GOLD_BTN} mt-3`}
            onClick={() => {
              setIndex((i) => i + 1);
              setPicked("");
              setVerdict(null);
            }}
          >
            التالي
          </button>
        </div>
      )}
    </div>
  );
}

/* ====================== الألعاب ====================== */

const MEMORY_ICONS = ["🏮", "🌙", "⭐", "🕌", "🌴", "🥛", "🍲", "🎁"];

function MemoryGame() {
  const [cards, setCards] = useState<string[]>(() => shuffle([...MEMORY_ICONS, ...MEMORY_ICONS]));
  const [open, setOpen] = useState<number[]>([]);
  const [found, setFound] = useState<string[]>([]);
  const [moves, setMoves] = useState(0);

  useEffect(() => {
    if (open.length !== 2) return;
    const [a, b] = open;
    const match = cards[a] === cards[b];
    const timer = window.setTimeout(() => {
      if (match) setFound((f) => [...f, cards[a]]);
      setOpen([]);
    }, match ? 300 : 800);
    return () => window.clearTimeout(timer);
  }, [open, cards]);

  function reset() {
    setCards(shuffle([...MEMORY_ICONS, ...MEMORY_ICONS]));
    setOpen([]);
    setFound([]);
    setMoves(0);
  }

  return (
    <div className={`${CARD} text-center`}>
      <h3 className="text-lg font-black text-gradient-gold">🏮 ذاكرة الفوانيس</h3>
      <p className="mt-1 text-xs text-muted-foreground">
        {found.length === MEMORY_ICONS.length ? `برافو! خلصتها في ${moves} محاولة 🎉` : `المحاولات: ${moves}`}
      </p>
      <div className="mx-auto mt-4 grid max-w-xs grid-cols-4 gap-2">
        {cards.map((icon, i) => {
          const shown = open.includes(i) || found.includes(icon);
          return (
            <button
              key={i}
              type="button"
              aria-label={shown ? icon : `كارت ${i + 1}`}
              disabled={shown || open.length === 2}
              onClick={() => {
                if (open.length === 1) setMoves((m) => m + 1);
                setOpen((o) => [...o, i]);
              }}
              className={`aspect-square rounded-xl border-2 text-2xl ${shown ? "border-gold bg-gold/20" : "border-border bg-background/40"}`}
            >
              {shown ? icon : "؟"}
            </button>
          );
        })}
      </div>
      <button type="button" className={`${GOLD_BTN} mt-4`} onClick={reset}>
        من جديد
      </button>
    </div>
  );
}

function CatchGame() {
  const [time, setTime] = useState(0);
  const [score, setScore] = useState(0);
  const [target, setTarget] = useState({ cell: -1, good: true });
  const playing = time > 0;

  useEffect(() => {
    if (!playing) return;
    const clock = window.setInterval(() => setTime((t) => Math.max(0, t - 1)), 1000);
    const spawner = window.setInterval(
      () => setTarget({ cell: Math.floor(Math.random() * 9), good: Math.random() > 0.3 }),
      750,
    );
    return () => {
      window.clearInterval(clock);
      window.clearInterval(spawner);
    };
  }, [playing]);

  function hit(cell: number) {
    if (!playing || cell !== target.cell) return;
    setScore((s) => s + (target.good ? 1 : -2));
    setTarget({ cell: -1, good: true });
  }

  return (
    <div className={`${CARD} text-center`}>
      <h3 className="text-lg font-black text-gradient-gold">🌙 صيّاد الفوانيس</h3>
      <p className="mt-1 text-xs text-muted-foreground">اصطاد الفوانيس وابعد عن البرجر — لسه المغرب ما أذنش 😄</p>
      <p className="mt-2 text-sm font-black">
        النقاط: <span className="text-gold">{score}</span> · الوقت: {time}
      </p>
      <div className="mx-auto mt-3 grid max-w-[260px] grid-cols-3 gap-2">
        {Array.from({ length: 9 }, (_, i) => (
          <button
            key={i}
            type="button"
            aria-label={`خانة ${i + 1}`}
            onPointerDown={() => hit(i)}
            className="aspect-square rounded-full border-2 border-gold/40 bg-background/40 text-4xl"
          >
            {playing && target.cell === i ? (target.good ? "🏮" : "🍔") : ""}
          </button>
        ))}
      </div>
      {!playing && (
        <button
          type="button"
          className={`${GOLD_BTN} mt-4`}
          onClick={() => {
            setScore(0);
            setTarget({ cell: -1, good: true });
            setTime(30);
          }}
        >
          ابدأ (30 ثانية)
        </button>
      )}
    </div>
  );
}

function CannonGame() {
  const [phase, setPhase] = useState<"idle" | "wait" | "go" | "done">("idle");
  const [message, setMessage] = useState("استنى المغرب... وأول ما يأذن اضرب المدفع بسرعة!");
  const timer = useRef<number | undefined>(undefined);
  const startedAt = useRef(0);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  function press() {
    if (phase === "wait") {
      window.clearTimeout(timer.current);
      setPhase("done");
      setMessage("استعجلت! لسه المغرب ما أذنش 😅");
    } else if (phase === "go") {
      const ms = Math.round(performance.now() - startedAt.current);
      setPhase("done");
      setMessage(`بوووم 💥 سرعتك ${ms} جزء من الألف من الثانية`);
    } else {
      setPhase("wait");
      setMessage("استنى... 🌇");
      timer.current = window.setTimeout(() => {
        startedAt.current = performance.now();
        setPhase("go");
        setMessage("المغرب أذّن! اضرب 🔥");
      }, 1500 + Math.random() * 3500);
    }
  }

  const label = { idle: "ابدأ", wait: "استنى", go: "اضرب!", done: "تاني" }[phase];

  return (
    <div className={`${CARD} text-center`}>
      <h3 className="text-lg font-black text-gradient-gold">💣 مدفع الإفطار</h3>
      <p aria-live="polite" className="mt-2 min-h-10 text-sm font-bold">{message}</p>
      <button
        type="button"
        onPointerDown={press}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && !e.repeat && press()}
        className={`mx-auto mt-3 flex h-28 w-28 items-center justify-center rounded-full border-4 border-gold text-xl font-black ${phase === "go" ? "bg-red-600 text-white" : "bg-background/40"}`}
      >
        {label}
      </button>
    </div>
  );
}

/* ====================== الأغاني ====================== */

// لو أغنية وقفت، غيّر الـ id (الحروف اللي بعد v= في لينك يوتيوب)
const SONGS = [
  { id: "9kexJdwFujc", title: "رمضان جانا", singer: "محمد عبد المطلب" },
  { id: "HbS8cdUKrSk", title: "وحوي يا وحوي", singer: "أحمد عبد القادر" },
  { id: "2mfnajXbF-w", title: "أهو جه يا ولاد", singer: "الثلاثي المرح" },
  { id: "O3D7sncrszM", title: "مرحب شهر الصوم", singer: "عبد العزيز محمود" },
];

function Songs() {
  const [song, setSong] = useState(SONGS[0]);
  const [play, setPlay] = useState(false);

  return (
    <div className={CARD}>
      <h2 className="text-center text-xl font-black text-gradient-gold">🎵 أغاني رمضان</h2>
      <div className="mt-4 aspect-video w-full overflow-hidden rounded-2xl border border-gold/50 bg-black">
        {play ? (
          <iframe
            key={song.id}
            className="h-full w-full"
            src={`https://www.youtube-nocookie.com/embed/${song.id}?autoplay=1`}
            title={song.title}
            allow="autoplay; encrypted-media; picture-in-picture"
            allowFullScreen
          />
        ) : (
          <button type="button" className="h-full w-full text-lg font-black text-white" onClick={() => setPlay(true)}>
            ▶ شغّل {song.title}
          </button>
        )}
      </div>
      <a
        href={`https://www.youtube.com/watch?v=${song.id}`}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-2 block text-center text-xs text-muted-foreground underline"
      >
        مش شغالة؟ افتحها على يوتيوب
      </a>
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        {SONGS.map((s) => (
          <button
            key={s.id}
            type="button"
            aria-pressed={s.id === song.id}
            onClick={() => {
              setSong(s);
              setPlay(true);
            }}
            className={`rounded-xl border-2 px-4 py-3 text-right ${s.id === song.id ? "border-gold bg-gold/15" : "border-border bg-background/40"}`}
          >
            <span className="block text-sm font-black">{s.title}</span>
            <span className="text-xs text-muted-foreground">{s.singer}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

/* ====================== الصفحة ====================== */

type Access = { open: boolean; admin: boolean; startsAt: number; password: string | null };

function Shell({ children }: { children: ReactNode }) {
  return (
    <div dir="rtl" className="min-h-screen pb-16">
      <style>{STYLES}</style>
      <Decorations />
      <div className="container mx-auto max-w-2xl px-4">
        <Link to="/" className="mt-3 inline-block text-xs font-bold text-muted-foreground underline">
          الرجوع للرئيسية
        </Link>
        <header className="py-4 text-center">
          <p className="text-5xl" aria-hidden="true">🌙</p>
          <h1 className="mt-2 text-3xl font-black text-gradient-gold">ليالي رمضان في انمي فورج</h1>
          <p className="mt-1 text-sm text-muted-foreground">رمضان كريم ✨ العب، اسمع، جاوب، واكسب هدايا</p>
        </header>
        {children}
      </div>
    </div>
  );
}

function RamadanPage() {
  const [access, setAccess] = useState<Access | null>(null);
  const [failed, setFailed] = useState(false);
  const [now, setNow] = useState(0);
  const [tab, setTab] = useState<"quiz" | "games" | "songs">("quiz");

  const check = useCallback(async () => {
    let password: string | null = null;
    try {
      password = sessionStorage.getItem("af_ramadan_admin");
    } catch {
      /* التخزين مقفول */
    }
    const { data, error } = await db.rpc("ramadan_status", { p_password: password });
    if (error || !data) return setFailed(true);
    setFailed(false);
    setAccess({
      open: data.open,
      admin: data.admin,
      startsAt: new Date(data.starts_at).getTime(),
      password: data.admin ? password : null,
    });
  }, []);

  useEffect(() => {
    check();
  }, [check]);

  // عداد صفحة القفل — أول ما يخلص نسأل السيرفر تاني
  const locked = access !== null && !access.open && !access.admin;
  useEffect(() => {
    if (!access || !locked) return;
    setNow(Date.now());
    let ticks = 0;
    const timer = window.setInterval(() => {
      setNow(Date.now());
      ticks += 1;
      if (Date.now() >= access.startsAt && ticks % 10 === 0) check();
    }, 1000);
    return () => window.clearInterval(timer);
  }, [locked, access, check]);

  if (!access) {
    return (
      <Shell>
        <div className="text-center">
          <p className="font-bold">{failed ? "مقدرناش نفتح الصفحة دلوقتي" : "بنولّع الفوانيس... 🏮"}</p>
          {failed && (
            <button type="button" className={`${GOLD_BTN} mt-3`} onClick={check}>
              جرّب تاني
            </button>
          )}
        </div>
      </Shell>
    );
  }

  if (locked) {
    const left = Math.max(0, Math.floor((access.startsAt - (now || Date.now())) / 1000));
    return (
      <Shell>
        <div className={`${CARD} text-center`}>
          <p className="text-4xl">🔒</p>
          <p className="mt-2 font-black">الصفحة هتفتح أول يوم رمضان</p>
          <p className="mt-3 text-2xl font-black text-gold tabular-nums">
            {Math.floor(left / 86400)} يوم · {Math.floor((left % 86400) / 3600)} ساعة · {Math.floor((left % 3600) / 60)} دقيقة
          </p>
        </div>
      </Shell>
    );
  }

  const trial = !access.open;
  const tabs = [
    { id: "quiz", label: "🎁 المسابقة" },
    { id: "games", label: "🎮 الألعاب" },
    { id: "songs", label: "🎵 الأغاني" },
  ] as const;

  return (
    <Shell>
      {trial && (
        <p className="mb-4 rounded-2xl border border-gold bg-gold/10 px-4 py-2 text-center text-xs font-black text-gold">
          🛠️ وضع تجربة الأدمن — اللاعبين لسه مش شايفين الصفحة، ومفيش كريديت بيتضاف
        </p>
      )}
      <nav className="mb-4 grid grid-cols-3 gap-2">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            aria-pressed={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`rounded-2xl border-2 px-2 py-3 text-sm font-black ${tab === t.id ? "border-gold bg-gradient-gold text-gold-foreground" : "border-border bg-card"}`}
          >
            {t.label}
          </button>
        ))}
      </nav>
      {/* المسابقة بتفضل موجودة عشان ما تضيعش لو غيّرت التاب */}
      <div hidden={tab !== "quiz"}>
        <Quiz password={access.password} trial={trial} />
      </div>
      {tab === "games" && (
        <div className="grid gap-4">
          <MemoryGame />
          <CatchGame />
          <CannonGame />
        </div>
      )}
      {tab === "songs" && <Songs />}
    </Shell>
  );
}
