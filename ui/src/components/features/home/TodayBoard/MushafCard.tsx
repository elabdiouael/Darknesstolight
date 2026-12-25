"use client";

// Khatma: mushaf 3D m-7loul 3la s-sef7a li wsselti liha (n-nass l-7a9i9i), w 7daha smiyt l-khatma kima ktebha l-user.
import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { View3D } from "@/components/three/View3D/View3D";
import { useI18n } from "@/i18n/I18nProvider";
import { useFx } from "@/lib/fxPrefs";
import { usePerf } from "@/lib/perf";
import { TOTAL_PAGES, pageOf } from "@/lib/mushafPages";
import { getSurah, globalIndex } from "@/lib/quran";
import { openTanwin } from "@/lib/tanwin";
import { fetchChapter } from "@/services/quran/quranText";
import { HomeData } from "../useHomeData";
import { FlatBook } from "./Flats";
import { usePhone } from "./usePhone";
import styles from "./TodayBoard.module.css";

const loadBook = () => import("@/lib/three/today/book").then((m) => m.makeBook);

/** Nass l-aya li wsselti liha. Twila bezzaf (> 260 7erf) -> null: aya ma kat-t9esse3-ch (kat-ban kamla f l-mushaf li 7daha) */
const useAyah = (surah?: number, ayah?: number) => {
  const [got, setGot] = useState<{ key: string; text: string } | null>(null);
  const key = `${surah}:${ayah}`;
  useEffect(() => {
    if (!surah || !ayah) return;
    let alive = true;
    fetchChapter(surah, "ar")
      .then((c) => { const v = c.verses.find((x) => x.id === ayah); if (alive && v) setGot({ key: `${surah}:${ayah}`, text: openTanwin(v.text) }); })
      .catch(() => { /* bla réseau: ghir s-stoura */ });
    return () => { alive = false; };
  }, [surah, ayah]);
  return got && got.key === key && got.text.length <= 260 ? got.text : null;
};

export const MushafCard = ({ data }: { data: HomeData }) => {
  const { t, lang, dir, surahName } = useI18n();
  const { khatma, khatmaHref, progress } = data, phone = usePhone();
  const s = khatma && getSurah(khatma.currentSurah), text = useAyah(khatma?.currentSurah, khatma?.currentAyah);
  const mine = khatma ? pageOf(khatma.currentSurah, khatma.currentAyah) : 1;
  // T-telwi9 f l-mushaf: b3d 3la s-sef7a dyalek (0 = hiya). Ma kay-beddel walo f l-khatma.
  const [leaf, setLeaf] = useState({ of: mine, by: 0 }), by = leaf.of === mine ? leaf.by : 0;
  const right = mine % 2 ? mine : mine - 1, page = Math.min(TOTAL_PAGES - 1, Math.max(1, right + by * 2));
  const turn = (d: number) => setLeaf({ of: mine, by: Math.max((1 - right) / 2, Math.min((TOTAL_PAGES - 1 - right) / 2, by + d)) });
  const rtl = dir === "rtl", mark = khatma ? globalIndex(khatma.currentSurah, khatma.currentAyah) : 0;
  const { tier } = usePerf(), { bg } = useFx();

  // Clic 3la s-sef7a l-iser = l-jaya, l-imin = li fatet (b7al l-mushaf); swipe f tilifoun
  const grab = useRef<{ x: number; y: number } | null>(null);
  const down = (e: React.PointerEvent) => { grab.current = { x: e.clientX, y: e.clientY }; };
  const up = (e: React.PointerEvent) => {
    const g = grab.current; grab.current = null; if (!g) return;
    const dx = e.clientX - g.x, dy = e.clientY - g.y;
    if (Math.abs(dx) > 34 && Math.abs(dx) > Math.abs(dy) * 1.3) { turn(dx > 0 ? 1 : -1); return; }
    if (Math.abs(dx) + Math.abs(dy) > 8) return;
    const b = e.currentTarget.getBoundingClientRect(); turn(e.clientX - b.left < b.width / 2 ? 1 : -1);
  };

  return (
    <div className={styles.mushaf} data-card data-empty={khatma ? undefined : ""}>
      <View3D
        load={loadBook} className={styles.mushafView}
        data={{ page, mark, read: progress / 100, at: phone ? 0.5 : rtl ? 0.67 : 0.33, fill: phone }}
      >
        <FlatBook page={page} mark={mark} surah={s ? s.ar : "ٱقْرَأْ"} real={tier === "low" || !bg} />
      </View3D>
      <div className={styles.leaves} dir="ltr" onPointerDown={down} onPointerUp={up} onPointerCancel={() => { grab.current = null; }} aria-hidden />
      <div className={styles.pager} dir="ltr">
        <button type="button" onClick={() => turn(1)} disabled={page >= TOTAL_PAGES - 1} aria-label={t("reader.nextPage")}><ChevronLeft size={20} aria-hidden /></button>
        <span dir={dir} aria-live="polite">{t("home.book.page", { n: by || !khatma ? `${page}-${page + 1}` : mine, total: TOTAL_PAGES })}</span>
        <button type="button" onClick={() => turn(-1)} disabled={page <= 1} aria-label={t("reader.prevPage")}><ChevronRight size={20} aria-hidden /></button>
      </div>
      <div className={styles.mushafTxt}>
        <strong>{khatma ? khatma.title : t("home.noKhatma")}</strong>
        {khatma && s ? (
          <>
            <span className={styles.where}>{surahName(s)}{lang === "ar" ? "،" : ","} {t("common.ayah").toLowerCase()} {khatma.currentAyah}</span>
            {text && <p className={`quran-text ${styles.nowAyah}`} lang="ar">{text}</p>}
            <span className={styles.bar} dir={dir}><i style={{ width: `${Math.max(1.5, progress)}%` }} /></span>
            <span className={styles.pct} dir="ltr">{Math.floor(progress)}<small>%</small></span>
          </>
        ) : <span className={styles.where}>{t("home.empty.text")}</span>}
        <Link href={khatmaHref} className={styles.go}>{khatma ? t("home.continue") : t("home.new")} <ArrowRight size={17} aria-hidden /></Link>
      </div>
    </div>
  );
};
