"use client";

// Background dyal l-app kamla: mount wa7ed (Providers), kay-b9a 7ay bin les pages.
// L-mchhed f lib/three/nourLattice.ts (WebGL brut, bla three.js). "low": bla WebGL, zellige tabt b CSS.
import React, { useEffect, useRef, useSyncExternalStore } from "react";
import { getNourMood, onNourStill } from "@/lib/three/nourMood";
import { mountNourLattice } from "@/lib/three/nourLattice";
import { useStill } from "@/lib/motionPref";
import { usePerf } from "@/lib/perf";
import { useFx } from "@/lib/fxPrefs";
import styles from "./NourBackground.module.css";

export const NourBackground = () => {
  const mountRef = useRef<HTMLDivElement>(null);
  const { tier } = usePerf();
  const { bg } = useFx(), frozen = useStill();

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount || tier === "low" || !bg) return;
    const off = mountNourLattice(mount, {
      lite: tier === "medium",
      reduced: frozen,
      coarse: window.matchMedia("(pointer: coarse)").matches,
    });
    return () => off?.();
  }, [tier, bg, frozen]);

  const still = useSyncExternalStore(onNourStill, () => !!getNourMood().still, () => false);
  return (
    <div className={`${styles.wrap} ${still ? styles.still : ""}`} aria-hidden>
      <div ref={mountRef} className={styles.canvas} />
    </div>
  );
};
