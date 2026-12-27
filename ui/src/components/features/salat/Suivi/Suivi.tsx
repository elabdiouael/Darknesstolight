"use client";

// Suivi d 7 ayam: kol sala = najma d zellige li kat-t-9leb l dhab (3D: lib/three/salat/noujoum.ts). L-boutons = HTML 3adi.
import React from "react";
import { Check, Flame } from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import { DictKey } from "@/i18n/dictionaries";
import { View3D } from "@/components/three/View3D/View3D";
import { dayKey } from "@/lib/adhkarStore";
import { FARD, PrayerId } from "@/lib/prayerTimes";
import { haptic } from "@/lib/motion/haptics";
import theme from "@/components/common/Theme/theme.module.css";
import styles from "./Suivi.module.css";

type Fard = Exclude<PrayerId, "sunrise">;
const loadNoujoum = () => import("@/lib/three/salat/noujoum").then((m) => m.makeNoujoum);
interface Props { days: Date[]; today: string; now: number; times: Record<PrayerId, Date | null>; locale: string; streak: number; has: (day: string, p: Fard) => boolean; toggle: (day: string, p: Fard) => void }

export const Suivi = ({ days, today, now, times, locale, streak, has, toggle }: Props) => {
  const { t, lang } = useI18n();
  const cells = FARD.flatMap((id) => days.map((d) => { const p = id as Fard, k = dayKey(d), on = has(k, p); return { p, d, k, on, future: k === today && (times[p]?.getTime() ?? 0) > now }; }));
  return (
    <section className={`${theme.slab} ${styles.panel}`}>
      <header className={theme.slabHead}>
        <h2>{t("salat.tracker")}</h2>
        <small><Flame size={15} /> {t("salat.tracker.streak", { n: streak })}</small>
      </header>
      <div className={styles.grid} data-card data-bare>
        <View3D load={loadNoujoum} className={styles.view} data={{ cells: cells.map((c) => (c.on ? 1 : c.future ? 2 : 0)), dir: lang }} />
        <span />
        {days.map((d) => <small key={d.getTime()} data-today={dayKey(d) === today || undefined}>{d.toLocaleDateString(locale, { weekday: "short" })}</small>)}
        {cells.map(({ p, d, k, on, future }, i) => (
          <React.Fragment key={`${p}${k}`}>
            {i % 7 === 0 && <b>{t(`salat.p.${p}` as DictKey)}</b>}
            <button type="button" data-cell data-on={on || undefined} disabled={future && !on} onClick={() => { haptic(on ? "tap" : "win"); toggle(k, p); }} aria-pressed={on}
              aria-label={`${t(`salat.p.${p}` as DictKey)} · ${d.toLocaleDateString(locale, { weekday: "long", day: "numeric" })}`}><i />{on && <Check size={14} strokeWidth={3} aria-hidden />}</button>
          </React.Fragment>
        ))}
      </div>
    </section>
  );
};
