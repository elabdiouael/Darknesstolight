"use client";

// Page /asma: Asma2 Allah l-7osna.
//   - Qobba 3D (lib/three/asma/qobba.ts): l-user wa9ef f westha, l-7it fih 99 njma. Sba3 = kat-dour; smiya m7fouda = njma kat-dwi, w l-bit kay-dwi m3aha
//   - Dekka (l-ta7t): s-smiya li 9eddamek b ma3naha, 9bel / mor, 7fadtha, w l-bab dyal t-tafasil
//   - Fahras: 3 dawrat d 33 (b7al s-sebha), ba7t w filtre. Sheet b l-ma3na + l-aya + dhikr (3eddad 33)
//   - Quiz (smiya -> ma3na / ma3na -> smiya): jouj jwabat s7a7 = njma kat-che3el
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Brain, ChevronLeft, ChevronRight, BookOpen, RotateCcw, Search, Sparkles, Star, X, Check } from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import { useToast } from "@/components/common/Toast/Toast";
import { Sheet } from "@/components/common/Sheet/Sheet";
import { useLocalState } from "@/lib/localStore";
import { L3, pick } from "@/lib/adhkar";
import { ASMA, AsmaName, nameOfDay, stripTashkil } from "@/lib/asma";
import { ayaOf } from "@/lib/ayatText";
import { SURAHS, toArabicDigits } from "@/lib/quran";
import { useFocusPrefs, vibrateFor } from "@/lib/focusPrefs";
import { haptic } from "@/lib/motion/haptics";
import { openTanwin } from "@/lib/tanwin";
import { claimRug } from "@/lib/useRug";
import { Inset, Scene } from "@/components/three/Scene/Scene";
import theme from "@/components/common/Theme/theme.module.css";
import styles from "./AsmaView.module.css";

const S = {
  title: { fr: "Asmâ' Allah al-Ḥusnâ", en: "Asma' Allah al-Husna", ar: "أسماء الله الحسنى" },
  sub: {
    fr: "Chaque Nom mémorisé allume une étoile de ta coupole.",
    en: "Every Name you memorise lights a star of your dome.",
    ar: "كل اسم تحفظه يضيء نجمة في قبتك.",
  },
  hadith: {
    fr: "« Allah a quatre-vingt-dix-neuf noms ; quiconque les recense entrera au Paradis. » — Bukhârî & Muslim",
    en: "“Allah has ninety-nine names; whoever enumerates them will enter Paradise.” — Bukhari & Muslim",
    ar: "«إنّ لله تسعةً وتسعين اسمًا، مَن أحصاها دخل الجنة» — متفق عليه",
  },
  lit: { fr: "étoiles allumées", en: "stars lit", ar: "نجمة مضيئة" },
  turn: { fr: "Fais glisser pour tourner", en: "Drag to turn", ar: "اسحب لتدور" },
  open: { fr: "Découvrir ce Nom", en: "Discover this Name", ar: "تعرّف على الاسم" },
  index: { fr: "Les 99 Noms", en: "The 99 Names", ar: "الأسماء التسعة والتسعون" },
  quiz: { fr: "Quiz", en: "Quiz", ar: "اختبار" },
  today: { fr: "Nom du jour", en: "Name of the day", ar: "اسم اليوم" },
  search: { fr: "Chercher un Nom, un sens…", en: "Search a Name, a meaning…", ar: "ابحث عن اسم أو معنى…" },
  all: { fr: "Tous", en: "All", ar: "الكل" },
  learned: { fr: "Mémorisés", en: "Memorised", ar: "محفوظة" },
  todo: { fr: "À apprendre", en: "To learn", ar: "للحفظ" },
  empty: { fr: "Aucun Nom ne correspond.", en: "No Name matches.", ar: "لا يوجد اسم مطابق." },
  meaning: { fr: "Sens", en: "Meaning", ar: "المعنى" },
  inQuran: { fr: "Dans le Coran", en: "In the Quran", ar: "في القرآن" },
  sunna: {
    fr: "Ce Nom figure dans la liste rapportée par at-Tirmidhî ; son sens est attesté par la Sunna.",
    en: "This Name appears in the list reported by at-Tirmidhi; its meaning is attested in the Sunnah.",
    ar: "ورد هذا الاسم في رواية الترمذي، ومعناه ثابت في السنة.",
  },
  sourate: { fr: "Sourate", en: "Surah", ar: "سورة" },
  dhikr: { fr: "Invoquer", en: "Invoke", ar: "ادعُ به" },
  tapCount: { fr: "Touche pour compter", en: "Tap to count", ar: "المس للعدّ" },
  mark: { fr: "Je l'ai mémorisé", en: "I've memorised it", ar: "حفظته" },
  marked: { fr: "Mémorisé", en: "Memorised", ar: "محفوظ" },
  newStar: { fr: "Une étoile de plus s'allume", en: "One more star lights up", ar: "أضاءت نجمة جديدة" },
  prev: { fr: "Précédent", en: "Previous", ar: "السابق" },
  next: { fr: "Suivant", en: "Next", ar: "التالي" },
  qTitle: { fr: "Quiz des Noms", en: "Names quiz", ar: "اختبار الأسماء" },
  qIntro: {
    fr: "10 questions. Deux bonnes réponses sur un Nom = une étoile allumée.",
    en: "10 questions. Two right answers on a Name = one star lit.",
    ar: "عشرة أسئلة. إجابتان صحيحتان عن اسم = نجمة مضيئة.",
  },
  qModeA: { fr: "Nom → sens", en: "Name → meaning", ar: "الاسم ← المعنى" },
  qModeB: { fr: "Sens → Nom", en: "Meaning → Name", ar: "المعنى ← الاسم" },
  qAskA: { fr: "Que signifie ce Nom ?", en: "What does this Name mean?", ar: "ما معنى هذا الاسم؟" },
  qAskB: { fr: "Quel Nom porte ce sens ?", en: "Which Name has this meaning?", ar: "أي اسم يحمل هذا المعنى؟" },
  qNext: { fr: "Continuer", en: "Continue", ar: "متابعة" },
  qDone: { fr: "Résultat", en: "Result", ar: "النتيجة" },
  qGained: { fr: "nouvelles étoiles", en: "new stars", ar: "نجوم جديدة" },
  qAgain: { fr: "Rejouer", en: "Play again", ar: "أعد الاختبار" },
  qClose: { fr: "Voir ma coupole", en: "See my dome", ar: "شاهد قبتك" },
  reset: { fr: "Éteindre toutes les étoiles ?", en: "Put out every star?", ar: "إطفاء كل النجوم؟" },
} satisfies Record<string, L3>;

