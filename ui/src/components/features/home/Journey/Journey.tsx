"use client";

// "Yukhrijuhum mina dh-dhulumati ila n-nour". Awel scroll kay-tle9 l-mechya, w kat-kemmel bo7dha (lib/motion/passage.ts):
// kan-douzou mn bab n-nhar 3D (kay-kber 7ta kay-fout l-kamira), d-dow kay-ghmer, l-aya kat-ban, w l-mushaf kay-t-7ell f s-sef7a fin wselna.
// 3emmerha ma kat-we9ef f west. Mn ba3d s-scroll 3adi; scroll l l-fo9 mn l-mushaf = nefs t-tri9 b l-3eks 7tta l l-bab.
// PC: nefs l-mechya b tertib dyalo: l-kamira 3D b9at kat-dkhol mn l-bab (lib/three/hero.ts: walk), w l-mushaf + l-ma3loma janb janb.
// L-7alat l-khfaf: l-hero bo7dou hna, w l-mushaf 9ism bo7do (HomeView).
import React, { useEffect, useRef } from "react";
import { along, passage, type Passage } from "@/lib/motion/passage";
import { clamp01, smooth } from "@/lib/motion/scrub";
import { isCalm } from "@/lib/motionPref";
import type { HeroWalk } from "@/lib/three/hero";
import { holdNour } from "@/lib/three/nourMood";
import { getSurah, toArabicDigits } from "@/lib/quran";
import { claimRug } from "@/lib/useRug";
import type { StageMode } from "@/lib/useStage";
import { HomeData } from "../useHomeData";
import { KhatmaStage, type StageHandle } from "../KhatmaStage/KhatmaStage";
import styles from "./Journey.module.css";

/** Blasst 3onsor dakhel jeddo (offset*: ma kat-t-tacharch b transform) */
const inside = (el: HTMLElement, root: HTMLElement) => { let x = 0, y = 0; for (let n: HTMLElement | null = el; n && n !== root; n = n.offsetParent as HTMLElement | null) { x += n.offsetLeft; y += n.offsetTop; } return { x, y }; };

interface Props { mode: StageMode; data: HomeData; lit: boolean; /** L-9ews dyal l-bab: west l-tekbira */ door: React.RefObject<HTMLElement | null>; /** 0 = l-hero f blassto, 1 = l-kamira fatet l-bab. Kay-rejje3 wach l-3D kayn */ onWalk: (g: number, view: HeroWalk | null) => boolean; children: React.ReactNode }

