"use client";

// Page /qissas: Qissas l-anbiya2 — timeline men Adam 7tta Mohammed ﷺ.
//   - Tri9 dyal l-9afila: khett kay-lwi bin 25 m7etta, w fanous kay-mchi fih m3a s-scroll (useRoute)
//   - Kol 7e9ba (era) b l-kotban (dunes) dyalha: mn l-fjer dyal l-insaniya 7ta l khatam n-nabiyyin
//   - Rail dyal l-7e9bat (sticky) b scroll-spy -> kat-nzel l ay 7e9ba b lamsa
//   - Sheet: l-qissa, l-ayat (rasm 'uthmani + tarjama), l-3ibar, sabi9 / lli mor
// Tilifoun: tri9 3la jenb (start). PC: tri9 f l-west, l-qissas bdal bdal.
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
import { useRoute } from "./useRoute";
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
} satisfies Record<string, L3>;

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
  const routeRef = useRef<HTMLDivElement>(null);
  const roadRef = useRef<SVGSVGElement>(null);
  const lampRef = useRef<HTMLSpanElement>(null);
  const railRef = useRef<HTMLDivElement>(null);

  useRoute(routeRef, roadRef, lampRef);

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
    setOpen(i);
    const id = PROPHETS[i].id;
    setRead((r) => (r.includes(id) ? r : [...r, id]));
  };
  const nextUnread = PROPHETS.findIndex((p) => !read.includes(p.id));
  const cur = open != null ? PROPHETS[open] : null;

  const groups = useMemo(() => ERAS.map((e) => ({ e, items: PROPHETS.map((p, i) => ({ p, i })).filter((x) => x.p.era === e.id) })), []);
  const heroAya = ayaOf(12, 111)?.[0] ?? "";
  const heroCut = heroAya.indexOf("مَا كَانَ");

  return (
    <div className={styles.page}>
      {/* ===== L-3onwan ===== */}
      <section className={styles.hero} data-bare>
        <h1 className={styles.title}>{P(S.title)}</h1>
        <p className={`quran-text ${styles.heroAya}`}>{heroCut > 0 ? heroAya.slice(0, heroCut).trim() : heroAya}</p>
        <p className={styles.sub}>{P(S.sub)}</p>
        <div className={styles.heroStats}>
          <button className="btn-gold" onClick={() => openAt(nextUnread < 0 ? 0 : nextUnread)}>
            <BookOpenCheck size={17} /> <span>{read.length === 0 ? P(S.start) : `${P(S.resume)}, ${name(PROPHETS[nextUnread < 0 ? 0 : nextUnread])}`}</span>
          </button>
          <div className={styles.progress}>
            <span className={styles.steps} aria-hidden>{PROPHETS.map((p) => <i key={p.id} data-on={read.includes(p.id) || undefined} data-big={p.ulul || undefined} />)}</span>
            <span><b>{num(read.length)}</b> / {num(PROPHETS.length)} {P(S.read)}</span>
          </div>
        </div>
      </section>

      {/* ===== Rail dyal l-7e9bat ===== */}
      <nav className={styles.rail} ref={railRef} aria-label={P(S.title)}>
        {ERAS.map((e) => (
          <button key={e.id} data-era={e.id} style={{ "--h": e.hue } as React.CSSProperties} onClick={() => jump(e.id)} aria-current={era === e.id ? "true" : undefined}>{P(e.t)}</button>
        ))}
      </nav>

      {/* ===== Tri9 dyal l-9afila ===== */}
      <div className={styles.route} ref={routeRef}>
        <svg className={styles.road} ref={roadRef} aria-hidden />
        {groups.map(({ e, items }) => (
          <section key={e.id} id={`era-${e.id}`} className={styles.era} style={{ "--h": e.hue } as React.CSSProperties}>
            <header className={styles.dunes}>
              <svg viewBox="0 0 1200 200" preserveAspectRatio="none" aria-hidden>
                <path d="M0 118C180 40 330 150 520 96S900 30 1200 110V200H0Z" /><path d="M0 160C240 90 420 190 660 142S1010 100 1200 158V200H0Z" /><path d="M0 186C200 150 460 204 700 176S1050 160 1200 190V200H0Z" />
              </svg>
              <h2>{P(e.t)}</h2>
            </header>
            {items.map(({ p, i }) => {
              const done = read.includes(p.id);
              return (
                <article key={p.id} className={styles.item} data-side={i % 2 ? "end" : "start"} data-ulul={p.ulul || undefined}>
                  <span className={styles.stop} data-stop data-done={done || undefined} aria-hidden>{done ? <Check size={17} strokeWidth={3} /> : num(i + 1)}</span>
                  <button className={`fx-card ${styles.card}`} onClick={() => openAt(i)} data-land="deal" data-land-from={i % 2 ? "end" : "start"}>
                    <span className={styles.names}>
                      <strong className="quran-text">{p.ar}</strong>
                      {lang !== "ar" && <em>{name(p)}</em>}
                    </span>
                    <span className={styles.ptitle}>{P(p.title)}</span>
                    <span className={styles.teaser}>{P(p.story)}</span>
                    <span className={styles.facts}>
                      {p.ulul && <span className={styles.ulul}><Crown size={14} /> {P(S.ulul)}</span>}
                      {p.surah && <span>{P(S.sura)} {num(p.surah)}</span>}
                      <span>{P(p.people)}</span>
                    </span>
                    <span className={styles.go}>{done ? P(S.done) : P(S.open)} {lang === "ar" ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}</span>
                  </button>
                </article>
              );
            })}
          </section>
        ))}
        <span className={styles.lamp} ref={lampRef} aria-hidden>
          <span>
            <i />
            <svg viewBox="0 0 40 60"><path d="M20 0v8" /><path d="M12 14c0-8 16-8 16 0Z" /><path d="M9 14h22l-3 6H12Z" /><path className={styles.pane} d="M12 20h16l3 18-5 8H14l-5-8Z" /><path d="M20 20v26M12 46h16l2 6H10Z" /></svg>
          </span>
        </span>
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
        <span className={styles.dEra}><Sparkles size={12} /> {P(e.t)} · {num(i + 1)}/{num(PROPHETS.length)}</span>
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
              <p className="quran-text">{t[0]} <span className={styles.ayaNum}>﴿{toArabicDigits(a)}﴾</span></p>
              {lang !== "ar" && <figcaption>{lang === "en" ? t[2] : t[1]}</figcaption>}
              <cite>{P(S.sura)} {lang === "ar" ? SURAHS[s - 1].ar : SURAHS[s - 1].translit} · {num(a)}</cite>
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
