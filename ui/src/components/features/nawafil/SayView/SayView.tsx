"use client";

// Tab "Chno n-goul": 10 biban (salat, wudu, adhan...), kol wa7ed b l-marahil dyalo f daftar kay-t-9leb war9a b war9a.
// L-biban 3D: lib/three/nawafil/biban.ts (kol bab = [data-bab]); CSS = l-version bla 3D.
// F s-salat: l-mouja = l-3ouloww dyal l-jesm (wa9ef, rake3, sajed); jerr n-no9ta bach t-mchi l ay 7araka.
import React, { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { BookOpen, ChevronLeft, ChevronRight, CircleQuestionMark, DoorOpen, Droplets, GlassWater, HandHeart, Moon, Orbit, Split, Volume2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { SectionHead } from "@/components/features/home/SectionHead/SectionHead";
import { View3D } from "@/components/three/View3D/View3D";
import { useI18n } from "@/i18n/I18nProvider";
import { L3, pick } from "@/lib/adhkar";
import { ARCH, ArchKind } from "@/lib/arches";
import { haptic } from "@/lib/motion/haptics";
import { navFrom } from "@/lib/motion/nav";
import { srcOf } from "@/lib/nawafil";
import { GUIDES, Guide } from "@/lib/nawafilGuides";
import { trOf } from "@/lib/typo";
import { CopyBtn } from "../CopyBtn/CopyBtn";
import { TipsDeck } from "../TipsDeck/TipsDeck";
import styles from "./SayView.module.css";

const S = {
  title: { fr: "Qu'est-ce que je dis ?", en: "What do I say?", ar: "ماذا أقول؟" },
  sub: { fr: "Ouvrez une porte, puis tournez les pages.", en: "Open a door, then turn the pages.", ar: "افتح بابًا ثم اقلب الصفحات." },
  prev: { fr: "Étape précédente", en: "Previous step", ar: "الخطوة السابقة" },
  next: { fr: "Étape suivante", en: "Next step", ar: "الخطوة التالية" },
  again: { fr: "Reprendre au début", en: "Start again", ar: "من البداية" },
  wave: { fr: "Mouvements de la prière", en: "Movements of the prayer", ar: "حركات الصلاة" },
  up: { fr: "debout", en: "standing", ar: "قائمًا" },
  down: { fr: "prosterné", en: "prostrating", ar: "ساجدًا" },
} satisfies Record<string, L3>;
const LOOK: Record<string, [React.ElementType, ArchKind]> = {
  salat: [HandHeart, "lobed"], wudu: [Droplets, "ogee"], adhan: [Volume2, "pointed"], masjid: [DoorOpen, "horseshoe"], witr: [Moon, "gate"],
  siyam: [GlassWater, "horseshoe"], dhikr: [Orbit, "pointed"], istikhara: [Split, "gate"], sahw: [CircleQuestionMark, "ogee"], sajda: [BookOpen, "lobed"],
};

const loadBiban = async () => { const [m, { cooked }] = await Promise.all([import("@/lib/three/nawafil/biban"), import("@/lib/three/denya/mjessem")]); return m.makeBiban(await cooked("/nawafil/bab")); };

/* ---- L-mouja dyal s-salat ---- */
const W = 340, H = 84, yOf = (h: number) => 10 + (1 - h) * (H - 22);
const Wave = ({ guide, at, onAt }: { guide: Guide; at: number; onAt: (n: number) => void }) => {
  const { lang, dir } = useI18n();
  const box = useRef<SVGSVGElement>(null);
  const n = guide.steps.length, pts = guide.steps.map((s, i) => [12 + (i * (W - 24)) / (n - 1), yOf(s.h ?? 1)] as const);
  const line = pts.reduce((d, [x, y], i) => { if (!i) return `M${x} ${y}`; const [px, py] = pts[i - 1], m = (px + x) / 2; return `${d}C${m} ${py} ${m} ${y} ${x} ${y}`; }, "");
  const move = (e: React.PointerEvent) => {
    const r = box.current!.getBoundingClientRect(), k = (e.clientX - r.left) / r.width;
    onAt(Math.min(n - 1, Math.max(0, Math.round((((dir === "rtl" ? 1 - k : k) * W - 12) / (W - 24)) * (n - 1)))));
  };
  return (
    <div className={styles.wave} data-reveal="roll">
      <svg ref={box} viewBox={`0 0 ${W} ${H}`} role="slider" tabIndex={0} aria-label={pick(S.wave, lang)} aria-valuemin={1} aria-valuemax={n} aria-valuenow={at + 1} aria-valuetext={pick(guide.steps[at].t, lang)}
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); move(e); }} onPointerMove={(e) => { if (e.currentTarget.hasPointerCapture(e.pointerId)) move(e); }}
        onKeyDown={(e) => { const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (d) { e.preventDefault(); onAt(Math.min(n - 1, Math.max(0, at + d * (dir === "rtl" ? -1 : 1)))); } }}>
        <path d={`${line}V${H}H12Z`} className={styles.under} /><path d={line} className={styles.curve} />
        {pts.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="3.4" className={styles.stop} data-past={i <= at || undefined} />)}
        <g className={styles.light} style={{ transform: `translate(${pts[at][0]}px, ${pts[at][1]}px)` }}><circle r="15" /><circle r="7.5" /></g>
      </svg>
      <p aria-hidden><span>{pick(S.up, lang)}</span><span>{pick(S.down, lang)}</span></p>
    </div>
  );
};

