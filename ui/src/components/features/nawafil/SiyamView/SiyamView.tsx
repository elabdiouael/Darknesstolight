"use client";

// Tab "Siyam": l-kas li kay-t3emmer mn l-fajr l l-maghrib (3D: lib/three/nawafil/kas.ts, SVG = l-version bla 3D) + dou3a dyal l-iftar, ch-cher b l-9mer dyalo, w l-fihris dyal siyam t-tatawwo3.
import React from "react";
import { Check } from "lucide-react";
import { SectionHead } from "@/components/features/home/SectionHead/SectionHead";
import { View3D } from "@/components/three/View3D/View3D";
import { useI18n } from "@/i18n/I18nProvider";
import { L3, pick } from "@/lib/adhkar";
import { useLocalState } from "@/lib/localStore";
import { haptic } from "@/lib/motion/haptics";
import { srcOf } from "@/lib/nawafil";
import { useSiyamLog } from "@/lib/nawafilStore";
import type { NafilaDay } from "@/lib/nawafilTime";
import { FASTS, Fast, dayInfo, fastById, shift } from "@/lib/siyam";
import { trOf } from "@/lib/typo";
import { CopyBtn } from "../CopyBtn/CopyBtn";
import { Drawers } from "../Drawers/Drawers";
import { MoonMonth } from "./MoonMonth";
import styles from "./SiyamView.module.css";

const S = {
  iftarIn: { fr: "Iftar dans", en: "Iftar in", ar: "الإفطار بعد" },
  fajrIn: { fr: "Fin du suhoor dans", en: "Suhoor ends in", ar: "ينتهي السحور بعد" },
  at: { fr: "Maghrib à {t}", en: "Maghrib at {t}", ar: "المغرب {t}" },
  fajrAt: { fr: "Fajr à {t}", en: "Fajr at {t}", ar: "الفجر {t}" },
  now: { fr: "C'est l'heure de l'iftar", en: "It is time for iftar", ar: "حان وقت الإفطار" },
  hurry: { fr: "Rompez sans tarder", en: "Break it without delay", ar: "عجّل بالفطر" },
  fast: { fr: "Je jeûne aujourd'hui", en: "I am fasting today", ar: "أنا صائم اليوم" },
  fasted: { fr: "Jeûne noté", en: "Fast recorded", ar: "سُجّل صيامك" },
  not: { fr: "Aujourd'hui, on ne jeûne pas", en: "No fasting today", ar: "لا يُصام اليوم" },
  duaT: { fr: "Une fois le jeûne rompu, dites", en: "Once you have broken your fast, say", ar: "ماذا أقول إذا أفطرت" },
  duaTr: { fr: "La soif s'en est allée, les veines sont abreuvées, et la récompense est assurée si Allah le veut.", en: "The thirst is gone, the veins are moistened, and the reward is certain, if Allah wills.", ar: "" },
  more: { fr: "Du suhoor à l'iftar, tout ce qu'on dit", en: "From suhoor to iftar, all there is to say", ar: "كل ما يقال من السحور إلى الإفطار" },
  yes: { fr: "Les jours à jeûner", en: "Days to fast", ar: "أيام يُستحب صيامها" },
  yesSub: { fr: "Du plus simple au plus exigeant.", en: "From the easiest to the most demanding.", ar: "من الأيسر إلى الأشد." },
  no: { fr: "Les jours où l'on ne jeûne pas", en: "Days not to fast", ar: "أيام لا تُصام" },
  noSub: { fr: "Manger ces jours-là fait aussi partie de l'obéissance.", en: "Eating on these days is part of obedience too.", ar: "والفطر فيها من الطاعة أيضًا." },
  when: { fr: "Quand", en: "When", ar: "متى" },
  tip: { fr: "Conseil", en: "Advice", ar: "نصيحة" },
} satisfies Record<string, L3>;
const DUA = "ذَهَبَ الظَّمَأُ، وَابْتَلَّتِ الْعُرُوقُ، وَثَبَتَ الْأَجْرُ إِنْ شَاءَ اللَّهُ";
const loadKas = async () => { const [m, { cooked, image }, { ready }] = await Promise.all([import("@/lib/three/nawafil/kas"), import("@/lib/three/denya/mjessem"), import("@/lib/three/today/assets")]); const [src, atlas] = await Promise.all([cooked("/nawafil/hilya"), image("/nawafil/atlas-s.webp"), ready()]); return m.makeKas(src, atlas); };
const TL = "Dhahaba-z-zama'u, wa-btallati-l-'uruqu, wa thabata-l-ajru in sha' Allah";
const dur = (ms: number, lang: string) => {
  const m = Math.max(0, Math.ceil(ms / 60_000)), h = Math.floor(m / 60), r = m % 60;
  return lang === "ar" ? [h && `${h} س`, (r || !h) && `${r} د`].filter(Boolean).join(" ") : h ? `${h} h ${String(r).padStart(2, "0")}` : `${r} min`;
};

