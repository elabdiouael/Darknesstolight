"use client";

// Tests: jwla dyal 8 as2ila = najma b 8 rous (kol jawab s7i7 kay-ch3el ras). 4 anwa3: QCM, s7i7/ghalat (jerr l-war9a), tartib, kemmel l-aya.
// N-njoum 3D: lib/three/nawafil/nejma.ts (blasst kol wa7da = [data-nejma]); SVG = l-version bla 3D.
// Mor kol jawab: ch-chr7 w l-masdar. Li ghlettihom kay-t-7efdo f "ghalatati" 7ta t-jawbhom s7i7.
import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useMotionValue, useTransform } from "framer-motion";
import { Check, RotateCcw, Shuffle, X } from "lucide-react";
import { useCelebrate } from "@/components/common/Celebration/Celebration";
import { SectionHead } from "@/components/features/home/SectionHead/SectionHead";
import { View3D } from "@/components/three/View3D/View3D";
import { useI18n } from "@/i18n/I18nProvider";
import { L3, pick } from "@/lib/adhkar";
import { haptic } from "@/lib/motion/haptics";
import { srcOf } from "@/lib/nawafil";
import { QUIZ, Quiz, QuizTheme, THEMES } from "@/lib/nawafilQuiz";
import { useQuizStats } from "@/lib/nawafilStore";
import styles from "./TestView.module.css";

const S = {
  title: { fr: "Testez-vous", en: "Test yourself", ar: "اختبر نفسك" },
  sub: { fr: "Huit questions par tour. Chaque bonne réponse allume une branche de l'étoile.", en: "Eight questions a round. Each right answer lights a point of the star.", ar: "ثمانية أسئلة في كل جولة، وكل جواب صحيح يضيء رأسًا من النجمة." },
  mix: { fr: "Un peu de tout", en: "A bit of everything", ar: "من كل باب" },
  mixSub: { fr: "Huit questions au hasard", en: "Eight random questions", ar: "ثمانية أسئلة عشوائية" },
  miss: { fr: "Mes erreurs", en: "My mistakes", ar: "أخطائي" },
  missSub: { fr: "{n} à revoir", en: "{n} to review", ar: "للمراجعة: {n}" },
  missNone: { fr: "Rien à revoir", en: "Nothing to review", ar: "لا شيء للمراجعة" },
  best: { fr: "meilleur : {n} / 8", en: "best: {n} / 8", ar: "الأفضل: {n} / 8" },
  never: { fr: "pas encore essayé", en: "not tried yet", ar: "لم تجربه بعد" },
  rounds: { fr: "tours joués", en: "rounds played", ar: "جولات" },
  rate: { fr: "de bonnes réponses", en: "right answers", ar: "إجابات صحيحة" },
  q: { fr: "Question {a} sur {b}", en: "Question {a} of {b}", ar: "السؤال {a} من {b}" },
  stop: { fr: "Arrêter le test", en: "Stop the test", ar: "إيقاف الاختبار" },
  yes: { fr: "Vrai", en: "True", ar: "صحيح" }, no: { fr: "Faux", en: "False", ar: "خطأ" },
  swipe: { fr: "Balayez la carte, ou touchez un bouton.", en: "Swipe the card, or tap a button.", ar: "اسحب البطاقة أو المس أحد الزرين." },
  order: { fr: "Touchez-les dans l'ordre.", en: "Tap them in order.", ar: "المسها بالترتيب." },
  fill: { fr: "Quel mot manque ?", en: "Which word is missing?", ar: "ما الكلمة الناقصة؟" },
  good: { fr: "C'est ça", en: "That's right", ar: "أحسنت" }, bad: { fr: "Pas tout à fait", en: "Not quite", ar: "ليس تمامًا" },
  answer: { fr: "La bonne réponse : ", en: "The right answer: ", ar: "الجواب الصحيح: " },
  next: { fr: "Question suivante", en: "Next question", ar: "السؤال التالي" }, end: { fr: "Voir le résultat", en: "See the result", ar: "النتيجة" },
  again: { fr: "Rejouer", en: "Play again", ar: "جولة أخرى" }, other: { fr: "Choisir un autre thème", en: "Choose another theme", ar: "اختر موضوعًا آخر" },
  all: { fr: "L'étoile est complète.", en: "The star is complete.", ar: "اكتملت النجمة." },
  most: { fr: "Presque toute l'étoile est allumée.", en: "Most of the star is lit.", ar: "كادت النجمة تكتمل." },
  few: { fr: "Relisez les réponses, puis rejouez : c'est comme ça qu'on retient.", en: "Read the answers again, then replay: that is how it sticks.", ar: "اقرأ الأجوبة ثم أعد الجولة، فبالتكرار يثبت العلم." },
  review: { fr: "À retenir", en: "To remember", ar: "للحفظ" },
} satisfies Record<string, L3>;

