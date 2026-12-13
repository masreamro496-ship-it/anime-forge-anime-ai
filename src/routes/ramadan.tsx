// المسار: src/routes/ramadan.tsx
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState, type ReactNode } from "react";

export const Route = createFileRoute("/ramadan")({
  head: () => ({
    meta: [{ title: "ليالي رمضان 🌙 — انمي فورج" }, { name: "robots", content: "noindex" }],
  }),
  component: RamadanPage,
});

// غيّر التاريخ هنا وفي index.tsx
const RAMADAN_START = new Date("2027-02-08T00:00:00+02:00").getTime();
// ميعاد المدفع (بتوقيت جهاز كل زائر)
const CANNON_HOUR = 18;
const CANNON_MINUTE = 15;

// ألوان الصفحة ثابتة هنا عشان شكل الليل ما يتأثرش بثيم الموقع
const CARD = "rounded-3xl border border-[#f5c542]/40 bg-white/[0.07] p-5 text-white shadow-[0_10px_40px_rgba(0,0,0,0.35)]";
const GOLD_BTN =
  "rounded-2xl bg-gradient-to-br from-[#ffe08a] to-[#e8a317] px-6 py-3 text-sm font-black text-[#2a1250] shadow-[0_6px_20px_rgba(245,197,66,0.35)] transition-transform hover:scale-[1.03] disabled:opacity-50";
const LINE_BTN = "rounded-2xl border border-[#f5c542]/60 px-5 py-3 text-sm font-black text-[#ffe08a]";
const TITLE = "text-center text-xl font-black text-[#ffd66b]";

function shuffle<T>(items: T[]) {
  const list = items.slice();
  for (let i = list.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function save(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* التخزين مقفول */
  }
}

/* ====================== الزينة ====================== */

const STYLES = `
@keyframes rm-swing { 0%,100% { transform: rotate(-7deg) } 50% { transform: rotate(7deg) } }
@keyframes rm-twinkle { 0%,100% { opacity: .15; transform: scale(.8) } 50% { opacity: 1; transform: scale(1.15) } }
@keyframes rm-bulb { 0%,100% { opacity: .35 } 50% { opacity: 1 } }
@keyframes rm-float { 0%,100% { transform: translateY(0) } 50% { transform: translateY(-8px) } }
@keyframes rm-shoot { 0% { transform: translate(0,0) rotate(-25deg); opacity: 0 } 5% { opacity: 1 } 22% { transform: translate(-260px,120px) rotate(-25deg); opacity: 0 } 100% { opacity: 0 } }
@keyframes rm-burst { from { transform: translate(0,0) scale(1); opacity: 1 } to { transform: translate(var(--x),var(--y)) scale(.3); opacity: 0 } }
@keyframes rm-recoil { 0% { transform: translateX(0) } 15% { transform: translateX(14px) } 100% { transform: translateX(0) } }
@keyframes rm-flash { 0% { transform: scale(.2); opacity: 1 } 100% { transform: scale(1.8); opacity: 0 } }
@keyframes rm-smoke { 0% { transform: translate(0,0) scale(.3); opacity: .9 } 100% { transform: translate(-30px,-45px) scale(2.2); opacity: 0 } }
.rm-lantern { transform-origin: top center; animation: rm-swing 3.5s ease-in-out infinite; filter: drop-shadow(0 0 10px rgba(255,214,107,.55)) }
.rm-star { position: absolute; animation: rm-twinkle 2.4s ease-in-out infinite }
.rm-bulb { animation: rm-bulb 1.4s ease-in-out infinite }
.rm-float { animation: rm-float 4s ease-in-out infinite }
.rm-shoot { position: absolute; top: 70px; right: 8%; width: 70px; height: 2px; opacity: 0; background: linear-gradient(90deg,#fff,transparent); animation: rm-shoot 7s linear infinite }
.rm-spark { position: absolute; width: 8px; height: 8px; border-radius: 99px; animation: rm-burst 1.4s ease-out forwards }
.rm-recoil { animation: rm-recoil .7s ease-out }
.rm-flash { transform-origin: center; transform-box: fill-box; animation: rm-flash .6s ease-out forwards }
.rm-smoke { transform-origin: center; transform-box: fill-box; animation: rm-smoke 1.8s ease-out forwards }
@media (prefers-reduced-motion: reduce) { .rm-lantern, .rm-star, .rm-bulb, .rm-float, .rm-shoot, .rm-recoil { animation: none } .rm-spark, .rm-flash, .rm-smoke { display: none } }
`;

const COLORS = ["#ef4444", "#f5c542", "#22c55e", "#38bdf8", "#c084fc", "#fb7185"];

function Fireworks() {
  return (
    <div className="pointer-events-none fixed inset-0 z-[60] overflow-hidden" aria-hidden="true">
      {[
        [25, 28],
        [72, 22],
        [50, 52],
      ].map(([left, top], burst) =>
        Array.from({ length: 22 }, (_, i) => {
          const angle = (i / 22) * Math.PI * 2;
          const radius = 70 + (i % 3) * 30;
          return (
            <span
              key={`${burst}-${i}`}
              className="rm-spark"
              style={
                {
                  left: `${left}%`,
                  top: `${top}%`,
                  background: COLORS[(i + burst) % COLORS.length],
                  animationDelay: `${burst * 0.35}s`,
                  "--x": `${Math.cos(angle) * radius}px`,
                  "--y": `${Math.sin(angle) * radius}px`,
                } as React.CSSProperties
              }
            />
          );
        }),
      )}
    </div>
  );
}

function Lantern({ color, rope, delay, size = 40 }: { color: string; rope: number; delay: number; size?: number }) {
  return (
    <svg
      className="rm-lantern"
      style={{ animationDelay: `${delay}s` }}
      width={size}
      height={((rope + 78) * size) / 44}
      viewBox={`0 0 44 ${rope + 78}`}
      aria-hidden="true"
    >
      <line x1="22" y1="0" x2="22" y2={rope} stroke="#d4a017" strokeWidth="1.5" />
      <g transform={`translate(0 ${rope})`}>
        <circle cx="22" cy="4" r="4" fill="none" stroke="#f5c542" strokeWidth="2" />
        <path d="M12 20 Q22 4 32 20 Z" fill="#f5c542" />
        <path d="M12 20 L6 38 L12 60 H32 L38 38 L32 20 Z" fill={color} stroke="#f5c542" strokeWidth="2" />
        <path d="M17 20 L14 38 L17 60 M27 20 L30 38 L27 60" fill="none" stroke="#f5c542" />
        <ellipse cx="22" cy="42" rx="5" ry="9" fill="#fff3b0" />
        <path d="M10 60 H34 L29 68 H15 Z" fill="#f5c542" />
        <line x1="22" y1="68" x2="22" y2="78" stroke="#f5c542" strokeWidth="2" />
      </g>
    </svg>
  );
}

function Lights() {
  return (
    <div className="flex w-full justify-between border-t border-white/30" aria-hidden="true">
      {Array.from({ length: 18 }, (_, i) => (
        <span
          key={i}
          className="rm-bulb h-3 w-2.5 rounded-b-full"
          style={{ background: COLORS[i % COLORS.length], boxShadow: `0 0 10px 3px ${COLORS[i % COLORS.length]}`, animationDelay: `${(i % 4) * 0.3}s` }}
        />
      ))}
    </div>
  );
}

function Sky() {
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 h-[520px] overflow-hidden" aria-hidden="true">
      {Array.from({ length: 40 }, (_, i) => (
        <span
          key={i}
          className="rm-star text-[#fff3b0]"
          style={{ left: `${(i * 53) % 97}%`, top: `${(i * 89) % 480}px`, fontSize: 7 + (i % 4) * 3, animationDelay: `${(i % 9) * 0.3}s` }}
        >
          ✦
        </span>
      ))}
      <span className="rm-shoot" />
    </div>
  );
}

