"use client";

// "L-7it d l-alwa7": 114 lou7 sghir, kol soura b lou7ha li kay-byed 3la 9ed ma 7fedti. Lemsa: soura f l-programme -> t-t7el f l-liste, soura jdida -> t-zad.
import React from "react";
import { useI18n } from "@/i18n/I18nProvider";
import type { HifdSurah } from "@/services/api/khatmaService";
import { SURAHS, getSurah } from "@/lib/quran";
import { useWords } from "@/lib/words";
import { HIFD_WORDS } from "../words";
import styles from "./Souwar.module.css";

const part = (h: HifdSurah | undefined) => (h ? Math.min(1, h.count / getSurah(h.surah).verses) : 0);
const look = (p: number) => ({ "data-look": p >= 1 ? "full" : p >= 0.62 ? "most" : p > 0 ? "some" : undefined, style: { ["--p" as string]: p > 0 ? Math.max(0.08, p) : 0 } });

export const MiniLou7 = ({ item }: { item: HifdSurah }) => { const p = part(item); return <span className={`${styles.lou7} ${styles.big}`} {...look(p)}><i aria-hidden /><b>{Math.floor(p * 100)}%</b></span>; };

export const SouwarWall = ({ surahs, onPick }: { surahs: HifdSurah[]; onPick: (surah: number, has: boolean) => void }) => {
  const { surahName } = useI18n(), w = useWords(HIFD_WORDS), by = new Map(surahs.map((h) => [h.surah, h]));
  return (
    <div className={styles.wall} data-bare data-reveal-off>
      {SURAHS.map((s) => {
        const h = by.get(s.id), p = part(h), name = surahName(s), label = h ? w("tablet", { name, p: Math.floor(p * 100) }) : w("bare", { name });
        return <button key={s.id} type="button" className={styles.lou7} {...look(p)} data-due={(h?.due ?? 0) > 0 || undefined} title={label} aria-label={label} onClick={() => onPick(s.id, !!h)}><i aria-hidden /><b>{s.id}</b></button>;
      })}
    </div>
  );
};
