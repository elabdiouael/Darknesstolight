"use client";

// Rezma dyal n-nasa2i7 b7al l-carta: jerr l-war9a l-fo9aniya (kat-tir w kat-rje3 ta7t r-rezma), w kol mawdou3 3endo r-rmz dyalo f l-west.
// L-boutonat kaynin l li ma bghach y-jerr.
import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { BookOpenText, GlassWater, HandCoins, HandHeart, HeartHandshake, LucideIcon, Moon, MoonStar, Orbit, Undo2 } from "lucide-react";
import { SectionHead } from "@/components/features/home/SectionHead/SectionHead";
import { useI18n } from "@/i18n/I18nProvider";
import { pick } from "@/lib/adhkar";
import { haptic } from "@/lib/motion/haptics";
import { srcOf } from "@/lib/nawafil";
import { TIPS, TIP_TAG, TipTag } from "@/lib/nawafilGuides";
import styles from "./TipsDeck.module.css";

const S = {
  title: { fr: "Quatorze conseils à garder", en: "Fourteen tips worth keeping", ar: "أربع عشرة نصيحة تستحق الحفظ" },
  sub: { fr: "Balayez la carte pour voir la suivante.", en: "Swipe the card to see the next one.", ar: "اسحب البطاقة لترى التالية." },
  next: { fr: "Conseil suivant", en: "Next tip", ar: "النصيحة التالية" },
  back: { fr: "Conseil précédent", en: "Previous tip", ar: "النصيحة السابقة" },
};
const N = TIPS.length;
const SUIT: Record<TipTag, LucideIcon> = { salat: HandHeart, nafila: MoonStar, layl: Moon, siyam: GlassWater, dhikr: Orbit, dua: HeartHandshake, quran: BookOpenText, sadaqa: HandCoins };
/** Najma b tmenya: jouj mrebb3at + d-dayra dyal rous-ha */
const ROSE = [0, 45].map((a) => `M${[0, 90, 180, 270].map((b) => { const r = ((a + b) * Math.PI) / 180; return `${(50 + 44 * Math.sin(r)).toFixed(1)} ${(50 - 44 * Math.cos(r)).toFixed(1)}`; }).join("L")}Z`).join("");

export const TipsDeck = () => {
  const { lang } = useI18n();
  const [[at, fly], setAt] = useState([0, 1]);
  const next = (side: number) => { haptic("tap"); setAt(([a]) => [a + 1, side]); };
  return (
    <section className={styles.tips}>
      <SectionHead title={pick(S.title, lang)} sub={pick(S.sub, lang)} />
      <div className={styles.deck} data-land="deal">
        <AnimatePresence initial={false} custom={fly}>
          {[2, 1, 0].map((d) => {
            const tip = TIPS[(((at + d) % N) + N) % N], Suit = SUIT[tip.tag];
            return (
              <motion.article key={at + d} className={styles.card} style={{ "--h": tip.hue, zIndex: 3 - d } as unknown as React.CSSProperties} aria-hidden={d > 0} custom={fly}
                drag={d ? false : "x"} dragDirectionLock dragSnapToOrigin dragElastic={0.9} dragConstraints={{ left: 0, right: 0 }} whileDrag={{ rotate: 4 }}
                onDragEnd={(_, i) => { if (Math.abs(i.offset.x) > 80 || Math.abs(i.velocity.x) > 520) next(Math.sign(i.offset.x || i.velocity.x)); }}
                initial={{ scale: 0.86, y: 46, rotate: 0, opacity: 0 }} animate={{ x: 0, scale: 1 - d * 0.045, y: d * 15, rotate: d ? (d % 2 ? 2.2 : -2.4) : 0, opacity: 1 }}
                variants={{ out: (s: number) => ({ x: `${s * 125}%`, rotate: s * 22, opacity: 0, transition: { duration: 0.42, ease: [0.4, 0, 0.7, 0.6], opacity: { delay: 0.28, duration: 0.14 } } }) }} exit="out" transition={{ type: "spring", stiffness: 300, damping: 26 }}>
                <span className={styles.tag}>{pick(TIP_TAG[tip.tag], lang)}</span>
                <h3>{pick(tip.t, lang)}</h3>
                <p>{pick(tip.body, lang)}</p>
                <div className={styles.suit} aria-hidden>
                  <motion.svg viewBox="0 0 100 100" initial={{ rotate: -110, scale: 0.5 }} animate={d ? { rotate: -110, scale: 0.5 } : { rotate: 0, scale: 1 }} transition={{ type: "spring", stiffness: 120, damping: 15 }}><path d={ROSE} /><circle cx="50" cy="50" r="23" /><circle cx="50" cy="50" r="48" /></motion.svg>
                  <Suit strokeWidth={1.5} />
                </div>
                <blockquote className="quran-text" lang="ar" dir="rtl">{tip.ar}</blockquote>
                <cite>{srcOf(tip.src, lang)}</cite>
              </motion.article>
            );
          })}
        </AnimatePresence>
      </div>
      <div className={styles.row}>
        <button type="button" className="icon-btn" disabled={!at} onClick={() => { haptic("tick"); setAt(([a]) => [Math.max(0, a - 1), 1]); }} aria-label={pick(S.back, lang)}><Undo2 size={19} /></button>
        <span aria-live="polite">{`\u2066${(((at % N) + N) % N) + 1} / ${N}\u2069`}</span>
        <button type="button" className="btn-gold" onClick={() => next(-1)}>{pick(S.next, lang)}</button>
      </div>
    </section>
  );
};
