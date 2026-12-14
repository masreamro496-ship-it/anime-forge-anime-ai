// src/lib/ramadan-theme.ts
// أول يوم رمضان بالظبط الموقع بيدخل ثيم رمضان، وطول اليوم بيتغير حسب الوقت:
//   الصباح (من الشروق لحد الغروب) → أزرق
//   المغرب (من الغروب لمدة ساعة)   → أصفر داكن زي الغروب
//   الليل (بعد كده لحد الشروق)     → بنفسجي ليلي
// بعد ما رمضان يخلص بيرجع الثيم العادي لوحده.

const TIME_ZONE = "Africa/Cairo";
const LATITUDE = 30.0444; // القاهرة — غيّرهم لو عايز مدينة تانية
const LONGITUDE = 31.2357;
const MAGHRIB_MINUTES = 60; // مدة ثيم المغرب بعد الغروب

const CLASS_NAME = "ramadan";
const REVEAL_CLASS = "ramadan-reveal";

/**
 * null = حساب تلقائي من التقويم الهجري (أم القرى).
 * لو دار الإفتاء أعلنت يوم مختلف، حط لحظة البداية بالظبط، مثال:
 *   "2027-02-08T00:00:00+02:00"
 */
const RAMADAN_START_OVERRIDE: string | null = null;
const RAMADAN_DAYS = 30; // بيُستخدم مع RAMADAN_START_OVERRIDE بس

export type DayPhase = "morning" | "maghrib" | "night";

/* ---------------------------- رمضان ---------------------------- */

const hijriFormatters = new Map<string, Intl.DateTimeFormat | null>();

function hijriMonth(date: Date): number {
  for (const calendar of ["islamic-umalqura", "islamic-civil"]) {
    if (!hijriFormatters.has(calendar)) {
      try {
        hijriFormatters.set(
          calendar,
          new Intl.DateTimeFormat(`en-u-ca-${calendar}-nu-latn`, { month: "numeric", timeZone: TIME_ZONE }),
        );
      } catch {
        hijriFormatters.set(calendar, null);
      }
    }
    const formatter = hijriFormatters.get(calendar);
    if (!formatter) continue;
    const month = formatter.formatToParts(date).find((p) => p.type === "month")?.value;
    if (month) return Number(month);
  }
  return 0;
}

function queryParam(name: string): string | null {
  if (typeof window === "undefined") return null;
  return new URLSearchParams(window.location.search).get(name);
}

const PHASES: DayPhase[] = ["morning", "maghrib", "night"];

export function isRamadanNow(now: Date = new Date()): boolean {
  // للتجربة: ?ramadan=1 يفعّل الثيم، ?ramadan=0 يلغيه، و ?phase=morning|maghrib|night يفعّله بفترة محددة
  const force = queryParam("ramadan");
  if (force === "1") return true;
  if (force === "0") return false;
  if (PHASES.includes(queryParam("phase") as DayPhase)) return true;

  if (RAMADAN_START_OVERRIDE) {
    const start = new Date(RAMADAN_START_OVERRIDE).getTime();
    const end = start + RAMADAN_DAYS * 24 * 60 * 60 * 1000;
    return now.getTime() >= start && now.getTime() < end;
  }

  return hijriMonth(now) === 9;
}

/* ------------------------ الشروق والغروب ------------------------ */

function cairoDate(date: Date) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  return { y: get("year"), m: get("month"), d: get("day") };
}

// معادلة الشروق/الغروب الفلكية (بدون إنترنت). بترجّع وقت UTC بالمللي ثانية.
function sunTimes(y: number, m: number, d: number) {
  const rad = Math.PI / 180;
  const sin = (deg: number) => Math.sin(deg * rad);
  const cos = (deg: number) => Math.cos(deg * rad);

  const julianDate = Date.UTC(y, m - 1, d, 12) / 86400000 + 2440587.5;
  const n = Math.ceil(julianDate - 2451545.0 - 0.0009 + 69.184 / 86400);
  const meanNoon = n - LONGITUDE / 360;
  const anomaly = (357.5291 + 0.98560028 * meanNoon) % 360;
  const center = 1.9148 * sin(anomaly) + 0.02 * sin(2 * anomaly) + 0.0003 * sin(3 * anomaly);
  const eclipticLon = (anomaly + center + 180 + 102.9372) % 360;
  const transit = 2451545.0 + meanNoon + 0.0053 * sin(anomaly) - 0.0069 * sin(2 * eclipticLon);
  const sinDec = sin(eclipticLon) * sin(23.4397);
  const cosDec = Math.sqrt(1 - sinDec * sinDec);
  const cosH = (sin(-0.833) - sin(LATITUDE) * sinDec) / (cos(LATITUDE) * cosDec);
  const halfDay = Math.acos(Math.min(1, Math.max(-1, cosH))) / rad / 360;

  const toMs = (jd: number) => (jd - 2440587.5) * 86400000;
  return { rise: toMs(transit - halfDay), set: toMs(transit + halfDay) };
}

