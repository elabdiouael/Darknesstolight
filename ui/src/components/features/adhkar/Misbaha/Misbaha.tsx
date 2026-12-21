"use client";

// Misbaha (sub7a) 2D: t-tasbi7 7a9i9i m7tout 3la sejjada (canvas, strandDial.ts) + Mode Khalwa 3D.
// Lamsa = +1 · jer l-7abba (iser / ta7t) = kat-tbe3 l-asbe3 · 3la l-khit = mouja.
import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { RotateCcw, Infinity as InfinityIcon, Orbit, Palette, SlidersHorizontal, Sparkles } from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import { MISBAHA_PHRASES } from "@/lib/adhkar";
import { dayKey, useAdhkarProgress, useMisbaha } from "@/lib/adhkarStore";
import { useFocusPrefs, vibrateFor } from "@/lib/focusPrefs";
import { useTasbihLog } from "@/lib/tasbihStats";
import { TasbihStats } from "../TasbihStats/TasbihStats";
import { PhraseFilter, PhraseGroups, phrasesOf, useCenterActive } from "../PhraseGroups/PhraseGroups";
import { useCelebrate } from "@/components/common/Celebration/Celebration";
import { FocusSanctuary3D, OptionsPanel, StylePicker } from "@/components/three/FocusSanctuary3D/FocusSanctuary3D";
import { themeVars, useMisbahaStyle } from "@/lib/misbahaStyle";
import { createStrandDial, StrandDial } from "./strandDial";
import styles from "./Misbaha.module.css";