interface AsmaState { learned: number[]; hits: Record<number, number> }
const EMPTY: AsmaState = { learned: [], hits: {} };

// "Wa lillahi l-asma2u l-7usna fad3uhu biha" (7:180, l-bidaya dyal l-aya)
const HERO_AYA = (() => { const t = ayaOf(7, 180)?.[0] ?? ""; const i = t.indexOf("بِهَا"); return openTanwin(i > 0 ? t.slice(0, i + 5) : t); })();
const NAMES = ASMA.map((a) => a.ar);
const loadQobba = () => import("@/lib/three/asma/qobba").then((m) => m.loadQobba());

const shuffle =<T,>(a: T[]) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

interface Quiz { mode: "a" | "b"; qs: { n: number; opts: number[] }[]; i: number; picked: number | null; score: number; gained: number[] }

export const AsmaView = () => {
  const { lang } = useI18n();
  const P = useCallback((l: L3) => pick(l, lang), [lang]);
  const toast = useToast();
  const { prefs: fp } = useFocusPrefs();
  const [st, setSt] = useLocalState<AsmaState>("ltd.asma", EMPTY);
  const learned = useMemo(() => new Set(st.learned), [st.learned]);
  const [open, setOpen] = useState<number | null>(null);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<"all" | "learned" | "todo">("all");
  const [count, setCount] = useState(0);
  const [fresh, setFresh] = useState<number | null>(null);
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [quizOpen, setQuizOpen] = useState(false);
  const [today] = useState(() => nameOfDay());
  const [at, setAt] = useState(today.n - 1);
  const [go3, setGo3] = useState(0);
  const [flash, setFlash] = useState(0);
  const [turn, setTurn] = useState(() => Math.floor((today.n - 1) / 33));
  const top = useRef<HTMLDivElement>(null);
  // S-smiya d n-nhar kat-tbeddel bin s-serveur w l-jihaz: kolchi mrbout b `at`, li kay-bda mn hna
  const face = useCallback((n: number, fly = true) => { setAt(((n % 99) + 99) % 99); if (fly) setGo3((g) => g + 1); }, []);
  const onScene = useCallback((name: string, v: number) => {
    if (name === "at") { setAt((o) => { if (o !== v) haptic("tick"); return v; }); }
    else if (name === "tap:njma") { haptic("open"); face(v); setCount(0); setOpen(v + 1); }
  }, [face]);
  // L-bsat "Made by" ma kay-ghatti-ch d-dekka mli l-qobba f l-écran
  useEffect(() => { const el = top.current; if (!el) return; let on = false; const io = new IntersectionObserver(([e]) => { if (e.isIntersecting !== on) { on = e.isIntersecting; claimRug(on ? 1 : -1); } }, { rootMargin: "0px 0px -30% 0px" }); io.observe(el); return () => { io.disconnect(); if (on) claimRug(-1); }; }, []);
  const num = useCallback((n: number) => (lang === "ar" ? toArabicDigits(n) : String(n)), [lang]);

  const light = useCallback((n: number, on = true) => {
    setSt((s) => {
      const has = s.learned.includes(n);
      if (on === has) return s;
      return { ...s, learned: on ? [...s.learned, n] : s.learned.filter((x) => x !== n) };
    });
    if (on) { setFresh(n); setFlash((f) => f + 1); }
  }, [setSt]);

  const shown = useMemo(() => {
    const s = stripTashkil(q.trim()).toLowerCase();
    return ASMA.filter((a) => (filter === "all" || (filter === "learned") === learned.has(a.n))
      && (!s || stripTashkil(a.ar).includes(s) || a.tr.toLowerCase().includes(s) || a.m.fr.toLowerCase().includes(s)
        || a.m.en.toLowerCase().includes(s) || stripTashkil(a.m.ar).includes(s) || String(a.n) === s));
  }, [q, filter, learned]);

  const openName = useCallback((n: number) => { setOpen(n); setCount(0); face(n - 1); }, [face]);
  const meaning = useCallback((a: AsmaName) => (lang === "ar" ? a.m.ar : pick(a.m, lang)), [lang]);
  const cur = open != null ? ASMA[open - 1] : null;
  const go = (d: number) => open != null && openName(((open - 1 + d + 99) % 99) + 1);

  const tapDhikr = () => {
    const next = count + 1;
    setCount(next);
    vibrateFor(fp, next % 33 === 0 ? "round" : "tap");
  };

  // ---- Quiz ----
  const startQuiz = (mode: "a" | "b") => {
    const todo = shuffle(ASMA.filter((a) => !learned.has(a.n)).map((a) => a.n));
    const done = shuffle(ASMA.filter((a) => learned.has(a.n)).map((a) => a.n));
    const pool = [...todo, ...done].slice(0, 10);
    setQuiz({
      mode, i: 0, picked: null, score: 0, gained: [],
      qs: pool.map((n) => ({ n, opts: shuffle([n, ...shuffle(ASMA.filter((a) => a.n !== n).map((a) => a.n)).slice(0, 3)]) })),
    });
  };
  const answer = (o: number) => {
    if (!quiz || quiz.picked != null) return;
    const n = quiz.qs[quiz.i].n, ok = o === n;
    let gained = quiz.gained;
    if (ok) {
      const h = (st.hits[n] ?? 0) + 1;
      const lights = h >= 2 && !learned.has(n);
      setSt((s) => ({ learned: lights && !s.learned.includes(n) ? [...s.learned, n] : s.learned, hits: { ...s.hits, [n]: h } }));
      if (lights) { gained = [...gained, n]; setFresh(n); setFlash((f) => f + 1); }
      vibrateFor(fp, lights ? "mark" : "tap");
    } else vibrateFor(fp, "round");
    setQuiz({ ...quiz, picked: o, score: quiz.score + (ok ? 1 : 0), gained });
  };
  const nextQ = () => quiz && setQuiz({ ...quiz, i: quiz.i + 1, picked: null });

  const litCount = st.learned.length;
  const now = ASMA[at], nowOn = learned.has(now.n), rtl = lang === "ar", Prev = rtl ? ChevronRight : ChevronLeft, Next = rtl ? ChevronLeft : ChevronRight;
  const searching = q.trim() !== "" || filter !== "all", rows = searching ? shown : ASMA.slice(turn * 33, turn * 33 + 33);
  const toggle = (n: number) => { const on = !learned.has(n); light(n, on); vibrateFor(fp, on ? "mark" : "tap"); if (on) toast(P(S.newStar)); };
  const scene = (i: Inset) => ({ names: NAMES, learned: st.learned, at, go: go3, fresh: fresh ?? 1, flash, rtl, top: i.top, bottom: i.bottom });

  return (
    <div className={`${theme.theme} ${styles.page}`}>
      {/* ===== L-qobba ===== */}
      <div ref={top}>
        <Scene className={styles.dome} load={loadQobba} data={scene} memoKey="ltd.gov.qobba" onEvent={onScene} label={P(S.title)}
          flat={<span className={styles.flat}><span className={styles.flatStar} data-on={nowOn || undefined}><strong className="quran-text">{now.ar}</strong></span></span>}>
          <header className={styles.head} data-over-top>
            <h1>{P(S.title)}</h1>
            <p className="quran-text">{HERO_AYA}</p>
            <div className={styles.score}><b>{num(litCount)}</b><span>/ {num(99)} {P(S.lit)}</span></div>
          </header>
          <div className={styles.deck} data-over-bottom>
            <button type="button" className={styles.arrow} onClick={() => face(at - 1)} aria-label={P(S.prev)}><Prev size={24} /></button>
            <div className={styles.now} key={now.n} aria-live="polite">
              <small>{at === today.n - 1 ? P(S.today) : `${num(now.n)} / ${num(99)}`}</small>
              <strong className={rtl ? "quran-text" : ""}>{rtl ? now.ar : now.tr}</strong>
              <span>{meaning(now)}</span>
            </div>
            <button type="button" className={styles.arrow} onClick={() => face(at + 1)} aria-label={P(S.next)}><Next size={24} /></button>
            <div className={styles.acts}>
              <button type="button" className={styles.main} onClick={() => openName(now.n)}><BookOpen size={18} /> {P(S.open)}</button>
              <button type="button" className={styles.side} data-on={nowOn || undefined} onClick={() => toggle(now.n)} aria-pressed={nowOn} aria-label={P(nowOn ? S.marked : S.mark)} title={P(nowOn ? S.marked : S.mark)}><Star size={20} fill={nowOn ? "currentColor" : "none"} /></button>
              <button type="button" className={styles.side} onClick={() => { setQuiz(null); setQuizOpen(true); }} aria-label={P(S.qTitle)} title={P(S.qTitle)}><Brain size={20} /></button>
            </div>
          </div>
        </Scene>
        <p className={styles.sub} data-bare>{P(S.turn)}. {P(S.sub)}</p>
      </div>

      {/* ===== Fahras ===== */}
      <section>
        <div className={styles.listHead} data-bare>
          <h2>{P(S.index)}</h2>
          {litCount > 0 && <button className="icon-btn" aria-label={P(S.reset)} title={P(S.reset)} onClick={() => { if (window.confirm(P(S.reset))) setSt(EMPTY); }}><RotateCcw size={17} /></button>}
        </div>
        <div className={styles.tools}>
          <label className={styles.search}>
            <Search size={18} />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={P(S.search)} aria-label={P(S.search)} />
            {q && <button onClick={() => setQ("")} aria-label="✕"><X size={16} /></button>}
          </label>
          <div className={styles.filters} role="tablist">
            {(["all", "todo", "learned"] as const).map((f) => (
              <button key={f} role="tab" aria-selected={filter === f} onClick={() => setFilter(f)}>{P(S[f])}{f !== "all" && <small>{num(f === "learned" ? litCount : 99 - litCount)}</small>}</button>
            ))}
          </div>
        </div>
        {!searching && (
          <div className={styles.turns} role="tablist" aria-label={P(S.index)}>
            {[0, 1, 2].map((k) => { const done = st.learned.filter((n) => Math.floor((n - 1) / 33) === k).length; return (
              <button key={k} role="tab" aria-selected={turn === k} onClick={() => setTurn(k)} style={{ "--k": done / 33 } as React.CSSProperties}><b>{num(k * 33 + 1)} – {num(k * 33 + 33)}</b><small>{num(done)}/{num(33)}</small></button>
            ); })}
          </div>
        )}
        {rows.length === 0 ? <p className={styles.empty}>{P(S.empty)}</p> : (
          <ol className={styles.rows} data-reveal-off>
            {rows.map((a) => { const on = learned.has(a.n); return (
              <li key={a.n} data-on={on || undefined}>
                <button type="button" className={styles.row} onClick={() => openName(a.n)}>
                  <span className={styles.n}>{num(a.n)}</span>
                  <strong className="quran-text">{a.ar}</strong>
                  <span className={styles.what}>{!rtl && <b>{a.tr}</b>}<span>{meaning(a)}</span></span>
                </button>
                <button type="button" className={styles.mini} onClick={() => toggle(a.n)} aria-pressed={on} aria-label={`${P(on ? S.marked : S.mark)}: ${a.tr}`}><Star size={18} fill={on ? "currentColor" : "none"} /></button>
              </li>
            ); })}
          </ol>
        )}
        <p className={styles.hadith} data-bare>{P(S.hadith)}</p>
      </section>

      {/* ===== Sheet dyal smiya ===== */}
      <Sheet open={!!cur} onClose={() => setOpen(null)} label={cur?.tr ?? ""}>
        {cur && <NameDetail key={cur.n} a={cur} P={P} lang={lang} num={num} count={count} onTap={tapDhikr}
          on={learned.has(cur.n)} onToggle={() => toggle(cur.n)}
          onPrev={() => go(-1)} onNext={() => go(1)} />}
      </Sheet>

      {/* ===== Quiz ===== */}
      <Sheet open={quizOpen} onClose={() => setQuizOpen(false)} label={P(S.qTitle)}>
        <div className={styles.quiz}>
          <h3 className={styles.qTitle}><Brain size={18} /> {P(S.qTitle)}</h3>
          {!quiz ? (
            <>
              <p className={styles.qIntro}>{P(S.qIntro)}</p>
              <div className={styles.qModes}>
                <button onClick={() => startQuiz("a")}><strong className="quran-text">الرَّحِيمُ</strong><span>{P(S.qModeA)}</span></button>
                <button onClick={() => startQuiz("b")}><strong>{P({ fr: "Le Patient", en: "The Patient", ar: "كثير الصبر" })}</strong><span>{P(S.qModeB)}</span></button>
              </div>
            </>
          ) : quiz.i >= quiz.qs.length ? (
            <div className={styles.qEnd}>
              <h4>{P(S.qDone)}</h4>
              <strong className={styles.qScore}>{num(quiz.score)}<small>/{num(quiz.qs.length)}</small></strong>
              <p>{num(quiz.gained.length)} {P(S.qGained)}</p>
              <div className={styles.qGained}>
                {quiz.gained.map((n) => <span key={n} className="quran-text"><Star size={12} fill="currentColor" /> {ASMA[n - 1].ar}</span>)}
              </div>
              <div className={styles.skyBtns}>
                <button className="btn-gold" onClick={() => startQuiz(quiz.mode)}><RotateCcw size={15} /> <span>{P(S.qAgain)}</span></button>
                <button className="btn-ghost" onClick={() => setQuizOpen(false)}><Sparkles size={15} /> <span>{P(S.qClose)}</span></button>
              </div>
            </div>
          ) : (
            <QuizStep quiz={quiz} P={P} lang={lang} num={num} onAnswer={answer} onNext={nextQ} />
          )}
        </div>
      </Sheet>
    </div>
  );
};