type Pick = "mix" | "miss" | QuizTheme;
interface Item { quiz: Quiz; opts: number[] }
interface Round { what: Pick; items: Item[]; res: boolean[] }
const N = 8;
const MIX: [Quiz["k"], number][] = [["mcq", 4], ["tf", 2], ["fill", 1], ["order", 1]];
const shuffle = <T,>(a: T[]) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const optsOf = (q: Quiz): number[] => {
  const n = q.k === "order" ? q.items.length : q.k === "tf" ? 0 : q.a.length, base = Array.from({ length: n }, (_, i) => i);
  let o = shuffle(base);
  // T-tartib ma khasso-ch y-ban deja mfarre9 s7i7
  while (q.k === "order" && o.every((x, i) => x === i)) o = shuffle(base);
  return o;
};
const deal = (what: Pick, miss: string[], last: string[]): Round => {
  const pool = what === "mix" ? QUIZ : what === "miss" ? QUIZ.filter((q) => miss.includes(q.id)) : QUIZ.filter((q) => q.th === what);
  // Li dazo f l-jwla li fatet kay-jiw l-lekhrin
  const sorted = shuffle(pool).sort((a, b) => Number(last.includes(a.id)) - Number(last.includes(b.id)));
  // Jwla mkhellta: dima fiha kol anwa3 dyal l-as2ila
  const take = what === "mix" ? MIX.flatMap(([k, n]) => sorted.filter((q) => q.k === k).slice(0, n)) : sorted.slice(0, N);
  return { what, items: shuffle(take).map((quiz) => ({ quiz, opts: optsOf(quiz) })), res: [] };
};

/* ---- N-najma: 8 rous ---- */
const pt = (r: number, a: number) => `${(50 + r * Math.sin((a * Math.PI) / 180)).toFixed(2)} ${(50 - r * Math.cos((a * Math.PI) / 180)).toFixed(2)}`;
const loadNejma = async () => { const [m, { cooked }] = await Promise.all([import("@/lib/three/nawafil/nejma"), import("@/lib/three/denya/mjessem")]); return m.makeNejma(await cooked("/nawafil/hilya")); };
/** 7ala d kol ras (nejma.ts): y s7i7, n ghalat, w daba, o khawi, x ma kaynch */
const rays = (res: boolean[], total: number, live = true) => Array.from({ length: N }, (_, i) => (i >= total ? "x" : i < res.length ? (res[i] ? "y" : "n") : live && i === res.length ? "w" : "o")).join("");
const lit = (n = 0) => Array.from({ length: n }, () => true);
/** S-sma li m3ell9in fiha n-njoum: canvas wa7ed t7t l-boutons */
const Sky = ({ stars, id, className = "", children }: { stars: string[]; id: string; className?: string; children: React.ReactNode }) => {
  const { lang, dir } = useI18n();
  return <div className={`${styles.sky} ${className}`} data-card data-bare><View3D load={loadNejma} className={styles.view} data={{ stars, key: `${id}${lang}${dir}` }} />{children}</div>;
};
const Star = ({ res, total, children }: { res: boolean[]; total: number; children?: React.ReactNode }) => (
  <span className={styles.star} data-nejma>
    <svg viewBox="0 0 100 100" aria-hidden>
      {Array.from({ length: N }, (_, i) => <path key={i} d={`M${pt(25, i * 45)}L${pt(32, i * 45 - 20)}L${pt(48, i * 45)}L${pt(32, i * 45 + 20)}Z`} data-s={i >= total ? "off" : i < res.length ? (res[i] ? "yes" : "no") : i === res.length ? "now" : undefined} style={{ transformOrigin: "50px 50px" }} />)}
      <circle cx="50" cy="50" r="21" />
    </svg>
    <b>{children}</b>
  </span>
);

