"use client";

// "L-yawm": kol carte = chi 7aja 7a9i9iya, machi nefs l-mourabba3: mushaf m-7loul (khatma), 5 cherjmat (salawat),
// fanous (wird), sekka (niveau), sebha (adhkar), wr9at (hifd). Kol wa7da kat-goul r-ra9m dyalha b chklha.
import React, { useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Flame, Sparkles } from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import { DictKey } from "@/i18n/dictionaries";
import { CATEGORY_ICONS } from "@/components/features/adhkar/AdhkarNow/AdhkarNow";
import { getCategory, pick, suggestedCategory } from "@/lib/adhkar";
import { ARCH } from "@/lib/arches";
import { TOTAL_PAGES, pageOf } from "@/lib/mushafPages";
import { FARD } from "@/lib/prayerTimes";
import { getSurah, toArabicDigits } from "@/lib/quran";
import { getTemplate } from "@/lib/templates";
import { DayTimes } from "../useDayTimes";
import { HomeData } from "../useHomeData";
import { useSeen } from "../useSeen";
import styles from "./TodayBoard.module.css";

interface Props { day: DayTimes; data: HomeData }

/** Mushaf m-7loul 3la s-surah li wsselti liha. Tekhanet s-sfa7i f l-jnab = ch7al 9riti w ch7al b9a. */
const Book = ({ data }: { data: HomeData }) => {
  const { t, lang, surahName } = useI18n();
  const { khatma, khatmaHref, progress } = data;
  const s = khatma && getSurah(khatma.currentSurah);
  return (
    <Link href={khatmaHref} className={styles.book} style={{ "--read": progress / 100, "--ribbon": getTemplate(khatma?.template).accent } as React.CSSProperties}>
      <span className={styles.cover} aria-hidden />
      <span className={styles.stackL} aria-hidden />
      <span className={styles.stackR} aria-hidden />
      <span className={`${styles.leafPage} ${styles.pageL}`}>
        <strong>{khatma ? khatma.title : t("home.noKhatma")}</strong>
        {khatma && s ? (
          <>
            <span className={styles.pct} dir="ltr">{Math.floor(progress)}<small>%</small></span>
            <span className={styles.where}>{surahName(s)}{lang === "ar" ? "،" : ","} {t("common.ayah").toLowerCase()} {khatma.currentAyah}</span>
            <span className={styles.where}>{t("home.book.page", { n: pageOf(khatma.currentSurah, khatma.currentAyah), total: TOTAL_PAGES })}</span>
          </>
        ) : <span className={styles.where}>{t("home.empty.text")}</span>}
        <span className={styles.bookGo}>{khatma ? t("home.continue") : t("home.new")} <ArrowRight size={16} aria-hidden /></span>
      </span>
      <span className={`${styles.leafPage} ${styles.pageR}`} aria-hidden>
        <span className={styles.cartouche}><b className="quran-text">{s ? s.ar : "ٱقْرَأْ"}</b></span>
        <span className={styles.lines} />
        {khatma && <span className={`quran-text ${styles.ayahMark}`}>{toArabicDigits(khatma.currentAyah)}</span>}
      </span>
      <span className={styles.turn} aria-hidden><i /><i /></span>
      <span className={styles.ribbon} aria-hidden />
    </Link>
  );
};

/** 5 cherjmat: li t-sellat mchi3la, w l-jaya kat-ndeh */
const Windows = ({ day, data }: Props) => {
  const { t } = useI18n();
  return (
    <Link href="/salat" className={styles.windows}>
      <span className={styles.winHead}>
        <strong>{t("home.prayers")}</strong>
        <span>{t("home.prayers.done", { n: data.prayed.size })}</span>
      </span>
      <span className={styles.winRow}>
        {FARD.map((p) => {
          const at = day.times[p]?.getTime() ?? 0;
          const state = data.prayed.has(p) ? "done" : day.next?.id === p && day.next.at === at ? "next" : at <= day.now ? "past" : "later";
          return (
            <span key={p} className={styles.win} data-state={state}>
              <span className={styles.winArch}>
                <i style={{ clipPath: ARCH.horseshoe.clip }}>{state === "done" && <Check size={20} aria-hidden />}</i>
                <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden><path d={`${ARCH.horseshoe.path}Z`} /></svg>
              </span>
              <b>{t(`salat.p.${p}` as DictKey)}</b>
              <small>{day.fmt(at || null)}</small>
            </span>
          );
        })}
      </span>
    </Link>
  );
};

/** Fanous: z-zit = l-wird dyal l-yawm */
const Lantern = ({ data }: { data: HomeData }) => {
  const { t } = useI18n();
  const { wirdDone, wirdGoal } = data;
  const fill = wirdGoal ? Math.min(1, wirdDone / wirdGoal) : 0;
  return (
    <Link href={data.khatmaHref} className={styles.lantern} style={{ "--fill": fill } as React.CSSProperties}>
      <svg viewBox="0 0 120 200" className={styles.fanous} aria-hidden>
        <defs><clipPath id="fanousGlass"><path d="M36 72h48l12 24v50l-12 20H36l-12-20V96z" /></clipPath></defs>
        <path d="M60 0v26" className={styles.metal} />
        <circle cx="60" cy="31" r="6" className={styles.metal} />
        <path d="M60 37c14 6 22 18 26 35H34c4-17 12-29 26-35z" fill="#7a5a17" className={styles.metal} />
        <g clipPath="url(#fanousGlass)">
          <path d="M20 70h80v100H20z" fill="#0d1f1c" />
          <rect x="20" y="70" width="80" height="100" className={styles.oil} />
          <path d="M60 112c12 15 14 24 9 33a11 11 0 0 1-18 0c-5-9-3-18 9-33z" className={styles.flame} />
          <path d="M36 72l12 24-12 24 12 24-12 24M84 72L72 96l12 24-12 24 12 24M24 96h72M24 146h72" className={styles.grille} />
        </g>
        <path d="M36 72h48l12 24v50l-12 20H36l-12-20V96z" className={styles.metal} />
        <path d="M38 166h44l6 12H32zM52 178h16l-8 16z" fill="#7a5a17" className={styles.metal} />
      </svg>
      <span className={styles.lanternTxt}>
        <strong dir="ltr">{wirdDone}<small> / {wirdGoal || "—"}</small></strong>
        <span>{t("home.wird")}</span>
      </span>
    </Link>
  );
};

