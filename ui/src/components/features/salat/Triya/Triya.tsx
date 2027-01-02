"use client";

// Ras l-page d Salat: triya 3D d dheb w zjaj f 9a3a m-zouwwe9a (lib/three/salat/dounya.ts). Kol 9endil = sala b smiytha w we9tha; li f we9to kay-koun l-9eddam.
//  - Lmes 9endil: ila wsel we9to -> kay-ch3el (t-sellat); ila mazal -> l-we9t kay-mchi l we9to w kay-rje3
//  - Jerr t-triya: kat-dour. Jerr l-7it (wla ch-chems f d-derbouz l-ta7t): 24 sa3a kamla b d-dow dyalha
//  - Bla 3D ("Léger", bla WebGL): nefs l-5 b HTML (.floors)
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Check, Moon, Sun } from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import { DounyaProvider, DounyaWindow, useDounya, useDounyaEvent } from "@/components/three/Denya/Dounya";
import { FARD, PRAYERS, PrayerId } from "@/lib/prayerTimes";
import { haptic } from "@/lib/motion/haptics";
import { moonPhase } from "@/lib/siyam";
import styles from "./Triya.module.css";

type Fard = (typeof FARD)[number];
const DAY = 86_400_000, pad = (n: number) => String(n).padStart(2, "0"), clamp = (v: number) => Math.min(1, Math.max(0, v));
interface Props {
  times: Record<PrayerId, Date | null>; now: number; next: { id: PrayerId; at: number } | null; prevAt: number; current: PrayerId; ring: boolean;
  name: (id: PrayerId) => string; fmt: (d: Date | null | number) => string; done: (p: Fard) => boolean; onToggle: (p: Fard) => void;
  /** L-3onwan (title), t-tarikh w l-kicker (info), l-blassa (place), l-boutons (tools) */
  title: React.ReactNode; info: React.ReactNode; place: React.ReactNode; tools: React.ReactNode;
}
/** Blasst ch-chems / l-9mar: sun -1 .. 1 (tlou3 .. ghroub), w l-3louw d d-dow */
const sunOf = (at: number, rise: number, set: number) => {
  if (!Number.isFinite(rise + set) || set <= rise) return { sun: 0, night: false, angle: 0, alt: 0.6 };
  const light = set - rise, dark = DAY - light, r = (v: number) => Math.round(v * 500) / 500;
  if (at >= rise && at < set) { const f = (at - rise) / light; return { sun: r(f * 2 - 1), night: false, angle: r((f - 0.5) * Math.PI), alt: r(Math.sin(f * Math.PI)) }; }
  const f = (at >= set ? at - set : at + DAY - set) / dark, g = Math.min(f, 1 - f); return { sun: r(f * 2 - 1), night: true, angle: r((f < 0.5 ? 1 : -1) * (Math.PI / 2 + g * Math.PI)), alt: r(-Math.sin(g * Math.PI)) };
};

export const Triya = (p: Props) => <DounyaProvider><Scene {...p} /></DounyaProvider>;

