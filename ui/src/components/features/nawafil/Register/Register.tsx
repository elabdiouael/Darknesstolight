"use client";

// S-sjell: 14 nafila x 7 iyam. Najma 3amra = dertha, khawya = la. Kol khana bouton (t-sel7a dyal li nsiti t-sejjel).
import React, { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import { pick } from "@/lib/adhkar";
import { haptic } from "@/lib/motion/haptics";
import { BAY_NAMES, PLANTS } from "@/lib/nawafil";
import { NawafilLog, RAWATIB, addDays } from "@/lib/nawafilStore";
import styles from "./Register.module.css";

const S = {
  title: { fr: "Fait ou pas fait", en: "Done or not done", ar: "ما أدّيته وما فاتني" },
  sub: { fr: "Touchez une étoile pour corriger une journée.", en: "Tap a star to correct a day.", ar: "المس النجمة لتصحيح يوم سابق." },
  prev: { fr: "Semaine précédente", en: "Previous week", ar: "الأسبوع السابق" },
  next: { fr: "Semaine suivante", en: "Next week", ar: "الأسبوع التالي" },
  what: { fr: "Nafila", en: "Nafila", ar: "النافلة" },
  sunna: { fr: "Les douze rak'at", en: "The twelve rak'at", ar: "الرواتب" },
  more: { fr: "Le jardin", en: "The garden", ar: "الحديقة" },
  yes: { fr: "fait", en: "done", ar: "تمّ" },
  no: { fr: "pas fait", en: "not done", ar: "لم يتم" },
};
const STAR = "M12 1L14.900 5H19V9.100L23 12L19 14.900V19H14.900L12 23L9.100 19H5V14.900L1 12L5 9.100V5H9.100Z";

interface Props { log: NawafilLog; today: string; locale: string; onToggle: (day: string, id: string) => void; locked: (id: string) => boolean }

export const Register = ({ log, today, locale, onToggle, locked }: Props) => {
  const { lang, dir } = useI18n();
  const [back, setBack] = useState(0);
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6 - back * 7));
  const at = (key: string) => new Date(`${key}T12:00:00`);
  const long = (key: string) => at(key).toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "long" });
  const span = `${at(days[0]).toLocaleDateString(locale, { day: "numeric", month: "short" })} – ${at(days[6]).toLocaleDateString(locale, { day: "numeric", month: "short" })}`;
  const Prev = dir === "rtl" ? ChevronRight : ChevronLeft, Next = dir === "rtl" ? ChevronLeft : ChevronRight;
  const row = (id: string, name: string) => (
    <tr key={id}>
      <th scope="row">{name}</th>
      {days.map((d) => {
        const on = !!log[d]?.includes(id), off = d === today && !on && locked(id);
        return (
          <td key={d} data-today={d === today || undefined}>
            <button type="button" aria-pressed={on} disabled={off} aria-label={`${name}, ${long(d)}, ${pick(on ? S.yes : S.no, lang)}`} onClick={() => { haptic(on ? "tick" : "tap"); onToggle(d, id); }}>
              <svg viewBox="0 0 24 24" aria-hidden><path d={STAR} /></svg>
            </button>
          </td>
        );
      })}
    </tr>
  );
  return (
    <section className={styles.register}>
      <h2>{pick(S.title, lang)}</h2>
      <p className={styles.sub}>{pick(S.sub, lang)}</p>
      <div className={styles.sheet} data-land="hinge">
        <div className={styles.week}>
          <button type="button" className="icon-btn" onClick={() => setBack((b) => Math.min(12, b + 1))} disabled={back === 12} aria-label={pick(S.prev, lang)}><Prev size={18} /></button>
          <p aria-live="polite">{span}</p>
          <button type="button" className="icon-btn" onClick={() => setBack((b) => Math.max(0, b - 1))} disabled={!back} aria-label={pick(S.next, lang)}><Next size={18} /></button>
        </div>
        <table>
          <thead><tr><th scope="col"><span className={styles.sr}>{pick(S.what, lang)}</span></th>{days.map((d) => <th key={d} scope="col" data-today={d === today || undefined} aria-label={long(d)}><small>{at(d).toLocaleDateString(locale, { weekday: "narrow" })}</small>{Number(d.slice(8))}</th>)}</tr></thead>
          <tbody><tr className={styles.group}><th scope="rowgroup" colSpan={8}>{pick(S.sunna, lang)}</th></tr>{RAWATIB.map((id) => row(id, `${pick(BAY_NAMES[id], lang)}${id === "dhuhr1" ? " 1" : id === "dhuhr2" ? " 2" : ""}`))}</tbody>
          <tbody><tr className={styles.group}><th scope="rowgroup" colSpan={8}>{pick(S.more, lang)}</th></tr>{PLANTS.map((p) => row(p.id, pick(p.name, lang)))}</tbody>
        </table>
      </div>
    </section>
  );
};
