"use client";

// Page /qissas: Qissas l-anbiya2, men Adam 7tta Mohammed ﷺ.
//   - T-tri9 (lib/three/qissas/tri9.ts): kol qissa 3ndha maquette 3D b l-blassa wla l-7aja li mchhoura biha. Bla 7ta tswira d nabi wla d chi insan.
//     Jerra = kat-dour l-maquette, lamsa = kat-t7ell l-qissa, sahm / 7e9ba / carte = kat-mchi liha. 9nadel d t-tri9 = l-qissas li t-9raw.
//   - T7t: l-7e9bat (rail sticky b scroll-spy) w l-25 qissa b tsawer dyal l-maquettes
//   - Sheet: l-qissa, l-ayat (rasm 'uthmani + tarjama), l-3ibar, sabi9 / lli mor
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { BookOpenCheck, Check, ChevronLeft, ChevronRight, Crown, Lightbulb, MapPin, ScrollText, Sparkles } from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import { Sheet } from "@/components/common/Sheet/Sheet";
import { useLocalState } from "@/lib/localStore";
import { L3, pick } from "@/lib/adhkar";
import { ERAS, PROPHETS, Prophet } from "@/lib/qissas";
import { ayaOf } from "@/lib/ayatText";
import { SURAHS, toArabicDigits } from "@/lib/quran";
import { Inset, Scene } from "@/components/three/Scene/Scene";
import { useClaim } from "@/components/three/Scene/useClaim";
import { haptic } from "@/lib/motion/haptics";
import { openTanwin } from "@/lib/tanwin";
import theme from "@/components/common/Theme/theme.module.css";
import { Tswira } from "../Tswira/Tswira";
import styles from "./QissasView.module.css";

const S = {
  title: { fr: "Qiṣaṣ al-Anbiyâ'", en: "Qisas al-Anbiya'", ar: "قصص الأنبياء" },
  sub: {
    fr: "Vingt-cinq prophètes cités dans le Coran, d'Âdam à Muḥammad ﷺ. Parcours le temps, lis leurs histoires et retiens leurs leçons.",
    en: "Twenty-five prophets named in the Quran, from Adam to Muhammad ﷺ. Travel through time, read their stories and keep their lessons.",
    ar: "خمسة وعشرون نبيًّا ذكرهم القرآن، من آدم إلى محمد ﷺ. سافر عبر الزمن، واقرأ قصصهم، وخذ منها العبرة.",
  },
  read: { fr: "récits lus", en: "stories read", ar: "قصة مقروءة" },
  ulul: { fr: "Ulul-'Azm", en: "Ulul-'Azm", ar: "أولو العزم" },
  ululHint: { fr: "Les cinq messagers les plus résolus", en: "The five most resolute messengers", ar: "الرسل الخمسة أصحاب العزم" },
  sura: { fr: "Sourate", en: "Surah", ar: "سورة" },
  sent: { fr: "Envoyé à", en: "Sent to", ar: "أُرسل إلى" },
  story: { fr: "Le récit", en: "The story", ar: "القصة" },
  ayat: { fr: "Dans le Coran", en: "In the Quran", ar: "في القرآن" },
  lessons: { fr: "Leçons", en: "Lessons", ar: "العِبر" },
  open: { fr: "Lire le récit", en: "Read the story", ar: "اقرأ القصة" },
  done: { fr: "Lu", en: "Read", ar: "مقروءة" },
  prev: { fr: "Précédent", en: "Previous", ar: "السابق" },
  next: { fr: "Suivant", en: "Next", ar: "التالي" },
  order: {
    fr: "Ordre chronologique approximatif ; Allah sait mieux.",
    en: "Approximate chronological order; Allah knows best.",
    ar: "الترتيب الزمني تقريبي، والله أعلم.",
  },
  start: { fr: "Commencer par Âdam", en: "Start with Adam", ar: "ابدأ بآدم" },
  resume: { fr: "Continuer", en: "Continue", ar: "تابع" },
  again: { fr: "Relire", en: "Read again", ar: "أعد القراءة" },
} satisfies Record<string, L3>;

const loadTri9 = (id: string) => import("@/lib/three/qissas/tri9").then((m) => m.loadTri9(id));
const IDS = PROPHETS.map((p) => p.id);
const NO_READ: string[] = [];
const eraOf = (id: string) => ERAS.find((e) => e.id === id)!;

