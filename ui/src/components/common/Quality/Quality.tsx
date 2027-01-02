"use client";

// L-qualité dyal l-app: 4 fwanis m3ell9in 9eddam chrjem (nefs l-background, mrsoum b n-niveau li khtariti).
// D-dow ktar = qualité ktar. Auto: l-fanous dyal n-niveau li khtar l-jihaz kay-b9a fih jemra.
// T7t: réglages sghar (fxPrefs): l-7it l-7ay, l-7araka dyal les cartes, l-mil dyal t-tilifoun, l-haz.
import React, { useEffect, useRef, useState } from "react";
import { Layers, Smartphone, Vibrate, Waves } from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import { DictKey } from "@/i18n/dictionaries";
import { FxPrefs, setFx, useFx } from "@/lib/fxPrefs";
import { births, type Birth } from "@/lib/lifeline";
import { haptic } from "@/lib/motion/haptics";
import { canTilt, enableTilt } from "@/lib/motion/tilt";
import { PERF_MODES, PerfMode, setPerfMode, usePerf } from "@/lib/perf";
import { copyNourWall } from "@/lib/three/nourMood";
import { paceReport, type PaceReport } from "@/lib/three/pace";
import { useHydrated } from "@/lib/useHydrated";
import styles from "./Quality.module.css";

const POWER: Record<PerfMode, number> = { auto: 0.8, high: 1, medium: 0.66, low: 0.34 };

const Fanous = () => (
  <svg viewBox="0 0 48 92" aria-hidden>
    <path className={styles.chain} d="M24 0V22" />
    <circle className={styles.ring} cx="24" cy="24" r="3.4" />
    <path className={styles.metal} d="M24 27c-8 3-11.500 7.500-12 13h24c-.5-5.500-4-10-12-13z" />
    <path className={styles.glass} d="M13 43h22l4.500 17.500L34 75H14L8.500 60.500z" />
    <path className={styles.pane} d="M24 48.500l3.300 6.200 6.700 1.300-4.700 4.900.9 6.800-6.200-3-6.200 3 .9-6.800-4.700-4.900 6.700-1.300z" />
    <path className={styles.ribs} d="M13 43l5 16-4 16M35 43l-5 16 4 16M8.500 60.500H14M34 60.500h5.500" />
    <path className={styles.metal} d="M10 39.500h28l-2 4H12zM13 74.500h22l-4.500 5h-13zM24 79.500l3.200 5L24 91l-3.200-6.500z" />
  </svg>
);

/** L-7a9i9a d had l-jihaz, mn lib/three/pace.ts: l-fps d l-page 9bel ma y-t-7ell l-menu (l-3D kay-we9ef t7to), l-écran, w pixels li mrsomin b sa7 */
const Truth = ({ open, onRead }: { open: boolean; onRead: (r: PaceReport) => void }) => {
  const { t } = useI18n(), [r, setR] = useState<PaceReport | null>(null), told = useRef(onRead);
  useEffect(() => { told.current = onRead; });
  useEffect(() => {
    let was = "";
    const read = () => { const x = paceReport(), key = JSON.stringify(x); if (key !== was) { was = key; setR(x); told.current(x); } };
    const first = window.setTimeout(read, 60), id = window.setInterval(read, 1000);
    return () => { clearTimeout(first); clearInterval(id); };
  }, []);
  if (!r?.scenes.length) return null;
  const x = (v: number) => String(+v.toFixed(2));
  return (
    <div className={styles.truth}>
      <p>{t("perf.true", { page: r.page, hz: r.hz, dpr: x(Math.min(...r.scenes.map((s) => s.dpr))), native: x(r.native) })}</p>
      {r.low ? <p>{t("perf.true.low")}</p> : r.eased && <p>{t("perf.true.eased")}</p>}
      {open && <ul dir="ltr">{r.scenes.map((s) => <li key={s.name}>{s.name}: {s.fps} fps, {x(s.dpr)}x{s.ms ? `, ${s.ms} ms` : ""}</li>)}</ul>}
    </div>
  );
};

/** L-fps li kayn b s-se7 (kol tanya). Component bo7do: ghir had r-re9m kay-t-re-rendra */
const Fps = ({ onTap }: { onTap: () => void }) => {
  const { t } = useI18n();
  const [fps, setFps] = useState(0);
  useEffect(() => {
    let raf = 0, n = 0, from = 0;
    const loop = (now: number) => {
      if (!from) from = now;
      n += 1;
      if (now - from >= 1000) { setFps(Math.round((n - 1) * 1000 / (now - from))); from = now; n = 1; }
      raf = requestAnimationFrame(loop);
    };
    const wait = window.setTimeout(() => { raf = requestAnimationFrame(loop); }, 900);
    return () => { clearTimeout(wait); cancelAnimationFrame(raf); };
  }, []);
  return <button type="button" className={styles.fps} onClick={onTap} aria-label={t("perf.log")}>{fps ? t("perf.fps", { n: fps }) : ""}</button>;
};

