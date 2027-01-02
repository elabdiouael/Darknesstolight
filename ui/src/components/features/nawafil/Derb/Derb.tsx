"use client";

// Derb wa7ed: soff d dyour 3D (lib/three/nawafil/derb.ts). Kol dar bouton: ch-chrajem = rek3at, s-smiya mktouba 3la l-7it li ta7tha.
// Bla 3D: nefs d-dar b SVG.
import React from "react";
import { View3D } from "@/components/three/View3D/View3D";
import { useI18n } from "@/i18n/I18nProvider";
import { pick } from "@/lib/adhkar";
import { ARCH } from "@/lib/arches";
import type { Nafila } from "@/lib/nawafil";
import styles from "./Derb.module.css";

/** Nefs l-3adad li f tools/denya/derb.py (PLANS), hna bach s-SSR w l-version bla 3D ma y-jibou-ch three.js: [chrajem f kol tabe9 mn t-ta7t, ch7al chawi] */
export const FLOORS: Record<string, [number[], number]> = {
  rawatib: [[4, 4, 4], 12], fajr: [[2], 2], asr: [[2, 2], 2], duha: [[4, 4], 2], witr: [[2, 1], 3], qiyam: [[2, 2, 2], 2], wudu: [[2], 2], masjid: [[2], 2], jumua: [[2, 2], 4],
  istikhara: [[2], 2], tawba: [[2], 2], safar: [[2], 2], kusuf: [[2], 2], istisqa: [[2], 2], tarawih: [[2, 2, 2], 2], eid: [[2], 2],
};
const loadDerb = async () => { const [m, { cooked }] = await Promise.all([import("@/lib/three/nawafil/derb"), import("@/lib/three/denya/mjessem")]); return m.makeDerb(await cooked("/nawafil/derb")); };

const Flat = ({ id }: { id: string }) => {
  const [floors, lit] = FLOORS[id] ?? [[2], 2], W = Math.max(...floors) * 22 + 20, H = 40 + floors.length * 30; let n = 0;
  return (
    <svg viewBox={`-4 -26 ${W + 8} ${H + 28}`} aria-hidden>
      <path d={`M-4 0L${W * 0.22} -22H${W * 0.78}L${W + 4} 0Z`} fill="#14784f" /><rect width={W} height={H} fill="#dcc79a" /><path d={`M${W / 2 - 9} ${H}v-18a9 10 0 0 1 18 0v18Z`} fill="#4a2a12" />
      {floors.map((k, f) => Array.from({ length: k }, (_, i) => { const on = n++ < lit; return <path key={`${f}-${i}`} d={ARCH.horseshoe.path} transform={`translate(${W / 2 + (i - k / 2) * 22 + 3.5} ${H - 40 - (f + 1) * 30 + 6}) scale(0.15 0.22)`} fill={on ? "#ffc861" : "#1c3a2c"} />; }))}
    </svg>
  );
};

export const Derb = ({ items, onOpen, cols }: { items: readonly Nafila[]; onOpen: (id: string) => void; cols: number }) => {
  const { lang, dir } = useI18n();
  return (
    <div className={styles.derb} data-card data-bare style={{ "--cols": cols, "--mid": Math.max(2, cols) } as React.CSSProperties}>
      <View3D load={loadDerb} className={styles.view} data={{ ids: items.map((n) => n.id), dir: `${lang}${dir}` }} />
      <ul className={styles.homes}>
        {items.map((n) => (
          <li key={n.id}>
            <button type="button" onClick={() => onOpen(n.id)} aria-haspopup="dialog">
              <span className={styles.plot} data-dar><Flat id={n.id} /></span>
              <span className={styles.wall} data-soukh><strong>{pick(n.name, lang)}</strong><small>{pick(n.rakat, lang)}</small></span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
};
