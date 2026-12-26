"use client";

// L-9ism t-tani d l'accueil: l-accès rapide (ch-chamsa) w l-qualité 7da ba3diyathom.
import React, { useRef } from "react";
import { Quality } from "@/components/common/Quality/Quality";
import { useI18n } from "@/i18n/I18nProvider";
import { SectionHead } from "../SectionHead/SectionHead";
import { Shamsa } from "../Shamsa/Shamsa";
import { DayTimes } from "../useDayTimes";
import { HomeData } from "../useHomeData";
import styles from "./Compass.module.css";

export const Compass = ({ day, data, scrubs }: { day: DayTimes; data: HomeData; scrubs: boolean }) => {
  const { t } = useI18n();
  const ref = useRef<HTMLElement>(null);
  return (
    <section ref={ref}>
      <SectionHead title={t("home.nav.title")} />
      <div className={styles.row}>
        <Shamsa day={day} data={data} scrubs={scrubs} />
        <div className={styles.quality} data-reveal-off><Quality className={styles.panel} /></div>
      </div>
    </section>
  );
};