// ---------------- Détail ----------------
/** 33 7ebba d s-sebha dayrin b d-dhikr */
const BEADS = Array.from({ length: 33 }, (_, i) => { const t = (i / 33) * Math.PI * 2; return [(120 + Math.sin(t) * 108).toFixed(1), (120 - Math.cos(t) * 108).toFixed(1)] as const; });
interface DetailProps {
  a: AsmaName; P: (l: L3) => string; lang: string; num: (n: number) => string; count: number; onTap: () => void;
  on: boolean; onToggle: () => void; onPrev: () => void; onNext: () => void;
}
const NameDetail = ({ a, P, lang, num, count, onTap, on, onToggle, onPrev, onNext }: DetailProps) => {
  const aya = a.ref ? ayaOf(a.ref[0], a.ref[1]) : null;
  const sura = a.ref ? SURAHS[a.ref[0] - 1] : null;
  const rtl = lang === "ar";
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { ref.current?.parentElement?.scrollTo({ top: 0 }); }, []);
  return (
    <motion.div ref={ref} className={styles.detail} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}
      drag="x" dragConstraints={{ left: 0, right: 0 }} dragElastic={0.25} dragSnapToOrigin
      onDragEnd={(_, i) => { if (Math.abs(i.offset.x) <= 70) return; if ((i.offset.x < 0) !== rtl) onNext(); else onPrev(); }}>
      <div className={styles.dNav}>
        <button className="icon-btn" onClick={onPrev} aria-label={P(S.prev)}>{rtl ? <ChevronRight size={17} /> : <ChevronLeft size={17} />}</button>
        <span>{num(a.n)} / {num(99)}</span>
        <button className="icon-btn" onClick={onNext} aria-label={P(S.next)}>{rtl ? <ChevronLeft size={17} /> : <ChevronRight size={17} />}</button>
      </div>
      <div className={styles.dName}>
        
        <strong className="quran-text">{a.ar}</strong>
        <em>{a.tr}</em>
      </div>

      <div className={styles.dBlock}>
        <h4>{P(S.meaning)}</h4>
        {lang !== "ar" && <p className={styles.dMeaning}>{P(a.m)}</p>}
        <p className={`${styles.dSharh} ${lang === "ar" ? styles.dSharhMain : ""}`} dir="rtl">{a.m.ar}</p>
      </div>

      <div className={styles.dBlock}>
        <h4>{P(S.inQuran)}</h4>
        {aya && sura && a.ref ? (
          <>
            <p className={`quran-text ${styles.dAya}`}>{openTanwin(aya[0])} <span className={styles.ayaNum}>﴿{toArabicDigits(a.ref[1])}﴾</span></p>
            {lang !== "ar" && <p className={styles.dTr}>{lang === "en" ? aya[2] : aya[1]}</p>}
            <cite className={styles.cite}>{P(S.sourate)} {lang === "ar" ? sura.ar : sura.translit} · {num(a.ref[1])}</cite>
          </>
        ) : <p className={styles.dTr}>{P(S.sunna)}</p>}
      </div>

      <div className={styles.dBlock}>
        <h4>{P(S.dhikr)}</h4>
        <button className={styles.dhikr} onClick={onTap} aria-label={`${a.dhikr} · ${count}`}>
          <svg viewBox="0 0 240 240" aria-hidden>{BEADS.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="7.6" data-on={i < (count === 0 ? 0 : ((count - 1) % 33) + 1) || undefined} />)}</svg>
          <span className={`quran-text ${styles.dDhikr}`}>{a.dhikr}</span>
          <b>{num(count)}</b>
          <small>{P(S.tapCount)}</small>
        </button>
      </div>

      <button className={`${styles.mark} ${on ? styles.markOn : ""}`} onClick={onToggle} aria-pressed={on}>
        {on ? <Star size={17} fill="currentColor" /> : <Check size={17} />} {on ? P(S.marked) : P(S.mark)}
      </button>
    </motion.div>
  );
};

