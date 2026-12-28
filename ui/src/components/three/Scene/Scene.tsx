"use client";

// "3alam d l-page": 9et3a 3D (Stage3D) 3la 3erd l-écran kamel, mn t7t l-bar, w l-ktaba (children) fo9ha.
//  - `data(inset)`: l-page kat-3ref ch7al mn px mghettiyin b l-ktaba ([data-over-top], [data-over-bottom]) -> l-7aja l-mohimma dima f l-blassa l-khawya
//  - L-boutons machi dakhel l-blassa li kat-jerr l-3D: lamsa 3la bouton ma kat-wsel-ch l l-3D
import React, { useCallback, useLayoutEffect, useRef, useState } from "react";
import { Stage3D } from "../Stage3D/Stage3D";
import type { Make } from "@/lib/three/atelier";
import type { StageMake } from "@/lib/three/stage";
import styles from "./Scene.module.css";

export interface Inset { top: number; bottom: number }
interface Props<D> { load: () => Promise<StageMake<D> | Make<D>>; data: (inset: Inset) => D; memoKey: string; className?: string; onEvent?: (name: string, value: number) => void; /** l-version bla 3D */ flat?: React.ReactNode; label: string; children: React.ReactNode }

export const Scene = <D,>({ load, data, memoKey, className = "", onEvent, flat, label, children }: Props<D>) => {
  const box = useRef<HTMLElement>(null), over = useRef<HTMLDivElement>(null), [inset, setInset] = useState<Inset>({ top: 150, bottom: 260 });
  const lay = useCallback((up: { v: number }) => {
    const el = box.current, o = over.current; if (!el || !o) return;
    const r = el.getBoundingClientRect(), y = Math.max(0, Math.round(r.top + window.scrollY + up.v)); if (y !== up.v) { up.v = y; el.style.setProperty("--up", `${y}px`); } el.style.setProperty("--w", `${document.documentElement.clientWidth}px`);
    const R = el.getBoundingClientRect(), t = o.querySelector("[data-over-top]")?.getBoundingClientRect(), b = o.querySelector("[data-over-bottom]")?.getBoundingClientRect();
    const next = { top: Math.round(t ? t.bottom - R.top : up.v), bottom: Math.round(b ? R.bottom - b.top : 0) }; setInset((i) => (Math.abs(i.top - next.top) < 3 && Math.abs(i.bottom - next.bottom) < 3 ? i : next));
  }, []);
  useLayoutEffect(() => {
    const up = { v: 0 }, run = () => lay(up); box.current?.style.setProperty("--up", "0px"); run(); run();
    const ro = new ResizeObserver(run); ro.observe(document.documentElement); if (box.current) ro.observe(box.current); over.current?.querySelectorAll("[data-over-top], [data-over-bottom]").forEach((e) => ro.observe(e)); return () => ro.disconnect();
  }, [lay]);
  return (
    <section ref={box} className={`${styles.scene} ${className}`} data-bare data-no-wind data-reveal-off aria-label={label}>
      <div className={styles.touch} data-card><Stage3D load={load} data={data(inset)} memoKey={memoKey} onEvent={onEvent} className={styles.fill}>{flat}</Stage3D></div>
      <div ref={over} className={styles.over}>{children}</div>
    </section>
  );
};
