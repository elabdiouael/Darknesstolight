"use client";

// L-7zam dyal n-nhar (mn l-fajr l l-fajr): kol 9et3a mensouja b lounha 7sab wach t-nafila me7loula. Jerr s-sefifa -> chouf ay sa3a.
import React, { useRef, useState } from "react";
import { MoonStar, Moon, Sun, SunMedium, Undo2 } from "lucide-react";
import theme from "@/components/common/Theme/theme.module.css";
import { SectionHead } from "@/components/features/home/SectionHead/SectionHead";
import { useI18n } from "@/i18n/I18nProvider";
import { pick } from "@/lib/adhkar";
import { haptic } from "@/lib/motion/haptics";
import type { NafilaDay } from "@/lib/nawafilTime";
import styles from "./NowRibbon.module.css";

const S = {
  title: { fr: "Que prier maintenant ?", en: "What can I pray now?", ar: "ماذا أصلي الآن؟" },
  range: { fr: "de {a} à {b}", en: "{a} to {b}", ar: "من {a} إلى {b}" },
  back: { fr: "Revenir à maintenant", en: "Back to now", ar: "العودة إلى الآن" },
  drag: { fr: "Glissez sur la ceinture pour voir une autre heure.", en: "Slide along the belt to see another hour.", ar: "مرّر إصبعك على الحزام لترى ساعة أخرى." },
  label: { fr: "Heure de la journée, du Fajr au Fajr suivant", en: "Hour of the day, from Fajr to the next Fajr", ar: "ساعات اليوم من الفجر إلى الفجر" },
};
const ICONS: Record<string, React.ElementType> = { duha: Sun, dhuhr: SunMedium, isha: Moon, last: MoonStar };
const STEP = 15 * 60_000;

/** onHour: s-sa3a li ta7t s-sba3 (null = daba) -> dow d l-maquette */
export const NowRibbon = ({ day, onHour }: { day: NafilaDay; onHour?: (at: number | null) => void }) => {
  const { lang, dir } = useI18n();
  const belt = useRef<HTMLDivElement>(null);
  const seen = useRef("");
  const [other, keep] = useState<number | null>(null);
  const setOther = (v: number | null) => { keep(v); onHour?.(v); };
  const { segs, now, nextFajr, fmt } = day;
  if (!segs.length) return null;
  const from = segs[0].from, span = nextFajr - from;
  const at = Math.min(nextFajr - 1, Math.max(from, other ?? now));
  const cur = segs.find((s) => at >= s.from && at < s.to) ?? segs[segs.length - 1];
  const go = (v: number) => {
    const next = Math.min(nextFajr - 1, Math.max(from, v)), id = segs.find((s) => next >= s.from && next < s.to)?.id ?? "";
    if (id !== seen.current) { if (seen.current) haptic("tick"); seen.current = id; }
    setOther(next);
  };
  const move = (e: React.PointerEvent) => {
    const r = belt.current!.getBoundingClientRect(), k = (e.clientX - r.left) / r.width;
    go(from + (dir === "rtl" ? 1 - k : k) * span);
  };
  return (
    <section className={styles.now} data-tone={cur.tone}>
      <SectionHead title={pick(S.title, lang)} />
      <div className={`${theme.slab} ${styles.box}`} data-bare>
        <div ref={belt} className={styles.belt} data-reveal="roll" role="slider" tabIndex={0} aria-label={pick(S.label, lang)} aria-valuemin={0} aria-valuemax={Math.round(span / 60_000)} aria-valuenow={Math.round((at - from) / 60_000)} aria-valuetext={`${fmt(at)}, ${pick(cur.t, lang)}`}
          onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); seen.current = ""; move(e); }} onPointerMove={(e) => { if (e.currentTarget.hasPointerCapture(e.pointerId)) move(e); }}
          onKeyDown={(e) => {
            const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
            if (d) { e.preventDefault(); go(at + d * (dir === "rtl" ? -1 : 1) * STEP); } else if (e.key === "Home") { e.preventDefault(); setOther(null); }
          }}>
          <span className={styles.weave}>
            {segs.map((s) => {
              const Icon = ICONS[s.id], w = (s.to - s.from) / span;
              return <i key={s.id} data-tone={s.tone} data-on={s === cur || undefined} style={{ flexGrow: w * 1000 }}>{Icon && w > 0.09 && <Icon size={17} />}</i>;
            })}
          </span>
          {other !== null && <span className={styles.ghost} style={{ insetInlineStart: `${((now - from) / span) * 100}%` }} />}
          <span className={styles.pin} style={{ insetInlineStart: `${((at - from) / span) * 100}%` }}><b>{fmt(at)}</b></span>
        </div>
        <div className={styles.text} data-land="hop" aria-live="polite">
          <h3 key={cur.id}>{pick(cur.t, lang)}</h3>
          <p>{pick(cur.body, lang)}</p>
          <p className={styles.range}>{pick(S.range, lang).replace("{a}", `\u2066${fmt(cur.from)}\u2069`).replace("{b}", `\u2066${fmt(cur.to)}\u2069`)}</p>
        </div>
        {other !== null ? <button type="button" className={styles.back} onClick={() => setOther(null)}><Undo2 size={16} />{pick(S.back, lang)}</button> : <p className={styles.drag}>{pick(S.drag, lang)}</p>}
      </div>
    </section>
  );
};
