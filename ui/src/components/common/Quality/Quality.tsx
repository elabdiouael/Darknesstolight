"use client";

// L-qualité dyal l-app: 4 fwanis m3ell9in 9eddam chrjem 7ay (nefs l-background, mrsoum b n-niveau li khtariti).
// D-dow ktar = qualité ktar. Auto: l-fanous dyal n-niveau li khtar l-jihaz kay-b9a fih jemra.
// T7t: réglages sghar (fxPrefs): l-7it l-7ay, l-7araka dyal les cartes, l-mil dyal t-tilifoun, l-haz.
import React, { useEffect, useRef, useState } from "react";
import { Layers, Smartphone, Vibrate, Waves } from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import { DictKey } from "@/i18n/dictionaries";
import { FxPrefs, setFx, useFx } from "@/lib/fxPrefs";
import { haptic } from "@/lib/motion/haptics";
import { canTilt, enableTilt } from "@/lib/motion/tilt";
import { PERF_MODES, PerfMode, setPerfMode, usePerf } from "@/lib/perf";
import { mountNourLattice } from "@/lib/three/nourLattice";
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

/** L-fps li kayn b s-se7 (kol tanya). Component bo7do: ghir had r-re9m kay-t-re-rendra */
const Fps = () => {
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
  return <span className={styles.fps}>{fps ? t("perf.fps", { n: fps }) : ""}</span>;
};

/** Chrjem 7ay: nefs l-moteur dyal l-background, sghir */
const LiveWindow = ({ lite }: { lite: boolean }) => {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let off: (() => void) | null = null;
    // Mn ba3d l-7araka dyal l-ouverture: shaders ma kay-t-compilawch f nefs l-we9t
    const id = window.setTimeout(() => {
      off = mountNourLattice(el, { lite, coarse: true, preview: true, reduced: window.matchMedia("(prefers-reduced-motion: reduce)").matches });
      el.dataset.on = "";
    }, 520);
    return () => { clearTimeout(id); off?.(); };
  }, [lite]);
  return <div ref={box} className={styles.live} aria-hidden />;
};

/** `live`: chrjem b canvas dyalo (launcher). Bla-ha kay-ban l-background dyal l-page nnit mor l-fwanis. */
export const Quality = ({ className = "", live = false }: { className?: string; live?: boolean }) => {
  const { t } = useI18n();
  const { mode, tier } = usePerf();
  const fx = useFx();
  const hydrated = useHydrated();
  const [swing, setSwing] = useState<{ m: PerfMode; n: number }>({ m: "auto", n: 0 });
  const [denied, setDenied] = useState(false);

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

  const low = tier === "low";
  const switches: { id: keyof FxPrefs; icon: React.ElementType; off?: boolean }[] = [
    { id: "bg", icon: Waves, off: low },
    { id: "motion", icon: Layers, off: low },
    ...(hydrated && canTilt() ? [{ id: "tilt" as const, icon: Smartphone, off: low || !fx.bg }] : []),
    ...(hydrated && "vibrate" in navigator && window.matchMedia("(pointer: coarse)").matches ? [{ id: "haptic" as const, icon: Vibrate }] : []),
  ];

  return (
    <section className={`${styles.wrap} ${className}`} aria-label={t("perf.title")} data-bare>
      <div className={styles.top}><h3>{t("perf.title")}</h3><Fps /></div>

      <div className={styles.window} data-live={live || undefined} role="radiogroup" aria-label={t("perf.title")}>
        {live && !low && fx.bg && <LiveWindow key={tier} lite={tier === "medium"} />}
        <span className={styles.rod} aria-hidden />
        {PERF_MODES.map((m) => {
          const on = mode === m, ember = mode === "auto" && m === tier;
          return (
            <button key={m} type="button" role="radio" aria-checked={on} className={styles.lamp} data-on={on || undefined} onClick={() => choose(m)}
              style={{ "--lit": on ? (m === "auto" ? POWER[tier] : POWER[m]) : ember ? 0.3 : 0.05 } as React.CSSProperties}>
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
        {mode === "auto" ? t("perf.d.auto", { tier: t(`perf.${tier}` as DictKey) }) : t(`perf.d.${mode}` as DictKey)}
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
