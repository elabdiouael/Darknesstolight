"use client";

// (Badil d l-khizana 3D: bla WebGL, wla 9bel ma t-wjed)
// "Rab3a": 30 joz2 f 30 ktab 3la reff (kif f l-masajid). Li t-9raw = khedrin w mdhehhbin, l-7ali = khrej mn s-saff.
// Zelle9 sba3k (wla l-curseur) 3lihom: kay-tel3ou mouja mouja.
import React, { useRef } from "react";
import { useI18n } from "@/i18n/I18nProvider";
import { Khatma } from "@/services/api/khatmaService";
import { khatmaPlace } from "@/lib/khatmaPace";
import { useNear } from "@/lib/motion/near";
import { useSeen } from "@/components/features/home/useSeen";
import styles from "./Rabaa.module.css";

const HEIGHTS = [96, 100, 93, 98, 95, 100, 97, 92, 99, 95];

export const Rabaa = ({ khatma }: { khatma: Khatma | undefined }) => {
  const { t } = useI18n();
  const shelf = useRef<HTMLDivElement>(null);
  const seen = useSeen(shelf, 0.3);
  useNear(shelf, "[data-juz]", 74);
  const { juz, fill, pct, done } = khatmaPlace(khatma), begun = pct > 0;

  return (
    <div className={styles.case} data-seen={seen || undefined}>
      <div ref={shelf} className={styles.shelf} dir="rtl" role="img" aria-label={`${t("common.juz")} ${begun ? juz : 0} / 30`}>
        {Array.from({ length: 30 }, (_, i) => {
          const n = i + 1, state = done || (begun && n < juz) ? "read" : begun && n === juz ? "now" : "wait";
          return (
            <span key={n} data-juz={n} data-state={state} className={styles.vol} style={{ ["--i" as string]: i, ["--ht" as string]: `${HEIGHTS[i % 10]}%`, ["--in" as string]: state === "now" ? Math.max(0.04, fill) : 1 }}>
              <span className={styles.spine}><i /><b>{n}</b></span>
            </span>
          );
        })}
      </div>
    </div>
  );
};
