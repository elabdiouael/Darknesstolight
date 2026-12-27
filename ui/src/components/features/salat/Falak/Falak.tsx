"use client";

// Falak: n-nhar w l-lil kamlin f 7al9a (24 sa3a), masjid sghir f l-west, w ch-chems (wla l-9mar) wa9fa fin wsel l-we9t (3D: lib/three/salat/falak.ts).
//  - Chedd ch-chems b sba3k w dewwer: d-dell, s-sma w d-dow kay-tbe3ouha, w l-west kay-goul lik ina we9t. Tellqha -> kat-rje3 l daba.
//  - Lmes smiyt chi sala: ch-chems kat-mchi l we9tha w kat-rje3 bo7dha.
//  - Jerr l-masjid: kay-dour.
import React, { useEffect, useRef, useState } from "react";
import { useI18n } from "@/i18n/I18nProvider";
import { Stage3D } from "@/components/three/Stage3D/Stage3D";
import { FARD, PRAYERS, PrayerId } from "@/lib/prayerTimes";
import { haptic } from "@/lib/motion/haptics";
import { moonPath, moonPhase } from "@/lib/siyam";
import styles from "./Falak.module.css";

const DAY = 86_400_000, C = 200;
const pad = (n: number) => String(n).padStart(2, "0");
const at = (deg: number, r: number) => { const a = ((deg - 90) * Math.PI) / 180; return [C + r * Math.cos(a), C + r * Math.sin(a)] as const; };
const ring = (from: number, to: number, r0: number, r1: number) => {
  const big = (((to - from) % 360) + 360) % 360 > 180 ? 1 : 0;
  const [a, b, c, d] = [at(from, r1), at(to, r1), at(to, r0), at(from, r0)].map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`);
  return `M${a}A${r1} ${r1} 0 ${big} 1 ${b}L${c}A${r0} ${r0} 0 ${big} 0 ${d}Z`;
};
const loadFalak = () => import("@/lib/three/salat/falak").then((m) => m.makeFalak);
/** Rayon dyal l-khett li fih ch-chems (nesba l l-9otr), nefs l-9ima f falak.ts */
const ORBIT = 44.6;

interface Props {
  times: Record<PrayerId, Date | null>; now: number; next: { id: PrayerId; at: number } | null; prevAt: number; current: PrayerId;
  name: (id: PrayerId) => string; fmt: (d: Date | null | number) => string; done: (p: PrayerId) => boolean;
}

export const Falak = ({ times, now, next, prevAt, current, name, fmt, done }: Props) => {
  const { t } = useI18n();
  const dial = useRef<HTMLDivElement>(null), back = useRef(0), lastTick = useRef(0);
  const [scrub, setScrub] = useState<number | null>(null);     // we9t b ms, mli s-sba3 chadd ch-chems (wla n-9ro 3la smiya)
  const [held, setHeld] = useState(false);
  useEffect(() => () => clearTimeout(back.current), []);
  const noon = times.dhuhr?.getTime() ?? now;
  const deg = (ms: number | undefined) => (ms == null ? 0 : ((ms - noon) / DAY) * 360);
  const a = Object.fromEntries(PRAYERS.map((id) => [id, deg(times[id]?.getTime())])) as Record<PrayerId, number>;
  const shown = scrub ?? now;
  const angle = deg(shown);
  const isDay = shown >= (times.sunrise?.getTime() ?? 0) && shown < (times.maghrib?.getTime() ?? Infinity);
  const period = scrub == null ? current : [...PRAYERS].reverse().find((id) => (times[id]?.getTime() ?? Infinity) <= scrub) ?? "isha";
  const moon = moonPhase(new Date(now));

  const release = () => { setHeld(false); setScrub(null); };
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
  const grab = (e: React.PointerEvent<HTMLButtonElement>) => { clearTimeout(back.current); e.currentTarget.setPointerCapture(e.pointerId); haptic("tap"); setHeld(true); drag(e); };
  const nudge = (e: React.KeyboardEvent) => {
    const k = e.key === "ArrowRight" || e.key === "ArrowUp" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowDown" ? -1 : 0;
    if (k) { e.preventDefault(); clearTimeout(back.current); setScrub((s) => (s ?? now) + k * 900_000); }
  };
  const visit = (id: PrayerId) => {
    const ms = times[id]?.getTime();
    if (ms == null) return;
    haptic("tap"); clearTimeout(back.current); setScrub(ms); back.current = window.setTimeout(() => setScrub(null), 4200);
  };
  const marks = PRAYERS.map((id) => a[id]);

  return (
    <div className={styles.falak}>
      <div ref={dial} className={styles.dial} data-card data-held={held || undefined} dir="ltr">
        <Stage3D load={loadFalak} memoKey="ltd.gov.falak" className={styles.sky}
          data={{ angle, held, marks, now: PRAYERS.indexOf(period), next: scrub == null && next ? PRAYERS.indexOf(next.id) : -1, done: FARD.map((p) => done(p)), moon }}>
          <svg viewBox="-40 -40 480 480" className={styles.face}>
            <defs>
              <linearGradient id="fkSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={isDay ? "#0c4c37" : "#03150d"} /><stop offset="0.52" stopColor={isDay ? "#7dbb93" : "#0d4430"} /><stop offset="0.53" stopColor="#0b3f2d" /><stop offset="1" stopColor="#03150d" /></linearGradient>
            </defs>
            <circle cx={C} cy={C} r="201" className={styles.metal} /><circle cx={C} cy={C} r="154" fill="url(#fkSky)" />
            <path d={ring(a.isha, a.fajr, 165, 192)} fill="#06281c" /><path d={ring(a.fajr, a.sunrise, 165, 192)} fill="#a9713a" /><path d={ring(a.sunrise, a.maghrib, 165, 192)} fill="#f0dba4" /><path d={ring(a.maghrib, a.isha, 165, 192)} fill="#a35f2c" />
            {PRAYERS.map((id) => { const [x, y] = at(a[id], 178.4); return <circle key={id} cx={x} cy={y} r="8" className={styles.gem} data-on={id === period || undefined} />; })}
            {(() => { const [x, y] = at(angle, 178.4); return <g transform={`translate(${x} ${y})`}><circle r="17" fill={isDay ? "#ffe6a0" : "#1b3a2c"} />{!isDay && <path d={moonPath(moon, 17)} fill="#fbf0cf" />}</g>; })()}
          </svg>
        </Stage3D>

        <button type="button" className={styles.sun} style={{ left: `${50 + ORBIT * Math.sin((angle * Math.PI) / 180)}%`, top: `${50 - ORBIT * Math.cos((angle * Math.PI) / 180)}%` }}
          onPointerDown={grab} onPointerMove={(e) => { if (held) drag(e); }} onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}
          onKeyDown={nudge} onBlur={release} role="slider" aria-label={t("salat.today")} aria-valuemin={0} aria-valuemax={24} aria-valuenow={new Date(shown).getHours()} aria-valuetext={`${fmt(shown)}, ${name(period)}`} />

        <div className={styles.center} dir="auto">
          {scrub != null ? (
            <><strong>{name(period)}</strong><span className={styles.big}>{fmt(scrub)}</span></>
          ) : next ? (
            <>
              <span className={styles.soft}>{t("salat.next")}</span>
              <strong>{name(next.id)}</strong>
              <Countdown key={next.at} to={next.at} from={prevAt} />
            </>
          ) : <strong>—</strong>}
        </div>
      </div>

      <ul className={styles.hours}>
        {PRAYERS.map((id) => {
          const r = (a[id] * Math.PI) / 180, side = Math.abs(a[id]) < 24 ? "top" : a[id] < 0 ? "left" : "right";
          return (
            <li key={id} data-side={side} data-on={id === period || undefined} data-next={(scrub == null && next?.id === id && next.at === times[id]?.getTime()) || undefined}
              style={{ "--x": Math.sin(r).toFixed(4), "--y": (-Math.cos(r)).toFixed(4) } as React.CSSProperties}>
              <button type="button" onClick={() => visit(id)}><b>{name(id)}</b><span>{fmt(times[id])}</span></button>
            </li>
          );
        })}
      </ul>
    </div>
  );
};

/** 3add tanazoli (component bo7do: l-page kamla ma kat-re-renderich kol tanya) */
const Countdown = ({ to, from }: { to: number; from: number }) => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(id); }, []);
  const left = Math.max(0, Math.floor((to - now) / 1000)), pct = to > from ? Math.min(1, Math.max(0, (now - from) / (to - from))) : 0;
  const text = [left / 3600, (left % 3600) / 60, left % 60].map((n) => pad(Math.floor(n))).join(":");
  return (
    <>
      <span className={styles.big} dir="ltr" aria-label={text}>{[...text].map((c, i) => <i key={i} data-sep={c === ":" || undefined} aria-hidden>{c}</i>)}</span>
      <span className={styles.bar} dir="ltr"><i style={{ transform: `scaleX(${pct})` }} /></span>
    </>
  );
};
