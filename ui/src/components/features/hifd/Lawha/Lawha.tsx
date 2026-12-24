"use client";

// Lo7a dyal l-msid: dars l-yawm mektoub b s-smagh 3la l-7cheb. L-kelmat kay-tkettbou wa7da b wa7da (merra wa7da).
import React, { useEffect, useRef, useState } from "react";
import { Mic, Pause, Play } from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import { HifdToday } from "@/services/api/khatmaService";
import { fetchChapter, Verse } from "@/services/quran/quranText";
import { getSurah } from "@/lib/quran";
import { useSeen } from "@/components/features/home/useSeen";
import styles from "./Lawha.module.css";

interface Props { sabaq: HifdToday["sabaq"]; playing: boolean; onListen: () => void; onRecite: () => void }

const digits = (n: number) => String(n).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[+d]);

export const Lawha = ({ sabaq, playing, onListen, onRecite }: Props) => {
  const { t, lang, surahName } = useI18n();
  const board = useRef<HTMLDivElement>(null);
  const seen = useSeen(board, 0.25);
  const [verses, setVerses] = useState<Verse[] | null>(null);
  const surah = sabaq?.surah, from = sabaq?.fromAyah ?? 0, to = sabaq?.toAyah ?? 0;
  useEffect(() => {
    if (!surah) return;
    let alive = true;
    fetchChapter(surah, lang).then((c) => { if (alive) setVerses(c.verses.filter((v) => v.id >= from && v.id <= to)); }).catch(() => { /* offline: l-lo7a kat-b9a b smiyt s-soura */ });
    return () => { alive = false; };
  }, [surah, from, to, lang]);

  const words = (verses ?? []).flatMap((v) => [...v.text.split(" ").map((w, i) => ({ k: `${v.id}-${i}`, w, end: false })), { k: `${v.id}-e`, w: digits(v.id), end: true }]);
  const size = words.length > 90 ? "s" : words.length > 45 ? "m" : "l";

  return (
    <section className={styles.wrap} aria-label={t("hifd.sabaq")}>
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
      <div className={styles.foot} data-bare>
        {sabaq ? (
          <>
            <p><strong>{surahName(getSurah(sabaq.surah))} {from === to ? from : `${from} – ${to}`}</strong> {t("hifd.sabaq.desc", { n: to - from + 1 })}</p>
            <div className={styles.btns}>
              <button type="button" className="btn-ghost" onClick={onListen}>{playing ? <Pause size={17} /> : <Play size={17} />} {t("hifd.sabaq.listen")}</button>
              <button type="button" className="btn-gold" onClick={onRecite}><Mic size={17} /> {t("hifd.sabaq.tasmia")}</button>
            </div>
          </>
        ) : <p>{t("hifd.sabaq.none")}</p>}
      </div>
    </section>
  );
};
