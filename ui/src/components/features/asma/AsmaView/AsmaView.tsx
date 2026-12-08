"use client";

// Page /asma: Asma2 Allah l-7osna.
//   - Sma dyal 99 njma: kol smiya t7fedha kat-che3el njma (w kat-tsel b jaratha -> constellations)
//   - Smiya dyal n-nhar, lista b ba7t / filtre, sheet b l-ma3na + l-aya + dhikr (3eddad 33)
//   - Quiz (smiya -> ma3na / ma3na -> smiya): jouj jwabat s7a7 = njma kat-che3el
// Tilifoun first: grid 2 colonnes, sheet mn l-te7t, sma SVG khfifa (bla canvas, bla rAF).
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Brain, ChevronLeft, ChevronRight, RotateCcw, Search, Sparkles, Star, Sun, X, Check } from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import { useToast } from "@/components/common/Toast/Toast";
import { Sheet } from "@/components/common/Sheet/Sheet";
import { useLocalState } from "@/lib/localStore";
import { L3, pick } from "@/lib/adhkar";
import { ALLAH, ASMA, AsmaName, nameOfDay, stripTashkil } from "@/lib/asma";
import { ayaOf } from "@/lib/ayatText";
import { SURAHS, toArabicDigits } from "@/lib/quran";
import { useFocusPrefs, vibrateFor } from "@/lib/focusPrefs";
import styles from "./AsmaView.module.css";

const S = {
  kicker: { fr: "Les plus beaux Noms", en: "The Most Beautiful Names", ar: "الأسماء الحسنى" },
  title: { fr: "Asmâ' Allah al-Ḥusnâ", en: "Asma' Allah al-Husna", ar: "أسماء الله الحسنى" },
  sub: {
    fr: "Quatre-vingt-dix-neuf Noms : connais-les, médite-les, invoque par eux. Chaque Nom mémorisé allume une étoile dans ton ciel.",
    en: "Ninety-nine Names: know them, reflect on them, call upon Him by them. Every Name you memorise lights a star in your sky.",
    ar: "تسعة وتسعون اسمًا: اعرفها، وتدبّرها، وادعُ الله بها. كل اسم تحفظه يُضيء نجمة في سمائك.",
  },
  hadith: {
    fr: "« Allah a quatre-vingt-dix-neuf noms ; quiconque les recense entrera au Paradis. » — Bukhârî & Muslim",
    en: "“Allah has ninety-nine names; whoever enumerates them will enter Paradise.” — Bukhari & Muslim",
    ar: "«إنّ لله تسعةً وتسعين اسمًا، مَن أحصاها دخل الجنة» — متفق عليه",
  },
  sky: { fr: "Ton ciel", en: "Your sky", ar: "سماؤك" },
  lit: { fr: "étoiles allumées", en: "stars lit", ar: "نجمة مضيئة" },
  skyHint: { fr: "Touche une étoile pour ouvrir son Nom", en: "Tap a star to open its Name", ar: "المس نجمة لتفتح اسمها" },
  quiz: { fr: "Quiz", en: "Quiz", ar: "اختبار" },
  today: { fr: "Nom du jour", en: "Name of the day", ar: "اسم اليوم" },
  open: { fr: "Méditer", en: "Reflect", ar: "تدبّر" },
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
  marked: { fr: "Étoile allumée", en: "Star lit", ar: "نجمة مضيئة" },
  newStar: { fr: "Nouvelle étoile allumée ✦", en: "New star lit ✦", ar: "أضاءت نجمة جديدة ✦" },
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
  qClose: { fr: "Voir mon ciel", en: "See my sky", ar: "شاهد سماءك" },
  reset: { fr: "Éteindre toutes les étoiles ?", en: "Turn off every star?", ar: "إطفاء كل النجوم؟" },
} satisfies Record<string, L3>;

interface AsmaState { learned: number[]; hits: Record<number, number> }
const EMPTY: AsmaState = { learned: [], hits: {} };

