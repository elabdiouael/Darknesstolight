"use client";

// "Rab3a": 30 joz2 f 30 ktab 3la reff (kif f l-masajid). Li t-9raw = khedrin w mdhehhbin, l-7ali = khrej mn s-saff.
// Zelle9 sba3k (wla l-curseur) 3lihom: kay-tel3ou mouja mouja.
import React, { useRef } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import { Khatma } from "@/services/api/khatmaService";
import { getSurah, globalIndex, juzOf, juzStart, khatmaProgress, TOTAL_AYAHS } from "@/lib/quran";
import { useNear } from "@/lib/motion/near";
import { useSeen } from "@/components/features/home/useSeen";
import styles from "./Rabaa.module.css";

const HEIGHTS = [96, 100, 93, 98, 95, 100, 97, 92, 99, 95];

export const Rabaa = ({ khatma }: { khatma: Khatma | undefined }) => {
  const { t, surahName } = useI18n();
  const shelf = useRef<HTMLDivElement>(null);
  const seen = useSeen(shelf, 0.3);
  useNear(shelf, "[data-juz]", 74);
  const done = !!khatma?.completed;
  const juz = khatma ? juzOf(khatma.currentSurah, khatma.currentAyah) : 1;
  const pct = khatma ? khatmaProgress(khatma.currentSurah, khatma.currentAyah, done) : 0;
  const at = khatma ? globalIndex(khatma.currentSurah, khatma.currentAyah) : 0;
  const start = (n: number) => { if (n > 30) return TOTAL_AYAHS; const s = juzStart(n); return globalIndex(s.surah, s.ayah); };
  const inJuz = khatma ? Math.min(1, Math.max(0.04, (at - start(juz)) / Math.max(1, start(juz + 1) - start(juz)))) : 0;

  return (
    <div className={styles.case} data-seen={seen || undefined}>
      <div ref={shelf} className={styles.shelf} dir="rtl" role="img" aria-label={`${t("common.juz")} ${khatma ? juz : 0} / 30`}>
        {Array.from({ length: 30 }, (_, i) => {
          const n = i + 1, state = done || (khatma && n < juz) ? "read" : khatma && n === juz ? "now" : "wait";
          return (
            <span key={n} data-juz={n} data-state={state} className={styles.vol} style={{ ["--i" as string]: i, ["--ht" as string]: `${HEIGHTS[i % 10]}%`, ["--in" as string]: state === "now" ? inJuz : 1 }}>
              <span className={styles.spine}><i /><b>{n}</b></span>
            </span>
          );
        })}
      </div>
      {khatma && (
        <div className={styles.cap} data-bare>
          <strong className={styles.pct}>{pct.toLocaleString(undefined, { maximumFractionDigits: 1 })}<small>%</small></strong>
          <span className={styles.where}>
            <b>{khatma.title}</b>
            <span>{surahName(getSurah(khatma.currentSurah))}, {t("common.ayah")} {khatma.currentAyah}</span>
          </span>
          <Link href={`/khatma/${khatma.id}`} className="btn-gold">{t("home.continue")} <ArrowRight size={17} className={styles.arrow} /></Link>
        </div>
      )}
    </div>
  );
};
