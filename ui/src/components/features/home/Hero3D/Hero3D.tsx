"use client";

// Kay-rkkeb l-hero 3D (lib/three/hero.ts) mor l-ktaba dyal l-hero. L-HTML kay-b9a f blassto (lecteur d'écran, "Léger", bla WebGL):
// `data-live` 3la l-hero hiya li kat-khbbi l-versions CSS mli l-3D kay-koun wajed.
import React, { useEffect, useRef } from "react";
import type { Hero } from "@/lib/three/hero";
import { useFx } from "@/lib/fxPrefs";
import { useStill } from "@/lib/motionPref";
import { usePerf } from "@/lib/perf";
import styles from "./Hero3D.module.css";

type Slot = React.RefObject<HTMLElement | null>;
interface Props { root: Slot; salam: Slot; name: Slot; door: Slot; text: string; open: boolean; onScene: (h: Hero | null) => void }

export const Hero3D = ({ root, salam, name, door, text, open, onScene }: Props) => {
  const box = useRef<HTMLDivElement>(null), hero = useRef<Hero | null>(null), opened = useRef(open);
  const { tier } = usePerf(), { bg } = useFx(), still = useStill(), live = tier !== "low" && bg;

  useEffect(() => {
    const el = box.current, host = root.current, s = salam.current, n = name.current, d = door.current;
    if (!live || !el || !host || !s || !n || !d) return;
    let gone = false;
    void import("@/lib/three/hero").then(({ mountHero }) => {
      if (gone) return;
      hero.current = mountHero(el, {
        lite: tier === "medium", slots: { salam: s, name: n, door: d },
        reduced: still, coarse: window.matchMedia("(pointer: coarse)").matches,
        onReady: () => { el.dataset.on = ""; host.dataset.live = ""; },
      });
      onScene(hero.current);
      if (opened.current) hero.current?.open();
    }).catch(() => undefined); // réseau: l-hero CSS kay-b9a
    return () => { gone = true; onScene(null); hero.current?.dispose(); hero.current = null; delete el.dataset.on; delete host.dataset.live; };
  }, [live, tier, still, root, salam, name, door, onScene]);

  useEffect(() => { opened.current = open; if (open) hero.current?.open(); }, [open]);
  useEffect(() => { hero.current?.retext(); }, [text]);

  return <div ref={box} className={styles.sky} aria-hidden />;
};
