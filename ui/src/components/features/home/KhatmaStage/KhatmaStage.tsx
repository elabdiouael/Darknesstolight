"use client";

// L-khatma: mushaf 3D 3la rehal, m-7loul f s-sef7a fin wselti. Ta7to: s-smiya, 30 juz2 (kol qet3a = juz2), w "kemmel".
//   walk  : tilifoun, l-Journey kay-sayer l-7alla b s-scroll (ref.open)
//   plain : PC, l-mushaf kay-t-7ell mli kay-tle3 l l-écran
//   flat  : FlatBook (CSS)
import React, { useEffect, useImperativeHandle, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookOpen, ChevronLeft, ChevronRight } from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import { TOTAL_PAGES, pageOf } from "@/lib/mushafPages";
import { usePerf } from "@/lib/perf";
import { getSurah, juzOf } from "@/lib/quran";
import { getTemplate } from "@/lib/templates";
import { scrub, smooth } from "@/lib/motion/scrub";
import { useUncovered } from "@/lib/useUncovered";
import type { StageMode } from "@/lib/useStage";
import { HomeData } from "../useHomeData";
import { FlatBook } from "./FlatBook";
import type { MushafHandle } from "./Mushaf3D";
import styles from "./KhatmaStage.module.css";

const Mushaf3D = dynamic(() => import("./Mushaf3D").then((m) => m.Mushaf3D), { ssr: false });
const JUZ = Array.from({ length: 30 }, (_, i) => i + 1);

export interface StageHandle { open: (v: number) => void; show: (v: boolean) => void }

export const KhatmaStage = ({ data, mode, ref }: { data: HomeData; mode: StageMode; ref: React.Ref<StageHandle> }) => {
  const { t, lang, surahName } = useI18n();
  const router = useRouter();
  const { khatma, khatmaHref, progress, ready } = data;
  const { tier } = usePerf();
  const book = useRef<MushafHandle>(null), root = useRef<HTMLElement>(null), at = useRef(0), visible = useRef(true);
  const [up, setUp] = useState(false), [broken, setBroken] = useState(false), [near, setNear] = useState(false);
  const calm = useUncovered(900);
  const flat = mode === "flat" || broken;
  useImperativeHandle(ref, () => ({
    open: (v) => { at.current = v; book.current?.open(v); },
    show: (v) => { visible.current = v; book.current?.show(v); },
  }), []);

  // PC: three.js ghir mli n-9erbou l l-mushaf. Tilifoun: ba3d ma s-splash ysali (l-mushaf mor l-bab nichan).
  useEffect(() => {
    const el = root.current;
    if (!el || flat || mode === "walk") return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setNear(true); io.disconnect(); } }, { rootMargin: "60% 0px" });
    io.observe(el);
    const off = scrub(el, ({ y, h, vh }) => { const v = smooth((vh + y) / Math.min(h, vh), 0.3, 1); at.current = v; book.current?.open(v); });
    return () => { io.disconnect(); off(); };
  }, [mode, flat]);

  const s = khatma ? getSurah(khatma.currentSurah) : null, look = getTemplate(khatma?.template);
  const surah = khatma?.currentSurah ?? 1, ayah = khatma?.currentAyah ?? 1, page = pageOf(surah, ayah), juz = juzOf(surah, ayah);
  const live = !flat && ready && (mode === "walk" ? calm : near);

  if (flat) return <section ref={root} className={styles.flat}><FlatBook data={data} /></section>;
  return (
    <section ref={root} className={styles.stage} data-mode={mode} data-up={up || undefined}>
      <div className={styles.niche} aria-hidden />
      <div className={styles.view} data-walk="book">
        {live && <Mushaf3D ref={book} page={page} read={khatma ? progress / 100 : 0} surah={surah} ayah={ayah} marked={!!khatma} from={look.from} to={look.to} accent={look.accent}
          high={tier === "high"} onReady={() => { setUp(true); book.current?.open(at.current); book.current?.show(visible.current); }} onFail={() => setBroken(true)} onTap={() => router.push(khatmaHref)} />}
      </div>
      <div className={styles.info} data-walk="info">
        <div className={styles.head}>
          <div className={styles.names}>
            <h2>{khatma ? khatma.title : t("home.noKhatma")}</h2>
            {khatma && s
              ? <p>{surahName(s)}{lang === "ar" ? "،" : ","} {t("common.ayah").toLowerCase()} {khatma.currentAyah}<br />{t("home.book.page", { n: page, total: TOTAL_PAGES })}</p>
              : <p>{t("home.empty.text")}</p>}
          </div>
          {khatma && <strong className={styles.pct} dir="ltr">{Math.floor(progress)}<small>%</small></strong>}
        </div>
        {khatma && <div className={styles.juz} aria-hidden>{JUZ.map((j) => <i key={j} data-s={j < juz ? "done" : j === juz ? "now" : undefined} />)}</div>}
        <div className={styles.row} dir="ltr">
          <button type="button" className={styles.flip} onClick={() => book.current?.flip(1)} aria-label={t("home.book.next")} disabled={!up}><ChevronLeft size={22} aria-hidden /></button>
          <Link href={khatmaHref} className="btn-gold" dir="auto"><BookOpen size={18} aria-hidden /> {khatma ? t("home.continue") : t("home.new")}</Link>
          <button type="button" className={styles.flip} onClick={() => book.current?.flip(-1)} aria-label={t("home.book.prev")} disabled={!up}><ChevronRight size={22} aria-hidden /></button>
        </div>
      </div>
    </section>
  );
};
