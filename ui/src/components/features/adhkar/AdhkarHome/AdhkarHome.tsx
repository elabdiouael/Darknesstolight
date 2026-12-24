"use client";

// Page /adhkar = sebha: l-imam (wird dyal had s-sa3a), l-osbou3 b 7 7ebbat, w kol catégorie 7ebba f l-khit
// (SebhaString), mn b3d bibliothèque, misbaha w favoris.
import React, { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Heart, LayoutGrid, Library, Plus, UserRound } from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import { ADHKAR, AdhkarCategory, Dhikr, pick } from "@/lib/adhkar";
import { useAdhkarFavorites, useAdhkarProgress } from "@/lib/adhkarStore";
import { CustomCategory, useAllCategories, useCustomAdhkar } from "@/lib/adhkarCustom";
import { CountUp } from "@/components/common/Motion/Motion";
import { AdhkarNow } from "../AdhkarNow/AdhkarNow";
import { Misbaha } from "../Misbaha/Misbaha";
import { AdhkarLibrary } from "../AdhkarLibrary/AdhkarLibrary";
import { SebhaString } from "../SebhaString/SebhaString";
import { CategoryEditor } from "../CategoryEditor/CategoryEditor";
import styles from "./AdhkarHome.module.css";

type Tab = "categories" | "library" | "mine";

const EASE = [0.22, 1, 0.36, 1] as const;