/** Chrjem: tsswira dyal l-background li mrsoum f l-app daba, b l-qualité li mkhtara. (9bel: WebGL jdid f kol t7lila d l-menu = mémoire zayda f iPhone) */
const Wall = () => {
  const pic = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = pic.current;
    if (!c) return;
    // Mor l-7araka d l-ouverture, w mli l-background kay-t-3awd y-t-rsem b l-qualité jdida
    const id = window.setTimeout(() => { if (copyNourWall(c)) c.dataset.on = ""; }, 420);
    return () => { clearTimeout(id); c.width = c.height = 0; delete c.dataset.on; };
  }, []);
  return <canvas ref={pic} className={styles.live} aria-hidden />;
};

/** `live`: chrjem b tsswira dyalo (launcher). Bla-ha kay-ban l-background dyal l-page nnit mor l-fwanis. */
export const Quality = ({ className = "", live = false }: { className?: string; live?: boolean }) => {
  const { t } = useI18n();
  const { mode, tier } = usePerf();
  const fx = useFx();
  const hydrated = useHydrated();
  const [swing, setSwing] = useState<{ m: PerfMode; n: number }>({ m: "auto", n: 0 });
  const [denied, setDenied] = useState(false), [log, setLog] = useState<Birth[] | null>(null), [eased, setEased] = useState(false);

  const choose = (m: PerfMode) => { haptic("open"); setPerfMode(m); setSwing((s) => ({ m, n: s.n + 1 })); };
  const toggle = async (k: keyof FxPrefs) => {
    const on = !fx[k];
    if (k === "tilt" && on) {
      const ok = await enableTilt();
      setDenied(!ok);
      if (!ok) return;
    }
    setFx({ [k]: on });
    haptic("tap");
  };

  const low = tier === "low", now: PerfMode = low ? "low" : eased ? "medium" : "high"; // auto: chno kay-3ti had l-jihaz daba
  const switches: { id: keyof FxPrefs; icon: React.ElementType; off?: boolean }[] = [
    { id: "bg", icon: Waves, off: low },
    { id: "motion", icon: Layers, off: low },
    ...(hydrated && canTilt() ? [{ id: "tilt" as const, icon: Smartphone, off: low || !fx.bg }] : []),
    ...(hydrated && "vibrate" in navigator && window.matchMedia("(pointer: coarse)").matches ? [{ id: "haptic" as const, icon: Vibrate }] : []),
  ];

  return (
    <section className={`${styles.wrap} ${className}`} aria-label={t("perf.title")} data-bare>
      <div className={styles.top}><h3>{t("perf.title")}</h3><Fps onTap={() => setLog((l) => (l ? null : births()))} /></div>
      {!low && fx.bg && <Truth open={!!log} onRead={(r) => setEased(r.eased)} />}
      {log && <ol className={styles.log} aria-label={t("perf.log")}>{log.map((b) => <li key={b.at}><time>{new Date(b.at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</time> {t(`perf.log.${b.why}` as DictKey)} <span dir="ltr">{b.path}</span></li>)}</ol>}

      <div className={styles.window} data-live={live || undefined} role="radiogroup" aria-label={t("perf.title")}>
        {live && !low && fx.bg && <Wall key={tier} />}
        <span className={styles.rod} aria-hidden />
        {PERF_MODES.map((m) => {
          const on = mode === m, ember = mode === "auto" && m === now;
          return (
            <button key={m} type="button" role="radio" aria-checked={on} className={styles.lamp} data-on={on || undefined} onClick={() => choose(m)}
              style={{ "--lit": on ? (m === "auto" ? POWER[now] : POWER[m]) : ember ? 0.3 : 0.05 } as React.CSSProperties}>
              <span key={swing.m === m ? swing.n : 0} className={styles.hang} data-swing={(swing.n > 0 && swing.m === m) || undefined}>
                <i aria-hidden />
                <Fanous />
              </span>
              <strong>{t(`perf.${m}` as DictKey)}</strong>
            </button>
          );
        })}
      </div>

      <p className={styles.note}>
        {t(`perf.d.${mode}` as DictKey)}
      </p>

      <div className={styles.switches}>
        {switches.map(({ id, icon: Icon, off }) => (
          <button key={id} type="button" role="switch" aria-checked={fx[id] && !off} disabled={off} className={styles.switch} onClick={() => void toggle(id)}>
            <Icon size={18} aria-hidden /><span>{t(`perf.x.${id}` as DictKey)}</span>
          </button>
        ))}
      </div>
      {denied && <p className={styles.warn} role="status">{t("perf.denied")}</p>}
    </section>
  );
};