export const SiyamView = ({ day }: { day: NafilaDay }) => {
  const { lang, dir } = useI18n();
  const { has, toggle } = useSiyamLog();
  const [off] = useLocalState<number>("ltd.hijri.off", 0);
  const { now, times, nextFajr, fmt, today } = day;
  // 9bel l-fajr: n-nhar li ghadi n-sam mazal ma bda
  const fajr = day.key !== today ? nextFajr : times.fajr?.getTime() ?? NaN, maghrib = times.maghrib?.getTime() ?? NaN;
  const phase = now < fajr ? "suhoor" : now < maghrib ? "day" : now < maghrib + 40 * 60_000 ? "iftar" : "suhoor";
  const p = phase === "day" ? (now - fajr) / (maghrib - fajr) : phase === "iftar" ? 1 : 0;
  const next = now < fajr ? fajr : nextFajr;
  const info = dayInfo(shift(new Date(now), 0), off), on = has(today);
  const isolate = (s: string) => `\u2066${s}\u2069`;
  const drawer = (f: Fast) => ({
    id: f.id, name: pick(f.name, lang), side: "", ar: f.ar, src: f.src, virtue: lang === "ar" ? undefined : trOf(f.virtue, lang),
    rows: [{ label: pick(S.when, lang), text: pick(f.when, lang) }], tip: pick(f.tip, lang), tipLabel: pick(S.tip, lang),
  });
  return (
    <div className={styles.siyam} data-flow>
      <section className={styles.iftar} data-phase={phase} data-reveal-off>
        <div className={styles.scene} data-card data-bare>
          <View3D load={loadKas} className={styles.view} data={{ p: Math.round(p * 200) / 200, phase, dates: on, dir }} />
          <span className={styles.sun} style={{ "--p": p } as React.CSSProperties} aria-hidden />
          <div className={styles.glass} data-kas>
            <svg viewBox="0 0 150 172" aria-hidden>
              <defs><clipPath id="kasIn"><path d="M22 12H106L95 150C94.500 155 91 158 86 158H42C37 158 33.500 155 33 150Z" /></clipPath></defs>
              <ellipse cx="72" cy="163" rx="70" ry="8" fill="#5b2a12" /><ellipse cx="72" cy="160.500" rx="70" ry="7.500" fill="#d9a441" /><ellipse cx="72" cy="160" rx="58" ry="5" fill="#a8741f" />
              <path d="M18 6H110L98 150C97.400 157 93 162 86 162H42C35 162 30.600 157 30 150Z" fill="rgba(255,255,255,0.16)" stroke="rgba(255,255,255,0.75)" strokeWidth="2.4" />
              <g clipPath="url(#kasIn)">
                <g className={styles.level} style={{ transform: `translate3d(0, ${(1 - Math.max(0.06, p)) * 142}px, 0)` }}>
                  <path className={styles.wave} d="M-60 20q15 -9 30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0V190H-60Z" fill="#8fe0f2" opacity="0.7" />
                  <path className={styles.wave} data-b="" d="M-90 23q15 8 30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0V190H-90Z" fill="#37a9cc" />
                </g>
              </g>
              {/* N-n9ch d-dehbi dyal kas l-beldi */}
              <path d="M23.600 60H104.400M24.800 76H103.200" stroke="#ffd978" strokeWidth="1.8" />
              {[31, 44, 57, 70, 83, 96].map((x) => <path key={x} d={`M${x} 62l6 6l-6 6l-6 -6Z`} fill="none" stroke="#ffd978" strokeWidth="1.600" />)}
              <path d="M36 20L43 140" stroke="rgba(255,255,255,0.6)" strokeWidth="4" strokeLinecap="round" />
              <g className={styles.dates} data-on={on || undefined}>
                {[[122, 154, 14], [138, 151, -20], [130, 143, -4]].map(([x, y, r], i) => <g key={i} style={{ "--i": i, transformOrigin: `${x}px ${y}px` } as React.CSSProperties}><ellipse cx={x} cy={y} rx="10" ry="6" transform={`rotate(${r} ${x} ${y})`} fill="#6b2f14" /><path d={`M${x - 6} ${y - 2}q6 -3 11 0`} transform={`rotate(${r} ${x} ${y})`} fill="none" stroke="#c9793c" strokeWidth="1.500" /></g>)}
              </g>
            </svg>
          </div>
          <div className={styles.clock}>
            <p aria-live="polite">{phase === "iftar" ? <strong data-word="">{pick(S.now, lang)}</strong> : <>{pick(phase === "day" ? S.iftarIn : S.fajrIn, lang)}<strong>{dur((phase === "day" ? maghrib : next) - now, lang)}</strong></>}
              <span>{phase === "iftar" ? pick(S.hurry, lang) : pick(phase === "day" ? S.at : S.fajrAt, lang).replace("{t}", isolate(fmt(phase === "day" ? maghrib : next)))}</span></p>
            {info?.no ? <p className={styles.not}>{pick(S.not, lang)}<span>{pick(fastById(info.no).name, lang)}</span></p>
              : <button type="button" aria-pressed={on} onClick={() => { haptic(on ? "tap" : "win"); toggle(today); }}><i>{on && <Check size={15} strokeWidth={3.4} />}</i>{pick(on ? S.fasted : S.fast, lang)}</button>}
          </div>
        </div>
        <div className={styles.dua} data-paper>
          <h2>{pick(S.duaT, lang)}</h2>
          <p className="quran-text" lang="ar" dir="rtl">{DUA}</p>
          {lang !== "ar" && <><p className={styles.tl}>{TL}</p><p>{pick(S.duaTr, lang)}</p></>}
          <footer><cite>{srcOf("abudawud 2357", lang)}</cite><CopyBtn text={DUA} /></footer>
        </div>
      </section>
      <a className={`btn-ghost ${styles.more}`} href="#goul/siyam">{pick(S.more, lang)}</a>
      <MoonMonth now={now} locale={day.locale} has={has} onToggle={toggle} />
      <section className={styles.set}><SectionHead title={pick(S.yes, lang)} sub={pick(S.yesSub, lang)} /><Drawers items={FASTS.filter((f) => f.ok).map(drawer)} tone={1} /></section>
      <section className={styles.set}><SectionHead title={pick(S.no, lang)} sub={pick(S.noSub, lang)} /><Drawers items={FASTS.filter((f) => !f.ok).map(drawer)} tone={2} /></section>
    </div>
  );
};