export const QissasView = () => {
  const { lang } = useI18n();
  const P = useCallback((l: L3) => pick(l, lang), [lang]);
  const num = (n: number) => (lang === "ar" ? toArabicDigits(n) : String(n));
  const name = (p: Prophet) => (lang === "ar" ? p.ar : lang === "en" ? p.en : p.fr);
  const [read, setRead] = useLocalState<string[]>("ltd.qissas.read", NO_READ);
  const [open, setOpen] = useState<number | null>(null);
  const [era, setEra] = useState(ERAS[0].id);
  const railRef = useRef<HTMLDivElement>(null), top = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(() => Math.max(0, PROPHETS.findIndex((p) => !read.includes(p.id))));
  const [load] = useState(() => () => loadTri9(IDS[at]));
  useClaim(top);

  // Scroll-spy: l-7e9ba li f west l-écran
  useEffect(() => {
    const els = ERAS.map((e) => document.getElementById(`era-${e.id}`)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver((ents) => {
      ents.forEach((en) => { if (en.isIntersecting) setEra(en.target.id.slice(4)); });
    }, { rootMargin: "-45% 0px -50% 0px" });
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
  // Chip l-active dima f l-écran (rail horizontal)
  useEffect(() => {
    const chip = railRef.current?.querySelector<HTMLElement>(`[data-era="${era}"]`);
    const rail = railRef.current;
    if (!chip || !rail) return;
    rail.scrollTo({ left: chip.offsetLeft - rail.clientWidth / 2 + chip.clientWidth / 2, behavior: "smooth" });
  }, [era]);

  const jump = (id: string) => {
    const el = document.getElementById(`era-${id}`);
    if (!el) return;
    window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 150, behavior: "smooth" });
  };

  const openAt = (i: number) => {
    setOpen(i); setAt(i); haptic("open");
    const id = PROPHETS[i].id;
    setRead((r) => (r.includes(id) ? r : [...r, id]));
  };
  const go = (d: number) => setAt((i) => Math.min(PROPHETS.length - 1, Math.max(0, i + d)));
  const nextUnread = PROPHETS.findIndex((p) => !read.includes(p.id));
  const cur = open != null ? PROPHETS[open] : null;

  const groups = useMemo(() => ERAS.map((e) => ({ e, items: PROPHETS.map((p, i) => ({ p, i })).filter((x) => x.p.era === e.id) })), []);
  const rtl = lang === "ar", Prev = rtl ? ChevronRight : ChevronLeft, Next = rtl ? ChevronLeft : ChevronRight, now = PROPHETS[at], isRead = read.includes(now.id);
  const flags = useMemo(() => PROPHETS.map((p) => read.includes(p.id)), [read]);
  const scene = (i: Inset) => ({ ids: IDS, at, read: flags, rtl, top: i.top, bottom: i.bottom });
  const onScene = (n: string, v: number) => { if (n === "tap:maquette") openAt(v); else if (n === "tap:qissa") { haptic("tick"); setAt(v); } };
  const heroAya = openTanwin(ayaOf(12, 111)?.[0] ?? "");
  const heroCut = heroAya.indexOf("مَا كَانَ");

  return (
    <div className={`${theme.theme} ${styles.page}`} data-flow>
      {/* ===== T-tri9 ===== */}
      <div ref={top}>
        <Scene className={styles.tri9} load={load} data={scene} memoKey="ltd.gov.tri9" onEvent={onScene} label={P(S.title)} flat={<Tswira i={at} className={styles.flat} />}>
          <header className={styles.head} data-over-top>
            <h1>{P(S.title)}</h1>
            <p className="quran-text">{heroCut > 0 ? heroAya.slice(0, heroCut).trim() : heroAya}</p>
          </header>
          <div className={styles.deck} data-over-bottom>
            <span className={styles.steps} aria-hidden>{PROPHETS.map((p, i) => <i key={p.id} data-on={flags[i] || undefined} data-at={i === at || undefined} />)}</span>
            <button type="button" className={styles.arrow} onClick={() => go(-1)} disabled={at === 0} aria-label={P(S.prev)}><Prev size={24} /></button>
            <div className={styles.now} key={now.id} aria-live="polite">
              <small>{num(at + 1)} / {num(PROPHETS.length)}{now.ulul && <span><Crown size={14} /> {P(S.ulul)}</span>}</small>
              <strong><b className="quran-text">{now.ar}</b>{lang !== "ar" && <em>{name(now)}</em>}</strong>
              <span>{P(now.title)}</span>
            </div>
            <button type="button" className={styles.arrow} onClick={() => go(1)} disabled={at === PROPHETS.length - 1} aria-label={P(S.next)}><Next size={24} /></button>
            <div className={styles.acts}>
              <button type="button" className={styles.main} onClick={() => openAt(at)}><BookOpenCheck size={19} /> {isRead ? P(S.again) : P(S.open)}</button>
              {nextUnread >= 0 && nextUnread !== at && <button type="button" className={styles.side} onClick={() => setAt(nextUnread)}>{P(S.resume)}</button>}
            </div>
          </div>
        </Scene>
        <p className={styles.sub}>{P(S.sub)}</p>
        <p className={styles.count}><b>{num(read.length)}</b> / {num(PROPHETS.length)} {P(S.read)}</p>
      </div>

      {/* ===== Rail dyal l-7e9bat ===== */}
      <nav className={styles.rail} ref={railRef} aria-label={P(S.title)}>
        {ERAS.map((e) => (
          <button key={e.id} data-era={e.id} style={{ "--h": e.hue } as React.CSSProperties} onClick={() => jump(e.id)} aria-current={era === e.id ? "true" : undefined}>{P(e.t)}</button>
        ))}
      </nav>

      {/* ===== L-25 qissa ===== */}
      <div className={styles.route}>
        {groups.map(({ e, items }) => (
          <section key={e.id} id={`era-${e.id}`} className={styles.era}>
            <h2>{P(e.t)}</h2>
            <div className={styles.cards} data-n={items.length}>
              {items.map(({ p, i }) => (
                <button key={p.id} type="button" className={styles.card} data-done={flags[i] || undefined} onClick={() => openAt(i)}>
                  <Tswira i={i} />
                  <span className={styles.names}><strong className="quran-text">{p.ar}</strong>{lang !== "ar" && <em>{name(p)}</em>}</span>
                  <span className={styles.ptitle}>{P(p.title)}</span>
                  <span className={styles.facts}>{p.ulul && <span className={styles.ulul}><Crown size={14} /> {P(S.ulul)}</span>}{p.surah && <span>{P(S.sura)} {num(p.surah)}</span>}<span>{P(p.people)}</span></span>
                  <span className={styles.no}>{flags[i] ? <Check size={16} strokeWidth={3} aria-label={P(S.done)} /> : num(i + 1)}</span>
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>
      <p className={styles.order} data-bare><Crown size={15} /> <b>{P(S.ulul)}</b> {P(S.ululHint)}. {P(S.order)}</p>

      {/* ===== Sheet dyal l-qissa ===== */}
      <Sheet open={!!cur} onClose={() => setOpen(null)} label={cur ? name(cur) : ""} tone={cur ? `hsl(${eraOf(cur.era).hue} 60% 66%)` : undefined} wide>
        {cur && open != null && (
          <StoryDetail key={cur.id} p={cur} i={open} P={P} lang={lang} num={num} name={name}
            onPrev={() => openAt((open - 1 + PROPHETS.length) % PROPHETS.length)}
            onNext={() => openAt((open + 1) % PROPHETS.length)} />
        )}
      </Sheet>
    </div>
  );
};

interface DetailProps { p: Prophet; i: number; P: (l: L3) => string; lang: string; num: (n: number) => string; name: (p: Prophet) => string; onPrev: () => void; onNext: () => void }
const StoryDetail = ({ p, i, P, lang, num, name, onPrev, onNext }: DetailProps) => {
  const rtl = lang === "ar";
  const e = eraOf(p.era);
  const prev = PROPHETS[(i - 1 + PROPHETS.length) % PROPHETS.length], next = PROPHETS[(i + 1) % PROPHETS.length];
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { ref.current?.parentElement?.scrollTo({ top: 0 }); }, []);
  return (
    <motion.div ref={ref} className={styles.detail} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
      <header className={styles.dHead}>
        <Tswira i={i} className={styles.dPic} />
        <span className={styles.dEra}><Sparkles size={14} /> {P(e.t)}, {num(i + 1)} / {num(PROPHETS.length)}</span>
        <strong className="quran-text">{p.ar}</strong>
        {lang !== "ar" && <em>{name(p)}</em>}
        <span className={styles.dTitle}>{P(p.title)}</span>
        <div className={styles.dChips}>
          {p.ulul && <span className={styles.badge}><Crown size={11} /> {P(S.ulul)}</span>}
          {p.surah && <span className={styles.badgeSura}><ScrollText size={11} /> {P(S.sura)} {lang === "ar" ? SURAHS[p.surah - 1].ar : SURAHS[p.surah - 1].translit}</span>}
          <span className={styles.badgePeople}><MapPin size={11} /> {P(S.sent)} : {P(p.people)}</span>
        </div>
      </header>

      <section className={styles.dBlock}>
        <span className={styles.label}><BookOpenCheck size={13} /> {P(S.story)}</span>
        <p className={styles.dStory}>{P(p.story)}</p>
      </section>

      <section className={styles.dBlock}>
        <span className={styles.label}><ScrollText size={13} /> {P(S.ayat)}</span>
        {p.ayat.map(({ ref: [s, a] }) => {
          const t = ayaOf(s, a);
          if (!t) return null;
          return (
            <figure key={`${s}:${a}`} className={styles.aya}>
              <p className="quran-text">{openTanwin(t[0])} <span className={styles.ayaNum}>﴿{toArabicDigits(a)}﴾</span></p>
              {lang !== "ar" && <figcaption>{lang === "en" ? t[2] : t[1]}</figcaption>}
              <cite>{P(S.sura)} {lang === "ar" ? SURAHS[s - 1].ar : SURAHS[s - 1].translit} {num(a)}</cite>
            </figure>
          );
        })}
      </section>

      <section className={styles.dBlock}>
        <span className={styles.label}><Lightbulb size={13} /> {P(S.lessons)}</span>
        <ol className={styles.lessons}>
          {p.lessons.map((l, k) => <li key={k}><span>{num(k + 1)}</span>{P(l)}</li>)}
        </ol>
      </section>

      <nav className={styles.dNav}>
        <button onClick={onPrev}>{rtl ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}<span><small>{P(S.prev)}</small>{name(prev)}</span></button>
        <button onClick={onNext} className={styles.dNext}><span><small>{P(S.next)}</small>{name(next)}</span>{rtl ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}</button>
      </nav>
    </motion.div>
  );
};
