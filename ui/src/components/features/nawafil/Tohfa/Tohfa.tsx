"use client";

// Ras l-page d kol tab (mn ghir Suivi, li 3endo d-dar): t-to7fa 3D dyal l-bab (lib/three/nawafil/tohfa.ts) 9eddam smiya kbira. Kat-dour b l-yed.
import React from "react";
import { Stage3D } from "@/components/three/Stage3D/Stage3D";
import type { TohfaId } from "@/lib/three/nawafil/tohaf";
import styles from "./Tohfa.module.css";

const loadTohfa = () => import("@/lib/three/nawafil/tohfa").then((m) => m.makeTohfa);

export const Tohfa = ({ id, title, icon: Icon }: { id: TohfaId; title: string; icon: React.ElementType }) => (
  <header className={styles.head}>
    <h1>{title}</h1>
    <div className={styles.stage} data-card data-bare data-no-wind data-reveal-off aria-hidden>
      <Stage3D load={loadTohfa} memoKey="ltd.gov.tohfa" className={styles.view} data={{ id }}><span className={styles.flat}><Icon size={120} strokeWidth={1} /></span></Stage3D>
    </div>
  </header>
);
