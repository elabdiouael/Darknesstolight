"use client";

// Mushaf bla WebGL (niveau khfif, reduced motion, wla GPU li ma kay-khdemch): nefs l-ma3loma b CSS.
import React, { useRef } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import { TOTAL_PAGES, pageOf } from "@/lib/mushafPages";
import { getSurah, toArabicDigits } from "@/lib/quran";
import { getTemplate } from "@/lib/templates";
import { HomeData } from "../useHomeData";
import { useSeen } from "../useSeen";
import styles from "./FlatBook.module.css";

/** Mushaf m-7loul 3la s-surah li wsselti liha. Tekhanet s-sfa7i f l-jnab = ch7al 9riti w ch7al b9a. */
export const FlatBook = ({ data }: { data: HomeData }) => {
  const { t, lang, surahName } = useI18n();
  const { khatma, khatmaHref, progress } = data;
  const ref = useRef<HTMLAnchorElement>(null), seen = useSeen(ref, 0.3);
  const s = khatma && getSurah(khatma.currentSurah);
  return (
    <Link ref={ref} data-seen={seen || undefined} href={khatmaHref} className={styles.book} style={{ "--read": progress / 100, "--ribbon": getTemplate(khatma?.template).accent } as React.CSSProperties}>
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