function Decorations() {
  return (
    <div className="pointer-events-none relative" aria-hidden="true">
      <div className="flex h-7 w-full justify-between overflow-hidden border-t-2 border-[#f5c542]/70">
        {Array.from({ length: 24 }, (_, i) => (
          <span
            key={i}
            className="h-6 w-4 shrink-0"
            style={{ background: COLORS[i % COLORS.length], clipPath: "polygon(0 0,100% 0,50% 100%)" }}
          />
        ))}
      </div>
      <div className="-mt-6 flex justify-around">
        <Lantern color="#b91c1c" rope={20} delay={0} />
        <Lantern color="#047857" rope={56} delay={0.6} size={34} />
        <Lantern color="#6d28d9" rope={12} delay={1.2} size={46} />
        <Lantern color="#1d4ed8" rope={62} delay={0.3} size={34} />
        <Lantern color="#c2410c" rope={24} delay={0.9} />
      </div>
    </div>
  );
}

function Skyline() {
  return (
    <svg viewBox="0 0 400 110" className="mt-2 w-full" aria-hidden="true">
      <g fill="#05061a" stroke="#f5c542" strokeOpacity=".5">
        <path d="M0 110 V82 H30 V40 L36 24 L42 40 V82 H70 V66 Q95 36 120 66 V82 H145 V70 Q200 6 255 70 V82 H280 V66 Q305 36 330 66 V82 H358 V40 L364 24 L370 40 V82 H400 V110 Z" />
      </g>
      <path d="M205 22 a11 11 0 1 1 -9 -17 a9 9 0 1 0 9 17z" fill="#ffd66b" />
      {[20, 52, 95, 130, 170, 200, 230, 270, 305, 348, 380].map((x, i) => (
        <path key={x} d={`M${x - 4} 104 v-10 q4 -7 8 0 v10z`} fill="#ffd66b" className="rm-bulb" style={{ animationDelay: `${i * 0.25}s` }} />
      ))}
    </svg>
  );
}

/* ====================== مدفع الإفطار ====================== */

