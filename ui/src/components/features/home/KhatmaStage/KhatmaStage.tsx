"use client";

// L-khatma: mushaf 3D 3la rehal, m-7loul f s-sef7a fin wselti. 7dah: ch7al t9ra, s-smiya, 30 juz2 (kol mo3ayyan = juz2), w "kemmel".
//   walk  : tilifoun, l-Journey kay-sayer l-7alla (ref.open) w imta y-t-charja (ref.load)
//   plain : PC, mli l-mushaf kay-tle3 l l-écran kay-t-7ell bo7do 7tta l l-akhir
//   flat  : FlatBook (canvas 2D, nefs s-sfa7i)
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
import { useRug } from "@/lib/useRug";
import type { StageMode } from "@/lib/useStage";
import { HomeData } from "../useHomeData";
import { FlatBook } from "./FlatBook";
import type { MushafHandle } from "./Mushaf3D";
import styles from "./KhatmaStage.module.css";

const Mushaf3D = dynamic(() => import("./Mushaf3D").then((m) => m.Mushaf3D), { ssr: false });
const JUZ = Array.from({ length: 30 }, (_, i) => i + 1);

export interface StageHandle { open: (v: number) => void; show: (v: boolean) => void; load: () => void; /** L-mushaf wajed (wla ma ghadi-ch y-ji) */ ready: () => boolean }
interface Props { data: HomeData; mode: StageMode; /** s-splash sala */ lit: boolean; ref?: React.Ref<StageHandle> }

export const KhatmaStage = ({ data, mode, lit, ref }: Props) => {
  const { t, lang, surahName } = useI18n();
  const router = useRouter();
  const { khatma, khatmaHref, progress, ready } = data;
  const { tier } = usePerf();
  const book = useRef<MushafHandle>(null), root = useRef<HTMLElement>(null), none = useRef<HTMLElement>(null), at = useRef(0), visible = useRef(true);
  const [up, setUp] = useState(false), [broken, setBroken] = useState(false), [go, setGo] = useState(false);
  const flat = mode === "flat" || broken;
  useRug(mode === "walk" ? none : root); // walk: l-Journey howa li kay-7eyyed l-bsat, f w9tou
  useImperativeHandle(ref, () => ({
    open: (v) => { at.current = v; book.current?.open(v); },
    show: (v) => { visible.current = v; book.current?.show(v); },
    load: () => setGo(true),
    ready: () => up || flat,
  }), [up, flat]);

  // PC: three.js dyal l-mushaf kay-t-charja mor l-7alla dyal l-bab (l-hero), wla mli kan-9erbou lih.
  useEffect(() => {
    if (!lit || flat || go || mode === "walk") return;
    const start = () => setGo(true), id = window.setTimeout(start, 4200), el = root.current;
    const io = el ? new IntersectionObserver(([e]) => { if (e.isIntersecting) start(); }, { rootMargin: "80% 0px" }) : null;
    if (el) io?.observe(el);
    return () => { clearTimeout(id); io?.disconnect(); };
  }, [lit, flat, go, mode]);

  // PC: nefs l-9a3ida dyal l-bab. Mli l-mushaf kay-dkhol l l-écran kay-t-7ell bo7do 7tta l l-akhir, wakha s-scroll y-w9ef; kay-t-sedd mli kay-khrej mn l-ta7t.
  useEffect(() => {
    const el = root.current;
    if (!el || flat || mode === "walk") return;
    let raf = 0, want = 0, from = 0, t0 = 0;
    const put = (v: number) => { at.current = v; book.current?.open(v); };
    const step = (now: number) => { const k = smooth((now - t0) / 1500, 0, 1); put(from + (want - from) * k); raf = k < 1 ? requestAnimationFrame(step) : 0; };
    const off = scrub(el, ({ y, h, vh }) => {
      const v = (vh + y) / Math.min(h, vh), next = v > 0.45 ? 1 : v <= 0 ? 0 : want;
      if (next === want) return;
      want = next; cancelAnimationFrame(raf); raf = 0;
      if (!want) put(0); else { from = at.current; t0 = performance.now(); raf = requestAnimationFrame(step); }
    });
    return () => { off(); cancelAnimationFrame(raf); };
  }, [mode, flat]);

  const s = khatma ? getSurah(khatma.currentSurah) : null, look = getTemplate(khatma?.template);
  const surah = khatma?.currentSurah ?? 1, ayah = khatma?.currentAyah ?? 1, page = pageOf(surah, ayah), juz = juzOf(surah, ayah);
  // Mushaf CSS: t-telwi9 = sef7a wra sef7a, b7al l-3D (ma kay-beddel walo f l-khatma)
  const [leaf, setLeaf] = useState({ of: page, by: 0 }), by = leaf.of === page ? leaf.by : 0, right = page % 2 ? page : page - 1;
  const shown = Math.min(TOTAL_PAGES - 1, Math.max(1, right + by * 2));
  const flip = (d: 1 | -1) => { if (!flat) book.current?.flip(d); else if (d > 0 ? shown + 2 < TOTAL_PAGES : shown > 1) setLeaf({ of: page, by: by + d }); };

  return (
    <section ref={root} className={styles.stage} data-mode={mode} data-flat={flat || undefined} data-up={up || undefined} aria-label={khatma?.title ?? t("home.noKhatma")}>
      <div className={styles.niche} aria-hidden />
      <div className={styles.view} data-walk="book">
        {flat
          ? <Link href={khatmaHref} className={styles.flatLink} tabIndex={-1} aria-hidden><FlatBook page={shown} surah={surah} ayah={ayah} marked={!!khatma} /></Link>
          : go && ready && <Mushaf3D ref={book} page={page} read={khatma ? progress / 100 : 0} surah={surah} ayah={ayah} marked={!!khatma} from={look.from} to={look.to} accent={look.accent}
            high={tier === "high"} onReady={() => { setUp(true); book.current?.open(at.current); book.current?.show(visible.current); }} onFail={() => setBroken(true)} onTap={() => router.push(khatmaHref)} />}
      </div>
      <div className={styles.info} data-walk="info">
        <div className={styles.head}>
          <div className={styles.names}>
            <h2 dir="auto">{khatma ? khatma.title : t("home.noKhatma")}</h2>
            {khatma && s
              ? <p>{surahName(s)}{lang === "ar" ? "،" : ","} {t("common.ayah").toLowerCase()} {khatma.currentAyah}<br />{t("home.book.page", { n: page, total: TOTAL_PAGES })}</p>
              : <p>{t("home.empty.text")}</p>}
          </div>
          {khatma && <strong className={styles.pct} dir="ltr">{Math.floor(progress)}<small>%</small></strong>}
        </div>
        {khatma && <div className={styles.juz} aria-hidden>{JUZ.map((j) => <i key={j} data-s={j < juz ? "done" : j === juz ? "now" : undefined} />)}</div>}
        {/* L-mushaf kay-t9leb mn l-iser l l-imin: s-sahm d l-iser = l-jaya */}
        <div className={styles.row} dir="ltr">
          <button type="button" className={styles.flip} onClick={() => flip(1)} aria-label={t("home.book.next")} disabled={!up && !flat}><ChevronLeft size={22} aria-hidden /></button>
          <Link href={khatmaHref} className="btn-gold" dir="auto"><BookOpen size={18} aria-hidden /> {khatma ? t("home.continue") : t("home.new")}</Link>
          <button type="button" className={styles.flip} onClick={() => flip(-1)} aria-label={t("home.book.prev")} disabled={!up && !flat}><ChevronRight size={22} aria-hidden /></button>
        </div>
      </div>
    </section>
  );
};