export function getDayPhase(now: Date = new Date()): DayPhase {
  const forced = queryParam("phase") as DayPhase | null;
  if (forced && PHASES.includes(forced)) return forced;

  const { y, m, d } = cairoDate(now);
  const { rise, set } = sunTimes(y, m, d);
  const t = now.getTime();

  if (t >= rise && t < set) return "morning";
  if (t >= set && t < set + MAGHRIB_MINUTES * 60000) return "maghrib";
  return "night";
}

/**
 * لحظة بداية رمضان القادم (منتصف ليل القاهرة لأول يوم) بالمللي ثانية.
 * استخدمها كهدف للعدّاد التنازلي عشان يوصل صفر في نفس لحظة تغيّر الثيم بالظبط.
 */
export function getRamadanStartTime(now: Date = new Date()): number {
  if (RAMADAN_START_OVERRIDE) {
    const start = new Date(RAMADAN_START_OVERRIDE).getTime();
    if (now.getTime() < start + RAMADAN_DAYS * 86400000) return start;
  }

  for (let i = 0; i < 400; i++) {
    const { y, m, d } = cairoDate(new Date(now.getTime() + i * 86400000));
    const noon = new Date(Date.UTC(y, m - 1, d, 12));
    const previousNoon = new Date(noon.getTime() - 86400000);
    if (hijriMonth(noon) === 9 && hijriMonth(previousNoon) !== 9) {
      const cairoNoonHour = Number(
        new Intl.DateTimeFormat("en-GB", { timeZone: TIME_ZONE, hour: "2-digit", hourCycle: "h23" }).format(noon),
      );
      return Date.UTC(y, m - 1, d, 0) - (cairoNoonHour - 12) * 3600000;
    }
  }
  return NaN;
}

/* ---------------------------- التشغيل ---------------------------- */

/** استدعيها مرة واحدة في الواجهة (client فقط). بترجّع دالة تنضيف. */
export function initRamadanTheme(): () => void {
  if (typeof document === "undefined") return () => {};

  const root = document.documentElement;
  let currentRamadan = root.classList.contains(CLASS_NAME);
  let currentPhase = root.dataset.ramadanPhase ?? "";
  let revealTimer: number | undefined;

  const apply = (animate: boolean) => {
    const ramadan = isRamadanNow();
    const phase = ramadan ? getDayPhase() : "";
    if (ramadan === currentRamadan && phase === currentPhase) return;

    currentRamadan = ramadan;
    currentPhase = phase;
    root.classList.toggle(CLASS_NAME, ramadan);
    if (ramadan) root.dataset.ramadanPhase = phase;
    else delete root.dataset.ramadanPhase;

    if (ramadan && animate) {
      root.classList.add(REVEAL_CLASS);
      window.clearTimeout(revealTimer);
      revealTimer = window.setTimeout(() => root.classList.remove(REVEAL_CLASS), 1800);
    }
  };

  apply(false); // أول تحميل: بدون وميض
  const tick = window.setInterval(() => apply(true), 1000); // لحظة التغيير بدقة ثانية
  const onVisible = () => {
    if (document.visibilityState === "visible") apply(true);
  };
  document.addEventListener("visibilitychange", onVisible);

  return () => {
    window.clearInterval(tick);
    window.clearTimeout(revealTimer);
    document.removeEventListener("visibilitychange", onVisible);
  };
}

/* ---------------- تشغيل تلقائي ----------------
   بمجرد ما الملف يتعمله import في أي مكان في الواجهة، الثيم بيشتغل لوحده.
   في السيرفر (SSR) مفيش document فمش بيعمل حاجة. */
if (typeof window !== "undefined" && typeof document !== "undefined") {
  const w = window as unknown as { __ramadanThemeStarted?: boolean };
  if (!w.__ramadanThemeStarted) {
    w.__ramadanThemeStarted = true;
    initRamadanTheme();
  }
}