const TARGETS = [33, 99, 100, 1000, 0]; // 0 = bla 7add
const BEADS = 33;
export const Misbaha = () => {
  const { t } = useI18n();
  const [s, setS] = useMisbaha();
  const progress = useAdhkarProgress();
  const celebrate = useCelebrate();
  const [pulse, setPulse] = useState(0);
  const [focus3D, setFocus3D] = useState(false);
  // L-lon dyal l-misbaha (nafs li f l-Sanctuaire 3D): l-7abbat li mazal
  const { color: beadColor, style: beadStyle, theme, pose, surface } = useMisbahaStyle();
  const [pick, setPick] = useState(false);
  const [opts, setOpts] = useState(false);
  // Options dyal t-tasbi7 (nafs li f l-Sanctuaire): vibration, ichara 33, anti double-tap, 3add tanazouli, 7ajm, ar9am
  const { prefs: fp } = useFocusPrefs();
  const lastTap = React.useRef(0);
  const [mark, setMark] = useState(0);
  const fmt = (n: number) => (fp.arDigits ? n.toLocaleString("ar-EG") : String(n));
  // Statistiques: kol 7abba kat-tsejjel l t-tasbi7a dyalha (nhar / simana / chhar / 3am)
  const tlog = useTasbihLog();
  const todayLog = tlog.log[dayKey()] ?? {};

  const phrase = MISBAHA_PHRASES.find((p) => p.id === s.phrase) ?? MISBAHA_PHRASES[0];
  const [grp, setGrp] = useState<PhraseFilter>("all");
  const shown = phrasesOf(grp);
  const stripRef = useCenterActive(grp);
  // 7abbat mcha3lin: dayra dyal 33 (kat3awed)
  const lit = s.count === 0 ? 0 : ((s.count - 1) % BEADS) + 1;
  const pct = s.target > 0 ? Math.min(100, (s.count / s.target) * 100) : (lit / BEADS) * 100;

  // ---- T-tasbi7 (canvas) ----
  const groundRef = useRef<HTMLCanvasElement>(null), topRef = useRef<HTMLCanvasElement>(null), dialRef = useRef<HTMLButtonElement>(null);
  const strand = useRef<StrandDial | null>(null);
  const stepped = useRef(false), skipClick = useRef(false);
  const look = { kind: beadStyle.kind, color: beadColor, theme, pose, surface };
  const lookRef = useRef(look), countRef = useRef(s.count);
  useEffect(() => {
    if (!groundRef.current || !topRef.current) return;
    const d = createStrandDial(groundRef.current, topRef.current, lookRef.current, countRef.current);
    strand.current = d;
    d.setCount(countRef.current, false);
    return () => { d.destroy(); strand.current = null; };
  }, []);
  useEffect(() => {
    countRef.current = s.count;
    strand.current?.setCount(s.count, stepped.current);
    stepped.current = false;
  }, [s.count]);
  useEffect(() => {
    lookRef.current = { kind: beadStyle.kind, color: beadColor, theme, pose, surface };
    strand.current?.setStyle(lookRef.current);
  }, [beadStyle.kind, beadColor, theme, pose, surface]);

  const increment = () => {
    stepped.current = true;
    const next = s.count + 1;
    const round = s.target > 0 && next >= s.target;
    setS({ ...s, count: round ? 0 : next, rounds: s.rounds + (round ? 1 : 0), total: s.total + 1 });
    progress.addFree(1);
    tlog.add(s.phrase);
    return round;
  };

  const tap = (e: { timeStamp: number }) => {
    // Anti double-tap (option): lamsa f a9all mn 180 ms mn l-lakhra = ghalat
    if (fp.guard && e.timeStamp - lastTap.current < 180) return;
    lastTap.current = e.timeStamp;
    const next = s.count + 1;
    const round = increment();
    setPulse(e.timeStamp);
    if (round) {
      vibrateFor(fp, "round");
      const r = dialRef.current?.getBoundingClientRect();
      celebrate(r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : {});
    } else if (fp.mark33 && next % 33 === 0) {
      vibrateFor(fp, "mark");
      setMark(e.timeStamp);
    } else vibrateFor(fp, "tap");
  };
  const tapRef = useRef(tap);
  useEffect(() => { tapRef.current = tap; });
  // Jer l-7abba: f tilifoun ofo9i (l-3amoudi = scroll dyal l-page), b souris f ay jiha
  useEffect(() => {
    const el = dialRef.current;
    if (!el) return;
    const PULL = 70;
    let on = false, lx = 0, ly = 0, acc = 0, moved = 0;
    const down = (e: PointerEvent) => { if (e.button) return; on = true; lx = e.clientX; ly = e.clientY; acc = 0; moved = 0; skipClick.current = false; };
    const move = (e: PointerEvent) => {
      if (!on) return;
      const dx = e.clientX - lx, dy = e.clientY - ly; lx = e.clientX; ly = e.clientY; moved += Math.hypot(dx, dy);
      if (moved < 8) return;
      if (!skipClick.current) { skipClick.current = true; try { el.setPointerCapture(e.pointerId); } catch { /* pointer machi actif */ } }
      strand.current?.strum(lx, ly, dx, dy);
      acc = Math.max(-0.25, acc + (e.pointerType === "mouse" ? dy - dx : -dx) / PULL);
      if (acc >= 1) { acc -= 1; strand.current?.release(); tapRef.current(e); }
      strand.current?.pull(Math.max(0, Math.min(0.94, acc)));
    };
    const up = (e: PointerEvent) => {
      if (!on) return;
      on = false;
      if (!skipClick.current) return;
      strand.current?.release();
      if (e.type === "pointerup" && acc > 0.42) tapRef.current(e);
    };
    el.addEventListener("pointerdown", down); el.addEventListener("pointermove", move); el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
    return () => { el.removeEventListener("pointerdown", down); el.removeEventListener("pointermove", move); el.removeEventListener("pointerup", up); el.removeEventListener("pointercancel", up); };
  }, []);
  // 3add tanazouli (option): ch7al ba9i l l-objectif
  const left = fp.countdown && s.target > 0 ? s.target - s.count : null;

  const reset = () => setS({ ...s, count: 0, rounds: 0 });

  return (
    <>
    <section id="misbaha" className={`glass-panel nour-border ${styles.wrap}`} style={themeVars(theme)} data-tz={theme.id}>
      <header className={styles.head}>
        <div className={styles.headTxt}>
          <span className={styles.kicker}><Sparkles size={13} /> سَبِّحِ اسْمَ رَبِّكَ الْأَعْلَى</span>
          <h2>{t("adhkar.misbaha")}</h2>
          <p>{t("adhkar.misbaha.desc")}</p>
        </div>

        <div className={styles.headActions}>
          <button className={styles.btn3d} onClick={() => setFocus3D(true)}>
            <Orbit size={18} />
            <span>{t("launch.a.misbaha")} · <bdi dir="ltr">3D</bdi> {t("focus.kicker")}</span>
          </button>
          <button className="icon-btn" onClick={() => setPick(true)} title={t("misbaha.style")} aria-label={t("misbaha.style")}>
            <Palette size={16} />
          </button>
          <button className="icon-btn" onClick={() => setOpts(true)} title={t("misbaha.opts")} aria-label={t("misbaha.opts")}>
            <SlidersHorizontal size={16} />
          </button>
          <button className="icon-btn" onClick={reset} title={t("adhkar.reset")} aria-label={t("adhkar.reset")}>
            <RotateCcw size={16} />
          </button>
        </div>
      </header>

      <PhraseGroups value={grp} onPick={setGrp} />
      <div ref={stripRef} className={styles.phrases} dir="rtl">
        {shown.map((p) => (
          <button
            key={p.id}
            aria-pressed={s.phrase === p.id}
            className={`quran-text ${s.phrase === p.id ? styles.on : ""}`}
            onClick={() => setS({ ...s, phrase: p.id, count: 0 })}
          >
            {p.ar}
            {(todayLog[p.id] ?? 0) > 0 && <em className={styles.today} dir="ltr">{todayLog[p.id]}</em>}
          </button>
        ))}
      </div>

      <div className={styles.body}>
        {/* Cadran Royal 33 Perles */}
        <button
          ref={dialRef}
          className={styles.dial}
          data-surface={surface}
          onClick={(e) => { if (skipClick.current && e.detail > 0) { skipClick.current = false; return; } tap(e); }}
          aria-label={t("adhkar.misbaha.tap")}
          onKeyDown={(e) => { if (e.key === " ") { e.preventDefault(); tap(e); } }}
        >
          <canvas ref={groundRef} className={styles.ground} aria-hidden />
          <canvas ref={topRef} className={styles.beads} aria-hidden />

          <AnimatePresence>
            {pulse > 0 && (
              <motion.span
                key={pulse}
                className={styles.ripple}
                initial={{ scale: 0.55, opacity: 0.8 }}
                animate={{ scale: 1.45, opacity: 0 }}
                transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                aria-hidden
              />
            )}
          </AnimatePresence>
          {/* Ichara f kol 33 (option): mouja dhahbiya kbira */}
          {mark > 0 && <span key={`m${mark}`} className={styles.mark33} aria-hidden />}

          <span className={styles.center}>
            <span className={`quran-text ${styles.phrase}`} data-len={phrase.ar.length > 72 ? "xxl" : phrase.ar.length > 44 ? "xl" : phrase.ar.length > 26 ? "l" : undefined}>{phrase.ar}</span>
            <motion.strong
              key={s.count}
              style={{ ["--numk" as string]: fp.numSize }}
              initial={{ scale: 1.28, opacity: 0.4 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 520, damping: 22 }}
            >
              {fmt(left ?? s.count)}
            </motion.strong>
            <small>{left != null ? t("focus.left") : s.target ? `/ ${fmt(s.target)}` : "∞"}</small>
          </span>
        </button>

        {/* Panneau Latéral de Contrôle */}
        <div className={styles.side}>
          <div className={styles.sideBlock}>
            <span className={styles.label}>{t("adhkar.misbaha.target")}</span>
            <div className={styles.targets}>
              {TARGETS.map((n) => (
                <button
                  key={n}
                  className={s.target === n ? styles.on : ""}
                  onClick={() => setS({ ...s, target: n, count: 0 })}
                >
                  {n === 0 ? <InfinityIcon size={15} /> : n}
                </button>
              ))}
            </div>
          </div>

          <div className={styles.progressTrack}>
            <div className={styles.progressHead}>
              <span>{t("focus.bead", { i: lit })}</span>
              <strong>{Math.round(pct)}%</strong>
            </div>
            <div className={styles.progressBar}>
              <i style={{ width: `${pct}%` }} />
            </div>
          </div>

          <div className={styles.kpis}>
            <div className={styles.kpiCard}>
              <strong>{s.rounds}</strong>
              <span>{t("adhkar.misbaha.rounds")}</span>
            </div>
            <div className={styles.kpiCard}>
              <strong>{s.total.toLocaleString()}</strong>
              <span>{t("adhkar.misbaha.total")}</span>
            </div>
          </div>

          <p className={styles.hint}>{t("adhkar.misbaha.tap")}</p>
        </div>
      </div>

      <AnimatePresence>
        {pick && <StylePicker key="style" host onClose={() => setPick(false)} />}
        {opts && <OptionsPanel key="opts" host onClose={() => setOpts(false)} />}
      </AnimatePresence>

      <FocusSanctuary3D
        open={focus3D}
        mode="tasbih"
        arText={phrase.ar}
        count={s.count}
        target={s.target}
        rounds={s.rounds}
        total={s.total}
        phraseId={s.phrase}
        onPhraseChange={(id) => setS({ ...s, phrase: id, count: 0 })}
        onTargetChange={(target) => setS({ ...s, target, count: 0 })}
        onChain={(phrase, target) => setS({ ...s, phrase, target, count: 0 })}
        onTap={increment}
        onReset={reset}
        onClose={() => setFocus3D(false)}
      />
    </section>
    <TasbihStats id="tasbih-stats" selected={s.phrase} />
    </>
  );
};