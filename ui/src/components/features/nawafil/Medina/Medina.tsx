"use client";

// L-mdina 3la j-jbel: 30 nhar = 30 dar zer9a b l-lil. Kol cherjem m-dwi = 2 rak3at dyal r-rawatib, n-nabat 7da l-bab = nawafil khrin,
// w l-fanous fo9 s-sta7 = 12/12. L-yamat l-9rab l-te7t (kbar), l-b3ad l-fo9.
import React from "react";
import { useI18n } from "@/i18n/I18nProvider";
import { pick } from "@/lib/adhkar";
import { haptic } from "@/lib/motion/haptics";
import { PLANTS } from "@/lib/nawafil";
import { NawafilLog, RAWATIB, addDays, rakatOf } from "@/lib/nawafilStore";
import styles from "./Medina.module.css";

const S = {
  title: { fr: "Vos trente derniers jours", en: "Your last thirty days", ar: "آخر ثلاثين يومًا" },
  sub: { fr: "Chaque maison est une journée. Une fenêtre éclairée, deux rak'at.", en: "Each house is a day. One lit window, two rak'at.", ar: "كل دار يوم، وكل نافذة مضيئة ركعتان." },
  full: { fr: "jours à douze rak'at", en: "days with twelve rak'at", ar: "أيام بـ 12 ركعة" },
  rakat: { fr: "rak'at sunna", en: "sunna rak'at", ar: "ركعات الرواتب" },
  streak: { fr: "jours de suite", en: "days in a row", ar: "أيام متتابعة" },
  open: { fr: "Voir ce jour", en: "Open this day", ar: "افتح هذا اليوم" },
  extra: { fr: "autres nawafil", en: "other nawafil", ar: "نوافل أخرى" },
  r: { fr: "rak'at", en: "rak'at", ar: "ركعة" },
};
const TINTS = ["#3f7fc0", "#5a97d0", "#2f6aa9", "#7fb0dc", "#d5dfe6", "#4a89c6"];
const WINDOWS = [[13, 30], [27, 30], [41, 30], [13, 45], [27, 45], [41, 45]];
const isExtra = (id: string) => PLANTS.some((p) => p.id === id);

interface Props { log: NawafilLog; today: string; day: string; onDay: (key: string) => void; onOpen: () => void; locale: string }

export const Medina = ({ log, today, day, onDay, onOpen, locale }: Props) => {
  const { lang } = useI18n();
  const days = Array.from({ length: 30 }, (_, i) => addDays(today, i - 29));
  const name = (key: string) => new Date(`${key}T12:00:00`).toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "long" });
  const info = (key: string) => { const n = (log[key] ?? []).filter(isExtra).length; return `${rakatOf(log[key])} ${pick(S.r, lang)}${n ? `, ${n} ${pick(S.extra, lang)}` : ""}`; };
  // L-yum mazal ma sala: ma kay-9te3ch t-tatabo3
  let streak = 0;
  for (let k = log[today]?.length ? today : addDays(today, -1); log[k]?.length; k = addDays(k, -1)) streak++;
  const sel = days.includes(day) ? day : today;
  return (
    <section className={styles.medina}>
      <h2>{pick(S.title, lang)}</h2>
      <p className={styles.sub}>{pick(S.sub, lang)}</p>
      <div className={styles.hill} data-no-wind>
        <svg className={styles.minaret} viewBox="0 0 60 70" aria-hidden><path d="M20 70V22H24V14H36V22H40V70ZM26 14V8L30 2L34 8V14Z" fill="#274f86" /><path d="M27 30H33V40H27ZM27 48H33V58H27Z" fill="#ffd27a" /><circle cx="30" cy="1" r="1.6" fill="#ffe9a6" /></svg>
        {[0, 1, 2, 3, 4].map((row) => (
          <div key={row} className={styles.row} style={{ "--row": row } as React.CSSProperties} data-lands="drop" data-beat="26">
            {days.slice(row * 6, row * 6 + 6).map((key, c) => {
              const list = log[key] ?? [], n = row * 6 + c, extra = list.filter(isExtra).length, h = (n * 7 + c * 5) % 6, tall = (n * 5) % 3;
              return (
                <button key={key} type="button" className={styles.house} data-sel={key === sel || undefined} aria-pressed={key === sel} aria-label={`${name(key)}, ${info(key)}`} style={{ "--c": TINTS[h], "--up": `${tall * -5}px` } as React.CSSProperties}
                  onClick={() => { haptic("tick"); onDay(key); }}>
                  <svg viewBox="0 0 60 74" aria-hidden>
                    {rakatOf(list) === 12 && <g className={styles.lamp}><circle cx="30" cy="9" r="11" /><path d="M30 2L35 8L32.500 16H27.500L25 8Z" /></g>}
                    <path d={h % 3 === 1 ? "M3 80V24H18C18 14 42 14 42 24H57V80Z" : h % 3 === 2 ? "M3 80V20H9V16H15V20H27V16H33V20H45V16H51V20H57V80Z" : "M3 80V26H22V18H57V80Z"} className={styles.wall} />
                    <path d="M3 62H57V80H3Z" className={styles.base} />
                    {WINDOWS.map(([x, y], k) => <path key={k} d={`M${x - 3.6} ${y + 9}V${y + 2}C${x - 3.6} ${y - 3} ${x + 3.6} ${y - 3} ${x + 3.6} ${y + 2}V${y + 9}Z`} className={styles.pane} data-on={list.includes(RAWATIB[k]) || undefined} transform="translate(3 -3)" />)}
                    <path d="M25 80V66C25 60 35 60 35 66V80Z" className={styles.door} />
                    {extra > 0 && <path d="M46 78C40 74 42 66 46 62C50 66 52 74 46 78Z" className={styles.bush} />}
                    {extra > 3 && <path d="M13 78C7 74 9 64 13 59C17 64 19 74 13 78Z" className={styles.bush} />}
                  </svg>
                  <span>{Number(key.slice(8))}</span>
                </button>
              );
            })}
          </div>
        ))}
      </div>
      <div className={styles.pick} aria-live="polite"><p><strong>{name(sel)}</strong>{info(sel)}</p><button type="button" onClick={onOpen}>{pick(S.open, lang)}</button></div>
      <dl className={styles.stats} data-lands="hop">
        <div><dd>{days.filter((d) => rakatOf(log[d]) === 12).length}</dd><dt>{pick(S.full, lang)}</dt></div>
        <div><dd>{days.reduce((a, d) => a + rakatOf(log[d]), 0)}</dd><dt>{pick(S.rakat, lang)}</dt></div>
        <div><dd>{streak}</dd><dt>{pick(S.streak, lang)}</dt></div>
      </dl>
    </section>
  );
};
