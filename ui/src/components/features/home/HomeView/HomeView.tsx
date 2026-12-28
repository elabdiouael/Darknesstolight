"use client";

// Home: mn d-dlam l n-nour. Salam + bab n-nhar (3D), l-mushaf 3D d l-khatma, charrit l-ayat, accès rapide + qualité, l-yawm, riwaq d l-biban, w 3 kalimat.
// L-mushaf mor l-bab nichan (Journey, awel scroll kay-tle9ha), f tilifoun w PC. Bla 7araka / fenêtre 9sira: 9ism bo7dou mor l-accès rapide.
// Kol 9ism f composant dyalo; hna ghir t-tartib, l-alwan (HomeView.module.css) w l-hero.
import React, { useCallback, useRef } from "react";
import Link from "next/link";
import { BookOpen, DoorOpen } from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import { useMe } from "@/components/layout/AppShell/AppShell";
import { useStage } from "@/lib/useStage";
import { useUncovered } from "@/lib/useUncovered";
import type { Hero, HeroState, HeroWalk } from "@/lib/three/hero";
import { AyatBand } from "../AyatBand/AyatBand";
import { DayGate } from "../DayGate/DayGate";
import { Hero3D } from "../Hero3D/Hero3D";
import { Journey } from "../Journey/Journey";
import { KhatmaStage } from "../KhatmaStage/KhatmaStage";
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
  const { mode, scrubs } = useStage();
  // B l-3arbiya s-salam deja mektoub kbir -> ghir s-smiya
  const hero = useRef<HTMLElement>(null), salam = useRef<HTMLSpanElement>(null), name = useRef<HTMLSpanElement>(null), door = useRef<HTMLSpanElement>(null);
  const scene = useRef<Hero | null>(null), gate = useRef<HeroState | null>(null);
  const at = useRef(0), askew = useRef(false);
  const onScene = useCallback((h: Hero | null) => { scene.current = h; askew.current = !!h && at.current > 0; if (h && gate.current) h.set(gate.current); }, []);
  // L-hero 3D twlad w l-page f west s-scroll (l-bab m-kebber): mli kan-rej3o l l-fo9, l-9yas kay-t-3awd
  // `view` (PC): l-kamira 3D hiya li kat-dkhol; bla `view` (tilifoun): l-canvas kay-kber b CSS w l-GPU kay-rta7. `false` = ma kayn-ch 3D
  const onWalk = useCallback((g: number, view: HeroWalk | null) => { at.current = g; const solid = !!scene.current?.walk(view); scene.current?.hush(g > 0 && !(view && solid), g >= 1); if (!g && askew.current) { askew.current = false; scene.current?.refit(); } return solid; }, []);
  const onGate = useCallback((s: HeroState) => { gate.current = s; scene.current?.set(s); }, []);
  const hello = lang === "ar" ? me?.username : me ? t("home.greeting", { name: me.username }) : t("home.salam");

  return (
    <div className={styles.page}>
      <Journey mode={mode} data={data} lit={lit} door={door} onWalk={onWalk}>
        <section ref={hero} className={styles.hero} data-bare data-lit={lit || undefined} data-mode={mode} data-walk="hero">
          <div className={styles.sky} data-walk="sky"><Hero3D root={hero} salam={salam} name={name} door={door} text={hello ?? ""} open={lit} onScene={onScene} /></div>
          <div className={styles.hello}>
            <h1 data-walk="hello">
              <span ref={salam} className={`quran-text ${styles.salam}`} lang="ar">ٱلسَّلَامُ عَلَيْكُمْ</span>
              <span ref={name} className={styles.name}>{hello ?? "\u00a0"}</span>
            </h1>
            <p className={styles.date} data-walk="date"><span>{day.gregorian}</span>{day.hijri && <span>{day.hijri}</span>}</p>
            <div className={styles.ctas} data-walk="ctas">
              <Link href={data.khatmaHref} className="btn-gold"><BookOpen size={18} aria-hidden /> {data.khatma ? t("home.continue") : t("home.new")}</Link>
              <a href={`#${DOORS}`} className="btn-ghost"><DoorOpen size={18} aria-hidden /> {t("home.quick.btn")}</a>
            </div>
          </div>
          <div className={styles.gate} data-walk="gate"><DayGate day={day} arch={door} onState={onGate} onHover={(on) => scene.current?.hover(on)} /></div>
        </section>
      </Journey>

      <AyatBand now={day.now} />
      <Compass day={day} data={data} scrubs={scrubs} />
      {mode !== "walk" && <KhatmaStage data={data} mode={mode} lit={lit} />}
      <TodayBoard day={day} data={data} />
      <SurahDoors id={DOORS} scrubs={scrubs} />
      <WordScreen now={day.now} scrubs={scrubs} />
    </div>
  );
};
