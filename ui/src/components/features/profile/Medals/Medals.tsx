"use client";

// Midalyat 3D (lib/three/profile/midalyat.ts): canvas wa7ed mora l-lista, kol midalya fo9 smiytha. Lamsa = kat-dour.
import React, { useLayoutEffect, useRef, useState } from "react";
import { Stage3D } from "@/components/three/Stage3D/Stage3D";
import { haptic } from "@/lib/motion/haptics";
import styles from "./Medals.module.css";

export interface Medal { id: string; name: string; done: number; goal: string; text: string }
const load = () => import("@/lib/three/profile/midalyat").then((m) => m.loadMidalyat());

export const Medals = ({ list }: { list: Medal[] }) => {
  const box = useRef<HTMLUListElement>(null), [at, setAt] = useState<{ x: number; y: number }[]>([]), [spin, setSpin] = useState<[number, number]>([0, 0]), r = 46;
  useLayoutEffect(() => {
    const el = box.current; if (!el) return;
    const run = () => { const b = el.getBoundingClientRect(), next = Array.from(el.querySelectorAll("[data-seat]")).map((s) => { const q = s.getBoundingClientRect(); return { x: Math.round(q.left - b.left + q.width / 2), y: Math.round(q.top - b.top + q.height - 54) }; }); setAt((o) => (o.length === next.length && o.every((p, i) => p.x === next[i].x && p.y === next[i].y) ? o : next)); };
    run(); const ro = new ResizeObserver(run); ro.observe(el); return () => ro.disconnect();
  }, [list.length]);
  return (
    <ul className={styles.list} ref={box} data-bare data-card data-no-wind>
      <li className={styles.stage} aria-hidden><Stage3D load={load} data={{ at, r, done: list.map((m) => m.done), nums: list.map((m) => m.goal), spin }} memoKey="ltd.gov.midalyat" onEvent={(n, v) => { if (n === "tap:midalya") { haptic("tick"); setSpin(([, k]) => [v, k + 1]); } }} className={styles.fill}>
        {at.map((p, i) => <i key={i} className={styles.flat} style={{ left: p.x - r, top: p.y - r, "--done": `${list[i]?.done * 100}%` } as React.CSSProperties}>{list[i]?.goal}</i>)}
      </Stage3D></li>
      {list.map((m) => (
        <li key={m.id} data-on={m.done >= 1 || undefined}><span data-seat /><strong>{m.name}</strong><small>{m.text}</small></li>
      ))}
    </ul>
  );
};
