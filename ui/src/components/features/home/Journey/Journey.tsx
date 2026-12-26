"use client";

// Tilifoun: "yukhrijuhum mina dh-dhulumati ila n-nour". L-écran kay-b9a wa9ef w s-scroll kay-mchi bina: kan-douzou mn bab n-nhar 3D
// (kay-kber 7ta kay-fout l-kamira), d-dow kay-ghmer, l-aya kat-ban, w l-mushaf kay-t-7ell f s-sef7a fin wselna.
// PC w l-7alat l-khfaf: l-hero bo7dou hna, w l-mushaf 9ism bo7do (HomeView).
import React, { useEffect, useRef } from "react";
import { clamp01, scrub, smooth } from "@/lib/motion/scrub";
import { isCalm } from "@/lib/motionPref";
import { holdNour } from "@/lib/three/nourMood";
import { getSurah, toArabicDigits } from "@/lib/quran";
import { claimRug } from "@/lib/useRug";
import type { StageMode } from "@/lib/useStage";
import { HomeData } from "../useHomeData";
import { KhatmaStage, type StageHandle } from "../KhatmaStage/KhatmaStage";
import styles from "./Journey.module.css";

/** Blasst 3onsor dakhel jeddo (offset*: ma kat-t-tacharch b transform) */
const inside = (el: HTMLElement, root: HTMLElement) => { let x = 0, y = 0; for (let n: HTMLElement | null = el; n && n !== root; n = n.offsetParent as HTMLElement | null) { x += n.offsetLeft; y += n.offsetTop; } return { x, y }; };

interface Props { mode: StageMode; data: HomeData; lit: boolean; /** L-9ews dyal l-bab: west l-tekbira */ door: React.RefObject<HTMLElement | null>; /** 0 = l-hero f blassto, 1 = l-kamira fatet l-bab */ onWalk: (g: number) => void; children: React.ReactNode }

