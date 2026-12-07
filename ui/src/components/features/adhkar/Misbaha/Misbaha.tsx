"use client";

// Misbaha (sub7a) numérique Royale: 33 جوهرة منقوشة بالذهب والزمرد + Mode Sanctuaire 3D Vertical
import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { RotateCcw, Infinity as InfinityIcon, Orbit, Sparkles } from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import { MISBAHA_PHRASES } from "@/lib/adhkar";
import { buzz, dayKey, useAdhkarProgress, useMisbaha } from "@/lib/adhkarStore";
import { useTasbihLog } from "@/lib/tasbihStats";
import { TasbihStats } from "../TasbihStats/TasbihStats";
import { useCelebrate } from "@/components/common/Celebration/Celebration";
import { FocusSanctuary3D } from "@/components/three/FocusSanctuary3D/FocusSanctuary3D";
import { useMisbahaStyle } from "@/lib/misbahaStyle";
import styles from "./Misbaha.module.css";

const TARGETS = [33, 99, 100, 1000, 0]; // 0 = bla 7add
const BEADS = 33;
const SIZE = 310;
const R = 132;

export const Misbaha = () => {
  const { t } = useI18n();
  const [s, setS] = useMisbaha();
  const progress = useAdhkarProgress();
  const celebrate = useCelebrate();
  const [pulse, setPulse] = useState(0);
  const [focus3D, setFocus3D] = useState(false);
  // L-lon dyal l-misbaha (nafs li f l-Sanctuaire 3D): l-7abbat li mazal
  const { color: beadColor } = useMisbahaStyle();
  // Statistiques: kol 7abba kat-tsejjel l t-tasbi7a dyalha (nhar / simana / chhar / 3am)
  const tlog = useTasbihLog();
  const todayLog = tlog.log[dayKey()] ?? {};

  const phrase = MISBAHA_PHRASES.find((p) => p.id === s.phrase) ?? MISBAHA_PHRASES[0];
  // 7abbat mcha3lin: dayra dyal 33 (kat3awed)
  const lit = s.count === 0 ? 0 : ((s.count - 1) % BEADS) + 1;
  const pct = s.target > 0 ? Math.min(100, (s.count / s.target) * 100) : (lit / BEADS) * 100;

  const increment = () => {
    const next = s.count + 1;
    const round = s.target > 0 && next >= s.target;
    setS({ ...s, count: round ? 0 : next, rounds: s.rounds + (round ? 1 : 0), total: s.total + 1 });
    progress.addFree(1);
    tlog.add(s.phrase);
    return round;
  };

  const tap = (e: React.MouseEvent | React.KeyboardEvent) => {
    const round = increment();
    setPulse(e.timeStamp);
    if (round) {
      buzz([30, 60, 30]);
      const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
      celebrate({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
    } else buzz(10);
  };

  const reset = () => setS({ ...s, count: 0, rounds: 0 });

  return (
    <>
    <section id="misbaha" className={`glass-panel nour-border ${styles.wrap}`}>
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
          <button className="icon-btn" onClick={reset} title={t("adhkar.reset")} aria-label={t("adhkar.reset")}>
            <RotateCcw size={16} />
          </button>
        </div>
      </header>

      <div className={styles.phrases} dir="rtl">
        {MISBAHA_PHRASES.map((p) => (
          <button
            key={p.id}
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
          className={styles.dial}
          onClick={tap}
          aria-label={t("adhkar.misbaha.tap")}
          onKeyDown={(e) => { if (e.key === " ") { e.preventDefault(); tap(e); } }}
        >
          <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className={styles.beads} aria-hidden>
            <defs>
              <radialGradient id="beadLit" cx="35%" cy="30%" r="70%">
                <stop offset="0%" stopColor="#fff8e6" />
                <stop offset="50%" stopColor="#d4af37" />
                <stop offset="100%" stopColor="#7a560d" />
              </radialGradient>
              <radialGradient id="beadActive" cx="35%" cy="30%" r="70%">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="55%" stopColor="#6fe8d8" />
                <stop offset="100%" stopColor="#17895a" />
              </radialGradient>
            </defs>

            {/* Anneau de fil d'or */}
            <circle cx={SIZE / 2} cy={SIZE / 2} r={R} fill="none" stroke="rgba(236,208,138,0.22)" strokeWidth="1.8" strokeDasharray="3 5" />
            <circle cx={SIZE / 2} cy={SIZE / 2} r={R - 22} fill="none" stroke="rgba(111,200,255,0.12)" strokeWidth="1" />

            {Array.from({ length: BEADS }).map((_, i) => {
              const a = (i / BEADS) * Math.PI * 2 - Math.PI / 2;
              const on = i < lit;
              const isCurrent = i === lit - 1 && s.count > 0;
              const isSeparator = i === 10 || i === 21 || i === 32;
              const cx = SIZE / 2 + Math.cos(a) * R;
              const cy = SIZE / 2 + Math.sin(a) * R;
              return (
                <g key={i}>
                  <circle
                    cx={cx}
                    cy={cy}
                    r={isCurrent ? 9.5 : on ? 7.8 : isSeparator ? 7.2 : 5.8}
                    fill={isCurrent ? "url(#beadActive)" : on ? "url(#beadLit)" : `${beadColor}a6`}
                    stroke={isCurrent ? "#fff4d6" : on ? "#fff4d6" : isSeparator ? "rgba(236,208,138,0.55)" : "rgba(236,208,138,0.22)"}
                    strokeWidth={isCurrent ? 2 : 1.2}
                    className={on ? styles.beadOn : styles.bead}
                  />
                </g>
              );
            })}
          </svg>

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

          <span className={styles.center}>
            <span className={`quran-text ${styles.phrase}`}>{phrase.ar}</span>
            <motion.strong
              key={s.count}
              initial={{ scale: 1.28, opacity: 0.4 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 520, damping: 22 }}
            >
              {s.count}
            </motion.strong>
            <small>{s.target ? `/ ${s.target}` : "∞"}</small>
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
        onTap={increment}
        onReset={reset}
        onClose={() => setFocus3D(false)}
      />
    </section>
    <TasbihStats id="tasbih-stats" selected={s.phrase} />
    </>
  );
};