"use client";

// Home: mn d-dlam l n-nour. Salam + bab n-nhar (3D), charrit l-ayat, accès rapide + qualité, l-yawm, riwaq d l-biban, w 3 kalimat.
// Kol 9ism f composant dyalo; hna ghir t-tartib, l-alwan (HomeView.module.css) w l-hero.
import React, { useCallback, useRef } from "react";
import Link from "next/link";
import { BookOpen, DoorOpen } from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import { useMe } from "@/components/layout/AppShell/AppShell";
import { useUncovered } from "@/lib/useUncovered";
import type { Hero, HeroState } from "@/lib/three/hero";
import { AyatBand } from "../AyatBand/AyatBand";
import { DayGate } from "../DayGate/DayGate";
import { Hero3D } from "../Hero3D/Hero3D";
import { SurahDoors } from "../SurahDoors/SurahDoors";
import { TodayBoard } from "../TodayBoard/TodayBoard";
import { WordScreen } from "../WordScreen/WordScreen";
import { Compass } from "../Compass/Compass";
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
  // B l-3arbiya s-salam deja mektoub kbir -> ghir s-smiya
  const hero = useRef<HTMLElement>(null), salam = useRef<HTMLSpanElement>(null), name = useRef<HTMLSpanElement>(null), door = useRef<HTMLSpanElement>(null);
  const scene = useRef<Hero | null>(null), gate = useRef<HeroState | null>(null);
  const onScene = useCallback((h: Hero | null) => { scene.current = h; if (h && gate.current) h.set(gate.current); }, []);
  const onGate = useCallback((s: HeroState) => { gate.current = s; scene.current?.set(s); }, []);
  const hello = lang === "ar" ? me?.username : me ? t("home.greeting", { name: me.username }) : t("home.salam");

  return (
    <div className={styles.page}>
      <section ref={hero} className={styles.hero} data-bare data-lit={lit || undefined}>
        <Hero3D root={hero} salam={salam} name={name} door={door} text={hello ?? ""} open={lit} onScene={onScene} />
        <div className={styles.hello}>
          <h1>
            <span ref={salam} className={`quran-text ${styles.salam}`} lang="ar">ٱلسَّلَامُ عَلَيْكُمْ</span>
            <span ref={name} className={styles.name}>{hello ?? "\u00a0"}</span>
          </h1>
          <p className={styles.date}><span>{day.gregorian}</span>{day.hijri && <span>{day.hijri}</span>}</p>
          <div className={styles.ctas}>
            <Link href={data.khatmaHref} className="btn-gold"><BookOpen size={18} aria-hidden /> {data.khatma ? t("home.continue") : t("home.new")}</Link>
            <a href={`#${DOORS}`} className="btn-ghost"><DoorOpen size={18} aria-hidden /> {t("home.quick.btn")}</a>
          </div>
        </div>
        <div className={styles.gate}><DayGate day={day} arch={door} onState={onGate} onHover={(on) => scene.current?.hover(on)} /></div>
      </section>

      <AyatBand now={day.now} />
      <Compass day={day} data={data} />
      <TodayBoard day={day} data={data} />
      <SurahDoors id={DOORS} />
      <WordScreen now={day.now} />
    </div>
  );
};
