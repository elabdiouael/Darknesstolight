"use client";

// Ch-cher l-hijri b l-9mer dyalo: kol nhar b chkel l-9mer l-7a9i9i dyal dak l-lila. Dayra dehbiya = siyam mosta7ab, khett 7mer = ma kay-t-samch.
// L-9mor 3D: lib/three/nawafil/moons.ts (kat-9ra blasst kol [data-moon]). SVG = l-version bla 3D.
import React, { useState } from "react";
import { Check, ChevronLeft, ChevronRight } from "lucide-react";
import { SectionHead } from "@/components/features/home/SectionHead/SectionHead";
import { View3D } from "@/components/three/View3D/View3D";
import { useI18n } from "@/i18n/I18nProvider";
import { pick } from "@/lib/adhkar";
import { dayKey } from "@/lib/adhkarStore";
import { useLocalState } from "@/lib/localStore";
import { haptic } from "@/lib/motion/haptics";
import { DayInfo, dayInfo, fastById, hijriOf, moonPath, moonPhase, shift } from "@/lib/siyam";
import styles from "./MoonMonth.module.css";

const S = {
  title: { fr: "La lune et les jours de jeûne", en: "The moon and the days to fast", ar: "القمر وأيام الصيام" },
  prev: { fr: "Mois précédent", en: "Previous month", ar: "الشهر السابق" },
  next: { fr: "Mois suivant", en: "Next month", ar: "الشهر التالي" },
  good: { fr: "jeûne conseillé", en: "recommended fast", ar: "صيام مستحب" },
  no: { fr: "on ne jeûne pas", en: "no fasting", ar: "لا يصام" },
  did: { fr: "jeûné", en: "fasted", ar: "صمته" },
  duty: { fr: "Ramadan : le jeûne est obligatoire.", en: "Ramadan: fasting is obligatory.", ar: "رمضان: الصيام فريضة." },
  free: { fr: "Un jour ordinaire : jeûnez-le si vous le souhaitez.", en: "An ordinary day: fast it if you wish.", ar: "يوم عادي، صمه إن شئت." },
  friday: { fr: "Un vendredi : ajoutez le jeudi ou le samedi, on ne le jeûne pas seul.", en: "A Friday: add Thursday or Saturday, it is not fasted alone.", ar: "يوم جمعة: صم معه الخميس أو السبت، ولا يُفرد بالصيام." },
  doubt: { fr: "Tout près de Ramadan : on évite, sauf si c'est votre habitude.", en: "Right before Ramadan: avoid it, unless it is your habit.", ar: "قبيل رمضان: يُتجنّب إلا لمن وافق عادته." },
  mark: { fr: "J'ai jeûné ce jour", en: "I fasted this day", ar: "صمت هذا اليوم" },
  marked: { fr: "Jeûne noté", en: "Fast recorded", ar: "سُجّل الصيام" },
  soon: { fr: "Prochain jeûne conseillé", en: "Next recommended fast", ar: "أقرب صيام مستحب" },
  off: { fr: "Chez vous, le mois a commencé", en: "Where you live, the month started", ar: "بدأ الشهر عندكم" },
  offs: [{ v: 1, t: { fr: "un jour avant", en: "a day earlier", ar: "قبله بيوم" } }, { v: 0, t: { fr: "comme ici", en: "as shown", ar: "كما هنا" } }, { v: -1, t: { fr: "un jour après", en: "a day later", ar: "بعده بيوم" } }],
  note: { fr: "Au Maroc, c'est souvent un jour après ce calcul.", en: "In Morocco it is often a day after this calculation.", ar: "في المغرب يكون غالبًا بعد هذا الحساب بيوم." },
  none: { fr: "Votre navigateur ne connaît pas le calendrier hijri.", en: "Your browser does not know the hijri calendar.", ar: "متصفحك لا يدعم التقويم الهجري." },
};
const nameOf = (d: Date, locale: string, opt: Intl.DateTimeFormatOptions) => {
  const p = new Intl.DateTimeFormat(`${locale}-u-ca-islamic-umalqura-nu-latn`, opt).formatToParts(d);
  return ["day", "month", "year"].map((k) => p.find((x) => x.type === k)?.value).filter(Boolean).join(" ");
};

const loadMoons = () => import("@/lib/three/nawafil/moons").then((m) => m.makeMoons);
const Moon = ({ date, className }: { date: Date; className: string }) => <span className={className} data-moon><svg viewBox="-17 -17 34 34" aria-hidden><circle r="14" /><path d={moonPath(moonPhase(date), 14)} /></svg></span>;

interface Props { now: number; locale: string; has: (key: string) => boolean; onToggle: (key: string) => void }

