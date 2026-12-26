"use client";

// Tab "Suivi": n-nhar li kan-choufo (l-yum wla qdim), d-dar, l-7zam, r-riad, l-mdina, s-sjell.
import React, { useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { SectionHead } from "@/components/features/home/SectionHead/SectionHead";
import { useI18n } from "@/i18n/I18nProvider";
import { pick } from "@/lib/adhkar";
import { srcOf } from "@/lib/nawafil";
import type { PlantId } from "@/lib/nawafil";
import { RawatibId, addDays, useNawafilLog } from "@/lib/nawafilStore";
import type { NafilaDay } from "@/lib/nawafilTime";
import { moonPhase } from "@/lib/siyam";
import { Dar } from "../Dar/Dar";
import { Medina } from "../Medina/Medina";
import { NowRibbon } from "../NowRibbon/NowRibbon";
import { Register } from "../Register/Register";
import { Riad } from "../Riad/Riad";
import styles from "./SuiviView.module.css";

const S = {
  today: { fr: "Aujourd'hui", en: "Today", ar: "اليوم" },
  night: { fr: "Cette nuit compte pour hier", en: "Tonight counts for yesterday", ar: "ليلتك تُحسب من يوم أمس" },
  prev: { fr: "Jour précédent", en: "Previous day", ar: "اليوم السابق" },
  next: { fr: "Jour suivant", en: "Next day", ar: "اليوم التالي" },
  hadith: { fr: "« Quiconque prie douze rak'at en un jour et une nuit, une maison lui est bâtie pour elles au Paradis. »", en: "“Whoever prays twelve rak'at in a day and night, a house is built for him in Paradise because of them.”", ar: "" },
  garden: { fr: "Le reste de la journée", en: "The rest of the day", ar: "بقية نوافل اليوم" },
  gardenSub: { fr: "Huit autres façons de se rapprocher d'Allah.", en: "Eight other ways to draw near to Allah.", ar: "ثمانية أبواب أخرى للتقرب إلى الله." },
};
const HADITH = "مَنْ صَلَّى اثْنَتَيْ عَشْرَةَ رَكْعَةً فِي يَوْمٍ وَلَيْلَةٍ بُنِيَ لَهُ بِهِنَّ بَيْتٌ فِي الْجَنَّةِ";

export const SuiviView = ({ day }: { day: NafilaDay }) => {
  const { lang, dir } = useI18n();
  const { log, has, toggle, rakat } = useNawafilLog();
  const [chosen, setChosen] = useState<string | null>(null);
  const top = useRef<HTMLDivElement>(null), garden = useRef<HTMLElement>(null);
  const key = chosen ?? day.key, live = key === day.key;
  const date = new Date(`${key}T12:00:00`), long = date.toLocaleDateString(day.locale, { weekday: "long", day: "numeric", month: "long" });
  const early = day.key !== day.today;
  /** Ghir n-nhar dyal daba 3endo l-9fel: li fat kay-t-sel7a kamel */
  const lockedAt = (id: RawatibId | PlantId) => { const at = day.openAt[id]; return live && Number.isFinite(at) && day.now < at ? day.fmt(at) : null; };
  const open = <T extends RawatibId | PlantId>(ids: T[]) => (live ? ids.filter((id) => !lockedAt(id)) : []);
  const NOW: Record<string, { bays: RawatibId[]; plants: PlantId[] }> = {
    fajr: { bays: ["fajr"], plants: [] }, duha: { bays: [], plants: ["duha"] }, dhuhr: { bays: ["dhuhr1", "dhuhr2", "dhuhr3"], plants: [] }, asr: { bays: [], plants: ["asr"] },
    maghrib: { bays: ["maghrib"], plants: [] }, isha: { bays: ["isha"], plants: ["witr"] }, last: { bays: ["isha"], plants: ["qiyam", "witr"] },
  };
  const now = NOW[day.cur?.id ?? ""] ?? { bays: [], plants: [] };
  const to = (el: HTMLElement | null) => el?.scrollIntoView({ behavior: "smooth", block: "start" });
  const go = (n: number) => setChosen(() => { const k = addDays(key, n); return k === day.key ? null : k; });
  const Prev = dir === "rtl" ? ChevronRight : ChevronLeft, Next = dir === "rtl" ? ChevronLeft : ChevronRight;
  return (
    <div className={styles.suivi} data-flow>
      <div className={styles.first} ref={top} data-reveal-off>
        <div className={styles.day}>
          <button type="button" className="icon-btn" onClick={() => go(-1)} aria-label={pick(S.prev, lang)}><Prev size={20} /></button>
          <p aria-live="polite"><strong>{live ? pick(S.today, lang) : long}</strong><span>{live ? (early ? pick(S.night, lang) : long) : ""}</span></p>
          <button type="button" className="icon-btn" onClick={() => go(1)} disabled={live} aria-label={pick(S.next, lang)}><Next size={20} /></button>
        </div>
        <Dar has={(id) => has(key, id)} onToggle={(id) => toggle(key, id)} count={rakat(key)} phase={moonPhase(date)} locked={lockedAt} now={open(now.bays)} onDoor={() => to(garden.current)} />
      </div>
      <blockquote className={styles.quote}>
        <p className="quran-text" lang="ar" dir="rtl" data-reveal="ink">{HADITH}</p>
        {lang !== "ar" && <p>{pick(S.hadith, lang)}</p>}
        <cite>{srcOf("muslim 728", lang)}</cite>
      </blockquote>
      <div className={styles.now}><NowRibbon day={day} /></div>
      <section ref={garden} className={styles.garden}>
        <SectionHead title={pick(S.garden, lang)} sub={pick(S.gardenSub, lang)} />
        <Riad day={key} has={(id) => has(key, id)} onToggle={(id) => toggle(key, id)} locked={lockedAt} now={open(now.plants)} />
      </section>
      <Medina log={log} today={day.key} day={key} onDay={(k) => setChosen(k === day.key ? null : k)} onOpen={() => to(top.current)} locale={day.locale} />
      <Register log={log} today={day.key} locale={day.locale} onToggle={toggle} locked={(id) => { const at = day.openAt[id as RawatibId]; return Number.isFinite(at) && day.now < at; }} />
    </div>
  );
};
