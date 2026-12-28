"use client";

// Page /adhkar.
//   - Sebha 3D (lib/three/adhkar/strand.ts): kol tasnif = 7ebba d zjaj fiha denya dyalo. Sba3 = kat-dewwer s-sebha, lamsa 3la li 9eddamek = kat-dkhol
//   - Dekka: smiyt l-werd, ch7al b9a, w "bda". Mn b3d: kol l-3awalim (dkhla sri3a), bibliothèque, dyali, l-osbou3, misbaha, favoris
import React, { useCallback, useRef, useState, ViewTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Check, ChevronLeft, ChevronRight, Clock, Heart, LayoutGrid, Library, Pencil, Plus, UserRound } from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import { ADHKAR, AdhkarCategory, Dhikr, L3, pick, suggestedCategory } from "@/lib/adhkar";
import { useAdhkarFavorites, useAdhkarProgress } from "@/lib/adhkarStore";
import { CustomCategory, isCustom, useAllCategories, useCustomAdhkar } from "@/lib/adhkarCustom";
import { haptic } from "@/lib/motion/haptics";
import { CountUp } from "@/components/common/Motion/Motion";
import { Inset, Scene } from "@/components/three/Scene/Scene";
import { useClaim } from "@/components/three/Scene/useClaim";
import theme from "@/components/common/Theme/theme.module.css";
import { Misbaha } from "../Misbaha/Misbaha";
import { AdhkarLibrary } from "../AdhkarLibrary/AdhkarLibrary";
import { Denya } from "../Denya/Denya";
import { CategoryEditor } from "../CategoryEditor/CategoryEditor";
import styles from "./AdhkarHome.module.css";