/** Marahil (p): bab 0 -> .5, dow .2 -> .6, aya .48 -> .77, l-mushaf .66 -> .84, l-7alla .74 -> 1.22, l-ma3loma 1.02 -> 1.24 */
const END = 1.24;
/** p f z-zman (s): l-bab kay-jawb nichan, l-aya kat-b9a teqriban tanya w ness bach t-t9ra, l-mushaf kay-t-7ell b chwiya */
const PHONE = { time: 4, at: 2.5, path: along([[0, 0, 0.3], [1.15, 0.5, 0.4], [1.5, 0.585, 0.1], [2.55, 0.655, 0.1], [4, END, 0]]) };
/** Écran kbir: l-bab b3id w f l-jenb -> d-dekhla twila chwiya */
const WIDE = { time: 4.5, at: 3, path: along([[0, 0, 0.22], [1.6, 0.5, 0.42], [1.95, 0.585, 0.1], [3, 0.655, 0.1], [4.5, END, 0]]) };
export const Journey = ({ mode, data, lit, door, onWalk, children }: Props) => {
  const on = mode === "walk", root = useRef<HTMLDivElement>(null), book = useRef<StageHandle>(null), trip = useRef<Passage | null>(null), going = useRef(false), clear = useRef(lit), walk = useRef(onWalk);
  useEffect(() => { clear.current = lit; walk.current = onWalk; });

  useEffect(() => {
    const el = root.current;
    if (!el || mode !== "walk") return;
    const part = (k: string) => el.querySelector<HTMLElement>(`[data-walk="${k}"]`);
    const hello = part("hello"), gate = part("gate"), sky = part("sky"), ctas = part("ctas"), date = part("date"), light = part("light"), verse = part("verse"), stage = part("stage"), hero = part("hero"), veil = part("veil");
    // PC: ch7al n-9erbo 7tta l-bab y-fout l-écran, w ch7al y-t7errek l l-west
    const far0 = { s: 1, x: 0, y: 0 };
    // "Réduire les animations": nefs l-mechya, walakin bla zoom kbir (l-bab kay-kber ghir chwiya w kay-doub f d-dow)
    const shown = book.current, far = isCalm() ? 0.28 : 1;
    let release: (() => void) | null = null, rug = false, p = -1, y = 0;
    const claim = (on: boolean) => { if (on !== rug) { rug = on; claimRug(on ? 1 : -1); } };
    // Nefs n-no9ta l l-canvas 3D w l l-ktaba dyal l-bab -> kay-kebro m3a be3diyathom
    const pin = () => {
      const d = door.current;
      if (!d || !hero || !gate || !sky) return;
      const p = inside(d, hero), g = inside(gate, hero), k = inside(sky, hero), x = p.x + d.offsetWidth / 2, y = p.y + d.offsetHeight * 0.56;
      gate.style.transformOrigin = `${x - g.x}px ${y - g.y}px`; sky.style.transformOrigin = `${x - k.x}px ${y - k.y}px`;
      far0.s = Math.max(window.innerWidth / (d.offsetWidth * 0.66), window.innerHeight / (d.offsetHeight * 0.72)); far0.x = hero.offsetWidth / 2 - x; far0.y = hero.offsetHeight * 0.5 - y;
    };
    const set = (n: HTMLElement | null, transform: string, opacity: number) => { if (n) { n.style.transform = transform; n.style.opacity = opacity.toFixed(3); } };
    const paint = (at: number) => {
      p = at;
      const vh = window.innerHeight, g = clamp01(p / 0.5), past = g >= 1, wide = window.innerWidth > 860 && far === 1;
      // PC: sor3a tabta dyal l-kamira (l-bab kay-kber b chwiya, mn ba3d b zerba, b7al l-wa9i3)
      const near = wide && !past && g ? 1 / (1 - (1 - 1 / far0.s) * g ** 1.7) : 1, pan = smooth(g, 0.04, 0.86), view = near > 1 ? { s: near, x: far0.x * pan, y: far0.y * pan } : null;
      const solid = walk.current(g, view);
      if (hero) hero.style.visibility = past ? "hidden" : "";
      // Fatet l-bab: l-hero kay-rje3 l blassto (mkhebbi) -> ila t-9as f had l-w9t, l-9yas s7i7
      const s = past ? 1 : 1 + (far < 1 ? 0.22 : 3.4) * g * g, sink = past ? 0 : g * g * vh * 0.06 * far, grow = past || !g ? "" : `translate3d(0,${sink.toFixed(1)}px,0) scale(${s.toFixed(3)})`, gone = 1 - smooth(g, 0.56, 0.94);
      if (wide) {
        const go = view ? `translate3d(${view.x.toFixed(1)}px,${view.y.toFixed(1)}px,0) scale(${near.toFixed(4)})` : "";
        set(sky, solid ? "" : go, solid ? 1 - smooth(g, 0.86, 1) : 1 - smooth(g, 0.62, 0.95)); set(gate, go, 1 - smooth(g, solid ? 0.08 : 0.5, solid ? 0.5 : 0.94));
      } else { set(sky, grow, gone); set(gate, grow, gone); }
      set(hello, past || !g ? "" : `translate3d(0,${(-g * 130 * far).toFixed(1)}px,0) scale(${(1 - g * 0.12 * far).toFixed(3)})`, 1 - smooth(g, 0.05, 0.5));
      if (date) date.style.opacity = (1 - smooth(g, 0, 0.22)).toFixed(3);
      set(ctas, past || !g ? "" : `translate3d(0,${(g * 150 * far).toFixed(1)}px,0)`, 1 - smooth(g, 0, 0.35));
      // Li ma kay-banch: visibility -> l-tabaqat l-kbar ma kay-koulou walo mn l-GPU f s-scroll
      const veiled = smooth(p, 0.3, 0.46) * (1 - smooth(p, 0.86, 1.16));
      if (veil) { veil.style.opacity = veiled.toFixed(3); veil.style.visibility = veiled ? "" : "hidden"; }
      if (light) { const v = wide ? smooth(p, 0.32, 0.47) * (1 - smooth(p, 0.5, 0.64)) : smooth(p, 0.2, 0.42) * (1 - smooth(p, 0.44, 0.6)); light.style.opacity = v.toFixed(3); light.style.visibility = v ? "" : "hidden"; light.style.transform = `scale(${(1.3 - (wide ? 0.95 : 0.7) * far * (1 - smooth(p, wide ? 0.3 : 0.2, wide ? 0.6 : 0.68))).toFixed(3)})`; }
      set(verse, `translate3d(0,0,0) scale(${(1 + (0.3 * clamp01((p - 0.4) / 0.34) - 0.18) * far).toFixed(3)})`, smooth(p, 0.48, 0.58) * (1 - smooth(p, 0.66, 0.77)));
      if (stage) { stage.style.opacity = smooth(p, 0.12, 0.42).toFixed(3); stage.style.pointerEvents = p > 1.05 ? "" : "none"; }
      set(part("book"), `translate3d(0,${((1 - smooth(p, 0.64, 0.94)) * 70 * far).toFixed(1)}px,0) scale(${(1 - 0.16 * far * (1 - smooth(p, 0.64, 1.14))).toFixed(3)})`, smooth(p, 0.66, 0.84));
      set(part("info"), `translate3d(0,${((1 - smooth(p, 1.02, 1.24)) * 90 * far).toFixed(1)}px,0)`, smooth(p, 1.02, 1.2));
      if (p > 0.42) book.current?.load(); // ta7t d-dow, machi f west l-bab: t-tilifoun mechghoul b l-7araka
      book.current?.show(p > 0.67); // machi 9bel ma yban: frames mkhebbiyin kay-t-ra9mou f l-GPU w kay-we9fou l-7araka
      book.current?.open(clamp01((p - 0.74) / 0.48));
      cover();
    };
    // Chno mghetti chno, 3la 7sab l-mechya (p) w s-scroll (y)
    const cover = () => {
      const vh = window.innerHeight;
      claim(p > 0.7 && y < vh * 0.4);
      // L-mushaf ghatti l-écran kaml: l-background WebGL kay-rta7 (machi 9bel ma s-splash y-sali: howa kay-tsenna "hold" y-t-7eyyed)
      const full = clear.current && p > (window.innerWidth > 860 ? 0.5 : 0.45) && y < vh * 0.05;
      if (full && !release) release = holdNour(); else if (!full && release) { release(); release = null; }
    };
    const { time, at: hush, path } = window.innerWidth > 860 ? WIDE : PHONE;
    const run = passage(el, {
      time, gate: { at: hush / time, max: 2.5, open: () => !book.current || book.current.ready() },
      paint: (t, dir) => { if (dir && !going.current) pin(); going.current = dir !== 0; paint(path(t * time)); },
      onScroll: (v) => { y = v; cover(); },
    });
    trip.current = run;
    return () => {
      run.dispose(); trip.current = null; release?.(); claim(false); shown?.show(true); walk.current(0, null);
      [hello, gate, sky, ctas, date, light, verse, stage, hero, veil, part("info"), part("book")].forEach((n) => { if (n) n.style.cssText = ""; });
    };
  }, [mode, door]);

  // L-mushaf kay-t-wejjed f s-sekta, mor l-7alla dyal l-bab (l-hero). Ila l-mechya bdat 9bel: kay-t-charja ta7t d-dow (paint)
  useEffect(() => {
    if (!on || !lit) return;
    const id = window.setTimeout(() => { if (!going.current) book.current?.load(); }, 3200);
    return () => clearTimeout(id);
  }, [on, lit]);

  return (
    <div ref={root} className={on ? styles.journey : styles.flow} data-reveal-off={on || undefined}>
      <div className={on ? styles.lens : styles.flow}>
        {children}
        {on && <><div className={styles.stage} data-walk="stage" onFocus={(e) => { if (e.target.matches(":focus-visible")) trip.current?.play(1); }}><KhatmaStage ref={book} data={data} mode={mode} lit={lit} /></div>
        <span className={styles.veil} data-walk="veil" aria-hidden />
        <span className={styles.light} data-walk="light" aria-hidden />
        {/* Al-Baqara 2:257, 7erf b 7erf mn n-nass dyal l-app */}
        <p className={`quran-text ${styles.verse}`} lang="ar" data-walk="verse" aria-hidden>يُخۡرِجُهُم مِّنَ ٱلظُّلُمَٰتِ إِلَى ٱلنُّورِ<small>{getSurah(2).ar} {toArabicDigits(257)}</small></p></>}
      </div>
    </div>
  );
};
