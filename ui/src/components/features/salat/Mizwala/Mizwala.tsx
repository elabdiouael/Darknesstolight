"use client";

// Mizwala: n-nhar w l-lil kamlin f dayra (24 h). D-dohr l-fo9, ness l-lil l-te7t; r-rkham l-fate7 = n-nhar, l-kou7li = l-lil.
// Ch-chems (wla l-9mar) wa9fa fin wsel l-we9t. Chedd-ha b sba3k w dewwer: l-west kay-goul lik ina we9t hadak,
// w mli tellqha kat-rje3 l blasstha b spring.
import React, { useEffect, useRef, useState } from "react";
import { useI18n } from "@/i18n/I18nProvider";
import { PRAYERS, PrayerId } from "@/lib/prayerTimes";
import { haptic } from "@/lib/motion/haptics";
import styles from "./Mizwala.module.css";

const DAY = 86_400_000, C = 200;
const pad = (n: number) => String(n).padStart(2, "0");
const at = (deg: number, r: number) => { const a = ((deg - 90) * Math.PI) / 180; return [C + r * Math.cos(a), C + r * Math.sin(a)] as const; };
/** 9ta3 dyal 7al9a mn zawya l zawya (m3a 39areb s-sa3a) */
const ring = (from: number, to: number, r0: number, r1: number) => {
  const big = (((to - from) % 360) + 360) % 360 > 180 ? 1 : 0;
  const [a, b, c, d] = [at(from, r1), at(to, r1), at(to, r0), at(from, r0)].map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`);
  return `M${a}A${r1} ${r1} 0 ${big} 1 ${b}L${c}A${r0} ${r0} 0 ${big} 0 ${d}Z`;
};
const STARS = Array.from({ length: 26 }, (_, i) => ({ a: 100 + ((i * 47) % 160), r: 116 + ((i * 29) % 66), s: 0.8 + (i % 3) * 0.5 }));

interface Props {
  times: Record<PrayerId, Date | null>; now: number; next: { id: PrayerId; at: number } | null; prevAt: number; current: PrayerId;
  name: (id: PrayerId) => string; fmt: (d: Date | null | number) => string;
}

export const Mizwala = ({ times, now, next, prevAt, current, name, fmt }: Props) => {
  const { t } = useI18n();
  const dial = useRef<HTMLDivElement>(null);
  const [scrub, setScrub] = useState<number | null>(null);     // we9t b ms, mli s-sba3 chadd ch-chems
  const noon = times.dhuhr?.getTime() ?? now;
  const deg = (ms: number | undefined) => (ms == null ? 0 : ((ms - noon) / DAY) * 360);
  const a = Object.fromEntries(PRAYERS.map((id) => [id, deg(times[id]?.getTime())])) as Record<PrayerId, number>;
  const shown = scrub ?? now;
  const angle = deg(shown);
  const isDay = shown >= (times.sunrise?.getTime() ?? 0) && shown < (times.maghrib?.getTime() ?? Infinity);
  const period = scrub == null ? current : [...PRAYERS].reverse().find((id) => (times[id]?.getTime() ?? Infinity) <= scrub) ?? "isha";

  const lastTick = useRef(0);
  const drag = (e: React.PointerEvent) => {
    const r = dial.current?.getBoundingClientRect();
    if (!r) return;
    const d = (Math.atan2(e.clientX - (r.left + r.width / 2), -(e.clientY - (r.top + r.height / 2))) * 180) / Math.PI;
    // N-khelliwh f nhar l-yawm: mn ness l-lil l ness l-lil
    const dayStart = new Date(now).setHours(0, 0, 0, 0);
    let ms = noon + (d / 360) * DAY;
    if (ms < dayStart) ms += DAY; else if (ms >= dayStart + DAY) ms -= DAY;
    const step = Math.round(ms / 300_000);
    if (step !== lastTick.current) { if (step % 6 === 0) haptic("tick"); lastTick.current = step; }
    setScrub(step * 300_000);
  };
  const grab = (e: React.PointerEvent<HTMLButtonElement>) => { e.currentTarget.setPointerCapture(e.pointerId); haptic("tap"); drag(e); };
  const drop = () => setScrub(null);
  const nudge = (e: React.KeyboardEvent) => {
    const k = e.key === "ArrowRight" || e.key === "ArrowUp" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowDown" ? -1 : 0;
    if (k) { e.preventDefault(); setScrub((s) => (s ?? now) + k * 900_000); }
  };

  return (
    <div ref={dial} className={styles.dial} data-scrub={scrub != null || undefined} dir="ltr">
      <svg viewBox="0 0 400 400" className={styles.face} aria-hidden>
        <defs>
          <linearGradient id="mzDay" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff6db" /><stop offset="1" stopColor="#e3c27e" /></linearGradient>
          <linearGradient id="mzDawn" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#1f2f66" /><stop offset="1" stopColor="#e08a5a" /></linearGradient>
          <linearGradient id="mzDusk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#d9663f" /><stop offset="1" stopColor="#2b2a66" /></linearGradient>
        </defs>
        <circle cx={C} cy={C} r="199" className={styles.metal} />
        <path d={ring(a.isha, a.fajr, 104, 188)} fill="#0c1a3f" />
        <path d={ring(a.fajr, a.sunrise, 104, 188)} fill="url(#mzDawn)" />
        <path d={ring(a.sunrise, a.maghrib, 104, 188)} fill="url(#mzDay)" />
        <path d={ring(a.maghrib, a.isha, 104, 188)} fill="url(#mzDusk)" />
        {STARS.map((s, i) => { const [x, y] = at(s.a, s.r); return s.a > a.isha + 4 && s.a < a.fajr + 356 ? <circle key={i} cx={x} cy={y} r={s.s} fill="#fff2c9" opacity="0.75" /> : null; })}
        {/* Sa3at: chrita kol ness sa3a */}
        {Array.from({ length: 48 }, (_, i) => { const [x1, y1] = at(i * 7.5, 189), [x2, y2] = at(i * 7.5, i % 2 ? 193 : 197); return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} className={styles.tick} />; })}
        {PRAYERS.map((id) => { const [x1, y1] = at(a[id], 104), [x2, y2] = at(a[id], 188); return <line key={id} x1={x1} y1={y1} x2={x2} y2={y2} className={styles.hour} data-on={id === period || undefined} />; })}
        <circle cx={C} cy={C} r="103" className={styles.hub} />
      </svg>

      <div className={styles.arm} style={{ transform: `rotate(${angle.toFixed(2)}deg)` }}>
        <i className={styles.shadow} />
        <button type="button" className={styles.sun} data-moon={!isDay || undefined} onPointerDown={grab} onPointerMove={(e) => { if (scrub != null) drag(e); }} onPointerUp={drop} onPointerCancel={drop} onLostPointerCapture={drop}
          onKeyDown={nudge} onBlur={drop} role="slider" aria-label={t("salat.today")} aria-valuemin={0} aria-valuemax={24} aria-valuenow={new Date(shown).getHours()} aria-valuetext={`${fmt(shown)}, ${name(period)}`} />
      </div>

      {/* Smiyat l-aw9at: f west l-9ta3 dyalhom, dima wa9fin */}
      {PRAYERS.map((id) => {
        const later = PRAYERS[PRAYERS.indexOf(id) + 1];
        const span = later ? a[later] - a[id] : a.fajr + 360 - a.isha;
        const short = id === "fajr" || id === "maghrib";
        const [x, y] = at(a[id] + (short ? span / 2 : Math.min(span / 2, 21)), 148);
        return (
          <span key={id} className={styles.label} data-night={id === "isha" || id === "fajr" || id === "maghrib" || undefined} data-on={id === period || undefined} style={{ left: `${x / 4}%`, top: `${y / 4}%` }}>
            <b>{name(id)}</b><small>{fmt(times[id])}</small>
          </span>
        );
      })}

      <div className={styles.center} dir="auto">
        {scrub != null ? (
          <><span className={styles.big}>{fmt(scrub)}</span><strong>{name(period)}</strong></>
        ) : next ? (
          <>
            <span className={styles.soft}>{t("salat.next")}</span>
            <strong>{name(next.id)}</strong>
            <Countdown key={next.at} to={next.at} from={prevAt} />
          </>
        ) : <strong>—</strong>}
      </div>
    </div>
  );
};

/** 3add tanazoli (component bo7do: l-page kamla ma kat-re-renderich kol tanya) */
const Countdown = ({ to, from }: { to: number; from: number }) => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(id); }, []);
  const left = Math.max(0, Math.floor((to - now) / 1000));
  const pct = to > from ? Math.min(1, Math.max(0, (now - from) / (to - from))) : 0;
  return (
    <>
      <span className={styles.big} dir="ltr" aria-live="off">{pad(Math.floor(left / 3600))}:{pad(Math.floor((left % 3600) / 60))}<small>:{pad(left % 60)}</small></span>
      <span className={styles.bar} dir="ltr"><i style={{ transform: `scaleX(${pct})` }} /></span>
    </>
  );
};