const loadStrand = () => import("@/lib/three/adhkar/strand").then((m) => m.makeStrand);
const S = {
  turn: { fr: "Fais tourner la misbaha : dans chaque perle, un monde t'attend.", en: "Turn the misbaha: a world waits inside each bead.", ar: "أدر المسبحة: في كل حبة عالم ينتظرك." },
  back: { fr: "Revenir à l'adhkar du moment", en: "Back to the adhkar of the moment", ar: "العودة إلى أذكار الوقت" },
} satisfies Record<string, L3>;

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
  const router = useRouter(), rtl = lang === "ar", top = useRef<HTMLDivElement>(null);
  useClaim(top);
  // ---- S-sebha: `at` = l-7ebba li 9eddam (l-lekhra = "tasnif jdid") ----
  const [nowId] = useState(() => suggestedCategory()), nowAt = Math.max(0, all.findIndex((c) => c.id === nowId));
  const [seat, setAt] = useState(nowAt), [go, setGo] = useState(0), at = Math.min(seat, all.length), cur = all[at] as AdhkarCategory | undefined;
  const face = (i: number) => { setAt((i + all.length + 1) % (all.length + 1)); setGo((g) => g + 1); };
  const enter = useCallback((id: string) => { haptic("open"); router.push(`/adhkar/${id}`); }, [router]);
  const onScene = (name: string, v: number) => {
    if (name === "at") { if (v !== at) { haptic("tick"); setAt(v); } }
    else if (name === "tap:zid") { if (v === at) openNew(); else face(v); }
    else if (name === "tap:7ebba") { if (v === at && all[v]) enter(all[v].id); else face(v); }
  };
  const scene = (i: Inset) => ({ beads: all.map((c) => ({ icon: c.icon, pct: progress.catProgress(c).pct / 100 })), at, go, rtl, top: i.top, bottom: i.bottom });
  const cp = cur ? progress.catProgress(cur) : null, Prev = rtl ? ChevronRight : ChevronLeft, Next = rtl ? ChevronLeft : ChevronRight;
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
    <div className={`${theme.theme} ${styles.page}`} data-flow>
      <div ref={top}>
        <Scene className={styles.strand} load={loadStrand} data={scene} memoKey="ltd.gov.strand" onEvent={onScene} label={t("adhkar.title")}
          flat={cur && <span className={styles.flat}><Denya icon={cur.icon} pct={cp?.pct} /></span>}>
          <header className={styles.head} data-over-top>
            <h1>{t("adhkar.title")}</h1>
            <p className="quran-text">فَاذْكُرُونِي أَذْكُرْكُمْ</p>
          </header>
          <div className={styles.deck} data-over-bottom>
            <button type="button" className={styles.arrow} onClick={() => face(at - 1)} aria-label={t("adhkar.prev")}><Prev size={24} /></button>
            <div className={styles.now} key={cur?.id ?? "+"} aria-live="polite">
              <small>{!cur ? t("custom.newHint") : at === nowAt ? t("adhkar.now") : `${at + 1} / ${all.length}`}</small>
              <strong>{cur ? pick(cur.title, lang) : t("custom.new")}</strong>
              {cur && <span className={lang !== "ar" && !isCustom(cur) ? "quran-text" : ""}>{lang !== "ar" && !isCustom(cur) ? cur.title.ar : t("adhkar.items", { n: cur.items.length })}</span>}
            </div>
            <button type="button" className={styles.arrow} onClick={() => face(at + 1)} aria-label={t("adhkar.next")}><Next size={24} /></button>
            <div className={styles.acts}>
              {cur && cp ? (
                <Link href={`/adhkar/${cur.id}`} className={styles.main}>
                  <b>{cp.pct >= 100 ? <><Check size={19} /> {t("adhkar.done")}</> : cp.done ? t("adhkar.continue") : t("adhkar.start")}</b>
                  <small>{cp.pct >= 100 ? `${cp.items}/${cur.items.length}` : t("adhkar.remaining", { n: cp.total - cp.done })}</small><ArrowRight size={18} />
                </Link>
              ) : <button type="button" className={styles.main} onClick={() => openNew()}><Plus size={19} /> <b>{t("custom.new")}</b></button>}
              {cur && isCustom(cur) && <button type="button" className={styles.side} onClick={() => openEdit(cur)} aria-label={t("custom.edit")} title={t("custom.edit")}><Pencil size={19} /></button>}
              {at !== nowAt && <button type="button" className={styles.side} onClick={() => face(nowAt)} aria-label={pick(S.back, lang)} title={pick(S.back, lang)}><Clock size={20} /></button>}
            </div>
          </div>
        </Scene>
        <p className={styles.sub} data-bare>{pick(S.turn, lang)}</p>
      </div>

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
            {tab === "categories" && <Worlds cats={all} onEdit={openEdit} onNew={() => openNew()} />}
            {tab === "library" && <AdhkarLibrary onCreateWith={(d) => openNew(d)} />}
            {tab === "mine" && (
              custom.list.length === 0 ? (
                <div className={`glass-panel ${styles.mineEmpty}`}>
                  <span className={`quran-text ${styles.mineAr}`}>وَاذْكُر رَّبَّكَ كَثِيرًا</span>
                  <p>{t("custom.empty")}</p>
                  <button className="btn-gold" onClick={() => openNew()}><Plus size={16} /> {t("custom.new")}</button>
                </div>
              ) : (
                <Worlds cats={custom.list} onEdit={openEdit} onNew={() => openNew()} />
              )
            )}
          </motion.div>
        </AnimatePresence>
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

/** Kol l-3awalim: dkhla nichan bla ma t-dewwer s-sebha */
const Worlds = ({ cats, onEdit, onNew }: { cats: AdhkarCategory[]; onEdit: (c: CustomCategory) => void; onNew: () => void }) => {
  const { t, lang } = useI18n(), progress = useAdhkarProgress();
  return (
    <ul className={styles.worlds} data-bare data-reveal-off>
      {cats.map((c) => { const p = progress.catProgress(c), mine = isCustom(c); return (
        <li key={c.id}>
          <Link href={`/adhkar/${c.id}`}>
            <ViewTransition name={`bead-${c.id}`} share="morph" default="none"><Denya icon={c.icon} pct={p.pct} /></ViewTransition>
            <strong>{pick(c.title, lang)}</strong>
            <small data-done={p.pct >= 100 || undefined}>{p.pct >= 100 ? <><Check size={14} /> {t("adhkar.done")}</> : p.items ? `${p.items}/${c.items.length}` : t("adhkar.items", { n: c.items.length })}</small>
          </Link>
          {mine && <button type="button" className={styles.edit} onClick={() => onEdit(c)} aria-label={t("custom.edit")} title={t("custom.edit")}><Pencil size={15} /></button>}
        </li>
      ); })}
      <li><button type="button" onClick={onNew}><span className={styles.add}><Plus size={28} /></span><strong>{t("custom.new")}</strong></button></li>
    </ul>
  );
};
