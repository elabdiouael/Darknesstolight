"use client";

// 3 kalimat d l-yawm = parafane (paravent) b 3 dfat: aya (kaghet d l-mushaf), dou3a (lacquer khder), 7adith (r-re99).
// L-weseteniya wa9fa 9eddamek, w j-jouj l-khrin m-lwiyin 3la l-mefsla. Jerr b l-yed / clic 3la dfa / l-7rouf -> kat-dour.
// Kolchi HTML 7a9i9i (ktaba, audio, liens) w ghir `transform` + `opacity` -> l-compositor bo7do kay-khdem.
import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { MotionValue, animate, motion, useMotionValue, useTransform } from "framer-motion";
import { ArrowRight, BookOpenText, HeartHandshake, ScrollText } from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import { AyahOfDay } from "@/components/features/khatma/AyahOfDay/AyahOfDay";
import { DUAS } from "@/lib/duas";
import { HADITHS_SALAT } from "@/lib/hadithSalat";
import { scrub, smooth } from "@/lib/motion/scrub";
import { trOf } from "@/lib/typo";
import { useRug } from "@/lib/useRug";
import { SectionHead } from "../SectionHead/SectionHead";
import { DAY } from "../useDayTimes";
import styles from "./WordScreen.module.css";

const N = 3;
/** Ch7al b3ida d-dfa 3la l-west: -1.5 .. 1.5 (dawra m-sdouda) */
const away = (i: number, p: number) => { const d = (((i - p) % N) + N) % N; return d > N / 2 ? d - N : d; };
const rad = Math.PI / 180;

/** L-9ews d l-fo9 (nefs l-9ews dyal l-formulaire d d-dkhla) */
const Crest = () => (
  <svg className={styles.crest} viewBox="0 0 440 120" preserveAspectRatio="none" aria-hidden>
    <path d="M1 121V96C1 52 78 46 142 30 178 21 204 14 220 1c16 13 42 20 78 29 64 16 141 22 141 66v25" />
    <path d="M10 121V99c0-37 72-41 136-57 34-8 58-16 74-29 16 13 40 21 74 29 64 16 136 20 136 57v22" />
  </svg>
);

interface LeafProps { i: number; at: number; p: MotionValue<number>; w: MotionValue<number>; bend: MotionValue<number>; kind: string; on: boolean; label: string; children: React.ReactNode }
const Leaf = ({ i, at, p, w, bend, kind, on, label, children }: LeafProps) => {
  const d = useTransform(p, (v) => away(at, v));
  // Kol dfa m-rbouta b 7afet jart-ha: x w z mn l-mefsla, machi "slide"
  const transform = useTransform([d, w, bend], ([k, W, B]: number[]) => {
    const a = Math.min(1, Math.abs(k)), s = Math.sign(k), th = a * B * rad, far = Math.max(0, Math.abs(k) - 1);
    const x = s * (W / 2) * a * (1 + Math.cos(th)), z = -(W / 2) * Math.sin(th) * a - far * W * 0.7;
    return `translate3d(${(x - s * far * W * 0.9).toFixed(2)}px,0,${z.toFixed(2)}px) rotateY(${(s * a * B).toFixed(3)}deg)`;
  });
  const opacity = useTransform(d, (k) => 1 - Math.min(1, Math.max(0, Math.abs(k) - 1.06) * 5));
  const shade = useTransform(d, (k) => Math.min(1, Math.abs(k)) * 0.62);
  const zIndex = useTransform(d, (k) => 10 - Math.round(Math.abs(k) * 4));
  return (
    <motion.article className={styles.leaf} data-kind={kind} style={{ transform, opacity, zIndex }} inert={!on} aria-hidden={!on} aria-label={label} role="tabpanel" id={`parole-${i}`} aria-labelledby={`parole-t-${i}`} data-paper={kind !== "dua" || undefined}>
      <Crest />
      <div className={styles.body}>{children}</div>
      <motion.span className={styles.shade} style={{ opacity: shade }} aria-hidden />
    </motion.article>
  );
};

