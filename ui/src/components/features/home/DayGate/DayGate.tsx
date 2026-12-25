"use client";

// Bab n-nhar: l-9ews howa t-tri9 dyal ch-chems — Fajr f l-qa3ida l-loula, Dhuhr 9rib l-ras, Isha f l-qa3ida t-tanya.
// Lil: l-9mar kay-rje3 3la l-3tba mn Isha l Fajr. L-bab kay-t7ell mli s-splash kay-sali.
import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CloudSun, Moon, MoonStar, Sun, Sunrise, Sunset } from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import { DictKey } from "@/i18n/dictionaries";
import { ARCH, alongArch, archUntil } from "@/lib/arches";
import { PRAYERS, PrayerId } from "@/lib/prayerTimes";
import type { HeroState, Phase } from "@/lib/three/hero";
import { useUncovered } from "@/lib/useUncovered";
import { DAY, DayTimes } from "../useDayTimes";
import styles from "./DayGate.module.css";

const ICONS: Record<PrayerId, React.ElementType> = { fajr: MoonStar, sunrise: Sunrise, dhuhr: Sun, asr: CloudSun, maghrib: Sunset, isha: Moon };
const RATIO = 0.72; // 3ard / toul dyal l-bab (nefs aspect-ratio f l-CSS)
const pad = (n: number) => String(n).padStart(2, "0");

const Countdown = ({ to }: { to: number }) => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(id); }, []);
  const left = Math.max(0, Math.floor((to - now) / 1000));
  const text = [left / 3600, (left % 3600) / 60, left % 60].map((n) => pad(Math.floor(n))).join(":");
  return <span className={styles.count} dir="ltr" aria-label={text}>{[...text].map((c, i) => <i key={i} data-sep={c === ":" || undefined} aria-hidden>{c}</i>)}</span>;
};