/* ---- S7i7 / ghalat: l-war9a kat-t-jerr ---- */
const Swipe = ({ text, done, onAnswer }: { text: string; done: boolean | null; onAnswer: (v: boolean) => void }) => {
  const { lang, dir } = useI18n();
  const x = useMotionValue(0), rotate = useTransform(x, [-160, 160], [-9, 9]);
  const yes = useTransform(x, dir === "rtl" ? [-90, -20] : [20, 90], dir === "rtl" ? [1, 0] : [0, 1]), no = useTransform(x, dir === "rtl" ? [20, 90] : [-90, -20], dir === "rtl" ? [0, 1] : [1, 0]);
  return (
    <>
      <motion.div className={styles.swipe} style={{ x, rotate }} drag={done === null ? "x" : false} dragDirectionLock dragSnapToOrigin dragConstraints={{ left: 0, right: 0 }} dragElastic={0.8}
        onDragEnd={(_, i) => { if (Math.abs(i.offset.x) > 80) onAnswer((i.offset.x > 0) !== (dir === "rtl")); }}>
        <h3>{text}</h3>
        <motion.span data-v="yes" style={{ opacity: yes }}>{pick(S.yes, lang)}</motion.span><motion.span data-v="no" style={{ opacity: no }}>{pick(S.no, lang)}</motion.span>
      </motion.div>
      {done === null && <p className={styles.hint}>{pick(S.swipe, lang)}</p>}
    </>
  );
};