// ---- Sma: 99 njma f spirale dahabiya (golden angle) 7wal "الله" ----
const W = 400, H = 300, CX = 200, CY = 150;
const STARS = ASMA.map((_, i) => {
  const r = 40 + 108 * Math.sqrt((i + 0.6) / 99);
  const a = i * 2.39996323 - Math.PI / 2;
  return { x: CX + Math.cos(a) * r * 1.34, y: CY + Math.sin(a) * r * 0.9, tw: (i * 37) % 5 };
});
// Constellations: jouj njoum 9rab (< 34) kay-tsslo ila tjoj ma7fodin
const LINKS: [number, number][] = [];
STARS.forEach((s, i) => STARS.forEach((o, j) => { if (j > i && Math.hypot(s.x - o.x, s.y - o.y) < 34) LINKS.push([i, j]); }));

// "Wa lillahi l-asma2u l-7usna fad3uhu biha" (7:180, l-bidaya dyal l-aya)
const HERO_AYA = (() => { const t = ayaOf(7, 180)?.[0] ?? ""; const i = t.indexOf("بِهَا"); return i > 0 ? t.slice(0, i + 5) : t; })();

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
  const today = nameOfDay();
  const num = (n: number) => (lang === "ar" ? toArabicDigits(n) : String(n));

  const light = useCallback((n: number, on = true) => {
    setSt((s) => {
      const has = s.learned.includes(n);
      if (on === has) return s;
      return { ...s, learned: on ? [...s.learned, n] : s.learned.filter((x) => x !== n) };
    });
    if (on) setFresh(n);
  }, [setSt]);

  const shown = useMemo(() => {
    const s = stripTashkil(q.trim()).toLowerCase();
    return ASMA.filter((a) => (filter === "all" || (filter === "learned") === learned.has(a.n))
      && (!s || stripTashkil(a.ar).includes(s) || a.tr.toLowerCase().includes(s) || a.m.fr.toLowerCase().includes(s)
        || a.m.en.toLowerCase().includes(s) || stripTashkil(a.m.ar).includes(s) || String(a.n) === s));
  }, [q, filter, learned]);

  const openName = (n: number) => { setOpen(n); setCount(0); };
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
      if (lights) { gained = [...gained, n]; setFresh(n); }
      vibrateFor(fp, lights ? "mark" : "tap");
    } else vibrateFor(fp, "round");
    setQuiz({ ...quiz, picked: o, score: quiz.score + (ok ? 1 : 0), gained });
  };
  const nextQ = () => quiz && setQuiz({ ...quiz, i: quiz.i + 1, picked: null });

  const litCount = st.learned.length;
  const pct = litCount / 99;

  return (
    <div className={styles.page}>
      {/* ===== Hero + sma ===== */}
      <section className={styles.hero}>
        <div className={styles.heroText}>
          <span className={styles.kicker}>{P(S.kicker)}</span>
          <h1 className={styles.title}>{P(S.title)}</h1>
          <p className={styles.sub}>{P(S.sub)}</p>
          <p className={`quran-text ${styles.heroAya}`}>{HERO_AYA}</p>
        </div>

        <div className={styles.skyCard} style={{ "--p": pct } as React.CSSProperties} data-reveal="">
          <div className={styles.skyHead}>
            <span className={styles.label}><Sparkles size={13} /> {P(S.sky)}</span>
            <span className={styles.skyCount}><b>{num(litCount)}</b>/{num(99)} <small>{P(S.lit)}</small></span>
          </div>
          <svg className={styles.sky} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${litCount}/99 ${P(S.lit)}`}>
            <defs>
              <radialGradient id="asmaCore" cx="50%" cy="50%" r="50%">
                <stop offset="0" stopColor="#fff4d6" stopOpacity={0.55 + pct * 0.45} />
                <stop offset="0.35" stopColor="#d4af37" stopOpacity={0.22 + pct * 0.35} />
                <stop offset="1" stopColor="#d4af37" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="asmaStar" cx="50%" cy="50%" r="50%">
                <stop offset="0" stopColor="#fffaf0" />
                <stop offset="0.3" stopColor="#ffe6a0" stopOpacity="0.9" />
                <stop offset="1" stopColor="#d4af37" stopOpacity="0" />
              </radialGradient>
            </defs>
            <ellipse cx={CX} cy={CY} rx={88 + pct * 30} ry={64 + pct * 22} fill="url(#asmaCore)" />
            {[70, 112, 150].map((r) => <ellipse key={r} cx={CX} cy={CY} rx={r * 1.34} ry={r * 0.9} className={styles.orbit} />)}
            <g className={styles.links}>
              {LINKS.map(([a, b]) => learned.has(a + 1) && learned.has(b + 1) && (
                <line key={`${a}-${b}`} x1={STARS[a].x} y1={STARS[a].y} x2={STARS[b].x} y2={STARS[b].y} />
              ))}
            </g>
            {STARS.map((s, i) => {
              const n = i + 1, on = learned.has(n);
              return (
                <g key={n} className={`${styles.star} ${on ? styles.on : ""} ${fresh === n ? styles.fresh : ""}`} data-tw={s.tw}
                  transform={`translate(${s.x} ${s.y})`} onClick={() => openName(n)}>
                  <circle r="10" className={styles.hit} />
                  {on && <circle r="9" fill="url(#asmaStar)" className={styles.halo} />}
                  <circle r={on ? 2.3 : 1.25} className={styles.dot} />
                  <title>{`${n}. ${ASMA[i].tr}`}</title>
                </g>
              );
            })}
            <text x={CX} y={CY + 10} textAnchor="middle" className={styles.allah}>{ALLAH.ar}</text>
          </svg>
          <p className={styles.skyHint}>{P(S.skyHint)}</p>
          <div className={styles.skyBar}><i /></div>
          <div className={styles.skyBtns}>
            <button className="btn-gold" onClick={() => { setQuiz(null); setQuizOpen(true); }}><Brain size={16} /> <span>{P(S.quiz)}</span></button>
            <button className="btn-ghost" onClick={() => openName(today.n)}><Sun size={16} /> <span>{P(S.today)}</span></button>
            {litCount > 0 && (
              <button className="icon-btn" aria-label={P(S.reset)} title={P(S.reset)}
                onClick={() => { if (window.confirm(P(S.reset))) setSt(EMPTY); }}><RotateCcw size={15} /></button>
            )}
          </div>
        </div>
      </section>

      {/* ===== Smiya dyal n-nhar ===== */}
      <section className={styles.today} onClick={() => openName(today.n)} role="button" tabIndex={0} data-reveal=""
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && openName(today.n)}>
        <span className={styles.todayGlow} aria-hidden />
        <span className={styles.label}><Sun size={13} /> {P(S.today)} · {num(today.n)}</span>
        <div className={styles.todayBody}>
          <strong className={`quran-text ${styles.todayAr}`}>{today.ar}</strong>
          <div>
            <em>{today.tr}</em>
            <p>{lang === "ar" ? today.m.ar : P(today.m)}</p>
          </div>
        </div>
        <span className={styles.todayGo}>{P(S.open)} {lang === "ar" ? <ChevronLeft size={15} /> : <ChevronRight size={15} />}</span>
      </section>

      {/* ===== Lista ===== */}
      <section>
        <div className={styles.tools}>
          <label className={styles.search}>
            <Search size={16} />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={P(S.search)} aria-label={P(S.search)} />
            {q && <button onClick={() => setQ("")} aria-label="✕"><X size={14} /></button>}
          </label>
          <div className={styles.filters} role="tablist">
            {(["all", "todo", "learned"] as const).map((f) => (
              <button key={f} role="tab" aria-selected={filter === f} className={filter === f ? styles.fOn : ""} onClick={() => setFilter(f)}>
                {P(S[f])}{f === "learned" ? ` · ${num(litCount)}` : f === "todo" ? ` · ${num(99 - litCount)}` : ""}
              </button>
            ))}
          </div>
        </div>
        {shown.length === 0 ? <p className={styles.empty}>{P(S.empty)}</p> : (
          <div className={styles.grid}>
            {shown.map((a) => (
              <button key={a.n} className={`${styles.card} ${learned.has(a.n) ? styles.cardOn : ""}`} onClick={() => openName(a.n)} data-reveal="">
                <span className={styles.cardNum}>{num(a.n)}</span>
                {learned.has(a.n) && <Star size={13} className={styles.cardStar} fill="currentColor" />}
                <strong className="quran-text">{a.ar}</strong>
                <em>{a.tr}</em>
                <small>{lang === "ar" ? a.m.ar : P(a.m)}</small>
              </button>
            ))}
          </div>
        )}
        <p className={styles.hadith}>{P(S.hadith)}</p>
      </section>

      {/* ===== Sheet dyal smiya ===== */}
      <Sheet open={!!cur} onClose={() => setOpen(null)} label={cur?.tr ?? ""}>
        {cur && <NameDetail key={cur.n} a={cur} P={P} lang={lang} num={num} count={count} onTap={tapDhikr}
          on={learned.has(cur.n)} onToggle={() => { const on = !learned.has(cur.n); light(cur.n, on); if (on) toast(P(S.newStar)); }}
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
              <span className={styles.label}>{P(S.qDone)}</span>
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
interface DetailProps {
  a: AsmaName; P: (l: L3) => string; lang: string; num: (n: number) => string; count: number; onTap: () => void;
  on: boolean; onToggle: () => void; onPrev: () => void; onNext: () => void;
}
const NameDetail = ({ a, P, lang, num, count, onTap, on, onToggle, onPrev, onNext }: DetailProps) => {
  const aya = a.ref ? ayaOf(a.ref[0], a.ref[1]) : null;
  const sura = a.ref ? SURAHS[a.ref[0] - 1] : null;
  const ring = (count % 33) / 33;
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
        <span className={styles.dGlow} aria-hidden />
        <strong className="quran-text">{a.ar}</strong>
        <em>{a.tr}</em>
      </div>

      <div className={styles.dBlock}>
        <span className={styles.label}>{P(S.meaning)}</span>
        {lang !== "ar" && <p className={styles.dMeaning}>{P(a.m)}</p>}
        <p className={`${styles.dSharh} ${lang === "ar" ? styles.dSharhMain : ""}`} dir="rtl">{a.m.ar}</p>
      </div>

      <div className={styles.dBlock}>
        <span className={styles.label}>{P(S.inQuran)}</span>
        {aya && sura && a.ref ? (
          <>
            <p className={`quran-text ${styles.dAya}`}>{aya[0]} <span className={styles.ayaNum}>﴿{toArabicDigits(a.ref[1])}﴾</span></p>
            {lang !== "ar" && <p className={styles.dTr}>{lang === "en" ? aya[2] : aya[1]}</p>}
            <cite className={styles.cite}>{P(S.sourate)} {lang === "ar" ? sura.ar : sura.translit} · {num(a.ref[1])}</cite>
          </>
        ) : <p className={styles.dTr}>{P(S.sunna)}</p>}
      </div>

      <div className={styles.dBlock}>
        <span className={styles.label}>{P(S.dhikr)}</span>
        <button className={styles.dhikr} onClick={onTap} style={{ "--r": ring } as React.CSSProperties} aria-label={`${a.dhikr} · ${count}`}>
          <svg viewBox="0 0 120 120" aria-hidden><circle cx="60" cy="60" r="54" className={styles.dRingBg} /><circle cx="60" cy="60" r="54" className={styles.dRing} pathLength={1} /></svg>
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
