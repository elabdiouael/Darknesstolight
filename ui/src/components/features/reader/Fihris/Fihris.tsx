"use client";

// Fihris l-mushaf: wer9a wa7da fiha kolchi (souwar, ajza2 w a7zab, ba7t f s-soura, l-mofaddala, l-m-dallala). Kat-3awed l-drawer w "Aller à" l-9dam.
import React, { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Bookmark, Check, Heart, Minus, Plus, Search, X } from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import type { Chapter } from "@/services/quran/quranText";
import { SURAHS, getSurah, juzStart } from "@/lib/quran";
import { TOTAL_PAGES, pageOf } from "@/lib/mushafPages";
import { TOTAL_HIZBS, hizbStart } from "@/lib/mushafUnits";
import { openTanwin } from "@/lib/tanwin";
import { useNourHold } from "@/lib/three/useNourHold";
import { useWords } from "@/lib/words";
import { READER_WORDS } from "../words";
import styles from "./Fihris.module.css";

export type FihrisTab = "surahs" | "juz" | "ayat" | "fav" | "marks";
const TABS: FihrisTab[] = ["surahs", "juz", "ayat", "fav", "marks"];
type Pos = { surah: number; ayah: number };

/** Bach l-ba7t f l-ayat ykhdem bla tachkil */
const stripAr = (x: string) => x
  .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, "")
  .replace(/[ٱأإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه");

interface Props {
  tab: FihrisTab | null; onTab: (t: FihrisTab | null) => void;
  here: { surah: number; page: number; juz: number; hizb: number; thumn: number }; mark: Pos | null; /** t-3lam (✓) 3la s-souwar li t9raw */ reading: boolean;
  chapter: Chapter | null; favorites: string[]; highlights: Record<string, string>;
  onSurah: (surah: number, ayah?: number) => void; onPage: (n: number) => void; onJuz: (n: number) => void; onHizb: (n: number) => void; onThumn: (hizb: number, thumn: number) => void;
}

const noopSub = () => () => {};
export const Fihris = (p: Props) => {
  const mounted = useSyncExternalStore(noopSub, () => true, () => false), open = p.tab !== null, { onTab } = p;
  useNourHold(open);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onTab(null); };
    window.addEventListener("keydown", onKey); const prev = document.body.style.overflow; document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [open, onTab]);
  if (!mounted) return null;
  return createPortal(<AnimatePresence>{p.tab && <Sheet key="fihris" {...p} tab={p.tab} />}</AnimatePresence>, document.body);
};

