"use client";

// Dakhel d-dar (sheet): fo9ach, kifach, l-7adith, n-nasi7a. Sabi9 / li mora = d-dar li 7da-ha.
import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Sheet } from "@/components/common/Sheet/Sheet";
import theme from "@/components/common/Theme/theme.module.css";
import { useI18n } from "@/i18n/I18nProvider";
import { L3, pick } from "@/lib/adhkar";
import { ARCH } from "@/lib/arches";
import { haptic } from "@/lib/motion/haptics";
import { NAWAFIL, srcOf } from "@/lib/nawafil";
import { trOf } from "@/lib/typo";
import { CopyBtn } from "../CopyBtn/CopyBtn";
import { FLOORS } from "./Derb";
import styles from "./Dakhel.module.css";

const S = {
  when: { fr: "Quand", en: "When", ar: "متى" },
  how: { fr: "Comment", en: "How", ar: "كيف" },
  tip: { fr: "Conseil", en: "Advice", ar: "نصيحة" },
  dua: { fr: "Lire l'invocation", en: "Read the supplication", ar: "اقرأ الدعاء" },
  prev: { fr: "Précédente", en: "Previous", ar: "السابقة" },
  next: { fr: "Suivante", en: "Next", ar: "التالية" },
} satisfies Record<string, L3>;

export const Dakhel = ({ id, onGo, onClose }: { id: string | null; onGo: (id: string) => void; onClose: () => void }) => {
  const { lang, dir } = useI18n(), at = NAWAFIL.findIndex((n) => n.id === id), it = NAWAFIL[at];
  const Prev = dir === "rtl" ? ChevronRight : ChevronLeft, Next = dir === "rtl" ? ChevronLeft : ChevronRight;
  const go = (k: number) => { haptic("tap"); onGo(NAWAFIL[(at + k + NAWAFIL.length) % NAWAFIL.length].id); };
  const [floors, lit] = FLOORS[it?.id ?? ""] ?? [[2], 2], total = floors.reduce((a, b) => a + b, 0);
  return (
    <Sheet open={!!it} onClose={onClose} label={it ? pick(it.name, lang) : ""} tone="#e3c27a" wide>
      {it && (
        <div className={`${theme.theme} ${styles.in}`}>
          <div key={it.id} className={styles.body}>
            <header>
              <h2>{pick(it.name, lang)}</h2>
              <p><span className={styles.bays} aria-hidden>{Array.from({ length: total }, (_, i) => <svg key={i} viewBox="0 0 100 100" preserveAspectRatio="none" data-on={i < lit || undefined}><path d={ARCH.horseshoe.path} /></svg>)}</span>{pick(it.rakat, lang)}</p>
            </header>
            <dl><div><dt>{pick(S.when, lang)}</dt><dd>{pick(it.when, lang)}</dd></div><div><dt>{pick(S.how, lang)}</dt><dd>{pick(it.how, lang)}</dd></div></dl>
            <blockquote>
              <p className="quran-text" lang="ar" dir="rtl">{it.ar}</p>
              {lang !== "ar" && <p>{trOf(it.virtue, lang)}</p>}
              <footer><cite>{srcOf(it.src, lang)}</cite><CopyBtn text={it.ar} /></footer>
            </blockquote>
            <p className={styles.tip}><strong>{pick(S.tip, lang)}</strong>{pick(it.tip, lang)}</p>
            {it.id === "istikhara" && <button type="button" className="btn-gold" onClick={() => { onClose(); window.location.hash = "goul/istikhara"; }}>{pick(S.dua, lang)}</button>}
          </div>
          <nav><button type="button" onClick={() => go(-1)}><Prev size={20} />{pick(S.prev, lang)}</button><button type="button" onClick={() => go(1)}>{pick(S.next, lang)}<Next size={20} /></button></nav>
        </div>
      )}
    </Sheet>
  );
};
