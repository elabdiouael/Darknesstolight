"use client";

// "Jbel d t-tlatin yum": jazira b 30 dar f nefs d-denya (lib/three/denya/jbal.ts). Dewwer j-jbel = msi bin l-iyam; n-nemra l-kbira mora hiya n-nhar li 9eddam.
// Clavier / lecteur d'écran: slider wa7ed (30 nhar) + jouj boutons. SVG = l-version bla 3D.
import React, { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { SectionHead } from "@/components/features/home/SectionHead/SectionHead";
import { DenyaWindow, useDenya, useDenyaEvent } from "@/components/three/Denya/Denya";
import { useI18n } from "@/i18n/I18nProvider";
import { pick } from "@/lib/adhkar";
import { haptic } from "@/lib/motion/haptics";
import { PLANTS } from "@/lib/nawafil";
import { NawafilLog, RAWATIB, addDays, rakatOf } from "@/lib/nawafilStore";
import styles from "./Jbel.module.css";

const S = {
  title: { fr: "Vos trente derniers jours", en: "Your last thirty days", ar: "آخر ثلاثين يومًا" },
  sub: { fr: "Chaque maison est une journée. Une fenêtre éclairée, deux rak'at.", en: "Each house is a day. One lit window, two rak'at.", ar: "كل دار يوم، وكل نافذة مضيئة ركعتان." },
  slide: { fr: "Jour, sur les trente derniers", en: "Day, out of the last thirty", ar: "اليوم من آخر ثلاثين يومًا" },
  hint: { fr: "Tournez la montagne pour remonter le temps.", en: "Turn the mountain to travel back in time.", ar: "أدِر الجبل لترجع في الأيام." },
  prev: { fr: "Jour précédent", en: "Previous day", ar: "اليوم السابق" },
  next: { fr: "Jour suivant", en: "Next day", ar: "اليوم التالي" },
  full: { fr: "jours à douze rak'at", en: "days with twelve rak'at", ar: "أيام بـ 12 ركعة" },
  rakat: { fr: "rak'at sunna", en: "sunna rak'at", ar: "ركعات الرواتب" },
  streak: { fr: "jours de suite", en: "days in a row", ar: "أيام متتابعة" },
  open: { fr: "Voir ce jour", en: "Open this day", ar: "افتح هذا اليوم" },
  extra: { fr: "autres nawafil", en: "other nawafil", ar: "نوافل أخرى" },
  r: { fr: "rak'at", en: "rak'at", ar: "ركعة" },
};
const LAST = 29;
const isExtra = (id: string) => PLANTS.some((p) => p.id === id);

interface Props { log: NawafilLog; today: string; day: string; onDay: (key: string) => void; onOpen: () => void; locale: string }

export const Jbel = ({ log, today, day, onDay, onOpen, locale }: Props) => {
  const { lang, dir } = useI18n(), days = Array.from({ length: 30 }, (_, i) => addDays(today, i - LAST)), sel = Math.max(0, days.includes(day) ? days.indexOf(day) : LAST);
  /** N-nhar li 9eddam daba (mazal l-yed kat-dewwer), 9bel ma n-khtarouh */
  const [peek, setPeek] = useState<{ sel: number; at: number } | null>(null), at = peek && peek.sel === sel ? peek.at : sel, key = days[at];
  const date = (k: string) => new Date(`${k}T12:00:00`), name = date(key).toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "long" });
  const extra = (k: string) => (log[k] ?? []).filter(isExtra).length, n = extra(key), info = `${rakatOf(log[key])} ${pick(S.r, lang)}${n ? `, ${n} ${pick(S.extra, lang)}` : ""}`;
  // L-yum mazal ma sala: ma kay-9te3ch t-tatabo3
  let streak = 0;
  for (let k = log[today]?.length ? today : addDays(today, -1); log[k]?.length; k = addDays(k, -1)) streak++;
  const go = (i: number) => { const to = Math.min(LAST, Math.max(0, i)); if (to === sel) return; haptic("tick"); setPeek(null); onDay(days[to]); };
  const { on, publish } = useDenya(); useEffect(() => { publish({ jbel: { sel, rtl: dir === "rtl", win: days.map((k) => RAWATIB.reduce((a, id, i) => a + (log[k]?.includes(id) ? 1 << i : 0), 0)), extra: days.map(extra) } }); });
  useDenyaEvent((e, v) => {
    if (e === "day") { if (v !== at) haptic("tick"); setPeek({ sel, at: v }); }
    else if (e === "rest" || e === "tap:day") go(v);
  });
  const inset = useCallback(() => (window.innerWidth >= 900 ? { top: 90, bottom: 60, left: 0, right: 0 } : { top: 96, bottom: 46, left: 0, right: 0 }), []);
  const keys = (e: React.KeyboardEvent) => {
    const fwd = dir === "rtl" ? -1 : 1, step = ({ ArrowRight: fwd, ArrowLeft: -fwd, ArrowUp: 1, ArrowDown: -1, PageUp: 7, PageDown: -7, Home: -LAST, End: LAST } as Record<string, number>)[e.key];
    if (step) { e.preventDefault(); go(sel + step); }
  };
  const Prev = dir === "rtl" ? ChevronRight : ChevronLeft, Next = dir === "rtl" ? ChevronLeft : ChevronRight;
  return (
    <section className={styles.jbel}>
      <SectionHead title={pick(S.title, lang)} sub={pick(S.sub, lang)} />
      <div className={styles.scene} data-live={on || undefined} role="slider" tabIndex={0} aria-label={pick(S.slide, lang)} aria-valuemin={1} aria-valuemax={30} aria-valuenow={sel + 1} aria-valuetext={`${name}, ${info}`} onKeyDown={keys} data-reveal-off>
        <div className={styles.flatBox} aria-hidden><Flat rakat={days.map((k) => rakatOf(log[k]))} sel={sel} dir={dir} /></div>
        <DenyaWindow name="jbel" inset={inset} />
        <p className={styles.date} aria-hidden><b>{date(key).toLocaleDateString(locale, { day: "numeric" })}</b><span>{date(key).toLocaleDateString(locale, { month: "long" })}</span></p>
        <p className={styles.hint}>{pick(S.hint, lang)}</p>
      </div>
      <div className={styles.foot}>
        <div className={styles.pick}>
          <button type="button" className="icon-btn" onClick={() => go(sel - 1)} disabled={!sel} aria-label={pick(S.prev, lang)}><Prev size={20} /></button>
          <p><strong>{name}</strong>{info}</p>
          <button type="button" className="icon-btn" onClick={() => go(sel + 1)} disabled={sel === LAST} aria-label={pick(S.next, lang)}><Next size={20} /></button>
        </div>
        <button type="button" className={styles.open} onClick={onOpen}>{pick(S.open, lang)}</button>
        <dl className={styles.stats}>
          <div><dd>{days.filter((d) => rakatOf(log[d]) === 12).length}</dd><dt>{pick(S.full, lang)}</dt></div>
          <div><dd>{days.reduce((a, d) => a + rakatOf(log[d]), 0)}</dd><dt>{pick(S.rakat, lang)}</dt></div>
          <div><dd>{streak}</dd><dt>{pick(S.streak, lang)}</dt></div>
        </dl>
      </div>
    </section>
  );
};