export const SayView = () => {
  const { lang, dir } = useI18n();
  const router = useRouter();
  const [open, setOpen] = useState("salat");
  const [[at, way], setAt] = useState([0, 1]);
  const player = useRef<HTMLElement>(null);
  const guide = GUIDES.find((g) => g.id === open)!, step = guide.steps[at], n = guide.steps.length, last = at === n - 1;

  // #goul/siyam: l-bab kay-t-7ell direct
  // wait: l-bab kay-t-7ell 9eddam l-3in, 3ad kan-nzlo l d-daftar
  const later = useRef(0);
  const jump = useCallback((id: string, scroll: boolean, wait = 0) => {
    setOpen(id); setAt([0, 1]); clearTimeout(later.current);
    if (scroll) later.current = window.setTimeout(() => player.current?.scrollIntoView({ behavior: "smooth", block: "start" }), wait);
  }, []);
  useEffect(() => () => clearTimeout(later.current), []);
  useEffect(() => {
    const read = () => { const id = window.location.hash.split("/")[1]; if (GUIDES.some((g) => g.id === id)) jump(id, true); };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, [jump]);

  const go = (i: number) => { if (i === at || i < 0 || i >= n) return; haptic("tap"); setAt(([old]) => [i, i > old ? 1 : -1]); };
  const turn = way * (dir === "rtl" ? -1 : 1);
  const Prev = dir === "rtl" ? ChevronRight : ChevronLeft, Next = dir === "rtl" ? ChevronLeft : ChevronRight;
  return (
    <div className={styles.say} data-flow>
      <section>
        <SectionHead title={pick(S.title, lang)} sub={pick(S.sub, lang)} />
        <div className={styles.wall} data-card data-bare>
          <View3D load={loadBiban} className={styles.view} data={{ sel: GUIDES.findIndex((g) => g.id === open), dir: `${lang}${dir}` }} />
          <div className={styles.doors}>
          {GUIDES.map((g) => {
            const [Icon, kind] = LOOK[g.id], on = g.id === open;
            return (
              <button key={g.id} type="button" className={styles.door} data-on={on || undefined} aria-pressed={on} style={{ "--h": g.hue } as React.CSSProperties} onClick={() => { haptic("open"); jump(g.id, true, 620); window.history.replaceState(null, "", `#goul/${g.id}`); }}>
                <span className={styles.arch} data-bab>
                  <span style={{ clipPath: ARCH[kind].clip }}><b /><b /></span>
                  <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden><path d={ARCH[kind].path} /></svg>
                  <Icon size={24} strokeWidth={1.8} />
                </span>
                <strong data-soukh>{pick(g.name, lang)}</strong>
              </button>
            );
          })}
          </div>
        </div>
      </section>

      <section ref={player} className={styles.player} style={{ "--h": guide.hue } as React.CSSProperties}>
        <header key={guide.id}><h3>{pick(guide.name, lang)}</h3><p>{pick(guide.sub, lang)}</p></header>
        {guide.id === "salat" ? <Wave guide={guide} at={at} onAt={go} /> : (
          <div className={styles.beads}>{guide.steps.map((s, i) => <button key={s.id} type="button" aria-label={`${i + 1}. ${pick(s.t, lang)}`} aria-current={i === at ? "step" : undefined} data-past={i <= at || undefined} onClick={() => go(i)}><i /></button>)}</div>
        )}
        <div className={styles.nav}>
          <button type="button" onClick={() => go(at - 1)} disabled={!at} aria-label={pick(S.prev, lang)}><Prev size={24} /></button>
          <p aria-live="polite"><strong>{pick(step.t, lang)}</strong><span>{`\u2066${at + 1} / ${n}\u2069`}</span></p>
          <button type="button" onClick={() => go(last ? 0 : at + 1)} aria-label={pick(last ? S.again : S.next, lang)} data-main=""><Next size={24} /></button>
        </div>
        <div className={styles.book} data-land="door" data-land-from="start">
          <AnimatePresence mode="popLayout" initial={false} custom={turn}>
            <motion.article key={`${guide.id}-${step.id}`} className={styles.page} custom={turn} drag="x" dragDirectionLock dragConstraints={{ left: 0, right: 0 }} dragElastic={0.35} dragSnapToOrigin
              onDragEnd={(_, i) => { const d = i.offset.x * (dir === "rtl" ? 1 : -1); if (Math.abs(i.offset.x) > 60 || Math.abs(i.velocity.x) > 500) go(at + Math.sign(d)); }}
              variants={{ in: (s: number) => ({ rotateY: s * 62, x: `${s * 24}%`, opacity: 0 }), on: { rotateY: 0, x: 0, opacity: 1 }, out: (s: number) => ({ rotateY: s * -74, x: `${s * -34}%`, opacity: 0 }) }}
              initial="in" animate="on" exit="out" transition={{ type: "spring", stiffness: 210, damping: 27 }}>
              {step.say?.map((s, i) => (
                <div key={i} className={styles.line}>
                  {s.label && <h4>{pick(s.label, lang)}</h4>}
                  <p className="quran-text" lang="ar" dir="rtl">{s.ar}</p>
                  {lang !== "ar" && s.tl && <p className={styles.tl}>{s.tl}</p>}
                  {lang !== "ar" && s.tr && <p>{trOf(s.tr, lang)}</p>}
                  <footer>{s.n && <b>{`\u2066× ${s.n}\u2069`}</b>}{s.src && <cite>{srcOf(s.src, lang)}</cite>}<CopyBtn text={s.ar} /></footer>
                </div>
              ))}
              {step.note && <p className={styles.note}>{pick(step.note, lang)}{step.src && <cite>{srcOf(step.src, lang)}</cite>}</p>}
              {last && guide.link && <button type="button" className={styles.link} onClick={(e) => { navFrom(guide.link!.href, e.currentTarget); router.push(guide.link!.href); }}>{pick(guide.link.label, lang)}</button>}
            </motion.article>
          </AnimatePresence>
        </div>
      </section>
      <TipsDeck />
    </div>
  );
};
