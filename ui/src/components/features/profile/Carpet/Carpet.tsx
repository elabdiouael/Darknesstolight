"use client";

// Zerbiya dyal l-iyyam: kol nhar = 3o9da. Ktar 3ibada = loun aftah (mn l-7mer l-ghame9 l d-dhab).
// 16 simana (l-3moud = simana, mn l-itnin l l-7edd). Zelle9 sba3k 3liha: s-ster l-te7tani kay-goul lik n-nhar.
import React, { useCallback, useMemo, useRef, useState } from "react";
import { useNear } from "@/lib/motion/near";
import styles from "./Carpet.module.css";

export interface Knot { key: string; date: Date; value: number }
interface Props { cols: (Knot | null)[][]; max: number; label: (k: Knot) => string; caption: string; less: string; more: string; title: string }

export const Carpet = ({ cols, max, label, caption, less, more, title }: Props) => {
  const field = useRef<HTMLDivElement>(null);
  const [tip, setTip] = useState<string | null>(null);
  const onBest = useCallback((el: HTMLElement | null) => setTip(el?.dataset.knot ?? null), []);
  useNear(field, "[data-knot]", 46, onBest);
  const knots = useMemo(() => cols.flatMap((col, c) => col.map((k, r) => (k ? (
    <i key={k.key} data-knot={label(k)} data-l={k.value === 0 ? 0 : Math.max(1, Math.ceil((k.value / max) * 4))} style={{ "--c": c, "--r": r } as React.CSSProperties} />
  ) : <i key={`${c}-${r}`} data-later="" />))), [cols, max, label]);

  return (
    <figure className={styles.wrap}>
      <div className={styles.rug}>
        <div className={styles.band}>
          <div className={styles.field} ref={field} role="img" aria-label={`${title}. ${caption}`} style={{ gridTemplateColumns: `repeat(${cols.length}, 1fr)` }}>{knots}</div>
        </div>
      </div>
      <figcaption>
        <span aria-live="polite">{tip ?? caption}</span>
        <span className={styles.key} aria-hidden>{less} {[0, 1, 2, 3, 4].map((l) => <i key={l} data-l={l} />)} {more}</span>
      </figcaption>
    </figure>
  );
};
