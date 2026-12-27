"use client";

// L-mishkat: l-bit 3D dyal la page d d-dkhla (lib/three/fanous). Three.js kay-t-charja mn ba3d l-formulaire:
// l-user y9der y-kteb nichan, w l-fanous kay-che3el mli kay-kounou les shaders wajdin.
// "Léger" / bla WebGL: fanous SVG + dow CSS (0 khdma l l-GPU).
import React, { useEffect, useRef } from "react";
import type { Fanous } from "@/lib/three/fanous";
import { isCalm, useStill } from "@/lib/motionPref";
import { usePerf } from "@/lib/perf";
import styles from "./Mishkat.module.css";

interface MishkatProps { live: boolean; rtl: boolean; slot: React.RefObject<HTMLElement | null>; stage: React.RefObject<HTMLElement | null>; panel: React.RefObject<HTMLElement | null>; onScene: (f: Fanous | null) => void; /** Bla WebGL / réseau tay7: l-fanous l-mrsoum kay-khod blassto */ onFail: () => void }

export const Mishkat = ({ live, rtl, slot, stage, panel, onScene, onFail }: MishkatProps) => {
  const box = useRef<HTMLDivElement>(null);
  const { tier } = usePerf(), still = useStill();

  useEffect(() => {
    const el = box.current, at = slot.current, on = stage.current, form = panel.current;
    if (!live || !el || !at || !on || !form) return;
    let gone = false, scene: Fanous | null = null;
    void import("@/lib/three/fanous").then(({ mountFanous }) => {
      if (gone) return;
      scene = mountFanous(el, {
        lite: tier === "medium", slot: at, stage: on, panel: form, rtl,
        reduced: still, calm: isCalm(),
        coarse: window.matchMedia("(pointer: coarse)").matches,
        onReady: () => { el.dataset.on = ""; form.dataset.solid = ""; }, // l-lou7a 3D wajda -> l-fond CSS kay-ghber
      });
      if (scene) onScene(scene); else onFail(); // null = bla WebGL
    }).catch(() => { if (!gone) onFail(); });
    return () => { gone = true; onScene(null); scene?.dispose(); delete el.dataset.on; delete form.dataset.solid; };
  }, [live, tier, still, rtl, slot, stage, panel, onScene, onFail]);

  return <div ref={box} className={styles.scene} aria-hidden />;
};

/** L-fanous l-mrsoum: kay-ban 7ta y-wjed l-3D, w dima f "Léger" */
export const FanousMark = () => (
  <svg viewBox="-60 -150 120 260" className={styles.mark} aria-hidden>
    <path d="M0-150V-74" className={styles.line} />
    <path d="M0-78c-5 7-7 11-7 15 0 5-13 8-17 17h48c-4-9-17-12-17-17 0-4-2-8-7-15z" className={styles.brass} />
    <path d="M-24-44h48c18 12 26 28 26 44s-10 34-30 44h-40c-20-10-30-28-30-44s8-32 26-44z" className={styles.body} />
    <g className={styles.holes}>
      {[[0, 0, 13], [-27, 0, 9], [27, 0, 9], [-14, -26, 7], [14, -26, 7], [-14, 26, 7], [14, 26, 7]].map(([x, y, r]) => (
        <path key={`${x}${y}`} transform={`translate(${x} ${y}) scale(${r / 10})`} d="M0-10 2.900-7.100H7.100V-2.900L10 0 7.100 2.900V7.100H2.900L0 10-2.900 7.100H-7.100V2.900L-10 0-7.100-2.900V-7.100H-2.900Z" />
      ))}
    </g>
    <path d="M-20 44h40l-7 8h-26zM-9 52H9L0 78z" className={styles.brass} />
  </svg>
);