/** Sekka d-dhab: niveau. F hover kat-dour 3la rasha. */
const Coin = ({ data }: { data: HomeData }) => {
  const { t, lang } = useI18n();
  const { level: lv, points, streak } = data;
  return (
    <Link href="/profile" className={styles.coinCard}>
      <span className={styles.coin} style={{ "--pct": `${lv.pct}%` } as React.CSSProperties}>
        <span className={styles.coinFace}><b>{lv.level}</b><small>{t("home.level.short")}</small></span>
      </span>
      <span className={styles.coinTxt}>
        <strong>{lang === "ar" ? lv.rank.ar : lv.rank.latin}</strong>
        <span><Sparkles size={15} aria-hidden /> {points.toLocaleString("fr-FR")} {t("common.points")}</span>
        <span><Flame size={15} aria-hidden /> {t("home.streak", { n: streak })}</span>
      </span>
    </Link>
  );
};

/** 33 7ebba 3la 9ews: li t-tesbe7 b d-dhab */
const BEADS = Array.from({ length: 33 }, (_, i) => {
  const k = i / 32, u = 1 - k;
  return [u * u * 14 + 2 * u * k * 300 + k * k * 586, u * u * 16 + 2 * u * k * 150 + k * k * 16] as const;
});
const Beads = ({ data }: { data: HomeData }) => {
  const { t, lang, dir } = useI18n();
  const [cat] = useState(() => getCategory(suggestedCategory())!);
  const p = data.catProgress(cat), Icon = CATEGORY_ICONS[cat.icon];
  const lit = Math.round((p.pct / 100) * BEADS.length);
  return (
    <Link href={`/adhkar/${cat.id}`} className={styles.beads}>
      <svg viewBox="0 0 600 100" aria-hidden style={dir === "rtl" ? { transform: "scaleX(-1)" } : undefined}>
        <defs>
          <radialGradient id="bead" cx="35%" cy="30%"><stop offset="0" stopColor="#8fe0c0" /><stop offset="0.45" stopColor="#1f7a5e" /><stop offset="1" stopColor="#0a3327" /></radialGradient>
          <radialGradient id="beadGold" cx="35%" cy="30%"><stop offset="0" stopColor="#fffbe6" /><stop offset="0.45" stopColor="#f0c14e" /><stop offset="1" stopColor="#8a5f12" /></radialGradient>
        </defs>
        <path d="M14 16Q300 150 586 16" className={styles.thread} />
        {BEADS.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i === 0 || i === 32 ? 5 : 8.2} className={i < lit ? styles.beadOn : styles.bead} style={{ transitionDelay: `${i * 14}ms` }} />)}
      </svg>
      <span className={styles.beadsTxt} data-bare>
        <Icon size={26} aria-hidden />
        <span><strong>{pick(cat.title, lang)}</strong><span>{pick(cat.desc, lang)}</span></span>
        <span className={styles.beadsGo}>{p.pct >= 100 ? t("adhkar.done") : p.done ? t("adhkar.continue") : t("adhkar.start")} <ArrowRight size={16} aria-hidden /></span>
      </span>
    </Link>
  );
};

/** Wr9at dyal l-hifd: souwar li khasshom mouraja3a, m-7loulin b7al mrew7a */
const Fan = ({ data }: { data: HomeData }) => {
  const { t } = useI18n();
  const cards = [...data.hifd].sort((a, b) => b.due - a.due).slice(0, 3).map((h) => getSurah(h.surah).ar);
  while (cards.length < 3) cards.push("");
  return (
    <Link href="/hifd" className={styles.fan}>
      <span className={styles.hand} dir="ltr" aria-hidden>
        {cards.map((ar, i) => <span key={i} className={styles.playCard} style={{ "--i": i - 2 } as React.CSSProperties}><b className="quran-text">{ar}</b></span>)}
        <span className={`${styles.playCard} ${styles.topCard}`} style={{ "--i": 1 } as React.CSSProperties}><b>{data.due}</b></span>
      </span>
      <span className={styles.fanTxt} data-bare>
        <strong>{t("home.hifd")}</strong>
        <span>{data.due > 0 ? t("home.hifd.due", { n: data.due }) : data.memorized ? t("home.hifd.none") : t("home.hifd.start")}</span>
      </span>
    </Link>
  );
};

export const TodayBoard = ({ day, data }: Props) => {
  const { t } = useI18n();
  const ref = useRef<HTMLElement>(null);
  const seen = useSeen(ref, 0.15);
  return (
    <section ref={ref} data-seen={seen || undefined}>
      <h2 className={styles.title}>{t("home.today")}</h2>
      <div className={styles.board} data-stagger data-lands="deal">
        <div className={styles.aBook}><Book data={data} /></div>
        <div className={styles.aWin}><Windows day={day} data={data} /></div>
        <div className={styles.aLan}><Lantern data={data} /></div>
        <div className={styles.aCoin}><Coin data={data} /></div>
        <div className={styles.aBeads}><Beads data={data} /></div>
        <div className={styles.aFan}><Fan data={data} /></div>
      </div>
    </section>
  );
};
