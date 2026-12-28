"use client";

// Tab "Suivi": d-dar 3D (SuiviHero, f l-hero) w li t7t-ha (SuiviView). useSuivi = l-7ala li binathom.
import React, { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import { pick } from "@/lib/adhkar";
import { srcOf } from "@/lib/nawafil";
import type { PlantId } from "@/lib/nawafil";
import { RawatibId, addDays, useNawafilLog } from "@/lib/nawafilStore";
import type { NafilaDay } from "@/lib/nawafilTime";
import { moonPhase } from "@/lib/siyam";
import { Bayt } from "../Bayt/Bayt";
import { sunOf } from "../Bayt/sun";
import { Jbel } from "../Jbel/Jbel";
import { NowRibbon } from "../NowRibbon/NowRibbon";
import { Register } from "../Register/Register";
import styles from "./SuiviView.module.css";

const S = {
  today: { fr: "Aujourd'hui", en: "Today", ar: "اليوم" },
  night: { fr: "Cette nuit compte pour hier", en: "Tonight counts for yesterday", ar: "ليلتك تُحسب من يوم أمس" },
  prev: { fr: "Jour précédent", en: "Previous day", ar: "اليوم السابق" },
  next: { fr: "Jour suivant", en: "Next day", ar: "اليوم التالي" },
  hadith: { fr: "« Quiconque prie douze rak'at en un jour et une nuit, une maison lui est bâtie pour elles au Paradis. »", en: "“Whoever prays twelve rak'at in a day and night, a house is built for him in Paradise because of them.”", ar: "" },
};
const HADITH = "مَنْ صَلَّى اثْنَتَيْ عَشْرَةَ رَكْعَةً فِي يَوْمٍ وَلَيْلَةٍ بُنِيَ لَهُ بِهِنَّ بَيْتٌ فِي الْجَنَّةِ";

/** Chno kan-choufo f "Suivi" (n-nhar, s-sa3a li ta7t s-sba3...): l-hero (d-dar) w l-ba9i d l-page kay-t-9asmoha */
export const useSuivi = (day: NafilaDay) => {
  const { log, has, toggle, rakat } = useNawafilLog();
  const [chosen, setChosen] = useState<string | null>(null);
  const [hour, setHour] = useState<number | null>(null);
  const key = chosen ?? day.key, live = key === day.key;
  const date = new Date(`${key}T12:00:00`);
  const early = day.key !== day.today;
  /** Ghir n-nhar dyal daba 3endo l-9fel: li fat kay-t-sel7a kamel */
  const lockedAt = (id: RawatibId | PlantId) => { const at = day.openAt[id]; return live && Number.isFinite(at) && day.now < at ? day.fmt(at) : null; };
  const open = <T extends RawatibId | PlantId>(ids: T[]) => (live ? ids.filter((id) => !lockedAt(id)) : []);
  const NOW: Record<string, { bays: RawatibId[]; plants: PlantId[] }> = {
    fajr: { bays: ["fajr"], plants: [] }, duha: { bays: [], plants: ["duha"] }, dhuhr: { bays: ["dhuhr1", "dhuhr2", "dhuhr3"], plants: [] }, asr: { bays: [], plants: ["asr"] },
    maghrib: { bays: ["maghrib"], plants: [] }, isha: { bays: ["isha"], plants: ["witr"] }, last: { bays: ["isha"], plants: ["qiyam", "witr"] },
  };
  const now = NOW[day.cur?.id ?? ""] ?? { bays: [], plants: [] };
  const go = (n: number) => setChosen(() => { const k = addDays(key, n); return k === day.key ? null : k; });
  return { log, has, toggle, rakat, key, live, date, early, hour, setHour, setChosen, lockedAt, now: { bays: open(now.bays), plants: open(now.plants) }, go };
};
type Suivi = ReturnType<typeof useSuivi>;

/** L-ktaba fo9 d-dar + ch-chrajem li kay-t-7ellou (Hero) */
export const SuiviHero = ({ day, s }: { day: NafilaDay; s: Suivi }) => {
  const { lang, dir } = useI18n(), Prev = dir === "rtl" ? ChevronRight : ChevronLeft, Next = dir === "rtl" ? ChevronLeft : ChevronRight;
  return (
    <Bayt day={s.key} has={(id) => s.has(s.key, id)} onToggle={(id) => s.toggle(s.key, id)} count={s.rakat(s.key)} phase={moonPhase(s.date)} sun={sunOf(day, s.hour ?? day.now)} locked={s.lockedAt} now={s.now}>
      <div className={styles.day}>
        <button type="button" className="icon-btn" onClick={() => s.go(-1)} aria-label={pick(S.prev, lang)}><Prev size={20} /></button>
        <p aria-live="polite"><strong>{s.live ? pick(S.today, lang) : s.date.toLocaleDateString(day.locale, { weekday: "long" })}</strong><span>{s.live && s.early ? pick(S.night, lang) : s.date.toLocaleDateString(day.locale, { day: "numeric", month: "long" })}</span></p>
        <button type="button" className="icon-btn" onClick={() => s.go(1)} disabled={s.live} aria-label={pick(S.next, lang)}><Next size={20} /></button>
      </div>
    </Bayt>
  );
};

/** Li t7t l-hero: l-7zam d l-we9t, l-7adith, j-jbel d 30 yum, s-sjell */
export const SuiviView = ({ day, s }: { day: NafilaDay; s: Suivi }) => {
  const { lang } = useI18n(), up = () => window.scrollTo({ top: 0, behavior: "smooth" });
  return (
    <div className={styles.suivi} data-flow>
      <NowRibbon day={day} onHour={s.setHour} />
      <blockquote className={styles.quote}>
        <p className="quran-text" lang="ar" dir="rtl" data-reveal="ink">{HADITH}</p>
        {lang !== "ar" && <p>{pick(S.hadith, lang)}</p>}
        <cite>{srcOf("muslim 728", lang)}</cite>
      </blockquote>
      <Jbel log={s.log} today={day.key} day={s.key} onDay={(k) => s.setChosen(k === day.key ? null : k)} onOpen={up} locale={day.locale} />
      <Register log={s.log} today={day.key} locale={day.locale} onToggle={s.toggle} locked={(id) => { const at = day.openAt[id as RawatibId]; return Number.isFinite(at) && day.now < at; }} />
    </div>
  );
};
