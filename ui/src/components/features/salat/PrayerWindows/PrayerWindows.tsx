"use client";

// 5 cherjmat: we7da l kol sala. Lmes l-cherjem mli tselli -> d-dow kay-tla3 fih.
import React from "react";
import { Check, CloudSun, Moon, MoonStar, Sun, Sunset } from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import { FARD, PrayerId } from "@/lib/prayerTimes";
import { ARCH } from "@/lib/arches";
import { haptic } from "@/lib/motion/haptics";
import styles from "./PrayerWindows.module.css";

type Fard = Exclude<PrayerId, "sunrise">;
const ICONS: Record<Fard, React.ElementType> = { fajr: MoonStar, dhuhr: Sun, asr: CloudSun, maghrib: Sunset, isha: Moon };

interface Props {
  times: Record<PrayerId, Date | null>; now: number; nextId?: PrayerId; done: (p: Fard) => boolean; onToggle: (p: Fard) => void;
  name: (id: PrayerId) => string; fmt: (d: Date | null) => string; iqama?: (p: Fard, at: number) => string;
}

export const PrayerWindows = ({ times, now, nextId, done, onToggle, name, fmt, iqama }: Props) => {
  const { t } = useI18n();
  return (
    <ul className={styles.row} data-lands="hinge" data-bare>
      {FARD.map((p) => {
        const id = p as Fard, at = times[id]?.getTime(), on = done(id), Icon = ICONS[id];
        const locked = !on && (at == null || at > now);
        return (
          <li key={id} data-on={on || undefined} data-next={id === nextId || undefined}>
            <button type="button" disabled={locked} aria-pressed={on} aria-label={`${name(id)}, ${on ? t("salat.prayed") : t("salat.markPrayed")}`} onClick={() => { haptic(on ? "tap" : "win"); onToggle(id); }}>
              <span className={styles.glass} style={{ clipPath: ARCH.horseshoe.clip }}><i /><span className={styles.ic}>{on ? <Check size={26} strokeWidth={2.6} /> : <Icon size={24} strokeWidth={1.7} />}</span></span>
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden><path d={ARCH.horseshoe.path} /></svg>
            </button>
            <strong>{name(id)}</strong>
            <span>{fmt(times[id])}</span>
            {iqama && at != null && <small>{t("adhan.iqama")} {iqama(id, at)}</small>}
          </li>
        );
      })}
    </ul>
  );
};
