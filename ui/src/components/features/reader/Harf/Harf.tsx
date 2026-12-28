"use client";

// Ta7t l-ktab: wra9 l-mushaf mn l-7afa (3D, lib/three/harf.ts). Jerr -> kat-chouf s-sef7a w s-soura, w mli t-telle9 kat-mchi liha. Bla 3D: ster d l-ajza2 (CSS).
import React, { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import { Table3D } from "@/components/three/Table3D/Table3D";
import { getSurah, juzOf, juzStart } from "@/lib/quran";
import { TOTAL_PAGES, pageOf, pageStart } from "@/lib/mushafPages";
import { haptic } from "@/lib/motion/haptics";
import { useWords } from "@/lib/words";
import { READER_WORDS } from "../words";
import styles from "./Harf.module.css";

const STARTS = Array.from({ length: 30 }, (_, i) => { const s = juzStart(i + 1); return pageOf(s.surah, s.ayah); });
const loadScene = () => import("@/lib/three/harf").then((m) => m.makeHarf);
interface Props { page: number; to: number; mark: number; markJuz: number; atStart: boolean; atEnd: boolean; onGo: (page: number) => void; onTurn: (d: number) => void; prevLabel: string; nextLabel: string; inputLabel: string }

export const Harf = ({ page, to, mark, markJuz, atStart, atEnd, onGo, onTurn, prevLabel, nextLabel, inputLabel }: Props) => {
  const { surahName, lang } = useI18n(), dir = lang === "ar" ? "rtl" : "ltr", w = useWords(READER_WORDS), [over, setOver] = useState(0);
  const at = over || page, st = pageStart(at), juz = juzOf(st.surah, st.ayah), go = (n: number) => { setOver(0); if (n >= 1 && n <= TOTAL_PAGES) { haptic("tap"); onGo(n); } };
  const onEvent = (name: string, v: number) => { if (name === "page") setOver(v); else if (name === "tap:page") go(v); else if (name === "drop") { if (v && over) go(over); else setOver(0); } };
  return (
    <nav className={styles.harf} dir="rtl">
      <button type="button" className={styles.turn} disabled={atStart} onClick={() => onTurn(-1)} aria-label={prevLabel} title={prevLabel}><ChevronRight size={26} /></button>
      <div className={styles.mid}>
        <p className={styles.where} dir={dir} data-over={over ? "" : undefined} aria-live="off"><strong>{!over && to > page ? w("pages", { a: page, b: to }) : w("page", { n: at })}</strong><span>{surahName(getSurah(st.surah))}, {w("juz", { n: juz })}</span></p>
        <div className={styles.box}>
          <Table3D load={loadScene} data={{ page, mark, juz: juzOf(pageStart(page).surah, pageStart(page).ayah), starts: STARTS }} memoKey="ltd.tawla.harf" className={styles.table} onEvent={onEvent}>
            <div className={styles.flat}>
              {STARTS.map((pg, i) => <i key={i} style={{ flexGrow: (STARTS[i + 1] ?? TOTAL_PAGES + 1) - pg }} data-s={i + 1 < juz ? "past" : i + 1 === juz ? "here" : undefined} data-cp={i + 1 === markJuz || undefined}><b>{i + 1}</b></i>)}
              <span className={styles.thumb} style={{ left: `${100 - ((at - 1) / (TOTAL_PAGES - 1)) * 100}%` }} />
            </div>
          </Table3D>
          <input type="range" min={1} max={TOTAL_PAGES} step={1} value={at} aria-label={inputLabel} aria-valuetext={`${w("page", { n: at })}, ${surahName(getSurah(st.surah))}`} onChange={(e) => setOver(Number(e.target.value))} onPointerUp={() => { if (over) go(over); }} onKeyUp={() => { if (over) go(over); }} onBlur={() => setOver(0)} />
        </div>
        <p className={styles.hint} dir={dir}>{w("riffle")}</p>
      </div>
      <button type="button" className={styles.turn} disabled={atEnd} onClick={() => onTurn(1)} aria-label={nextLabel} title={nextLabel}><ChevronLeft size={26} /></button>
    </nav>
  );
};