/** `arch`: blasst l-bab l l-3D (lib/three/hero.ts) li kay-rsem l-9ews, d-deffat w s-sma; l-ktaba w l-aw9at kay-b9aw hna. */
interface GateProps { day: DayTimes; arch: React.Ref<HTMLSpanElement>; onState: (s: HeroState) => void; onHover: (on: boolean) => void }
export const DayGate = ({ day, arch, onState, onHover }: GateProps) => {
  const { t, dir } = useI18n();
  const open = useUncovered();
  const { now, times, next, fmt } = day;

  const fajr = times.fajr?.getTime(), isha = times.isha?.getTime();
  const known = fajr != null && isha != null;
  const isDay = known && now >= fajr && now <= isha;
  const frac = (ms: number) => (known ? (ms - fajr) / (isha - fajr) : 0.5);
  /** RTL: n-nhar kay-mchi mn l-imin l l-iser */
  const flip = (x: number) => (dir === "rtl" ? 1 - x : x);
  const at = (ms: number) => { const [x, y] = alongArch("gate", frac(ms), RATIO); return [flip(x), y] as const; };

  let here: readonly [number, number] = [0.5, 1];
  if (known) {
    if (isDay) here = at(now);
    else {
      const from = now > isha ? isha : isha - DAY, to = now > isha ? fajr + DAY : fajr;
      here = [flip(1 - (now - from) / (to - from)), 1];
    }
  }
  const sunrise = times.sunrise?.getTime() ?? 0, maghrib = times.maghrib?.getTime() ?? 0;
  const phase: Phase = !isDay || now > maghrib + 35 * 60_000 ? "night" : now < sunrise + 40 * 60_000 ? "dawn" : now > maghrib - 50 * 60_000 ? "dusk" : "day";
  const NextIcon = next ? ICONS[next.id] : Moon;

  // Kol sala f west ch-chrit m-zelle9 (barra l-9ews b 16/304 dyal l-3ard)
  const stops = !known ? [] : PRAYERS.flatMap((id) => {
    const ms = times[id]?.getTime();
    if (ms == null) return [];
    const [x, y] = at(ms), f = frac(ms), a = alongArch("gate", Math.max(0, f - 0.012), RATIO), b = alongArch("gate", Math.min(1, f + 0.012), RATIO);
    let nx = (b[1] - a[1]) / RATIO, ny = -(b[0] - a[0]); const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l; // barra
    if (id === "dhuhr" && Math.abs(x - 0.5) < 0.02) { nx = 0; ny = -1; }
    const off = 0.053, state = next?.id === id && next.at === ms ? "next" as const : ms <= now ? "past" as const : "later" as const;
    return [{ id, ms, state, side: Math.abs(x - 0.5) < 0.2 ? "top" : x < 0.5 ? "left" : "right", at: [x + (dir === "rtl" ? -nx : nx) * off, y + ny * off * RATIO] as const }];
  });
  // L-7ala l l-3D: kat-t-sifet ghir mli kat-tbeddel b s-se7
  const done = isDay ? frac(now) : 0, key = JSON.stringify([phase, here, done, dir, stops]);
  const state = useMemo<HeroState>(() => { const [p, h, d, r, s] = JSON.parse(key); return { phase: p, here: h, done: d, rtl: r === "rtl", stops: s }; }, [key]);
  useEffect(() => { onState(state); }, [state, onState]);

  return (
    <Link href="/salat" className={styles.gate} data-open={open || undefined} data-phase={phase}
      onPointerEnter={(e) => { if (e.pointerType === "mouse") onHover(true); }} onPointerLeave={() => onHover(false)}
      aria-label={next ? `${t("salat.next")} : ${t(`salat.p.${next.id}` as DictKey)}, ${fmt(next.at)}` : t("nav.salat")}>
      <span ref={arch} className={styles.arch} style={{ aspectRatio: RATIO }}>
        <span className={styles.sky} style={{ clipPath: ARCH.gate.clip }}>
          <span className={styles.orb} style={{ left: `${here[0] * 100}%`, top: `${here[1] * 100}%` }} />
          {/* Mdina: som3a mrebb3a (maghribiya), 9bab w nkhel */}
          <svg className={styles.city} viewBox="0 0 360 120" preserveAspectRatio="xMidYMax slice" aria-hidden>
            <path className={styles.cityFar} d="M0 120V84h34v-9h22v9h30V70h12v-7h14v7h12v20h34V76c0-14 12-22 24-24 12 2 24 10 24 24v14h30V72h16v-8h18v8h14v14h32V74h24v10h30v36z" />
            <path className={styles.cityNear} d="M0 120V98h26v-6h18v6h24V44h3v-5h24v5h3v54h10V28h5v-6h5V12h2V4h2v8h2v10h5v6h5v70h16V92c0-16 15-26 30-28V56h2v8c15 2 30 12 30 28v6h34v-8h20v8h26V86h28v12h30v22z" />
            <g className={styles.lights}><rect x="78" y="60" width="4" height="8" rx="2" /><rect x="86" y="74" width="4" height="8" rx="2" /><rect x="111" y="42" width="4" height="8" rx="2" /><rect x="111" y="62" width="4" height="8" rx="2" /><rect x="170" y="92" width="4" height="8" rx="2" /><rect x="184" y="92" width="4" height="8" rx="2" /><rect x="262" y="104" width="4" height="7" rx="2" /></g>
          </svg>
          <span className={styles.core}>
            <span className={styles.label}>{t("salat.next")}</span>
            <strong className={styles.name}><NextIcon size={22} aria-hidden /> {next ? t(`salat.p.${next.id}` as DictKey) : "—"}</strong>
            {next && <Countdown key={next.at} to={next.at} />}
            {next && <span className={styles.at}>{fmt(next.at)}</span>}
          </span>
        </span>

        <span className={`${styles.leaf} ${styles.leafL}`} style={{ clipPath: ARCH.gate.left }} aria-hidden><i /></span>
        <span className={`${styles.leaf} ${styles.leafR}`} style={{ clipPath: ARCH.gate.right }} aria-hidden><i /></span>

        <svg className={styles.frame} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
          <path d={`${ARCH.gate.path}Z`} className={styles.rail} />
          {isDay && <path d={archUntil("gate", frac(now), RATIO)} className={styles.done}
            transform={dir === "rtl" ? "matrix(-1 0 0 1 100 0)" : undefined} />}
        </svg>

        {stops.map(({ id, ms, state: s, side, at: [x, y] }) => {
          const Icon = ICONS[id];
          return (
            <span key={id} className={styles.stop} data-side={side} data-state={s} style={{ left: `${x * 100}%`, top: `${y * 100}%` }}>
              <i><Icon size={14} aria-hidden /></i>
              <span><b>{t(`salat.p.${id}` as DictKey)}</b><small>{fmt(ms)}</small></span>
            </span>
          );
        })}
        <span className={styles.here} style={{ left: `${here[0] * 100}%`, top: `${here[1] * 100}%` }} aria-hidden />
      </span>
      <span className={styles.spill} aria-hidden />
    </Link>
  );
};
