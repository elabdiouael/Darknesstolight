"use client";

// L-mdina 3la j-jbel: 30 nhar = 30 dar b l-lil. Kol cherjem m-dwi = 2 rak3at dyal r-rawatib, n-nabat 7da l-bab = nawafil khrin,
// w l-fanous fo9 s-sta7 = 12/12. L-yamat l-9rab l-te7t (kbar), l-b3ad l-fo9. Tilifoun: 5 sfouf d 6, PC: 3 d 10.
// Dyour 3D: lib/three/nawafil/medina.ts (kat-9ra blasst w 3ard kol [data-cell]). SVG = l-version bla 3D.
import React from "react";
import { SectionHead } from "@/components/features/home/SectionHead/SectionHead";
import { View3D } from "@/components/three/View3D/View3D";
import { useI18n } from "@/i18n/I18nProvider";
import { pick } from "@/lib/adhkar";
import { haptic } from "@/lib/motion/haptics";
import { PLANTS } from "@/lib/nawafil";
import { NawafilLog, RAWATIB, addDays, rakatOf } from "@/lib/nawafilStore";
import { useMediaQuery } from "@/lib/useMediaQuery";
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
const TINTS = ["#d9c08a", "#2f8a63", "#c4a467", "#1f6d4d", "#b7c49a", "#eadcb0"];
const loadMedina = () => import("@/lib/three/nawafil/medina").then((m) => m.makeMedina);
const WINDOWS = [[13, 30], [27, 30], [41, 30], [13, 45], [27, 45], [41, 45]];
const isExtra = (id: string) => PLANTS.some((p) => p.id === id);

interface Props { log: NawafilLog; today: string; day: string; onDay: (key: string) => void; onOpen: () => void; locale: string }

export const Medina = ({ log, today, day, onDay, onOpen, locale }: Props) => {
  const { lang, dir } = useI18n(), cols = useMediaQuery("(min-width: 700px)") ? 10 : 6, rows = 30 / cols;
  const days = Array.from({ length: 30 }, (_, i) => addDays(today, i - 29));
  const name = (key: string) => new Date(`${key}T12:00:00`).toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "long" });
  const info = (key: string) => { const n = (log[key] ?? []).filter(isExtra).length; return `${rakatOf(log[key])} ${pick(S.r, lang)}${n ? `, ${n} ${pick(S.extra, lang)}` : ""}`; };
  // L-yum mazal ma sala: ma kay-9te3ch t-tatabo3
  let streak = 0;
  for (let k = log[today]?.length ? today : addDays(today, -1); log[k]?.length; k = addDays(k, -1)) streak++;
  const sel = days.includes(day) ? day : today;
  return (
    <section className={styles.medina}>
      <SectionHead title={pick(S.title, lang)} sub={pick(S.sub, lang)} />
      <div className={styles.hill} data-card data-bare data-no-wind style={{ "--cols": cols, "--rows": rows } as React.CSSProperties}>
        <View3D load={loadMedina} className={styles.view} data={{ cols, dir, sel: days.indexOf(sel), win: days.map((k) => RAWATIB.reduce((n, id, i) => n + (log[k]?.includes(id) ? 1 << i : 0), 0)), extra: days.map((k) => (log[k] ?? []).filter(isExtra).length) }}>
          <span className={styles.mount}><svg className={styles.minaret} viewBox="0 0 60 70"><path d="M20 70V22H24V14H36V22H40V70ZM26 14V8L30 2L34 8V14Z" fill="#a98c55" /><path d="M27 30H33V40H27ZM27 48H33V58H27Z" fill="#ffd27a" /><circle cx="30" cy="1" r="1.6" fill="#ffe9a6" /></svg></span>
        </View3D>
        <div className={styles.town}>
          {days.map((key, n) => {
            const list = log[key] ?? [], extra = list.filter(isExtra).length, h = (n * 5 + Math.floor(n / 7)) % 6, row = Math.floor(n / cols), kind = (n * 7) % 3;
            return (
              <button key={key} type="button" data-cell className={styles.house} data-sel={key === sel || undefined} aria-pressed={key === sel} aria-label={`${name(key)}, ${info(key)}`}
                style={{ "--c": TINTS[h], "--r": row, "--x": (n % cols) - (cols - 1) / 2 } as React.CSSProperties} onClick={() => { haptic("tick"); onDay(key); }}>
                <svg viewBox="0 0 60 74" aria-hidden>
                  {rakatOf(list) === 12 && <g className={styles.lamp}><circle cx="30" cy="9" r="11" /><path d="M30 2L35 8L32.500 16H27.500L25 8Z" /></g>}
                  <path d={kind === 1 ? "M3 80V24H18C18 14 42 14 42 24H57V80Z" : kind === 2 ? "M3 80V20H9V16H15V20H27V16H33V20H45V16H51V20H57V80Z" : "M3 80V26H22V18H57V80Z"} className={styles.wall} />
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