function playBoom(ctx: AudioContext) {
  void ctx.resume();
  const now = ctx.currentTime;
  const length = Math.floor(ctx.sampleRate * 1.5);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 3;
  const noise = ctx.createBufferSource();
  noise.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(1200, now);
  filter.frequency.exponentialRampToValueAtTime(90, now + 1.2);
  noise.connect(filter).connect(ctx.destination);
  noise.start(now);

  const thump = ctx.createOscillator();
  const gain = ctx.createGain();
  thump.frequency.setValueAtTime(130, now);
  thump.frequency.exponentialRampToValueAtTime(32, now + 0.6);
  gain.gain.setValueAtTime(0.9, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
  thump.connect(gain).connect(ctx.destination);
  thump.start(now);
  thump.stop(now + 1);
}

function nextCannonTime(from: number) {
  const date = new Date(from);
  date.setHours(CANNON_HOUR, CANNON_MINUTE, 0, 0);
  if (date.getTime() <= from) date.setDate(date.getDate() + 1);
  return date.getTime();
}

const pad = (n: number) => String(n).padStart(2, "0");

function IftarCannon() {
  const [now, setNow] = useState(() => Date.now());
  const [shot, setShot] = useState(0);
  const [showing, setShowing] = useState<"" | "real" | "test">("");
  const [soundOn, setSoundOn] = useState(false);
  const audio = useRef<AudioContext | null>(null);
  const target = useRef(nextCannonTime(now));
  const hideTimer = useRef<number | undefined>(undefined);

  function fire(kind: "real" | "test") {
    setShot((s) => s + 1);
    setShowing(kind);
    if (audio.current) playBoom(audio.current);
    navigator.vibrate?.(400);
    window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => setShowing(""), kind === "real" ? 30000 : 4000);
  }

  function enableSound() {
    try {
      audio.current ??= new AudioContext();
      setSoundOn(true);
    } catch {
      /* المتصفح مش بيدعم الصوت */
    }
  }

  useEffect(() => {
    const timer = window.setInterval(() => {
      const time = Date.now();
      setNow(time);
      if (time >= target.current) {
        // لو الصفحة كانت نايمة وفات الميعاد بكتير، ما نضربش متأخر
        if (time - target.current < 60000) fire("real");
        target.current = nextCannonTime(time);
      }
    }, 500);
    return () => {
      window.clearInterval(timer);
      window.clearTimeout(hideTimer.current);
    };
  }, []);

  const left = Math.max(0, Math.ceil((target.current - now) / 1000));
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;

  return (
    <section className={`${CARD} mb-4 text-center`}>
      {showing && <Fireworks key={shot} />}
      <h2 className={TITLE}>💥 مدفع الإفطار</h2>
      <svg viewBox="0 0 220 110" className="mx-auto mt-2 w-60" aria-hidden="true">
        <g key={shot} className={shot ? "rm-recoil" : ""}>
          <path d="M62 36 L150 46 Q166 58 150 72 L62 58 Z" fill="#3b3f52" stroke="#f5c542" strokeWidth="2" />
          <rect x="54" y="33" width="14" height="28" rx="4" fill="#565b73" stroke="#f5c542" strokeWidth="2" />
          <path d="M115 66 L185 92 L178 100 L105 80 Z" fill="#8a5a24" />
          <circle cx="128" cy="80" r="22" fill="#6b3f14" stroke="#f5c542" strokeWidth="4" />
          <path d="M128 60 V100 M108 80 H148 M114 66 L142 94 M142 66 L114 94" stroke="#f5c542" strokeWidth="2" />
          <circle cx="128" cy="80" r="5" fill="#ffe08a" />
        </g>
        {shot > 0 && (
          <g key={`fx-${shot}`}>
            <circle className="rm-flash" cx="34" cy="46" r="22" fill="#ffb020" />
            <circle className="rm-smoke" cx="40" cy="44" r="14" fill="#d9d9e3" />
            <circle className="rm-smoke" cx="24" cy="50" r="10" fill="#b9b9c9" style={{ animationDelay: ".15s" }} />
          </g>
        )}
        <line x1="10" y1="103" x2="210" y2="103" stroke="#f5c542" strokeOpacity=".4" strokeWidth="2" />
      </svg>

      <div aria-live="assertive">
        {showing === "real" ? (
          <div className="mt-2">
            <p className="text-2xl font-black text-[#ffd66b]">مدفع الإفطار... اضرب! 🌙</p>
            <p className="mt-2 text-sm font-bold">«ذهب الظمأ وابتلت العروق وثبت الأجر إن شاء الله»</p>
          </div>
        ) : showing === "test" ? (
          <p className="mt-2 text-xl font-black text-[#ffd66b]">بوووم! 💥</p>
        ) : (
          <>
            <p className="mt-2 text-xs font-bold text-white/70">فاضل على المدفع (الساعة 6:15 مساءً)</p>
            <p dir="ltr" className="mt-1 text-4xl font-black tabular-nums text-[#ffd66b]">
              {pad(Math.floor(left / 3600))}:{pad(Math.floor((left % 3600) / 60))}:{pad(left % 60)}
            </p>
          </>
        )}
      </div>

      <div className="mt-3 flex flex-wrap justify-center gap-2">
        <button type="button" className={LINE_BTN} onClick={enableSound} aria-pressed={soundOn}>
          {soundOn ? "🔊 الصوت شغال" : "🔈 فعّل صوت المدفع"}
        </button>
        <button type="button" className={GOLD_BTN} onClick={() => { enableSound(); fire("test"); }}>
          جرّب المدفع
        </button>
      </div>
      <p className="mt-3 text-[11px] leading-5 text-white/65">
        بتوقيت جهازك ({zone}). المدفع للزينة: المغرب بيختلف من بلد ومن يوم للتاني، فأفطر على أذان بلدك. وسيب الصفحة مفتوحة عشان تسمعه.
      </p>
    </section>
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
  { id: "riddles", label: "فوازير رمضان", icon: "🧩" },
];

// [القسم، السؤال، الإجابة الصح، إجابة غلط، غلط، غلط]
const BANK: string[][] = [
  ["prophet", "في أي عام وُلد النبي محمد ﷺ؟", "عام الفيل", "عام الحزن", "عام الفتح", "عام الرمادة"],
  ["prophet", "ما اسم والد النبي ﷺ؟", "عبد الله", "أبو طالب", "عبد المطلب", "العباس"],
  ["prophet", "ما اسم أم النبي ﷺ؟", "آمنة بنت وهب", "حليمة السعدية", "فاطمة بنت أسد", "خديجة بنت خويلد"],
  ["prophet", "من أول زوجات النبي ﷺ؟", "خديجة بنت خويلد", "عائشة بنت أبي بكر", "حفصة بنت عمر", "سودة بنت زمعة"],
  ["prophet", "في أي غار نزل الوحي على النبي ﷺ أول مرة؟", "غار حراء", "غار ثور", "غار أحد", "غار الكهف"],
  ["prophet", "من رافق النبي ﷺ في الهجرة؟", "أبو بكر الصديق", "عمر بن الخطاب", "عثمان بن عفان", "علي بن أبي طالب"],
  ["prophet", "في أي غار اختبأ النبي ﷺ أثناء الهجرة؟", "غار ثور", "غار حراء", "غار أحد", "غار بدر"],
  ["prophet", "كم كان عمر النبي ﷺ عند نزول الوحي؟", "40 سنة", "25 سنة", "33 سنة", "50 سنة"],
  ["prophet", "بماذا لُقّب النبي ﷺ قبل البعثة؟", "الصادق الأمين", "الفاروق", "ذو النورين", "سيف الله"],
  ["prophet", "من هو مؤذن الرسول ﷺ المشهور؟", "بلال بن رباح", "خالد بن الوليد", "أنس بن مالك", "سلمان الفارسي"],
  ["quran", "كم عدد سور القرآن الكريم؟", "114", "110", "120", "99"],
  ["quran", "ما أطول سورة في القرآن؟", "البقرة", "آل عمران", "النساء", "الأعراف"],
  ["quran", "ما أقصر سورة في القرآن؟", "الكوثر", "الإخلاص", "العصر", "الناس"],
  ["quran", "ما السورة التي لا تبدأ بالبسملة؟", "التوبة", "الأنفال", "يونس", "النمل"],
  ["quran", "ما السورة التي وردت فيها البسملة مرتين؟", "النمل", "النحل", "التوبة", "الفاتحة"],
  ["quran", "ما أول كلمة نزلت من القرآن؟", "اقرأ", "قل", "الحمد", "بسم"],
  ["quran", "كم عدد أجزاء القرآن الكريم؟", "30", "20", "40", "60"],
  ["quran", "في أي سورة توجد آية الكرسي؟", "البقرة", "آل عمران", "الكهف", "يس"],
  ["quran", "أي سورة تعدل ثلث القرآن؟", "الإخلاص", "الفلق", "الفاتحة", "الملك"],
  ["quran", "ما السورة المسماة باسم امرأة؟", "مريم", "النمل", "النور", "الإنسان"],
  ["prophets", "من النبي الذي ابتلعه الحوت؟", "يونس عليه السلام", "يوسف عليه السلام", "نوح عليه السلام", "هود عليه السلام"],
  ["prophets", "من النبي الذي صنع السفينة؟", "نوح عليه السلام", "إبراهيم عليه السلام", "لوط عليه السلام", "صالح عليه السلام"],
  ["prophets", "من النبي الملقب بكليم الله؟", "موسى عليه السلام", "عيسى عليه السلام", "آدم عليه السلام", "يحيى عليه السلام"],
  ["prophets", "من النبي الملقب بخليل الله؟", "إبراهيم عليه السلام", "إسحاق عليه السلام", "يعقوب عليه السلام", "زكريا عليه السلام"],
  ["prophets", "من النبي الذي عُلّم منطق الطير؟", "سليمان عليه السلام", "أيوب عليه السلام", "إدريس عليه السلام", "شعيب عليه السلام"],
  ["prophets", "من النبي المشهور بالصبر على المرض؟", "أيوب عليه السلام", "يونس عليه السلام", "هارون عليه السلام", "إلياس عليه السلام"],
  ["prophets", "من هو أبو البشر؟", "آدم عليه السلام", "نوح عليه السلام", "إبراهيم عليه السلام", "شيث"],
  ["prophets", "من النبي الذي ألان الله له الحديد؟", "داود عليه السلام", "سليمان عليه السلام", "موسى عليه السلام", "ذو الكفل"],
  ["prophets", "من النبي الذي ألقاه إخوته في البئر؟", "يوسف عليه السلام", "إسماعيل عليه السلام", "يعقوب عليه السلام", "اليسع عليه السلام"],
  ["prophets", "من ساعد إبراهيم عليه السلام في رفع قواعد الكعبة؟", "إسماعيل عليه السلام", "إسحاق عليه السلام", "لوط عليه السلام", "يعقوب عليه السلام"],
  ["ramadan", "ما ترتيب شهر رمضان في السنة الهجرية؟", "التاسع", "السابع", "الثامن", "العاشر"],
  ["ramadan", "ما اسم باب الجنة المخصص للصائمين؟", "الريان", "الفردوس", "السلام", "النعيم"],
  ["ramadan", "ما الوجبة التي يأكلها الصائم قبل الفجر؟", "السحور", "الإفطار", "الغداء", "العشاء"],
  ["ramadan", "ما الزكاة التي تُخرج قبل صلاة عيد الفطر؟", "زكاة الفطر", "زكاة المال", "زكاة الزروع", "زكاة الأنعام"],
  ["ramadan", "ما الصلاة المعروفة في ليالي رمضان بعد العشاء؟", "التراويح", "الضحى", "الاستسقاء", "الكسوف"],
  ["ramadan", "أي غزوة حدثت في 17 رمضان سنة 2 هـ؟", "بدر", "أحد", "الخندق", "تبوك"],
  ["ramadan", "ليلة القدر خير من ...؟", "ألف شهر", "ألف يوم", "مئة شهر", "ألف سنة"],
  ["ramadan", "ما الشهر الذي يأتي بعد رمضان؟", "شوال", "شعبان", "رجب", "ذو القعدة"],
  ["ramadan", "في أي شهر كان فتح مكة؟", "رمضان", "شوال", "محرم", "ذو الحجة"],
  ["ramadan", "ما العيد الذي يأتي بعد رمضان؟", "عيد الفطر", "عيد الأضحى", "يوم عرفة", "عاشوراء"],
  ["anime", "ما اسم بطل أنمي ون بيس؟", "لوفي", "زورو", "سانجي", "إيس"],
  ["anime", "ما اسم الثعلب ذي الذيول التسعة داخل ناروتو؟", "كوراما", "شوكاكو", "غيوكي", "ماتاتابي"],
  ["anime", "ما اسم المحقق الذي يطارد كيرا في مذكرة الموت؟", "L", "ريوك", "ميسا", "كونان"],
  ["anime", "من بطل أنمي دراغون بول؟", "غوكو", "فيجيتا", "بيكولو", "ترانكس"],
  ["anime", "من بطل أنمي قاتل الشياطين؟", "تانجيرو", "زينيتسو", "إينوسكي", "غيو"],
  ["anime", "من معلم الفريق السابع في ناروتو؟", "كاكاشي", "جيرايا", "إيروكا", "غاي"],
  ["anime", "من بطل أنمي هجوم العمالقة؟", "إيرين", "ليفاي", "أرمين", "راينر"],
  ["anime", "ما الرياضة في أنمي هايكيو؟", "الكرة الطائرة", "كرة السلة", "كرة القدم", "التنس"],
  ["anime", "من بطل أنمي بليتش؟", "إيتشيغو", "رينجي", "أيزن", "إيشيدا"],
  ["anime", "ما اسم بطل أنمي القناص (Hunter x Hunter)؟", "غون", "كيلوا", "كورابيكا", "ليوريو"],
  ["general", "ما أكبر كوكب في المجموعة الشمسية؟", "المشتري", "زحل", "الأرض", "نبتون"],
  ["general", "ما عاصمة اليابان؟", "طوكيو", "كيوتو", "أوساكا", "سيول"],
  ["general", "كم عدد قارات العالم؟", "7", "5", "6", "8"],
  ["general", "ما أكبر محيط في العالم؟", "الهادئ", "الأطلسي", "الهندي", "المتجمد الشمالي"],
  ["general", "ما الحيوان الملقب بسفينة الصحراء؟", "الجمل", "الحصان", "الفيل", "الحمار"],
  ["general", "ما الغاز الذي نحتاجه في التنفس؟", "الأكسجين", "النيتروجين", "الهيدروجين", "الهيليوم"],
  ["general", "كم عدد أيام السنة الكبيسة؟", "366", "365", "364", "360"],
  ["general", "ما أسرع حيوان بري؟", "الفهد", "الأسد", "الغزال", "الحصان"],
  ["general", "كم عدد أضلاع الشكل السداسي؟", "6", "5", "7", "8"],
  ["general", "ما عاصمة مصر؟", "القاهرة", "الإسكندرية", "الجيزة", "أسوان"],
  ["prophet", "من كفل النبي ﷺ بعد وفاة أمه؟", "جده عبد المطلب", "عمه أبو لهب", "عمه العباس", "عمه حمزة"],
  ["prophet", "من كفل النبي ﷺ بعد وفاة جده؟", "عمه أبو طالب", "عمه أبو لهب", "عمه العباس", "عمه حمزة"],
  ["prophet", "إلى أي قبيلة ينتمي النبي ﷺ؟", "قريش", "تميم", "ثقيف", "الأوس"],
  ["prophet", "ما اسم رحلة النبي ﷺ ليلاً من المسجد الحرام إلى المسجد الأقصى؟", "الإسراء", "المعراج", "الهجرة", "الفتح"],
  ["prophet", "من ابنة النبي ﷺ التي تزوجها علي بن أبي طالب؟", "فاطمة الزهراء", "زينب", "رقية", "أم كلثوم"],
  ["prophet", "ما أول مسجد بُني في الإسلام؟", "مسجد قباء", "المسجد النبوي", "المسجد الأقصى", "مسجد القبلتين"],
  ["prophet", "كم سنة استمرت الدعوة سراً تقريباً؟", "3 سنوات", "سنة واحدة", "7 سنوات", "10 سنوات"],
  ["prophet", "في أي عام هجري توفي النبي ﷺ؟", "11 هـ", "8 هـ", "10 هـ", "13 هـ"],
  ["prophet", "ما اسم ناقة النبي ﷺ المشهورة؟", "القصواء", "البراق", "دلدل", "يعفور"],
  ["quran", "ما السورة التي تسمى أم الكتاب؟", "الفاتحة", "البقرة", "يس", "الإخلاص"],
  ["quran", "من الصحابي الذي ذُكر اسمه صراحة في القرآن؟", "زيد بن حارثة", "أبو بكر الصديق", "عمر بن الخطاب", "علي بن أبي طالب"],
  ["quran", "أي سورة تبدأ بقوله تعالى: «تبارك الذي بيده الملك»؟", "الملك", "الفرقان", "الواقعة", "القلم"],
  ["quran", "في أي سورة وردت قصة أصحاب الأخدود؟", "البروج", "الفجر", "الطارق", "الفيل"],
  ["quran", "من المَلَك الذي نزل بالوحي على النبي ﷺ؟", "جبريل", "ميكائيل", "إسرافيل", "مالك"],
  ["quran", "كم عدد آيات سورة الفاتحة؟", "7", "5", "6", "8"],
  ["quran", "ما آخر سورة في ترتيب المصحف؟", "الناس", "الفلق", "الإخلاص", "المسد"],
  ["quran", "ما السورة التي فيها سجدتان؟", "الحج", "السجدة", "العلق", "مريم"],
  ["quran", "أول ما نزل من القرآن كان من سورة ...؟", "العلق", "المدثر", "المزمل", "الفاتحة"],
  ["prophets", "من النبي الذي كان يبرئ الأكمه ويحيي الموتى بإذن الله؟", "عيسى عليه السلام", "موسى عليه السلام", "يحيى عليه السلام", "زكريا عليه السلام"],
  ["prophets", "من النبي الذي أُرسل إلى قوم عاد؟", "هود عليه السلام", "صالح عليه السلام", "شعيب عليه السلام", "لوط عليه السلام"],
  ["prophets", "من النبي الذي كانت معجزته الناقة؟", "صالح عليه السلام", "هود عليه السلام", "شعيب عليه السلام", "نوح عليه السلام"],
  ["prophets", "من النبي الذي أُرسل إلى أهل مدين؟", "شعيب عليه السلام", "هود عليه السلام", "صالح عليه السلام", "أيوب عليه السلام"],
  ["prophets", "من النبي الذي كفل السيدة مريم؟", "زكريا عليه السلام", "عمران", "يحيى عليه السلام", "هارون عليه السلام"],
  ["prophets", "ما الذي ألقاه موسى عليه السلام فصار حية؟", "العصا", "الحجر", "التابوت", "الألواح"],
  ["prophets", "من النبي الذي صارت النار عليه برداً وسلاماً؟", "إبراهيم عليه السلام", "إسماعيل عليه السلام", "يونس عليه السلام", "إدريس عليه السلام"],
  ["prophets", "من أخو موسى عليه السلام الذي أُرسل معه؟", "هارون عليه السلام", "يوشع", "الخضر", "إلياس عليه السلام"],
  ["ramadan", "بماذا يُستحب أن يبدأ الصائم إفطاره؟", "التمر", "اللحم", "الخبز", "الحلوى"],
  ["ramadan", "متى تُتحرى ليلة القدر؟", "في العشر الأواخر", "في العشر الأوائل", "في العشر الأواسط", "أول ليلة"],
  ["ramadan", "ما اسم ملازمة المسجد للعبادة؟", "الاعتكاف", "الإحرام", "الطواف", "السعي"],
  ["ramadan", "كم عدد أيام شهر رمضان؟", "29 أو 30 يوماً", "30 دائماً", "31 يوماً", "28 يوماً"],
  ["ramadan", "كيف يثبت دخول شهر رمضان؟", "برؤية الهلال", "بطلوع الشمس", "باكتمال القمر", "بأول يوم في الأسبوع"],
  ["ramadan", "في أي سنة هجرية فُرض صيام رمضان؟", "السنة الثانية", "السنة الأولى", "السنة الثالثة", "السنة الثامنة"],
  ["ramadan", "ما اسم الرجل الذي يوقظ الناس للسحور؟", "المسحراتي", "المؤذن", "السقا", "الحارس"],
  ["ramadan", "متى يبدأ الصيام كل يوم؟", "مع أذان الفجر", "مع شروق الشمس", "من منتصف الليل", "مع أذان الظهر"],
  ["anime", "من منافس ناروتو من عشيرة أوتشيها؟", "ساسكي", "إيتاشي", "غارا", "نيجي"],
  ["anime", "ما اسم أخت تانجيرو؟", "نيزوكو", "ميتسوري", "شينوبو", "كاناو"],
  ["anime", "ما قدرة فاكهة الشيطان التي أكلها لوفي؟", "المطاط", "النار", "الثلج", "الظلام"],
  ["anime", "ما اسم ابن غوكو الأكبر؟", "غوهان", "غوتين", "ترانكس", "كريلين"],
  ["anime", "كم سيفاً يستخدم زورو في أسلوبه المشهور؟", "3", "1", "2", "4"],
  ["anime", "من يلقب بكيرا في مذكرة الموت؟", "لايت ياغامي", "ريوزاكي", "نير", "ميلو"],
  ["anime", "من بطل أنمي أكاديمية بطلي؟", "ميدوريا", "باكوغو", "تودوروكي", "أول مايت"],
  ["anime", "من معلم إيتادوري القوي في جوجوتسو كايسن؟", "غوجو ساتورو", "ميغومي", "سوكونا", "تودو"],
  ["anime", "كم عدد كرات التنين؟", "7", "5", "9", "12"],
  ["general", "ما أصغر قارة في العالم؟", "أستراليا", "أوروبا", "أفريقيا", "أمريكا الجنوبية"],
  ["general", "كم عدد ألوان قوس قزح؟", "7", "5", "6", "9"],
  ["general", "ما أقرب كوكب إلى الشمس؟", "عطارد", "الزهرة", "المريخ", "الأرض"],
  ["general", "ما عاصمة السعودية؟", "الرياض", "جدة", "مكة المكرمة", "الدمام"],
  ["general", "ما أكبر حيوان في العالم؟", "الحوت الأزرق", "الفيل الأفريقي", "الزرافة", "القرش الأبيض"],
  ["general", "كم دقيقة في ساعتين؟", "120", "60", "100", "180"],
  ["general", "ما الحشرة التي تنتج العسل؟", "النحلة", "النملة", "الفراشة", "الذبابة"],
  ["general", "في أي قارة تقع معظم أرض مصر؟", "أفريقيا", "آسيا", "أوروبا", "أستراليا"],
  ["general", "ما درجة غليان الماء عند مستوى البحر بالمئوية؟", "100", "90", "80", "120"],
  ["riddles", "شيء كلما أخذت منه كبر، ما هو؟", "الحفرة", "البالون", "الشجرة", "الكيس"],
  ["riddles", "له أسنان ولا يعض، ما هو؟", "المشط", "التمساح", "المقص", "المفتاح"],
  ["riddles", "يمشي بلا رجلين ويبكي بلا عينين، ما هو؟", "السحاب", "النهر", "الريح", "القطار"],
  ["riddles", "يكتب ولا يقرأ، ما هو؟", "القلم", "الكتاب", "الطالب", "المكتب"],
  ["riddles", "له رقبة وليس له رأس، ما هو؟", "الزجاجة", "الزرافة", "المسمار", "الدبوس"],
  ["riddles", "يدخل الماء ولا يبتل، ما هو؟", "الظل", "السمك", "الحجر", "القارب"],
  ["riddles", "بيت ليس له أبواب ولا نوافذ، ما هو؟", "بيت الشعر", "الخيمة", "القلعة", "العش"],
  ["riddles", "يزيد كل يوم ولا ينقص أبداً، ما هو؟", "العمر", "المال", "القمر", "البحر"],
  ["riddles", "يتكلم بلا لسان ويسمع بلا أذن، ما هو؟", "الصدى", "الهاتف", "الراديو", "الببغاء"],
  ["riddles", "أخضر في الأرض وأسود في السوق وأحمر في البيت، ما هو؟", "الشاي", "البطيخ", "الفلفل", "الرمان"],
];

type Question = { question: string; answer: string; options: string[] };

// الأسئلة اللي ما شفتهاش تيجي الأول
function pickRound(category: string): Question[] {
  const all = BANK.filter((row) => row[0] === category);
  let seen = load<string[]>(`af_rm_seen_${category}`, []);
  if (all.filter((row) => !seen.includes(row[1])).length < 5) seen = [];
  const rows = shuffle(all.filter((row) => !seen.includes(row[1]))).slice(0, 5);
  save(`af_rm_seen_${category}`, [...seen, ...rows.map((row) => row[1])]);
  return rows.map(([, question, answer, ...wrong]) => ({ question, answer, options: shuffle([answer, ...wrong]) }));
}

function rank(total: number) {
  if (total >= 1000) return "👑 ملك الليالي";
  if (total >= 500) return "🌟 نجم رمضان";
  if (total >= 200) return "🏮 حامل الفانوس";
  return "🌙 هلال جديد";
}

function Quiz() {
  const [questions, setQuestions] = useState<Question[] | null>(null);
  const [category, setCategory] = useState("");
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState("");
  const [correct, setCorrect] = useState(0);
  const [streak, setStreak] = useState(0);
  const [points, setPoints] = useState(0);
  const [total, setTotal] = useState(() => load("af_rm_points", 0));

  function start(id: string) {
    setCategory(id);
    setQuestions(pickRound(id));
    setIndex(0);
    setPicked("");
    setCorrect(0);
    setStreak(0);
    setPoints(0);
  }

  function choose(option: string, answer: string) {
    setPicked(option);
    if (option !== answer) return setStreak(0);
    const gain = 10 + streak * 5; // كل ما تجاوب ورا بعض النقط تزيد
    setStreak((s) => s + 1);
    setCorrect((c) => c + 1);
    setPoints((p) => p + gain);
    setTotal((t) => {
      save("af_rm_points", t + gain);
      return t + gain;
    });
  }

  if (!questions) {
    return (
      <div className={CARD}>
        <h2 className={TITLE}>اختار القسم</h2>
        <p className="mt-1 text-center text-xs font-bold text-white/70">
          {rank(total)} · مجموع نقاطك {total}
        </p>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => start(c.id)}
              className="rounded-2xl border border-[#f5c542]/40 bg-gradient-to-br from-white/10 to-transparent p-4 font-black transition-transform last:col-span-2 hover:scale-[1.03] sm:last:col-span-3"
            >
              <span className="rm-float block text-3xl">{c.icon}</span>
              {c.label}
            </button>
          ))}
        </div>
        <button type="button" className={`${GOLD_BTN} mt-3 w-full`} onClick={() => start(shuffle(CATEGORIES)[0].id)}>
          🎲 قسم عشوائي
        </button>
      </div>
    );
  }

  const current = questions[index];

  if (!current) {
    return (
      <div className={`${CARD} text-center`}>
        {correct >= 4 && <Fireworks />}
        <p className="text-5xl">{correct >= 4 ? "🏆" : "🎉"}</p>
        <p className="mt-2 text-xl font-black">
          جاوبت صح {correct} من {questions.length}
        </p>
        <p className="mt-1 font-black text-[#ffd66b]">
          +{points} نقطة · {rank(total)}
        </p>
        <p className="mt-1 text-xs text-white/70">هدايا الكريديت قريباً 🎁</p>
        <div className="mt-4 flex flex-wrap justify-center gap-3">
          <button type="button" className={GOLD_BTN} onClick={() => start(category)}>
            أسئلة تانية
          </button>
          <button type="button" className={LINE_BTN} onClick={() => setQuestions(null)}>
            قسم تاني
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={CARD}>
      <div className="flex items-center justify-between text-xs font-black text-white/70">
        <span>سؤال {index + 1} من {questions.length}</span>
        <span className="text-[#ffd66b]">{streak >= 2 ? `🔥 ${streak} ورا بعض · ` : ""}{points} نقطة</span>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/15">
        <div className="h-full bg-[#f5c542] transition-all" style={{ width: `${((index + 1) / questions.length) * 100}%` }} />
      </div>
      <h2 className="mt-4 text-lg font-black">{current.question}</h2>
      <div className="mt-4 grid gap-2">
        {current.options.map((option) => {
          let tone = "border-white/20 bg-white/5 hover:border-[#f5c542]";
          if (picked && option === current.answer) tone = "border-emerald-400 bg-emerald-500/30";
          else if (option === picked) tone = "border-red-400 bg-red-500/30";
          return (
            <button
              key={option}
              type="button"
              disabled={Boolean(picked)}
              onClick={() => choose(option, current.answer)}
              className={`rounded-xl border-2 px-4 py-3 text-right text-sm font-bold ${tone}`}
            >
              {option}
            </button>
          );
        })}
      </div>
      {picked && (
        <div className="mt-4 text-center" aria-live="polite">
          <p className="font-black">{picked === current.answer ? "إجابة صح ✅" : "معلش، الإجابة الصح بالأخضر"}</p>
          <button
            type="button"
            className={`${GOLD_BTN} mt-3`}
            onClick={() => {
              setIndex((i) => i + 1);
              setPicked("");
            }}
          >
            التالي
          </button>
        </div>
      )}
    </div>
  );
}