export const AdhkarHome = () => {
  const { t, lang } = useI18n();
  const progress = useAdhkarProgress();
  const fav = useAdhkarFavorites();
  const custom = useCustomAdhkar();
  const all = useAllCategories();
  const [tab, setTab] = useState<Tab>("categories");
  const [editor, setEditor] = useState<{ open: boolean; initial: CustomCategory | null; seed: Dhikr | null }>({ open: false, initial: null, seed: null });
  const openNew = (seed: Dhikr | null = null) => setEditor({ open: true, initial: null, seed });
  const openEdit = (c: CustomCategory) => setEditor({ open: true, initial: c, seed: null });
  const maxWeek = Math.max(1, ...progress.week.map((w) => w.value));
  const locale = lang === "ar" ? "ar-MA" : lang === "en" ? "en-GB" : "fr-FR";

  const facts = [
    { value: progress.todayTotal, label: t("adhkar.stat.today") },
    { value: progress.streak, label: t("adhkar.stat.streak") },
    { value: progress.completedToday, label: t("adhkar.stat.done"), suffix: `/${ADHKAR.length}` },
    { value: progress.lifetime, label: t("adhkar.stat.lifetime") },
  ];

  const favItems = fav.list.map((k) => {
    const [c, i] = k.split(":");
    const cat = all.find((x) => x.id === c);
    const idx = cat?.items.findIndex((d) => d.id === i) ?? -1;
    return cat && idx >= 0 ? { cat, item: cat.items[idx], idx } : null;
  }).filter(Boolean) as { cat: AdhkarCategory; item: Dhikr; idx: number }[];

  const TABS: { id: Tab; icon: React.ElementType; label: string; count?: number }[] = [
    { id: "categories", icon: LayoutGrid, label: t("adhkar.categories"), count: all.length },
    { id: "library", icon: Library, label: t("library.title"), count: all.reduce((n, c) => n + c.items.length, 0) },
    { id: "mine", icon: UserRound, label: t("custom.mineTab"), count: custom.list.length },
  ];

  return (
    <div className={styles.page} data-flow>
      {/* ===== Hero: l-3onwan w l-imam dyal s-sebha ===== */}
      <section className={styles.hero} data-hero data-bare>
        <div className={styles.heroTxt}>
          <h1 className={styles.title}>{t("adhkar.title")}</h1>
          <p className={`quran-text ${styles.kicker}`}>فَاذْكُرُونِي أَذْكُرْكُمْ</p>
          <p className={styles.sub}>{t("adhkar.subtitle")}</p>
        </div>
        <AdhkarNow />
      </section>

      {/* ===== L-osbou3 = 7 7ebbat (l-9add = ch7al d dhikr), w l-ar9am 7dahom ===== */}
      <section className={styles.tally} data-bare>
        <ol className={styles.week} aria-label={t("adhkar.week")}>
          {progress.week.map((w) => (
            <li key={w.date} data-today={w.date === progress.today || undefined} data-on={w.value > 0 || undefined} title={`${w.value}`}>
              <i style={{ ["--s" as string]: (0.34 + (w.value / maxWeek) * 0.66).toFixed(2) }} />
              <small>{new Date(`${w.date}T12:00:00`).toLocaleDateString(locale, { weekday: "short" })}</small>
            </li>
          ))}
        </ol>
        <dl className={styles.facts}>
          {facts.map((f) => <div key={f.label}><dd><CountUp value={f.value} />{f.suffix && <small>{f.suffix}</small>}</dd><dt>{f.label}</dt></div>)}
        </dl>
      </section>

      {/* ===== Tabs: catégories / bibliothèque / dyali ===== */}
      <section>
        <div className={styles.tabs} role="tablist" data-bare>
          {TABS.map((tb) => (
            <button key={tb.id} role="tab" aria-selected={tab === tb.id} className={`${styles.tab} ${tab === tb.id ? styles.tabOn : ""}`} onClick={() => setTab(tb.id)}>
              {tab === tb.id && <motion.span layoutId="adhkarTab" className={styles.tabPill} transition={{ type: "spring", stiffness: 380, damping: 32 }} />}
              <span className={styles.tabInner}><tb.icon size={16} /> {tb.label} <small>{tb.count}</small></span>
            </button>
          ))}
        </div>

        <AnimatePresence mode="wait">
          <motion.div key={tab} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3, ease: EASE }}>
            {tab === "categories" && <SebhaString cats={[...ADHKAR, ...custom.list]} onEdit={openEdit} onNew={() => openNew()} />}
            {tab === "library" && <AdhkarLibrary onCreateWith={(d) => openNew(d)} />}
            {tab === "mine" && (
              custom.list.length === 0 ? (
                <div className={`glass-panel ${styles.mineEmpty}`}>
                  <span className={`quran-text ${styles.mineAr}`}>وَاذْكُر رَّبَّكَ كَثِيرًا</span>
                  <p>{t("custom.empty")}</p>
                  <button className="btn-gold" onClick={() => openNew()}><Plus size={16} /> {t("custom.new")}</button>
                </div>
              ) : (
                <SebhaString cats={custom.list} onEdit={openEdit} onNew={() => openNew()} />
              )
            )}
          </motion.div>
        </AnimatePresence>
      </section>

      <Misbaha />

      {/* ===== Favoris ===== */}
      <section>
        <h2 className={styles.h2}><Heart size={20} /> {t("adhkar.favorites")}</h2>
        {favItems.length === 0 ? (
          <p className={`glass-panel ${styles.empty}`}>{t("adhkar.favorites.empty")}</p>
        ) : (
          <div className={styles.favs} data-lands="swing">
            {favItems.map(({ cat, item, idx }) => (
              <Link key={`${cat.id}:${item.id}`} href={`/adhkar/${cat.id}?i=${idx}`} className={`glass-panel fx-card ${styles.fav}`} data-fx-flat style={{ ["--h" as string]: cat.hue }}>
                <span className={styles.favCat}>{pick(cat.title, lang)} · ×{item.count}</span>
                <p className="quran-text">{item.ar}</p>
              </Link>
            ))}
          </div>
        )}
      </section>

      <CategoryEditor open={editor.open} initial={editor.initial} seed={editor.seed}
        onClose={() => setEditor((e) => ({ ...e, open: false }))}
        onSave={custom.save} onDelete={custom.remove} />
    </div>
  );
};
