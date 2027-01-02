"use client";

// 5 sajjadat (3D: lib/three/salat/rugs.ts): lmes wa7da mli tselli -> kat-t-frech w d-dow kay-nzel 3liha. Lmes-ha 3awd: kat-t-lwa.
import React from "react";
import { Check } from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import { View3D } from "@/components/three/View3D/View3D";
import { FARD, PrayerId } from "@/lib/prayerTimes";
import { ARCH } from "@/lib/arches";
import { haptic } from "@/lib/motion/haptics";
import { useMediaQuery } from "@/lib/useMediaQuery";
import type { DoorState } from "@/lib/three/today/arcade";
import styles from "./Sajjadat.module.css";

type Fard = Exclude<PrayerId, "sunrise">;
const loadRugs = async () => { const [m, { image }, { ready }] = await Promise.all([import("@/lib/three/salat/rugs"), import("@/lib/three/denya/mjessem"), import("@/lib/three/today/assets")]); const [wool] = await Promise.all([image("/salat/wbar.webp"), ready()]); return m.makeRugs(wool); };

interface Props {
  times: Record<PrayerId, Date | null>; now: number; nextId?: PrayerId; /** L-we9t li 7na fih daba */ current: PrayerId; done: (p: Fard) => boolean; onToggle: (p: Fard) => void;
  name: (id: PrayerId) => string; fmt: (d: Date | null) => string; iqama?: (p: Fard, at: number) => string;
}

export const Sajjadat = ({ times, now, nextId, current, done, onToggle, name, fmt, iqama }: Props) => {
  const { t, lang } = useI18n(), phone = useMediaQuery("(max-width: 860px)");
  const list = FARD.map((p) => {
    const id = p as Fard, at = times[id]?.getTime(), on = done(id), locked = !on && (at == null || at > now);
    return { id, at, on, locked, state: (on ? "done" : id === nextId ? "next" : locked ? "later" : "past") as DoorState };
  });
  // We9tha daba w mazal: hiya li kat-ndeh, machi li jaya
  const due = list.find((e) => e.id === current && e.state === "past");
  const seen = list.map((e) => ({ ...e, state: e === due ? ("next" as DoorState) : e.state === "next" && due ? ("later" as DoorState) : e.state }));
  const shown = lang === "ar" ? [...seen].reverse() : seen, foot = phone ? (iqama ? 80 : 62) : iqama ? 96 : 74;

  return (
    <div className={styles.deck} data-card data-bare style={{ "--foot": `${foot}px` } as React.CSSProperties}>
      <View3D load={loadRugs} className={styles.view} data={{ states: shown.map((e) => e.state), designs: shown.map((e) => FARD.indexOf(e.id)), foot }}>
        <span className={styles.flat}>{shown.map((e) => <span key={e.id} data-state={e.state}><i /><svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d={ARCH.ogee.path} /></svg></span>)}</span>
      </View3D>
      <ul className={styles.row}>
        {seen.map(({ id, at, on, locked, state }) => (
          <li key={id} data-state={state}>
            <button type="button" disabled={locked} aria-pressed={on} aria-label={`${name(id)}, ${on ? t("salat.prayed") : t("salat.markPrayed")}`} onClick={() => { haptic(on ? "tap" : "win"); onToggle(id); }} />
            <strong>{on && <Check size={15} strokeWidth={3} aria-hidden />}{name(id)}</strong>
            <span>{fmt(times[id])}</span>
            {iqama && at != null && <small>{t("adhan.iqama")} {iqama(id, at)}</small>}
          </li>
        ))}
      </ul>
    </div>
  );
};