export const MoonMonth = ({ now, locale, has, onToggle }: Props) => {
  const { lang, dir } = useI18n();
  const [off, setOff] = useLocalState<number>("ltd.hijri.off", 0);
  const [[move, way], setMove] = useState([0, 0]);
  const today = shift(new Date(now), 0), todayKey = dayKey(today);
  const [sel, setSel] = useState<string | null>(null);

  // 1 f ch-cher: kan-rej3o mn l-yum 7ta l-1, w men b3d kan-n9zo 29 / 30 yum
  let first = today, h = hijriOf(first, off);
  if (!h) return <p className={styles.none}>{pick(S.none, lang)}</p>;
  first = shift(first, 1 - h.d);
  for (let i = 0; i < Math.abs(move); i++) {
    if (move > 0) { first = shift(first, 29); h = hijriOf(first, off)!; if (h.d !== 1) first = shift(first, 1); }
    else { first = shift(first, -1); h = hijriOf(first, off)!; first = shift(first, 1 - h.d); }
  }
  const days: { date: Date; key: string; i: DayInfo }[] = [];
  for (let n = 0; n < 30; n++) { const date = shift(first, n), i = dayInfo(date, off)!; if (n && i.h.d === 1) break; days.push({ date, key: dayKey(date), i }); }
  const cur = days.find((d) => d.key === sel) ?? days.find((d) => d.key === todayKey) ?? days[0];
  const lead = (first.getDay() + 6) % 7;
  let soon: Date | null = null;
  for (let n = 1; n < 45 && !soon; n++) { const d = shift(today, n), i = dayInfo(d, off)!; if (i.why.length && !i.no && !i.duty) soon = d; }
  const long = (d: Date) => d.toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "long" });
  const hijriLong = (d: Date) => nameOf(shift(d, off), locale, { day: "numeric", month: "long" });
  const why = (i: DayInfo) => i.why.map((id) => pick(fastById(id).name, lang));
  const say = (i: DayInfo) => (i.duty ? pick(S.duty, lang) : i.no ? `${pick(fastById(i.no).name, lang)}. ${pick(fastById(i.no).when, lang)}` : why(i).length ? "" : i.care ? pick(S[i.care as "friday" | "doubt"], lang) : pick(S.free, lang));
  const flip = (n: number) => { haptic("tick"); setSel(null); setMove(([m]) => [m + n, n]); };
  const Prev = dir === "rtl" ? ChevronRight : ChevronLeft, Next = dir === "rtl" ? ChevronLeft : ChevronRight;
  const fasted = has(cur.key), future = cur.key > todayKey, slide = way * (dir === "rtl" ? -1 : 1);
  return (
    <section className={styles.month}>
      <SectionHead title={pick(S.title, lang)} />
      <div className={styles.sky} data-card data-bare data-reveal>
        <View3D load={loadMoons} className={styles.view} data={{ phases: days.map((d) => +moonPhase(d.date).toFixed(4)), marks: days.map(({ i }) => (i.no ? 2 : i.duty ? 3 : i.why.length ? 1 : 0)), sel: days.indexOf(cur), month: `${move}/${off}`, way: slide, dir }} />
        <div className={styles.head}>
          <button type="button" className="icon-btn" onClick={() => flip(-1)} disabled={move <= -12} aria-label={pick(S.prev, lang)}><Prev size={20} /></button>
          <p aria-live="polite"><strong>{nameOf(shift(days[Math.min(14, days.length - 1)].date, off), locale, { month: "long", year: "numeric" })}</strong><span>{days[0].date.toLocaleDateString(locale, { day: "numeric", month: "short" })} – {days[days.length - 1].date.toLocaleDateString(locale, { day: "numeric", month: "short" })}</span></p>
          <button type="button" className="icon-btn" onClick={() => flip(1)} disabled={move >= 12} aria-label={pick(S.next, lang)}><Next size={20} /></button>
        </div>
        <div className={styles.week} aria-hidden>{Array.from({ length: 7 }, (_, i) => <span key={i}>{shift(new Date(2024, 0, 1), i).toLocaleDateString(locale, { weekday: "narrow" })}</span>)}</div>
        <div key={`${move}/${off}`} className={styles.grid} style={{ "--s": slide } as React.CSSProperties}>
          {days.map(({ date, key, i }, n) => {
            const did = has(key), state = i.no ? pick(S.no, lang) : i.duty ? "Ramadan" : why(i).join(", ");
            return (
              <button key={key} type="button" style={{ "--n": n, gridColumnStart: n ? undefined : lead + 1 } as React.CSSProperties} aria-pressed={key === cur.key} aria-current={key === todayKey ? "date" : undefined}
                data-good={(i.why.length > 0 && !i.no) || undefined} data-no={!!i.no || undefined} data-duty={i.duty || undefined}
                aria-label={[long(date), hijriLong(date), state, did && pick(S.did, lang)].filter(Boolean).join(", ")} onClick={() => { haptic("tick"); setSel(key); }}>
                <Moon date={date} className={styles.moon} /><span>{i.h.d}</span>{did && <i><Check size={11} strokeWidth={4} /></i>}
              </button>
            );
          })}
        </div>
        <ul className={styles.legend}><li data-k="good">{pick(S.good, lang)}</li><li data-k="no">{pick(S.no, lang)}</li><li data-k="did">{pick(S.did, lang)}</li></ul>
        <div className={styles.card} aria-live="polite" key={cur.key}>
          <Moon date={cur.date} className={styles.big} />
          <div>
            <strong>{long(cur.date)}</strong><span>{hijriLong(cur.date)}</span>
            {why(cur.i).length > 0 && !cur.i.no && !cur.i.duty && <ul>{why(cur.i).map((w) => <li key={w}>{w}</li>)}</ul>}
            {say(cur.i) && <p data-no={!!cur.i.no || undefined}>{say(cur.i)}</p>}
          </div>
          {!future && !cur.i.no && <button type="button" className={fasted ? styles.done : "btn-gold"} aria-pressed={fasted} onClick={() => { haptic(fasted ? "tap" : "win"); onToggle(cur.key); }}>{fasted && <Check size={18} />}{pick(fasted ? S.marked : S.mark, lang)}</button>}
        </div>
      </div>
      {soon && <p className={styles.soon}>{pick(S.soon, lang)}<strong>{long(soon)}</strong><span>{why(dayInfo(soon, off)!).join(", ")}</span></p>}
      <fieldset className={styles.off}>
        <legend>{pick(S.off, lang)}</legend>
        <div>{S.offs.map((o) => <button key={o.v} type="button" aria-pressed={off === o.v} onClick={() => { haptic("tick"); setSel(null); setMove([0, 0]); setOff(o.v); }}>{pick(o.t, lang)}</button>)}</div>
        <p>{pick(S.note, lang)}</p>
      </fieldset>
    </section>
  );
};
