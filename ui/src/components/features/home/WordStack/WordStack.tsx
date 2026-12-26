"use client";

// 3 wr9at kay-t-jm3ou wa7da fo9 wa7da m3a scroll: dou3a dyal had l-we9t, 7adith l-yawm, aya l-yawm.
import React, { useEffect, useRef } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import { AyahOfDay } from "@/components/features/khatma/AyahOfDay/AyahOfDay";
import { DUAS } from "@/lib/duas";
import { HADITHS_SALAT } from "@/lib/hadithSalat";
import { trOf } from "@/lib/typo";
import { scrub, smooth } from "@/lib/motion/scrub";
import { DAY } from "../useDayTimes";
import styles from "./WordStack.module.css";

export const WordStack = ({ now, scrubs }: { now: number; scrubs: boolean }) => {
  const { t, lang } = useI18n();
  const stack = useRef<HTMLDivElement>(null);
  const dayIndex = Math.floor(now / DAY);
  const dua = DUAS[(dayIndex * 4 + Math.floor(new Date(now).getHours() / 6)) % DUAS.length];
  const hadith = HADITHS_SALAT[dayIndex % HADITHS_SALAT.length];

  // L-wr9at kamlin b nefs t-toul (l-kbira fihom) -> li l-ta7t ma kat-kherjch mn t7t. Wer9a twel mn l-écran:
  // kat-lsse9 mn l-ta7t dyalha (CSS), y3ni t-9raha kamla 9bel ma t-ji li mn b3dha.
  useEffect(() => {
    const el = stack.current;
    if (!el) return;
    const bodies = Array.from(el.querySelectorAll<HTMLElement>("[data-body]"));
    const ro = new ResizeObserver(() => el.style.setProperty("--sheet", `${Math.ceil(Math.max(...bodies.map((b) => b.offsetHeight)))}px`));
    bodies.forEach((b) => ro.observe(b));
    return () => ro.disconnect();
  }, []);

  // Tilifoun: mli wer9a jdida kat-tle3, li t7tha kat-b3ed l lour w kat-dlam (b7al wer9a fo9 wer9a f mek7eb)
  useEffect(() => {
    const el = stack.current;
    if (!el || !scrubs) return;
    const sheets = Array.from(el.children) as HTMLElement[];
    const off = scrub(el, ({ y, vh }) => {
      const s = sheets[0].offsetHeight, step = s + 20;
      sheets.forEach((n, i) => {
        const top = Math.min(70 + i * 12, vh - s - 112), from = i * step - y; // blassa bla sticky
        let away = 0;
        for (let j = i + 1; j < sheets.length; j++) away += smooth(1 - (j * step - y - top) / s, 0, 1);
        const rise = smooth((vh - from) / vh, 0, 0.5);
        n.style.transform = `perspective(1100px) translate3d(0,${((1 - rise) * 90 - away * 10).toFixed(1)}px,0) rotateX(${((1 - rise) * -34 + away * 5).toFixed(2)}deg) rotate(${((1 - rise) * (i % 2 ? 7 : -7) + away * (i % 2 ? -1.6 : 1.6)).toFixed(2)}deg) scale(${(1 - away * 0.055).toFixed(3)})`;
        n.style.setProperty("--shade", (Math.min(1, away) * 0.5).toFixed(3));
      });
    });
    return () => { off(); sheets.forEach((n) => { n.style.transform = ""; n.style.removeProperty("--shade"); }); };
  }, [scrubs]);

  const quote = (title: string, q: { ar: string; fr: string; en: string; src: string; srcAr: string }, href: string, all: string) => (
    <div data-body data-paper className={styles.body}>
      <h3>{title}</h3>
      <p className={`quran-text ${styles.ar}`}>{q.ar}</p>
      {lang !== "ar" && <p className={styles.tr}>{trOf(q, lang)}</p>}
      <div className={styles.foot}>
        <cite>{lang === "ar" ? q.srcAr : q.src}</cite>
        <Link href={href}>{all} <ArrowRight size={16} aria-hidden /></Link>
      </div>
    </div>
  );

  return (
    <section>
      <h2 className={styles.title}>{t("home.words")}</h2>
      <div className={styles.stack} ref={stack} data-reveal-off>
        <article className={`${styles.sheet} ${styles.dua}`} style={{ "--n": 0 } as React.CSSProperties}>{quote(t("home.dua"), dua, "/dua", t("home.dua.all"))}</article>
        <article className={`${styles.sheet} ${styles.hadith}`} style={{ "--n": 1 } as React.CSSProperties}>{quote(t("home.hadith"), hadith, "/salat#hadith", t("salat.hadith.all"))}</article>
        <div className={`${styles.sheet} ${styles.ayah}`} style={{ "--n": 2 } as React.CSSProperties}><div data-body><AyahOfDay /></div></div>
      </div>
    </section>
  );
};
