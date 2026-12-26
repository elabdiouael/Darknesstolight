"use client";

// Home: mn d-dlam l n-nour. Salam + bab n-nhar, l-mushaf 3D dyal l-khatma, 5 biban d souwar, 7wayej l-yawm, 3 wr9at d kalam, w zellij dyal l-accès rapide.
// Kol 9ism f composant dyalo; hna ghir t-tartib w l-hero.
import React from "react";
import Link from "next/link";
import { BookOpen, DoorOpen } from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import { useMe } from "@/components/layout/AppShell/AppShell";
import { Quality } from "@/components/common/Quality/Quality";
import { useUncovered } from "@/lib/useUncovered";
import { useStage } from "@/lib/useStage";
import { DayGate } from "../DayGate/DayGate";
import { Journey } from "../Journey/Journey";
import { SurahDoors } from "../SurahDoors/SurahDoors";
import { TodayBoard } from "../TodayBoard/TodayBoard";
import { WordStack } from "../WordStack/WordStack";
import { ZelligeNav } from "../ZelligeNav/ZelligeNav";
import { useDayTimes } from "../useDayTimes";
import { useHomeData } from "../useHomeData";
import styles from "./HomeView.module.css";

const DOORS = "sourates";

export const HomeView = () => {
  const { t, lang } = useI18n();
  const { me } = useMe();
  const day = useDayTimes();
  const data = useHomeData(day.today);
  const lit = useUncovered();
  const { mode, phone, scrubs } = useStage();
  // B l-3arbiya s-salam deja mektoub kbir -> ghir s-smiya
  const hello = lang === "ar" ? me?.username : me ? t("home.greeting", { name: me.username }) : t("home.salam");

  return (
    <div className={styles.page}>
      <Journey mode={mode} data={data}>
        <section className={styles.hero} data-bare data-lit={lit || undefined} data-mode={mode} data-walk="hero">
          <h1 className={styles.hello} data-walk="hello">
            <span className={`quran-text ${styles.salam}`} lang="ar">ٱلسَّلَامُ عَلَيْكُمْ</span>
            <span className={styles.name}>{hello ?? "\u00a0"}</span>
          </h1>
          <div className={styles.gate} data-walk="gate"><DayGate day={day} /></div>
          <div className={styles.ctas} data-walk="ctas">
            <Link href={data.khatmaHref} className="btn-gold"><BookOpen size={18} aria-hidden /> {data.khatma ? t("home.continue") : t("home.new")}</Link>
            <a href={`#${DOORS}`} className="btn-ghost"><DoorOpen size={18} aria-hidden /> {t("home.quick.btn")}</a>
          </div>
          <div className={styles.verse}>
            <p className="quran-text" lang="ar">يُخْرِجُهُم مِّنَ ٱلظُّلُمَٰتِ إِلَى ٱلنُّورِ</p>
            <p className={styles.date} data-walk="date"><span>{day.gregorian}</span>{day.hijri && <span>{day.hijri}</span>}</p>
          </div>
        </section>
      </Journey>

      <SurahDoors id={DOORS} scrubs={scrubs} />
      <TodayBoard day={day} data={data} />
      <WordStack now={day.now} scrubs={scrubs} />
      <ZelligeNav day={day} data={data} scrubs={scrubs} />
      {/* Tilifoun: l-qualité f l-launcher (l-fo9) */}
      {!phone && <footer className={styles.foot}><Quality /></footer>}
    </div>
  );
};
