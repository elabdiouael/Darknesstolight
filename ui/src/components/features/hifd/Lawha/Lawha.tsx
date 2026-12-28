"use client";

// Lo7a dyal l-msid b CSS: katban 9bel ma y-wjed l-lou7 3D (lib/three/lou7a.ts), w dima bla WebGL. L-kelmat kay-tkettbou wa7da b wa7da.
import React, { useRef } from "react";
import type { Verse } from "@/services/quran/quranText";
import type { Sabaq } from "@/services/api/khatmaService";
import { getSurah, toArabicDigits } from "@/lib/quran";
import { wordsOf } from "@/lib/mushafPaint";
import { useSeen } from "@/components/features/home/useSeen";
import styles from "./Lawha.module.css";

export const Lawha = ({ sabaq, verses }: { sabaq: Sabaq | null; verses: Verse[] | null }) => {
  const board = useRef<HTMLDivElement>(null);
  const seen = useSeen(board, 0.25);
  const words = (verses ?? []).flatMap((v) => [...wordsOf(v.text).map((w, i) => ({ k: `${v.id}-${i}`, w, end: false })), { k: `${v.id}-e`, w: toArabicDigits(v.id), end: true }]);
  const size = words.length > 90 ? "s" : words.length > 45 ? "m" : "l";

  return (
    <div ref={board} className={styles.board} data-seen={(seen && words.length > 0) || undefined}>
      <span className={styles.hole} aria-hidden />
      <div className={styles.clay} data-paper>
        <span className={styles.band} aria-hidden />
        {sabaq ? (
          <>
            <h2 className="quran-text">سُورَةُ {getSurah(sabaq.surah).ar}</h2>
            <p className={`quran-text ${styles.ink}`} data-size={size} dir="rtl">
              {words.length ? words.map((x, i) => (
                <React.Fragment key={x.k}><span className={x.end ? styles.num : undefined} style={{ ["--i" as string]: Math.min(i, 70) }}>{x.w}</span>{" "}</React.Fragment>
              )) : <span className={styles.wait} aria-hidden />}
            </p>
          </>
        ) : <p className={`quran-text ${styles.ink}`} data-size="l" dir="rtl">وَرَتِّلِ ٱلْقُرْءَانَ تَرْتِيلًا</p>}
      </div>
    </div>
  );
};
