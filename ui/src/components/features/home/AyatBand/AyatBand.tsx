"use client";

// Charrit l-ayat: 7zam menssouj b d-dhab 3la 7rir khder (b7al 7izam l-Ka3ba), kay-dour bla ma y-wqef.
// L-3arbiya kat-t9ra mn l-imin -> l-ayat kay-dkhlou mn l-iser w kay-mchiw l l-imin: bdayt l-aya hiya li kat-ban l-lowla.
// Transform wa7ed 3la l-GPU (0 JS f kol frame). Kol aya = lien l blasstha f l-Mushaf.
import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useI18n } from "@/i18n/I18nProvider";
import { bandOfDay } from "@/lib/bandAyat";
import { getSurah, toArabicDigits } from "@/lib/quran";
import { quranHref, setQuranGoto } from "@/lib/quranGoto";
import { DAY } from "../useDayTimes";
import styles from "./AyatBand.module.css";

/** px f t-tanya: sor3a li t-9der t-9ra m3aha, nefsha f ay écran */
const SPEED = { wide: 52, narrow: 40 };

export const AyatBand = ({ now }: { now: number }) => {
  const { t, surahName } = useI18n();
  const list = useRef<HTMLUListElement>(null);
  const band = useRef<HTMLElement>(null);
  const ayat = bandOfDay(Math.floor(now / DAY));

  // L-modda = toul dyal l-ayat / s-sor3a (l-khatt kay-t-charja mn ba3d -> kan-3awdou n-7esbou)
  const [dur, setDur] = useState(0);
  useEffect(() => {
    const el = list.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setDur(Math.round(el.offsetWidth / (window.innerWidth < 700 ? SPEED.narrow : SPEED.wide))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  // Barra l-écran: 0 khdma l l-GPU (ma kayn 7ed li kay-chouf); mli kay-ban kay-kemmel mn blassto
  useEffect(() => {
    const el = band.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => el.toggleAttribute("data-off", !e.isIntersecting), { rootMargin: "120px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // L-bsat "Made by" (fixed, l-ta7t) ma kay-tghettach nass l-ayat: mli l-7zam kay-wsel l blasstho, l-bsat kay-ghber
  useEffect(() => {
    const el = band.current;
    if (!el) return;
    const veil = (on: boolean) => document.querySelector("[data-flying-banner]")?.toggleAttribute("data-veil", on);
    let io: IntersectionObserver | undefined;
    const watch = () => {
      io?.disconnect();
      const [foot, tall] = window.innerWidth <= 900 ? [76, 44] : [20, 64];
      io = new IntersectionObserver(([e]) => veil(e.isIntersecting), { rootMargin: `-${Math.max(0, window.innerHeight - foot - tall)}px 0px -${foot}px 0px` });
      io.observe(el);
    };
    watch();
    window.addEventListener("resize", watch);
    return () => { io?.disconnect(); window.removeEventListener("resize", watch); veil(false); };
  }, []);

  return (
    <section ref={band} className={styles.band} aria-label={t("home.band")} data-reveal-off>
      <div className={styles.track} style={dur ? { "--dur": `${dur}s` } as React.CSSProperties : undefined}>
        {[0, 1].map((copy) => (
          <ul key={copy} ref={copy ? undefined : list} aria-hidden={copy === 1 || undefined}>
            {ayat.map(([surah, ayah, text]) => {
              const s = getSurah(surah);
              return (
                <li key={`${surah}:${ayah}`}>
                  <Link href={quranHref(surah, ayah)} prefetch={false} onClick={() => setQuranGoto(surah, ayah)} tabIndex={copy ? -1 : undefined} title={`${surahName(s)} ${ayah}`}>
                    <span className="quran-text" lang="ar">{text}</span>
                    <span className={`quran-text ${styles.ref}`} lang="ar"><i>{s.ar}</i><b>{toArabicDigits(ayah)}</b></span>
                  </Link>
                </li>
              );
            })}
          </ul>
        ))}
      </div>
    </section>
  );
};