const Scene = ({ times, now, next, prevAt, current, ring, name, fmt, done, onToggle, title, info, place, tools }: Props) => {
  const { t, dir } = useI18n(), rtl = dir === "rtl", { on, publish, measure } = useDounya();
  const hero = useRef<HTMLElement>(null), rail = useRef<HTMLDivElement>(null), back = useRef(0), lastTick = useRef(0);
  const [scrub, setScrub] = useState<number | null>(null), [held, setHeld] = useState(false), [kick, setKick] = useState({ aim: -1, go: 0 }), [aimed, setAimed] = useState(-1), calm = useRef(0);
  useEffect(() => () => { clearTimeout(back.current); clearTimeout(calm.current); }, []);

  // ---------- We9t ----------
  const day0 = useMemo(() => new Date(now).setHours(0, 0, 0, 0), [now]), ms = (id: PrayerId) => times[id]?.getTime() ?? NaN, rise = ms("sunrise"), set = ms("maghrib"), shown = scrub ?? now;
  const period = scrub == null ? current : [...PRAYERS].reverse().find((id) => ms(id) <= scrub) ?? "isha", state = FARD.map((id) => (done(id) ? 1 : ms(id) > shown || Number.isNaN(ms(id)) ? 3 : id === period ? 2 : 0));
  // L-9eddam: li t-lmes daba, sinon li f we9to (wla li jaya, ila dak t-sellat)
  const at_ = FARD.indexOf(period as Fard), front = aimed >= 0 ? aimed : at_ < 0 ? 1 : scrub == null && state[at_] === 1 ? (at_ + 1) % 5 : at_;
  useEffect(() => {
    publish({ state, front, words: { names: FARD.map(name), times: FARD.map((id) => fmt(times[id])) }, rtl, ...sunOf(shown, rise, set), phase: moonPhase(new Date(now)), aim: kick.aim, go: kick.go, ring, held });
  });

  // ---------- Safar f n-nhar ----------
  const seek = (at: number) => { const v = day0 + ((((at - day0) % DAY) + DAY) % DAY), step = Math.round(v / 300_000); if (step !== lastTick.current) { if (step % 6 === 0) haptic("tick"); lastTick.current = step; } setScrub(v); };
  const start = () => { clearTimeout(back.current); setHeld(true); haptic("tap"); }, stop = (wait = 1600) => { setHeld(false); clearTimeout(back.current); back.current = window.setTimeout(() => setScrub(null), wait); };
  const visit = (id: PrayerId) => { if (Number.isNaN(ms(id))) return; haptic("tap"); setScrub(ms(id)); stop(4200); };
  const press = (i: number) => {
    const id = FARD[i]; if (ms(id) > now) { visit(id); return; }
    haptic(done(id) ? "tick" : "win"); clearTimeout(back.current); setScrub(null); onToggle(id); setKick((k) => ({ aim: i, go: k.go + 1 })); setAimed(i); clearTimeout(calm.current); calm.current = window.setTimeout(() => setAimed(-1), 3600);
  };
  useDounyaEvent((e, v) => {
    if (e === "tap:floor") press(v);
    else if (e === "sky") { if (v) start(); else stop(); }
    else if (e === "scrub") { const at = scrub ?? now, s = sunOf(at, rise, set), span = s.night ? DAY - (set - rise) : set - rise; if (Number.isFinite(span)) seek(at + (v * span) / 2); }
  });

  // ---------- D-derbouz: 6 aw9at, b nefs l-b3d (piecewise) ----------
  const cols = PRAYERS.map((id, i) => [ms(id), (i + 0.5) / PRAYERS.length] as const).filter(([a]) => Number.isFinite(a)), knots = [[day0, 0] as const, ...cols, [day0 + DAY, 1] as const];
  const posOf = (at: number) => { const i = Math.max(1, knots.findIndex(([a]) => a > at)), [a, x] = knots[i - 1], [b, y] = knots[i]; return b > a ? x + ((at - a) / (b - a)) * (y - x) : x; };
  const timeOf = (x: number) => { const i = Math.max(1, knots.findIndex(([, q]) => q >= x)), [a, u] = knots[i - 1], [b, v] = knots[i]; return Math.min(day0 + DAY - 60_000, a + ((x - u) / Math.max(1e-6, v - u)) * (b - a)); };
  const slide = (e: React.PointerEvent) => { const r = rail.current!.getBoundingClientRect(), f = clamp((e.clientX - r.left) / r.width); seek(timeOf(rtl ? 1 - f : f)); };
  const keys = (e: React.KeyboardEvent) => {
    const fwd = rtl ? "ArrowLeft" : "ArrowRight", bwd = rtl ? "ArrowRight" : "ArrowLeft", k = e.key === fwd || e.key === "ArrowUp" ? 1 : e.key === bwd || e.key === "ArrowDown" ? -1 : 0;
    if (k) { e.preventDefault(); clearTimeout(back.current); seek(shown + k * 900_000); }
  };
  const isDay = shown >= rise && shown < set;

  // ---------- Blassa: l-3alam kay-bda mn t7t l-bar w kay-sali t7t d-derbouz ----------
  useLayoutEffect(() => {
    const el = hero.current; if (!el) return; let up = 0;
    const lay = () => {
      const w = document.documentElement.clientWidth, box = el.getBoundingClientRect(), y = Math.round(box.top + window.scrollY + up); if (y !== up) { up = y; el.style.setProperty("--up", `${up}px`); } el.style.setProperty("--w", `${w}px`);
      const r = rail.current!.parentElement!.getBoundingClientRect(); el.style.setProperty("--deep", `${Math.round(r.bottom - el.getBoundingClientRect().top + 52)}px`);
    };
    lay(); const ro = new ResizeObserver(() => { lay(); measure(); }); ro.observe(document.documentElement); ro.observe(el); return () => ro.disconnect();
  }, [measure]);
  const inset = useCallback(() => {
    const el = hero.current!, r = el.getBoundingClientRect(), q = (n: string) => el.querySelector<HTMLElement>(`[data-part="${n}"]`)!.getBoundingClientRect(), wide = r.width >= 1080, text = q("text"), dock = q("dock"), count = q("count"), deep = parseFloat(el.style.getPropertyValue("--deep")) || r.height;
    const side = wide ? (rtl ? r.right - text.left : text.right - r.left) + 12 : 0;
    return { top: wide ? (parseFloat(el.style.getPropertyValue("--up")) || 84) + 4 : count.bottom - r.top + 4, bottom: r.top + deep - dock.top + (wide ? 6 : 10), left: rtl ? 0 : side, right: rtl ? side : 0 };
  }, [rtl]);
  useLayoutEffect(() => { measure(); }, [measure, rtl]);

  return (
    <section ref={hero} className={styles.hero} data-on={on || undefined} data-held={scrub != null || undefined} data-night={!isDay || undefined}>
      <DounyaWindow name="hero" inset={inset} className={styles.stage} />
      <div className={styles.text} data-part="text" data-text>
        <div className={styles.title}>{title}</div>
        <div className={styles.place}>{place}</div>
        <div className={styles.info} data-text>{info}</div>
        <div className={styles.count} data-part="count" aria-live="off">
          {scrub != null ? <><p>{t("salat.today")}</p><strong>{name(period)}</strong><span className={styles.big}>{fmt(scrub)}</span></>
            : next ? <><p>{t("salat.next")}</p><strong>{name(next.id)}</strong><Countdown key={next.at} to={next.at} from={prevAt} /></> : <strong>—</strong>}
        </div>
        <div className={styles.tools} data-text>{tools}</div>
      </div>
      {/* Lecteurs d'écran w clavier dima; f l-3ayn ghir mli l-3D ma kayna-ch */}
      <ul className={styles.floors} aria-label={t("salat.today")}>
        {[...FARD].reverse().map((id) => { const i = FARD.indexOf(id), ok = done(id); return <li key={id} data-state={state[i]}><button type="button" onClick={() => press(i)} aria-pressed={ok}><i aria-hidden>{ok && <Check size={18} />}</i><b>{name(id)}</b><span>{fmt(times[id])}</span></button></li>; })}
      </ul>
      <div className={styles.dock} data-part="dock" data-text>
        <div ref={rail} className={styles.rail} onPointerDown={(e) => { if ((e.target as HTMLElement).closest("ul")) return; e.currentTarget.setPointerCapture(e.pointerId); start(); slide(e); }} onPointerMove={(e) => { if (held && e.currentTarget.hasPointerCapture(e.pointerId)) slide(e); }} onPointerUp={() => { if (held) stop(); }} onPointerCancel={() => { if (held) stop(300); }}>
          <span className={styles.track} aria-hidden />
          <button type="button" className={styles.thumb} style={{ insetInlineStart: `${(posOf(shown) * 100).toFixed(2)}%` }} role="slider" aria-label={t("salat.today")} aria-valuemin={0} aria-valuemax={24} aria-valuenow={new Date(shown).getHours()} aria-valuetext={`${fmt(shown)}, ${name(period)}`} onKeyDown={keys} onBlur={() => { if (scrub != null) stop(300); }}>{isDay ? <Sun size={17} aria-hidden /> : <Moon size={16} aria-hidden />}</button>
        </div>
        <ul className={styles.hours}>
          {PRAYERS.map((id) => <li key={id} data-on={id === period || undefined} data-next={(scrub == null && next?.id === id && next.at === ms(id)) || undefined}><button type="button" onClick={() => visit(id)}><b>{name(id)}</b><span>{fmt(times[id])}</span></button></li>)}
        </ul>
      </div>
    </section>
  );
};

/** 3add tanazoli (component bo7do: l-page kamla ma kat-re-renderich kol tanya) */
const Countdown = ({ to, from }: { to: number; from: number }) => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(id); }, []);
  const left = Math.max(0, Math.floor((to - now) / 1000)), pct = to > from ? clamp((now - from) / (to - from)) : 0, text = [left / 3600, (left % 3600) / 60, left % 60].map((n) => pad(Math.floor(n))).join(":");
  return <><span className={styles.big} dir="ltr" aria-label={text}>{[...text].map((c, i) => <i key={i} data-sep={c === ":" || undefined} aria-hidden>{c}</i>)}</span><span className={styles.bar} dir="ltr"><i style={{ transform: `scaleX(${pct})` }} /></span></>;
};
