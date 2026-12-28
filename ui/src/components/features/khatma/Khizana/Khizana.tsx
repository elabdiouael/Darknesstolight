"use client";

// Khizana 3D: 30 joz2 d l-khatma li f l-9eddam d l-vitrina, f 30 mjelled, w 7daha chno khassek ta3ref 3la l-joz2. Bla 3D: Rabaa (CSS) f blasstha.
import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, ChevronLeft, ChevronRight, Library, X } from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import type { Khatma } from "@/services/api/khatmaService";
import { Table3D } from "@/components/three/Table3D/Table3D";
import { getSurah } from "@/lib/quran";
import { juzSpan, khatmaPlace } from "@/lib/khatmaPace";
import { quranHref, setQuranGoto } from "@/lib/quranGoto";
import { haptic } from "@/lib/motion/haptics";
import { useWords } from "@/lib/words";
import { Rabaa } from "../Rabaa/Rabaa";
import { KHIZANA_WORDS } from "./words";
import styles from "./Khizana.module.css";

/** Al-Muzzammil 4 (akhir l-aya), nefs l-7orouf d quran-json */
const LINE = "وَرَتِّلِ ٱلۡقُرۡءَانَ تَرۡتِيلًا";
const loadScene = () => import("@/lib/three/khizana").then((m) => m.makeKhizana);

export const Khizana = ({ khatma }: { khatma: Khatma | undefined }) => {
  const { t, surahName, formatDate } = useI18n(), w = useWords(KHIZANA_WORDS);
  const [chosen, setChosen] = useState({ of: 0, n: 0 }), id = khatma?.id ?? 0, sel = chosen.of === id ? chosen.n : 0, at = khatmaPlace(khatma), started = at.pct > 0, setSel = (n: number) => setChosen({ of: id, n });
  const open = (n: number) => { haptic("tap"); setSel(sel === n || n < 1 || n > 30 ? 0 : n); };
  const step = (d: number) => { haptic("tick"); setSel(((sel - 1 + d + 30) % 30) + 1); };
  const onEvent = (name: string, v: number) => { if (name === "tap:juz") open(v); else if (name === "tap:") setSel(0); };
  const span = sel ? juzSpan(sel) : null, state = !sel ? "" : at.done || sel < at.juz ? "read" : sel === at.juz && started ? "now" : "wait", read = at.done ? 30 : started ? at.juz - 1 : 0;
  const place = (s: { surah: number; ayah: number }) => `${surahName(getSurah(s.surah))} ${s.ayah}`;

  return (
    <section className={styles.hero} aria-label={w("title")}>
      <div className={styles.case} data-bare data-no-wind data-reveal-off>
        <Table3D load={loadScene} data={{ juz: started ? at.juz : 0, fill: at.fill, done: at.done, sel, line: LINE }} memoKey="ltd.tawla.khizana" className={styles.table} onEvent={onEvent}>
          <div className={styles.flat}><Rabaa khatma={khatma} /></div>
        </Table3D>
      </div>

      <header className={styles.head} data-bare>
        <h2 className={styles.title}>{w("title")}</h2>
        {khatma && <p className={styles.soft} dir="auto">{khatma.title}</p>}
      </header>

      <div className={styles.info} data-bare aria-live="polite">
        {sel && span ? (
          <div key={`j${sel}`} className={styles.panel}>
            <div className={styles.juzHead}>
              <button type="button" className="icon-btn" onClick={() => step(-1)} aria-label={w("prev")}><ChevronLeft size={19} className={styles.flip} /></button>
              <strong>{w("juz", { n: sel })}</strong>
              <button type="button" className="icon-btn" onClick={() => step(1)} aria-label={w("next")}><ChevronRight size={19} className={styles.flip} /></button>
              <button type="button" className={`icon-btn ${styles.close}`} onClick={() => setSel(0)} aria-label={w("close")}><X size={18} /></button>
            </div>
            <p className={styles.line}>{w("from", { a: place(span.from), b: place(span.to) })}</p>
            <p className={styles.soft}>{w("pages", { a: span.pages[0], b: span.pages[1] })} <span data-state={state}>{w(`state.${state}` as "state.read", { p: Math.round(at.fill * 100) })}</span></p>
            {state === "now" && khatma
              ? <Link href={`/khatma/${khatma.id}`} className="btn-gold">{t("home.continue")} <ArrowRight size={17} className={styles.flip} /></Link>
              : <Link href={quranHref(span.from.surah, span.from.ayah)} onClick={() => setQuranGoto(span.from.surah, span.from.ayah)} className="btn-gold"><BookOpen size={17} /> {w("read")}</Link>}
          </div>
        ) : (
          <div key="all" className={styles.panel}>
            <p className={styles.count}><strong>{read}</strong> {w("count")}</p>
            {khatma && (
              <ul className={styles.facts}>
                <li>{khatma.completed ? w("done") : `${w("juz", { n: at.juz })}, ${w("page", { n: at.page })}`}</li>
                {!khatma.completed && <li>{w("wird", { n: at.wird })}</li>}
                {at.end && <li>{w("end", { d: formatDate(at.end) })}</li>}
              </ul>
            )}
            <button type="button" className={styles.explore} onClick={() => open(at.juz || 1)}><Library size={17} /> {w("explore")}<small>{w("hint")}</small></button>
          </div>
        )}
      </div>
    </section>
  );
};