export const TestView = () => {
  const { lang } = useI18n();
  const celebrate = useCelebrate();
  const [stats, setStats] = useQuizStats();
  const [round, setRound] = useState<Round | null>(null);
  const [at, setAt] = useState(0);
  const [chosen, setChosen] = useState<number | null>(null);
  const [seq, setSeq] = useState<number[]>([]);
  const [ok, setOk] = useState<boolean | null>(null);
  const why = useRef<HTMLDivElement>(null), top = useRef<HTMLDivElement>(null), last = useRef<string[]>([]);
  const miss = stats.miss.filter((id) => QUIZ.some((q) => q.id === id));

  // Ch-chr7 kay-ban ta7t l-ajwiba: n-jibouh l l-3ayn (fo9 d-dock) w l-focus 3lih
  useEffect(() => {
    if (ok === null) return;
    const id = window.setTimeout(() => { why.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }); why.current?.focus({ preventScroll: true }); }, 120);
    return () => clearTimeout(id);
  }, [ok]);

  const reset = () => { setChosen(null); setSeq([]); setOk(null); };
  const toTop = () => requestAnimationFrame(() => { const el = top.current; if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView({ block: "start" }); });
  const start = (what: Pick) => {
    const r = deal(what, miss, last.current);
    if (!r.items.length) return;
    haptic("open"); last.current = r.items.map((i) => i.quiz.id); reset(); setAt(0); setRound(r); toTop();
  };
  const judge = (good: boolean) => {
    if (!round || ok !== null) return;
    const id = round.items[at].quiz.id;
    haptic(good ? "win" : "tap"); setOk(good); setRound({ ...round, res: [...round.res, good] });
    setStats((s) => ({ ...s, asked: s.asked + 1, right: s.right + Number(good), miss: good ? s.miss.filter((m) => m !== id) : [...new Set([...s.miss, id])] }));
  };
  const next = () => {
    if (!round) return;
    const n = at + 1;
    reset(); setAt(n); haptic("tap"); toTop();
    if (n < round.items.length) return;
    const score = round.res.filter(Boolean).length;
    setStats((s) => ({ ...s, rounds: s.rounds + 1, best: round.items.length === N ? { ...s.best, [round.what]: Math.max(s.best[round.what] ?? 0, score) } : s.best }));
    if (score === round.items.length) window.setTimeout(() => celebrate({}), 500);
  };
  const isolate = (v: string | number) => `\u2066${v}\u2069`;
  const nameOf = (w: Pick) => pick(w === "mix" ? S.mix : w === "miss" ? S.miss : THEMES.find((x) => x.id === w)!.name, lang);
  const say = (a: L3 | string) => (typeof a === "string" ? a : pick(a, lang));
  const rightText = (q: Quiz) => (q.k === "mcq" ? say(q.a[0]) : q.k === "fill" ? q.a[0] : q.k === "tf" ? pick(q.ok ? S.yes : S.no, lang) : q.items.map(say).join(lang === "ar" ? "، " : ", "));

  /* ---------------- Ikhtiyar ---------------- */
  if (!round) return (
    <div ref={top} className={styles.test} data-flow>
      <section className={styles.intro}>
        <SectionHead title={pick(S.title, lang)} sub={pick(S.sub, lang)} />
        <Sky id="pick" className={styles.pick} stars={[rays(lit(stats.best.mix), N, false), ...THEMES.map((th) => rays(lit(stats.best[th.id]), N, false)), miss.length ? "oooooooo" : "xxxxxxxx"]}>
          <button type="button" className={styles.mix} onClick={() => start("mix")}>
            <Star res={lit(stats.best.mix)} total={N}><Shuffle size={38} strokeWidth={1.7} /></Star>
            <strong className="btn-gold">{pick(S.mix, lang)}</strong><small>{pick(S.mixSub, lang)}{stats.best.mix !== undefined && <><br />{pick(S.best, lang).replace("{n}", String(stats.best.mix))}</>}</small>
          </button>
          <div className={styles.themes}>
            {THEMES.map((th) => (
              <button key={th.id} type="button" onClick={() => start(th.id)}>
                <Star res={lit(stats.best[th.id])} total={N}>{stats.best[th.id] ?? ""}</Star>
                <strong>{pick(th.name, lang)}</strong><small>{stats.best[th.id] === undefined ? pick(S.never, lang) : pick(S.best, lang).replace("{n}", String(stats.best[th.id]))}</small>
              </button>
            ))}
            <button type="button" disabled={!miss.length} onClick={() => start("miss")}>
              <Star res={[]} total={0}><RotateCcw size={22} /></Star>
              <strong>{pick(S.miss, lang)}</strong><small>{miss.length ? pick(S.missSub, lang).replace("{n}", String(miss.length)) : pick(S.missNone, lang)}</small>
            </button>
          </div>
        </Sky>
      </section>
      {stats.asked > 0 && <dl className={styles.stats} data-lands="hop"><div><dd>{stats.rounds}</dd><dt>{pick(S.rounds, lang)}</dt></div><div><dd>{Math.round((stats.right / stats.asked) * 100)}%</dd><dt>{pick(S.rate, lang)}</dt></div></dl>}
    </div>
  );

  /* ---------------- N-natija ---------------- */
  const total = round.items.length, score = round.res.filter(Boolean).length;
  if (at >= total) return (
    <div ref={top} className={styles.end} data-reveal-off>
      <Sky id="end" className={styles.prize} stars={[rays(round.res, total)]}><Star res={round.res} total={total}><span>{isolate(`${score}/${total}`)}</span></Star></Sky>
      <h2>{nameOf(round.what)}</h2>
      <p>{pick(score === total ? S.all : score >= total * 0.6 ? S.most : S.few, lang)}</p>
      <div className={styles.row}><button type="button" className="btn-gold" onClick={() => start(round.what)} disabled={round.what === "miss" && !miss.length}>{pick(S.again, lang)}</button><button type="button" className="btn-ghost" onClick={() => { setRound(null); toTop(); }}>{pick(S.other, lang)}</button></div>
      {score < total && <section><h3>{pick(S.review, lang)}</h3><ul>{round.items.filter((_, i) => !round.res[i]).map(({ quiz: q }) => (
        <li key={q.id}><p>{q.k === "fill" ? <span className="quran-text" lang="ar" dir="rtl">{q.ar.replace("___", q.a[0])}</span> : pick(q.q, lang)}</p>{q.k !== "fill" && <strong>{rightText(q)}</strong>}<p>{pick(q.why, lang)}</p><cite>{srcOf(q.src, lang)}</cite></li>
      ))}</ul></section>}
    </div>
  );

  /* ---------------- So2al ---------------- */
  const { quiz: q, opts } = round.items[at];
  const hue = THEMES.find((x) => x.id === q.th)!.hue;
  const mark = (i: number) => (ok === null ? undefined : i === 0 ? "good" : i === chosen ? "bad" : "dim");
  const tapOrder = (i: number) => {
    if (ok !== null || q.k !== "order") return;
    if (seq.includes(i)) { haptic("tick"); setSeq(seq.slice(0, seq.indexOf(i))); return; }
    const s = [...seq, i];
    haptic("tap"); setSeq(s);
    if (s.length === q.items.length) judge(s.every((x, k) => x === k));
  };
  return (
    <div ref={top} className={styles.quiz} style={{ "--h": hue } as React.CSSProperties} data-reveal-off>
      <header>
        <Sky id="quiz" stars={[rays(round.res, total)]}><Star res={round.res} total={total}>{at + 1}</Star></Sky>
        <p><strong>{nameOf(round.what)}</strong><span>{pick(S.q, lang).replace("{a}", String(at + 1)).replace("{b}", String(total))}</span></p>
        <button type="button" className="icon-btn" onClick={() => { haptic("tick"); setRound(null); toTop(); }} aria-label={pick(S.stop, lang)}><X size={20} /></button>
      </header>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.div key={q.id} className={styles.card} initial={{ rotateY: 88, opacity: 0, scale: 0.92 }} animate={{ rotateY: 0, opacity: 1, scale: 1 }} exit={{ rotateY: -88, opacity: 0, scale: 0.92 }} transition={{ type: "spring", stiffness: 190, damping: 24 }}>
          {q.k === "tf" ? <Swipe text={pick(q.q, lang)} done={ok} onAnswer={(v) => { setChosen(v ? 1 : 0); judge(v === q.ok); }} />
            : q.k === "fill" ? <><p className={styles.hint}>{pick(S.fill, lang)}</p><p className={`quran-text ${styles.verse}`} lang="ar" dir="rtl">{q.ar.split("___")[0]}<span data-s={ok === null ? undefined : ok ? "good" : "bad"}>{chosen === null ? "" : q.a[ok === false ? 0 : chosen]}</span>{q.ar.split("___")[1]}</p>{lang !== "ar" && <p className={styles.tr}>{q.tr[lang]}</p>}</>
              : <><h3>{pick(q.q, lang)}</h3>{q.k === "order" && ok === null && <p className={styles.hint}>{pick(S.order, lang)}</p>}</>}

          {q.k === "tf" && <div className={styles.two}>{[true, false].map((v) => <button key={String(v)} type="button" disabled={ok !== null} data-s={ok === null ? undefined : v === q.ok ? "good" : chosen === (v ? 1 : 0) ? "bad" : "dim"} onClick={() => { setChosen(v ? 1 : 0); judge(v === q.ok); }}>{v ? <Check size={20} /> : <X size={20} />}{pick(v ? S.yes : S.no, lang)}</button>)}</div>}
          {(q.k === "mcq" || q.k === "fill") && <div className={q.k === "fill" ? styles.words : styles.answers}>{opts.map((i, n) => (
            <button key={i} type="button" style={{ "--n": n } as React.CSSProperties} disabled={ok !== null} data-s={mark(i)} lang={typeof q.a[i] === "string" ? "ar" : undefined} dir={typeof q.a[i] === "string" ? "rtl" : undefined} className={typeof q.a[i] === "string" ? "quran-text" : undefined} onClick={() => { setChosen(i); judge(i === 0); }}>
              <span>{say(q.a[i])}</span>{mark(i) === "good" && <Check size={20} />}{mark(i) === "bad" && <X size={20} />}
            </button>
          ))}</div>}
          {q.k === "order" && <ol className={styles.order}>{(ok === null ? opts : q.items.map((_, i) => i)).map((i, n) => {
            const pos = seq.indexOf(i), good = ok !== null && seq[i] === i;
            return <li key={i}><motion.button layout type="button" style={{ "--n": n } as React.CSSProperties} disabled={ok !== null} data-s={ok === null ? (pos >= 0 ? "set" : undefined) : good ? "good" : "bad"} onClick={() => tapOrder(i)}><b>{ok === null ? (pos >= 0 ? pos + 1 : "") : i + 1}</b><span>{pick(q.items[i], lang)}</span></motion.button></li>;
          })}</ol>}
        </motion.div>
      </AnimatePresence>
      {ok !== null && (
        <div ref={why} className={styles.why} tabIndex={-1} role="status" data-ok={ok || undefined}>
          <h4>{ok ? <Check size={22} /> : <X size={22} />}{pick(ok ? S.good : S.bad, lang)}</h4>
          {!ok && (q.k === "mcq" || q.k === "fill") && <p><strong>{pick(S.answer, lang)}{rightText(q)}</strong></p>}
          <p>{pick(q.why, lang)}</p><cite>{srcOf(q.src, lang)}</cite>
          <button type="button" className="btn-gold" onClick={next}>{pick(at + 1 < total ? S.next : S.end, lang)}</button>
        </div>
      )}
    </div>
  );
};
