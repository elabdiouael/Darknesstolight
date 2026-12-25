"use client";

// 3 kalimat dyal l-yawm, kol wa7da f lwer9a dyalha: aya (sef7a d mushaf), dou3a (lou7a khedra b zwaya m9e3rin), 7adith (kaghet malwi).
import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import { AyahOfDay } from "@/components/features/khatma/AyahOfDay/AyahOfDay";
import { DUAS } from "@/lib/duas";
import { HADITHS_SALAT } from "@/lib/hadithSalat";
import { trOf } from "@/lib/typo";
import { SectionHead } from "../SectionHead/SectionHead";
import { DAY } from "../useDayTimes";
import styles from "./WordCards.module.css";

export const WordCards = ({ now }: { now: number }) => {
  const { t, lang } = useI18n();
  const dayIndex = Math.floor(now / DAY);
  const dua = DUAS[(dayIndex * 4 + Math.floor(new Date(now).getHours() / 6)) % DUAS.length];
  const hadith = HADITHS_SALAT[dayIndex % HADITHS_SALAT.length];

  const quote = (title: string, q: { ar: string; fr: string; en: string; src: string; srcAr: string }, href: string, all: string) => (
    <>
      <h3>{title}</h3>
      <p className={`quran-text ${styles.ar}`} lang="ar">{q.ar}</p>
      {lang !== "ar" && <p className={styles.tr}>{trOf(q, lang)}</p>}
      <footer className={styles.foot}>
        <cite>{lang === "ar" ? q.srcAr : q.src}</cite>
        <Link href={href}>{all} <ArrowRight size={16} aria-hidden /></Link>
      </footer>
    </>
  );

  return (
    <section>
      <SectionHead title={t("home.words")} />
      <div className={styles.grid}>
        <div className={styles.ayah}><AyahOfDay /></div>
        <article className={styles.dua} data-reveal="soft">{quote(t("home.dua"), dua, "/dua", t("home.dua.all"))}</article>
        <article className={styles.hadith} data-reveal="soft" data-paper>{quote(t("home.hadith"), hadith, "/salat#hadith", t("salat.hadith.all"))}</article>
      </div>
    </section>
  );
};
