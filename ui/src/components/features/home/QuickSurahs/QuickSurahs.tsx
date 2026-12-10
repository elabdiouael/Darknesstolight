"use client";

// Accès rapide l-4 souwar dyal kol nhar (Al-Mulk, Yasin, Al-Waqi'a, Ad-Duha):
//  - <QuickSurahsShelf />: 4 "mi7rab" f l-accueil, kol wa7ed kaydi l-Mushaf nichan
//  - <QuickSurahsButton />: bouton f l-hero kayfte7 choix (Sheet) w mn ba3d l-Mushaf
// Kolchi CSS (transform/opacity), bla canvas.
import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, BookOpenText, Moon, Heart, Sparkles, Sunrise } from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import { DictKey } from "@/i18n/dictionaries";
import { getSurah } from "@/lib/quran";
import { Sheet } from "@/components/common/Sheet/Sheet";
import { quranHref, setQuranGoto } from "@/lib/quranGoto";
import styles from "./QuickSurahs.module.css";

/** Kol sourate b lon dyalha (hue) w icône dyal l-wa9t dyalha */
export const QUICK_SURAHS: { id: number; hue: number; icon: React.ElementType }[] = [
  { id: 67, hue: 228, icon: Moon },
  { id: 36, hue: 152, icon: Heart },
  { id: 56, hue: 272, icon: Sparkles },
  { id: 93, hue: 38, icon: Sunrise },
];


/** Najma d 8 dyal r-ra9m (rub el hizb) */
const Star8 = ({ n }: { n: number }) => (
  <span className={styles.star} aria-hidden>
    <svg viewBox="0 0 100 100">
      <rect x="18" y="18" width="64" height="64" rx="3" />
      <rect x="18" y="18" width="64" height="64" rx="3" transform="rotate(45 50 50)" />
    </svg>
    <b>{n}</b>
  </span>
);

/** Raf dyal l-accueil: 4 mi7rab */
export const QuickSurahsShelf = () => {
  const { t, surahName, surahMeaning } = useI18n();
  return (
    <section className={styles.shelfWrap}>
      <div className={styles.head}>
        <div>
          <h2 className={styles.h2}>{t("home.quick.title")}</h2>
          <p className={styles.sub}>{t("home.quick.sub")}</p>
        </div>
      </div>
      <div className={styles.shelf} data-stagger>
        {QUICK_SURAHS.map(({ id, hue, icon: Icon }) => {
          const s = getSurah(id);
          return (
            <Link key={id} href={quranHref(id)} onClick={() => setQuranGoto(id)} className={`fx-card ${styles.arch}`} style={{ ["--h" as string]: hue }}>
              <span className={styles.archGlow} aria-hidden />
              <span className={styles.archLine} aria-hidden />
              <span className={styles.when}><Icon size={13} /> {t(`home.quick.when.${id}` as DictKey)}</span>
              <span className={`quran-text ${styles.archAr}`}>{s.ar}</span>
              <span className={styles.archName}>{surahName(s)}</span>
              <small className={styles.archMeaning}>{surahMeaning(s)} · {t("home.quick.verses", { n: s.verses })}</small>
              <span className={styles.archRead}><BookOpenText size={15} /> {t("home.quick.read")} <ArrowRight size={14} className={styles.flip} /></span>
            </Link>
          );
        })}
      </div>
    </section>
  );
};

/** Bouton dyal l-hero: kayfte7 l-ikhtiyar, w l-ikhtiyar kaydi l-Mushaf */
export const QuickSurahsButton = () => {
  const { t, surahName, surahMeaning } = useI18n();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const go = (id: number) => { setQuranGoto(id); setOpen(false); router.push(quranHref(id)); };

  return (
    <>
      <button type="button" className={`btn-ghost ${styles.trigger}`} onClick={() => setOpen(true)} aria-haspopup="dialog">
        <span className={styles.orbit} aria-hidden>
          {QUICK_SURAHS.map(({ id, hue }) => <i key={id} style={{ ["--h" as string]: hue }} />)}
        </span>
        {t("home.quick.btn")}
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} label={t("home.quick.pick")}>
        <div className={styles.pick}>
          <h3 className={styles.pickTitle}>{t("home.quick.pick")}</h3>
          <div className={styles.pickList}>
            {QUICK_SURAHS.map(({ id, hue, icon: Icon }) => {
              const s = getSurah(id);
              return (
                <button key={id} type="button" className={styles.row} style={{ ["--h" as string]: hue }} onClick={() => go(id)}>
                  <Star8 n={id} />
                  <span className={styles.rowTxt}>
                    <strong>{surahName(s)} <em>· {surahMeaning(s)}</em></strong>
                    <small>{t(`home.quick.v.${id}` as DictKey)}</small>
                    <span className={styles.rowMeta}>
                      <i><Icon size={12} /> {t(`home.quick.when.${id}` as DictKey)}</i>
                      <i>{t("home.quick.verses", { n: s.verses })}</i>
                    </span>
                  </span>
                  <span className={`quran-text ${styles.rowAr}`}>{s.ar}</span>
                  <span className={styles.rowGo}><ArrowRight size={16} className={styles.flip} /></span>
                </button>
              );
            })}
          </div>
        </div>
      </Sheet>
    </>
  );
};