/* ====================== ركن الخير ====================== */

const DHIKR = ["سبحان الله", "الحمد لله", "الله أكبر", "لا إله إلا الله", "أستغفر الله"];

const DUAS = [
  "اللهم إنك عفو تحب العفو فاعف عني",
  "ربنا آتنا في الدنيا حسنة وفي الآخرة حسنة وقنا عذاب النار",
  "رب اغفر لي ولوالدي",
  "رب اشرح لي صدري ويسر لي أمري",
  "يا مقلب القلوب ثبت قلبي على دينك",
  "رب زدني علماً",
];

const DEEDS = [
  "صليت الفروض في وقتها",
  "قريت وردي من القرآن",
  "قلت أذكار الصباح والمساء",
  "ساعدت في تجهيز الفطار",
  "عملت صدقة أو خدمت حد",
  "سألت على قرايبي",
];

function GoodCorner() {
  const day = new Date().toDateString();
  const [dhikr, setDhikr] = useState(DHIKR[0]);
  const [count, setCount] = useState(0);
  const [dua, setDua] = useState(0);
  const [done, setDone] = useState<string[]>(() => load<string[]>(`af_rm_deeds_${day}`, []));

  function toggle(deed: string) {
    const next = done.includes(deed) ? done.filter((d) => d !== deed) : [...done, deed];
    setDone(next);
    save(`af_rm_deeds_${day}`, next);
  }

  return (
    <div className="grid gap-4">
      <div className={`${CARD} text-center`}>
        <h2 className={TITLE}>📿 السبحة</h2>
        <div className="mt-3 flex flex-wrap justify-center gap-2">
          {DHIKR.map((d) => (
            <button
              key={d}
              type="button"
              aria-pressed={d === dhikr}
              onClick={() => {
                setDhikr(d);
                setCount(0);
              }}
              className={`rounded-full border px-3 py-1.5 text-xs font-bold ${d === dhikr ? "border-[#f5c542] bg-[#f5c542]/25" : "border-white/25"}`}
            >
              {d}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => {
            setCount((c) => c + 1);
            navigator.vibrate?.((count + 1) % 33 === 0 ? 200 : 20);
          }}
          className="mx-auto mt-4 flex h-40 w-40 flex-col items-center justify-center rounded-full border-4 border-[#f5c542] bg-white/10 active:scale-95"
        >
          <span className="text-4xl font-black text-[#ffd66b]">{count}</span>
          <span className="mt-1 text-sm font-bold">{dhikr}</span>
        </button>
        <button type="button" className="mt-3 text-xs font-bold text-white/70 underline" onClick={() => setCount(0)}>
          صفّر العداد
        </button>
      </div>

      <div className={`${CARD} text-center`}>
        <h2 className={TITLE}>🤲 دعاء</h2>
        <p aria-live="polite" className="mt-3 min-h-14 text-lg font-black leading-8">{DUAS[dua]}</p>
        <button type="button" className={GOLD_BTN} onClick={() => setDua((d) => (d + 1) % DUAS.length)}>
          دعاء تاني
        </button>
      </div>

      <div className={CARD}>
        <h2 className={TITLE}>✅ مهام الخير النهارده</h2>
        <p className="mt-1 text-center text-xs font-bold text-white/70">
          خلصت {done.length} من {DEEDS.length} {done.length === DEEDS.length ? "— ما شاء الله! 🌟" : ""}
        </p>
        <div className="mt-3 grid gap-2">
          {DEEDS.map((deed) => (
            <button
              key={deed}
              type="button"
              aria-pressed={done.includes(deed)}
              onClick={() => toggle(deed)}
              className={`rounded-xl border-2 px-4 py-3 text-right text-sm font-bold ${done.includes(deed) ? "border-emerald-400 bg-emerald-500/25" : "border-white/20 bg-white/5"}`}
            >
              {done.includes(deed) ? "✅" : "⬜"} {deed}
            </button>
          ))}
        </div>
      </div>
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
      <h3 className="text-lg font-black text-[#ffd66b]">🏮 ذاكرة الفوانيس</h3>
      <p className="mt-1 text-xs text-white/70">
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
              className={`aspect-square rounded-xl border-2 text-2xl ${shown ? "border-[#f5c542] bg-[#f5c542]/25" : "border-white/20 bg-white/5"}`}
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
      <h3 className="text-lg font-black text-[#ffd66b]">🌙 صيّاد الفوانيس</h3>
      <p className="mt-1 text-xs text-white/70">اصطاد الفوانيس وابعد عن البرجر — لسه المغرب ما أذنش 😄</p>
      <p className="mt-2 text-sm font-black">
        النقاط: <span className="text-[#ffd66b]">{score}</span> · الوقت: {time}
      </p>
      <div className="mx-auto mt-3 grid max-w-[260px] grid-cols-3 gap-2">
        {Array.from({ length: 9 }, (_, i) => (
          <button
            key={i}
            type="button"
            aria-label={`خانة ${i + 1}`}
            onPointerDown={() => hit(i)}
            className="aspect-square rounded-full border-2 border-[#f5c542]/40 bg-white/5 text-4xl"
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
      <h3 className="text-lg font-black text-[#ffd66b]">⚡ تحدي سرعة المدفع</h3>
      <p aria-live="polite" className="mt-2 min-h-10 text-sm font-bold">{message}</p>
      <button
        type="button"
        onPointerDown={press}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && !e.repeat && press()}
        className={`mx-auto mt-3 flex h-28 w-28 items-center justify-center rounded-full border-4 border-[#f5c542] text-xl font-black ${phase === "go" ? "bg-red-600 text-white" : "bg-white/5"}`}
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
      <h2 className="text-center text-xl font-black text-[#ffd66b]">🎵 أغاني رمضان</h2>
      <div className="mt-4 aspect-video w-full overflow-hidden rounded-2xl border border-[#f5c542]/50 bg-black">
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
        className="mt-2 block text-center text-xs text-white/70 underline"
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
            className={`rounded-xl border-2 px-4 py-3 text-right ${s.id === song.id ? "border-[#f5c542] bg-[#f5c542]/20" : "border-white/20 bg-white/5"}`}
          >
            <span className="block text-sm font-black">{s.title}</span>
            <span className="text-xs text-white/70">{s.singer}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

/* ====================== الصفحة ====================== */

/* ====================== الصفحة ====================== */

type Access = "loading" | "open" | "admin" | "locked";

function Shell({ children }: { children: ReactNode }) {
  return (
    <div dir="rtl" className="relative min-h-screen overflow-x-hidden bg-gradient-to-b from-[#070a24] via-[#1d1248] to-[#35124a] pb-28 text-white">
      <style>{STYLES}</style>
      <Sky />
      <div className="relative">
        <Lights />
        <Decorations />
        <div className="mx-auto max-w-2xl px-4">
          <Link to="/" className="mt-3 inline-block text-xs font-bold text-white/70 underline">
            الرجوع للرئيسية
          </Link>
          <header className="pt-2 text-center">
            <svg viewBox="0 0 100 100" className="rm-float mx-auto h-24 w-24 drop-shadow-[0_0_22px_rgba(255,214,107,0.8)]" aria-hidden="true">
              <path d="M62 8 A42 42 0 1 0 92 68 A34 34 0 1 1 62 8 Z" fill="#ffd66b" />
              <path d="M70 30 l4 9 10 1 -8 6 3 10 -9 -6 -9 6 3 -10 -8 -6 10 -1z" fill="#fff3b0" />
            </svg>
            <h1 className="mt-2 text-4xl font-black text-[#ffd66b]">رمضان كريم</h1>
            <p className="mt-1 text-sm font-bold text-white/80">ليالي رمضان في انمي فورج ✨</p>
            <Skyline />
          </header>
          <div className="mt-4">{children}</div>
          <p className="mt-8 text-center text-sm font-black text-[#ffd66b]">🏮 كل سنة وانت طيب 🏮</p>
        </div>
      </div>
    </div>
  );
}

function RamadanPage() {
  const [access, setAccess] = useState<Access>("loading");
  const [now, setNow] = useState(0);
  const [tab, setTab] = useState<"quiz" | "games" | "songs" | "good">("quiz");

  useEffect(() => {
    let admin = false;
    try {
      admin = sessionStorage.getItem("af_ramadan_admin") === "1";
    } catch {
      /* التخزين مقفول */
    }
    function tick() {
      const time = Date.now();
      setNow(time);
      setAccess(time >= RAMADAN_START ? "open" : admin ? "admin" : "locked");
    }
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, []);

  if (access === "loading") {
    return (
      <Shell>
        <p className="text-center font-bold">بنولّع الفوانيس... 🏮</p>
      </Shell>
    );
  }

  if (access === "locked") {
    const left = Math.max(0, Math.floor((RAMADAN_START - now) / 1000));
    return (
      <Shell>
        <div className={`${CARD} text-center`}>
          <p className="text-4xl">🔒</p>
          <p className="mt-2 font-black">الصفحة هتفتح أول يوم رمضان</p>
          <p className="mt-3 text-2xl font-black tabular-nums text-[#ffd66b]">
            {Math.floor(left / 86400)} يوم · {Math.floor((left % 86400) / 3600)} ساعة · {Math.floor((left % 3600) / 60)} دقيقة
          </p>
        </div>
      </Shell>
    );
  }

  const tabs = [
    { id: "quiz", label: "المسابقة", icon: "❓" },
    { id: "games", label: "الألعاب", icon: "🎮" },
    { id: "songs", label: "الأغاني", icon: "🎵" },
    { id: "good", label: "ركن الخير", icon: "📿" },
  ] as const;

  return (
    <Shell>
      {access === "admin" && (
        <p className="mb-4 rounded-2xl border border-[#f5c542] bg-[#f5c542]/15 px-4 py-2 text-center text-xs font-black text-[#ffe08a]">
          🛠️ وضع تجربة الأدمن — اللاعبين لسه مش شايفين الصفحة
        </p>
      )}
      <IftarCannon />
      <nav className="mb-4 grid grid-cols-4 gap-2">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            aria-pressed={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`rounded-2xl border px-1 py-2.5 text-xs font-black ${tab === t.id ? "border-[#ffe08a] bg-gradient-to-br from-[#ffe08a] to-[#e8a317] text-[#2a1250]" : "border-[#f5c542]/30 bg-white/5"}`}
          >
            <span className="block text-2xl">{t.icon}</span>
            {t.label}
          </button>
        ))}
      </nav>
      {/* المسابقة بتفضل موجودة عشان ما تضيعش لو غيّرت التاب */}
      <div hidden={tab !== "quiz"}>
        <Quiz />
      </div>
      {tab === "games" && (
        <div className="grid gap-4">
          <MemoryGame />
          <CatchGame />
          <CannonGame />
        </div>
      )}
      {tab === "songs" && <Songs />}
      {tab === "good" && <GoodCorner />}
    </Shell>
  );
}