const Sheet = ({ tab, onTab, here, mark, reading, chapter, favorites, highlights, onSurah, onPage, onJuz, onHizb, onThumn }: Props & { tab: FihrisTab }) => {
  const { t, lang, surahName, surahMeaning } = useI18n(), w = useWords(READER_WORDS);
  const [query, setQuery] = useState(""), [word, setWord] = useState(""), [hizb, setHizb] = useState(here.hizb), box = useRef<HTMLDivElement>(null), body = useRef<HTMLDivElement>(null);
  const q = query.trim(), num = /^\d+$/.test(q) ? Number(q) : 0;
  const surahs = useMemo(() => {
    const k = q.toLowerCase(); if (!k) return SURAHS;
    return SURAHS.filter((s) => String(s.id) === k || s.translit.toLowerCase().includes(k) || s.fr.toLowerCase().includes(k) || s.en.toLowerCase().includes(k) || stripAr(s.ar).includes(stripAr(q)));
  }, [q]);
  const found = useMemo(() => {
    const k = word.trim(); if (!k || !chapter) return [];
    if (/^\d+$/.test(k)) return chapter.verses.filter((v) => String(v.id).startsWith(k)).slice(0, 60);
    const ka = stripAr(k), kl = k.toLowerCase(); return chapter.verses.filter((v) => (ka && stripAr(v.text).includes(ka)) || (v.translation ?? "").toLowerCase().includes(kl)).slice(0, 60);
  }, [word, chapter]);
  // Fin 7na daba: kat-ban mn l-lowel. L-clavier kay-t-7ell bo7do ghir f PC.
  useEffect(() => { box.current?.focus({ preventScroll: true }); }, []);
  useEffect(() => {
    const el = body.current; if (!el) return; el.scrollTop = 0; const on = el.querySelector<HTMLElement>("[data-here]"); if (on) el.scrollTop = Math.max(0, on.offsetTop - el.clientHeight * 0.4);
    if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) box.current?.querySelector<HTMLInputElement>("input[data-find]")?.focus({ preventScroll: true });
  }, [tab]);
  const verseRow = (key: string, tone?: string) => { const [s, a] = key.split(":").map(Number), m = getSurah(s); return (
    <li key={key}><button type="button" className={styles.row} onClick={() => onSurah(s, a)}>
      {tone ? <i className={styles.tone} data-tone={tone} aria-hidden /> : <Heart size={18} className={styles.heart} aria-hidden />}
      <span className={styles.name}><strong>{surahName(m)} {a}</strong></span><i className={styles.lead} aria-hidden />{lang !== "ar" && <span className={`quran-text ${styles.ar}`}>{m.ar}</span>}<em>{pageOf(s, a)}</em>
    </button></li>
  ); };
  const marks = Object.entries(highlights);

  return (
    <motion.div className={styles.back} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={() => onTab(null)}>
      <motion.div ref={box} role="dialog" aria-modal="true" aria-label={w("index")} tabIndex={-1} className={styles.sheet} data-paper onMouseDown={(e) => e.stopPropagation()}
        initial={{ opacity: 0, y: 46, rotateX: 14 }} animate={{ opacity: 1, y: 0, rotateX: 0 }} exit={{ opacity: 0, y: 30 }} transition={{ type: "spring", stiffness: 250, damping: 28 }}>
        <span className={styles.edge} aria-hidden />
        <header className={styles.head}>
          <h2>{w("index")}</h2>
          <button type="button" className={styles.x} onClick={() => onTab(null)} aria-label={w("close")}><X size={20} /></button>
        </header>
        <div className={styles.tabs} role="tablist">
          {TABS.map((id) => <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => onTab(id)}>{w(`tab.${id}`)}{id === "fav" && favorites.length > 0 ? ` (${favorites.length})` : id === "marks" && marks.length > 0 ? ` (${marks.length})` : ""}</button>)}
        </div>
        {tab === "surahs" && <form className={styles.find} onSubmit={(e) => { e.preventDefault(); if (num >= 1 && num <= TOTAL_PAGES) onPage(num); else if (surahs[0]) onSurah(surahs[0].id); }}><Search size={18} aria-hidden /><input data-find value={query} onChange={(e) => setQuery(e.target.value)} placeholder={w("find")} aria-label={w("find")} /></form>}
        {tab === "ayat" && <label className={styles.find}><Search size={18} aria-hidden /><input data-find value={word} onChange={(e) => setWord(e.target.value)} placeholder={t("reader.searchAyah")} aria-label={t("reader.searchAyah")} /></label>}

        <div ref={body} className={styles.body}>
          {tab === "surahs" && (
            <>
              {num >= 1 && num <= TOTAL_PAGES && <button type="button" className={styles.jump} onClick={() => onPage(num)}>{w("toPage", { n: num })} <ArrowRight size={18} className={styles.flip} /></button>}
              <ol className={styles.surahs}>
                {surahs.map((s) => { const at = mark?.surah === s.id, done = reading && !!mark && (s.id < mark.surah || (at && mark.ayah >= s.verses)); return (
                  <li key={s.id}><button type="button" className={styles.row} data-here={s.id === here.surah || undefined} onClick={() => onSurah(s.id)}>
                    <span className={styles.star}><b>{s.id}</b></span>
                    <span className={styles.name}><strong>{surahName(s)}</strong><small>{lang === "ar" ? s.translit : surahMeaning(s)}</small></span>
                    {at ? <Bookmark size={16} className={styles.at} aria-hidden /> : done ? <Check size={16} className={styles.done} aria-hidden /> : null}
                    <i className={styles.lead} aria-hidden />{lang !== "ar" && <span className={`quran-text ${styles.ar}`}>{s.ar}</span>}<em>{pageOf(s.id, 1)}</em>
                  </button></li>
                ); })}
              </ol>
              {!surahs.length && !num && <p className={styles.none}>{t("reader.noResult")}</p>}
            </>
          )}
          {tab === "juz" && (
            <>
              <h3>{w("juzHead")}</h3>
              <ol className={styles.juz}>
                {Array.from({ length: 30 }, (_, i) => { const st = juzStart(i + 1); return (
                  <li key={i}><button type="button" data-here={here.juz === i + 1 || undefined} onClick={() => onJuz(i + 1)}><b>{i + 1}</b><span><strong>{surahName(getSurah(st.surah))} {st.ayah}</strong><small>{w("page", { n: pageOf(st.surah, st.ayah) })}</small></span></button></li>
                ); })}
              </ol>
              <h3>{w("thumnHead", { n: hizb })}</h3>
              <div className={styles.thumn}>
                <button type="button" className={styles.step} onClick={() => setHizb((h) => Math.max(1, h - 1))} disabled={hizb <= 1} aria-label={w("hizb", { n: Math.max(1, hizb - 1) })}><Minus size={18} /></button>
                {Array.from({ length: 8 }, (_, i) => <button key={i} type="button" className={styles.cell} data-here={(here.hizb === hizb && here.thumn === i + 1) || undefined} onClick={() => onThumn(hizb, i + 1)} aria-label={`${w("hizb", { n: hizb })}, ${w("thumn", { n: i + 1 })}`}>{i + 1}</button>)}
                <button type="button" className={styles.step} onClick={() => setHizb((h) => Math.min(TOTAL_HIZBS, h + 1))} disabled={hizb >= TOTAL_HIZBS} aria-label={w("hizb", { n: Math.min(TOTAL_HIZBS, hizb + 1) })}><Plus size={18} /></button>
              </div>
              <h3>{w("hizbHead")}</h3>
              <div className={styles.hizb}>
                {Array.from({ length: TOTAL_HIZBS }, (_, i) => { const st = hizbStart(i + 1); return <button key={i} type="button" className={styles.cell} data-here={here.hizb === i + 1 || undefined} title={`${surahName(getSurah(st.surah))} ${st.ayah}`} aria-label={w("hizb", { n: i + 1 })} onClick={() => onHizb(i + 1)}>{i + 1}</button>; })}
              </div>
            </>
          )}
          {tab === "ayat" && (
            <ul className={styles.found}>
              {word.trim() && !found.length && <li className={styles.none}>{t("reader.noResult")}</li>}
              {found.map((v) => <li key={v.id}><button type="button" onClick={() => onSurah(here.surah, v.id)}><span className={styles.star}><b>{v.id}</b></span><span><span className="quran-text" dir="rtl">{openTanwin(v.text)}</span>{v.translation && <small>{v.translation}</small>}</span></button></li>)}
            </ul>
          )}
          {tab === "fav" && (favorites.length ? <ul className={styles.surahs}>{favorites.map((f) => verseRow(f))}</ul> : <p className={styles.none}>{t("reader.noFav")}</p>)}
          {tab === "marks" && (marks.length ? <ul className={styles.surahs}>{marks.map(([k, c]) => verseRow(k, c))}</ul> : <p className={styles.none}>{t("reader.noMarks")}</p>)}
        </div>
      </motion.div>
    </motion.div>
  );
};