// ---------------- Quiz step ----------------
const QuizStep = ({ quiz, P, lang, num, onAnswer, onNext }: {
  quiz: Quiz; P: (l: L3) => string; lang: string; num: (n: number) => string; onAnswer: (n: number) => void; onNext: () => void;
}) => {
  const qq = quiz.qs[quiz.i], a = ASMA[qq.n - 1];
  const meaning = (x: AsmaName) => (lang === "ar" ? x.m.ar : P(x.m));
  return (
    <div className={styles.qStep}>
      <div className={styles.qProg}>
        {quiz.qs.map((_, i) => <i key={i} className={i < quiz.i ? styles.qPast : i === quiz.i ? styles.qNow : ""} />)}
      </div>
      <span className={styles.label}>{quiz.mode === "a" ? P(S.qAskA) : P(S.qAskB)} · {num(quiz.i + 1)}/{num(quiz.qs.length)}</span>
      <AnimatePresence mode="popLayout">
        <motion.div key={quiz.i} className={styles.qAsk} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.28 }}>
          {quiz.mode === "a" ? <><strong className="quran-text">{a.ar}</strong><em>{a.tr}</em></> : <p>{meaning(a)}</p>}
        </motion.div>
      </AnimatePresence>
      <div className={styles.qOpts}>
        {qq.opts.map((o) => {
          const x = ASMA[o - 1];
          const state = quiz.picked == null ? "" : o === qq.n ? styles.qOk : o === quiz.picked ? styles.qBad : styles.qDim;
          return (
            <button key={o} className={`${styles.qOpt} ${state}`} onClick={() => onAnswer(o)} disabled={quiz.picked != null}>
              {quiz.mode === "a" ? <span>{meaning(x)}</span> : <><strong className="quran-text">{x.ar}</strong><em>{x.tr}</em></>}
            </button>
          );
        })}
      </div>
      {quiz.picked != null && (
        <motion.button className="btn-gold" style={{ alignSelf: "stretch", justifyContent: "center" }} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} onClick={onNext}>
          <span>{P(S.qNext)}</span> {lang === "ar" ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
        </motion.button>
      )}
    </div>
  );
};
