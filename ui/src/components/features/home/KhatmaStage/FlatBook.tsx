"use client";

// Mushaf bla WebGL (niveau khfif, reduced motion, wla GPU li ma kay-khdemch): nefs jouj sfe7at l-7a9i9iyin dyal l-3D, f canvas 2D fo9 rehal CSS.
import React, { useEffect, useRef } from "react";
import { paintPage } from "@/lib/mushafPaint";
import styles from "./KhatmaStage.module.css";

const Sheet = ({ page, surah, ayah, marked }: { page: number; surah: number; ayah: number; marked: boolean }) => {
  const box = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    let alive = true;
    void paintPage(page, marked ? { surah, ayah } : null, Math.min(1.5, Math.max(1, (window.devicePixelRatio || 1) * 0.75))).then((cv) => { if (alive) box.current?.replaceChildren(cv); });
    return () => { alive = false; };
  }, [page, surah, ayah, marked]);
  return <span ref={box} className={styles.sheet} />;
};

export const FlatBook = ({ page, ...mark }: { page: number; surah: number; ayah: number; marked: boolean }) => {
  const right = page % 2 ? page : page - 1;
  return (
    <span className={styles.flatBook} dir="ltr" aria-hidden>
      <Sheet page={right + 1} {...mark} /><Sheet page={right} {...mark} />
    </span>
  );
};