/** Bla 3D: j-jbel w 30 dar SVG 3la nefs t-tri9 */
const Flat = ({ rakat, sel, dir }: { rakat: number[]; sel: number; dir: string }) => (
  <svg className={styles.flat} viewBox="-200 -210 400 330">
    <path d="M-186 84C-150 20 -112 -60 -52 -112C-26 -134 26 -134 52 -112C112 -60 150 20 186 84C120 118 -120 118 -186 84Z" fill="#0b3f2d" stroke="#c9a353" strokeWidth="2" />
    <path d="M-44 -118V-172L-34 -186L-24 -172V-118ZM-18 -118V-138C-18 -166 34 -166 34 -138V-118Z" fill="#c4a467" />
    {rakat.map((r, i) => { const u = LAST - i, a = u * 0.379 * (dir === "rtl" ? 1 : -1), k = 1 - u / 60, x = Math.sin(a) * 168 * k, y = 78 - u * 6.1 + Math.cos(a) * 26 * k; return Math.cos(a) < -0.1 && i !== sel ? null : <path key={i} d="M-9 0V-14L0 -22L9 -14V0Z" transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${i === sel ? 1.5 : 1})`} fill={r ? `rgba(255, 211, 111, ${0.35 + r / 18})` : "#1c5a42"} stroke={i === sel ? "#fff3cf" : "#04190f"} strokeWidth="1.5" />; })}
  </svg>
);