export const WordScreen = ({ now, scrubs }: { now: number; scrubs: boolean }) => {
  const { t, lang, dir } = useI18n();
  const dayIndex = Math.floor(now / DAY), side = dir === "rtl" ? -1 : 1;
  const dua = DUAS[(dayIndex * 4 + Math.floor(new Date(now).getHours() / 6)) % DUAS.length];
  const hadith = HADITHS_SALAT[dayIndex % HADITHS_SALAT.length];

  const stage = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(0);
  const p = useMotionValue(0), w = useMotionValue(680), bend = useMotionValue(56);
  useRug(stage);

  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    let fold = scrubs ? 1 : 0, last = -1;
    const rest = () => { const r = window.innerWidth <= 860 ? 66 : 56, v = r + (89 - r) * fold; if (v !== last) { last = v; bend.set(v); } };
    const ro = new ResizeObserver(() => { const leaf = el.querySelector<HTMLElement>("article"); if (leaf) w.set(leaf.offsetWidth); rest(); });
    ro.observe(el);
    // L-parafane kay-dkhol m-twi (d-dfat m-lass9in f l-3om9, m-dellmin) w kay-t-7ell m3a s-scroll
    const off = scrubs ? scrub(el, ({ y, vh }) => { fold = 1 - smooth((vh + y) / vh, 0.12, 0.62); rest(); }) : undefined;
    return () => { ro.disconnect(); off?.(); };
  }, [w, bend, scrubs]);

  const turnTo = (target: number, velocity = 0) => {
    // `p` f l-blassa li kat-ban (imin = +). RTL: d-dfa i kat-koun f -i
    setOn((((side * Math.round(target)) % N) + N) % N);
    animate(p, Math.round(target), { type: "spring", stiffness: 120, damping: 19, mass: 0.9, velocity });
  };
  const show = (i: number) => turnTo(p.get() + away(side * i, p.get())); // mn 9reb jiha

  // Jerr: l-parafane kay-tbe3 l-yed. F tilifoun s-scroll l-3adi (fo9 / t7t) kay-b9a dyal l-navigateur (touch-action: pan-y)
  const drag = useRef<{ id: number; x: number; from: number; v: number; at: number; moved: boolean } | null>(null);
  const down = (e: React.PointerEvent) => {
    if (e.button || (e.target as Element).closest("a, button, textarea, input")) return;
    drag.current = { id: e.pointerId, x: e.clientX, from: p.get(), v: 0, at: e.timeStamp, moved: false };
  };
  const move = (e: React.PointerEvent) => {
    const g = drag.current;
    if (!g || g.id !== e.pointerId) return;
    const dx = e.clientX - g.x;
    if (!g.moved && Math.abs(dx) < 8) return;
    if (!g.moved) { g.moved = true; p.stop(); stage.current?.setPointerCapture(e.pointerId); }
    const next = g.from - dx / (w.get() * 0.82), dt = Math.max(1, e.timeStamp - g.at) / 1000;
    g.v = g.v * 0.7 + ((next - p.get()) / dt) * 0.3; g.at = e.timeStamp;
    p.set(next);
  };
  const up = (e: React.PointerEvent) => {
    const g = drag.current;
    drag.current = null;
    if (!g || g.id !== e.pointerId) return;
    if (g.moved) { turnTo(Math.max(Math.round(g.from) - 1, Math.min(Math.round(g.from) + 1, p.get() + g.v * 0.16)), g.v); return; }
    // Clic 3la dfa d j-jenb -> kat-ji l l-west
    const box = stage.current!.getBoundingClientRect(), dx = e.clientX - box.left - box.width / 2;
    if (Math.abs(dx) > w.get() / 2) turnTo(Math.round(p.get()) + Math.sign(dx));
  };
  const keys = (e: React.KeyboardEvent) => {
    const step = e.key === "ArrowRight" ? side : e.key === "ArrowLeft" ? -side : 0;
    if (!step) return;
    e.preventDefault();
    const i = (on + step + N) % N;
    show(i);
    (e.currentTarget.children[i] as HTMLElement).focus();
  };

  const quote = (q: { ar: string; fr: string; en: string; src: string; srcAr: string }, href: string, all: string) => (
    <>
      <p className={`quran-text ${styles.ar}`} lang="ar">{q.ar}</p>
      {lang !== "ar" && <p className={styles.tr}>{trOf(q, lang)}</p>}
      <footer className={styles.foot}>
        <cite>{lang === "ar" ? q.srcAr : q.src}</cite>
        <Link href={href}>{all} <ArrowRight size={16} aria-hidden /></Link>
      </footer>
    </>
  );
  const leaves = [
    { kind: "ayah", title: t("home.ayahOfDay"), icon: BookOpenText, node: <div className={styles.ayah}><AyahOfDay bare /></div> },
    { kind: "dua", title: t("home.dua"), icon: HeartHandshake, node: quote(dua, "/dua", t("home.dua.all")) },
    { kind: "hadith", title: t("home.hadith"), icon: ScrollText, node: quote(hadith, "/salat#hadith", t("salat.hadith.all")) },
  ];

  return (
    <section>
      <SectionHead title={t("home.words")} />
      <div className={styles.tabs} role="tablist" aria-label={t("home.words")} onKeyDown={keys}>
        {leaves.map((l, i) => (
          <button key={l.kind} type="button" role="tab" id={`parole-t-${i}`} aria-selected={on === i} aria-controls={`parole-${i}`} tabIndex={on === i ? 0 : -1} onClick={() => show(i)}>
            <l.icon size={18} aria-hidden /> <span>{l.title}</span>
          </button>
        ))}
      </div>
      <div ref={stage} className={styles.stage} dir="ltr" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { if (drag.current?.moved) turnTo(p.get()); drag.current = null; }} data-reveal-off>
        <span className={styles.beam} aria-hidden />
        <div className={styles.screen}>
          {leaves.map((l, i) => (
            <Leaf key={l.kind} i={i} at={side * i} p={p} w={w} bend={bend} kind={l.kind} on={on === i} label={l.title}>
              <div dir={dir} className={styles.inner}><h3>{l.title}</h3>{l.node}</div>
            </Leaf>
          ))}
        </div>
      </div>
    </section>
  );
};