/** Marahil b svh: bab 0 -> .5, dow .2 -> .6, aya .48 -> .73, l-mushaf .71 -> .85, l-7alla .74 -> 1.22, l-ma3loma 1.02 -> 1.24 */
export const Journey = ({ mode, data, lit, door, onWalk, children }: Props) => {
  const on = mode === "walk", root = useRef<HTMLDivElement>(null), book = useRef<StageHandle>(null), clear = useRef(lit), walk = useRef(onWalk);
  useEffect(() => { clear.current = lit; walk.current = onWalk; });

  useEffect(() => {
    const el = root.current;
    if (!el || mode !== "walk") return;
    const part = (k: string) => el.querySelector<HTMLElement>(`[data-walk="${k}"]`);
    const hello = part("hello"), gate = part("gate"), sky = part("sky"), ctas = part("ctas"), date = part("date"), light = part("light"), verse = part("verse"), stage = part("stage"), hero = part("hero");
    // "Réduire les animations": nefs l-mechya, walakin bla zoom kbir (l-bab kay-kber ghir chwiya w kay-doub f d-dow)
    const shown = book.current, far = isCalm() ? 0.28 : 1;
    let release: (() => void) | null = null, rug = false, moved = false;
    const claim = (on: boolean) => { if (on !== rug) { rug = on; claimRug(on ? 1 : -1); } };
    // Nefs n-no9ta l l-canvas 3D w l l-ktaba dyal l-bab -> kay-kebro m3a be3diyathom
    const pin = () => {
      const d = door.current;
      if (!d || !hero || !gate || !sky) return;
      const p = inside(d, hero), g = inside(gate, hero), k = inside(sky, hero), x = p.x + d.offsetWidth / 2, y = p.y + d.offsetHeight * 0.56;
      gate.style.transformOrigin = `${x - g.x}px ${y - g.y}px`; sky.style.transformOrigin = `${x - k.x}px ${y - k.y}px`;
    };
    const off = scrub(el, ({ y, vh, h }) => {
      const p = y / vh, g = clamp01(p / 0.5), past = g >= 1, info = part("info"), view = part("book");
      if (g > 0 && !moved) { moved = true; pin(); } else if (g <= 0) moved = false;
      const set = (n: HTMLElement | null, transform: string, opacity: number) => { if (n) { n.style.transform = transform; n.style.opacity = opacity.toFixed(3); } };
      if (hero) { hero.style.visibility = past ? "hidden" : ""; hero.toggleAttribute("data-asleep", past); }
      // Fatet l-bab: l-hero kay-rje3 l blassto (mkhebbi) -> ila t-9as f had l-w9t, l-9yas s7i7
      const s = past ? 1 : 1 + (far < 1 ? 0.22 : 3.4) * g * g, sink = past ? 0 : g * g * vh * 0.06 * far, grow = `translate3d(0,${sink.toFixed(1)}px,0) scale(${s.toFixed(3)})`, gone = 1 - smooth(g, 0.56, 0.94);
      set(sky, past ? "" : grow, gone); set(gate, past ? "" : grow, gone);
      set(hello, past ? "" : `translate3d(0,${(-g * 130 * far).toFixed(1)}px,0) scale(${(1 - g * 0.12 * far).toFixed(3)})`, 1 - smooth(g, 0.05, 0.5));
      if (date) date.style.opacity = (1 - smooth(g, 0, 0.22)).toFixed(3);
      set(ctas, past ? "" : `translate3d(0,${(g * 150 * far).toFixed(1)}px,0)`, 1 - smooth(g, 0, 0.35));
      if (light) { const v = smooth(p, 0.2, 0.42) * (1 - smooth(p, 0.44, 0.6)); light.style.opacity = v.toFixed(3); light.style.transform = `scale(${(1.3 - 0.7 * far * (1 - smooth(p, 0.2, 0.68))).toFixed(3)})`; }
      set(verse, `translate3d(0,0,0) scale(${(1 + (0.3 * clamp01((p - 0.4) / 0.34) - 0.18) * far).toFixed(3)})`, smooth(p, 0.48, 0.58) * (1 - smooth(p, 0.64, 0.73)));
      if (stage) { stage.style.opacity = smooth(p, 0.12, 0.42).toFixed(3); stage.style.pointerEvents = p > 1.05 ? "" : "none"; stage.toggleAttribute("data-asleep", p < 0.67); }
      set(view, `translate3d(0,${((1 - smooth(p, 0.64, 0.94)) * 70 * far).toFixed(1)}px,0) scale(${(1 - 0.16 * far * (1 - smooth(p, 0.64, 1.14))).toFixed(3)})`, smooth(p, 0.71, 0.85));
      set(info, `translate3d(0,${((1 - smooth(p, 1.02, 1.24)) * 90 * far).toFixed(1)}px,0)`, smooth(p, 1.02, 1.2));
      book.current?.show(p > 0.67); // machi 9bel ma yban: frames mkhebbiyin kay-t-ra9mou f l-GPU w kay-we9fou s-scroll
      book.current?.open(clamp01((p - 0.74) / 0.48));
      claim(p > 0.7 && y < h - vh * 0.5);
      // L-mushaf ghatti l-écran kaml: l-background WebGL kay-rta7 (machi 9bel ma s-splash y-sali: howa kay-tsenna "hold" y-t-7eyyed)
      const covered = clear.current && p > 0.45 && y < h - vh * 0.92;
      if (covered && !release) release = holdNour(); else if (!covered && release) { release(); release = null; }
      walk.current(g);
    });
    return () => {
      off(); release?.(); claim(false); shown?.show(true); walk.current(0);
      [hello, gate, sky, ctas, date, light, verse, stage, hero, part("info"), part("book")].forEach((n) => { if (n) { n.style.cssText = ""; n.removeAttribute("data-asleep"); } });
    };
  }, [mode, door]);

  /** Clavier / lecteur d'écran: ila l-focus wsel l l-mushaf, l-page kat-hbet lih */
  const reach = () => {
    const el = root.current;
    if (!el) return;
    const goal = el.getBoundingClientRect().top + window.scrollY + window.innerHeight * 1.3;
    if (window.scrollY < goal - 40) window.scrollTo({ top: goal, behavior: "smooth" });
  };

  return (
    <div ref={root} className={on ? styles.journey : styles.flow} data-reveal-off={on || undefined}>
      <div className={on ? styles.lens : styles.flow}>
        {children}
        {on && <><div className={styles.stage} data-walk="stage" onFocus={(e) => { if (e.target.matches(":focus-visible")) reach(); }}><KhatmaStage ref={book} data={data} mode={mode} lit={lit} /></div>
        <span className={styles.light} data-walk="light" aria-hidden />
        {/* Al-Baqara 2:257, 7erf b 7erf mn n-nass dyal l-app */}
        <p className={`quran-text ${styles.verse}`} lang="ar" data-walk="verse" aria-hidden>يُخۡرِجُهُم مِّنَ ٱلظُّلُمَٰتِ إِلَى ٱلنُّورِ<small>{getSurah(2).ar} {toArabicDigits(257)}</small></p></>}
      </div>
    </div>
  );
};
