"use client";

// Tilifoun: "yukhrijuhum mina dh-dhulumati ila n-nour". L-écran kay-b9a wa9ef w s-scroll kay-mchi bina: kan-douzou mn bab n-nhar
// (kay-kber 7ta kay-fout l-kamira), l-aya kat-ban f d-dlam, w l-mushaf kay-t-7ell f s-sef7a fin wselna.
// PC w l-7alat l-khfaf: nefs l-3anasir, wa7da t7t wa7da (bla sticky).
import React, { useEffect, useRef } from "react";
import { clamp01, scrub, smooth } from "@/lib/motion/scrub";
import { holdNour } from "@/lib/three/nourMood";
import type { StageMode } from "@/lib/useStage";
import { HomeData } from "../useHomeData";
import { KhatmaStage, type StageHandle } from "../KhatmaStage/KhatmaStage";
import styles from "./Journey.module.css";

/** Marahil b svh: bab 0 -> .5, aya .4 -> .74, l-mushaf .66 -> .84, l-7alla .74 -> 1.22, l-ma3loma 1.02 -> 1.24 */
export const Journey = ({ mode, data, children }: { mode: StageMode; data: HomeData; children: React.ReactNode }) => {
  const root = useRef<HTMLDivElement>(null), book = useRef<StageHandle>(null);

  useEffect(() => {
    const el = root.current;
    if (!el || mode !== "walk") return;
    const part = (k: string) => el.querySelector<HTMLElement>(`[data-walk="${k}"]`);
    const hello = part("hello"), gate = part("gate"), ctas = part("ctas"), date = part("date"), verse = part("verse"), stage = part("stage"), hero = part("hero");
    const shown = book.current;
    let release: (() => void) | null = null;
    const off = scrub(el, ({ y, vh, h }) => {
      const p = y / vh, g = clamp01(p / 0.5), info = part("info"), view = part("book");
      const set = (n: HTMLElement | null, transform: string, opacity: number) => { if (n) { n.style.transform = transform; n.style.opacity = opacity.toFixed(3); } };
      set(hello, `translate3d(0,${(-g * 130).toFixed(1)}px,0) scale(${(1 - g * 0.12).toFixed(3)})`, 1 - smooth(g, 0.05, 0.5));
      if (date) date.style.opacity = (1 - smooth(g, 0, 0.22)).toFixed(3);
      set(ctas, `translate3d(0,${(g * 150).toFixed(1)}px,0)`, 1 - smooth(g, 0, 0.35));
      set(gate, `translate3d(0,${(g * g * vh * 0.1).toFixed(1)}px,0) scale(${(1 + 3.1 * g * g).toFixed(3)})`, 1 - smooth(g, 0.5, 0.86));
      const v = smooth(p, 0.4, 0.52) * (1 - smooth(p, 0.62, 0.74));
      set(verse, `translate3d(0,0,0) scale(${(0.82 + 0.3 * clamp01((p - 0.4) / 0.34)).toFixed(3)})`, v);
      if (stage) stage.style.opacity = smooth(p, 0.12, 0.42).toFixed(3);
      set(view, `translate3d(0,${((1 - smooth(p, 0.64, 0.94)) * 70).toFixed(1)}px,0) scale(${(0.84 + 0.16 * smooth(p, 0.64, 1.14)).toFixed(3)})`, smooth(p, 0.66, 0.84));
      set(info, `translate3d(0,${((1 - smooth(p, 1.02, 1.24)) * 90).toFixed(1)}px,0)`, smooth(p, 1.02, 1.2));
      book.current?.show(p > 0.67); // machi 9bel ma yban: frames mkhebbiyin kay-t-ra9mou f l-GPU w kay-we9fou s-scroll
      book.current?.open(clamp01((p - 0.74) / 0.48));
      if (hero) hero.style.visibility = g >= 1 ? "hidden" : "";
      if (stage) stage.style.pointerEvents = p > 1.05 ? "" : "none";
      // L-mushaf ghatti l-écran kaml: l-background WebGL kay-rta7
      const covered = p > 0.45 && y < h - vh * 0.92;
      if (covered && !release) release = holdNour(); else if (!covered && release) { release(); release = null; }
    });
    return () => {
      off(); release?.(); shown?.show(true);
      [hello, gate, ctas, date, verse, stage, hero, part("info"), part("book")].forEach((n) => { if (n) n.style.cssText = ""; });
    };
  }, [mode]);

  /** Clavier / lecteur d'écran: ila l-focus wsel l l-mushaf, l-page kat-hbet lih */
  const reach = () => {
    const el = root.current;
    if (!el || mode !== "walk") return;
    const goal = el.getBoundingClientRect().top + window.scrollY + window.innerHeight * 1.3;
    if (window.scrollY < goal - 40) window.scrollTo({ top: goal, behavior: "smooth" });
  };

  return (
    <div ref={root} className={styles.journey} data-mode={mode} data-reveal-off={mode === "walk" || undefined}>
      <div className={styles.lens}>
        {children}
        <div className={styles.stage} data-walk="stage" onFocus={(e) => { if (e.target.matches(":focus-visible")) reach(); }}><KhatmaStage ref={book} data={data} mode={mode} /></div>
        {mode === "walk" && <p className={`quran-text ${styles.verse}`} lang="ar" data-walk="verse" aria-hidden>يُخْرِجُهُم مِّنَ ٱلظُّلُمَٰتِ إِلَى ٱلنُّورِ</p>}
      </div>
    </div>
  );
};
