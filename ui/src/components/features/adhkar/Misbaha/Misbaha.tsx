"use client";

// Misbaha (sub7a) numérique Royale: 33 جوهرة منقوشة بالذهب والزمرد + Mode Sanctuaire 3D Vertical
import React, { useState } from "react";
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
import { BeadKind, themeVars, useMisbahaStyle } from "@/lib/misbahaStyle";
import styles from "./Misbaha.module.css";

const TARGETS = [33, 99, 100, 1000, 0]; // 0 = bla 7add
const BEADS = 33;
const SIZE = 310;
const R = 132;

/** #rrggbb + (abyad / k7el) b nisba t */
const mix = (hex: string, to: number, t: number) => {
  const n = parseInt(hex.slice(1), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.round(v + (to - v) * t));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
};
const OCT = Array.from({ length: 8 }, (_, k) => {
  const a = (k / 8) * Math.PI * 2 + Math.PI / 8;
  return [Math.cos(a), Math.sin(a)];
});
/** Hilal (2D): dayra 10.6 na9s dayra 8.6 mzi7a l-berra (-y) — l-9rouna f (±8.45, -6.4) */
const HILAL = "M-8.45 -6.4 A10.6 10.6 0 1 0 8.45 -6.4 A8.6 8.6 0 1 1 -8.45 -6.4 Z";
const oct = (r: number) => OCT.map(([x, y]) => `${(x * r).toFixed(2)},${(y * r).toFixed(2)}`).join(" ");
/** Najma b 8 rous (2D) */
const STAR = Array.from({ length: 16 }, (_, k) => {
  const a = (k / 16) * Math.PI * 2, r = k % 2 ? 5.6 : 11.6;
  return `${(Math.cos(a) * r).toFixed(2)},${(Math.sin(a) * r).toFixed(2)}`;
}).join(" ");

/** Chkel dyal 7abba wa7da (x = m3a l-khit, y = l-barra) 7sab n-nou3 — b7al l-Sanctuaire 3D */
const BeadShape = ({ kind, fill, sep }: { kind: BeadKind; fill: string; sep: boolean }) => {
  const line = sep ? "rgba(255, 236, 180, 0.9)" : "rgba(255, 236, 180, 0.28)";
  if (kind === "amber") return <ellipse rx={11.8} ry={8.4} fill={fill} stroke={line} strokeWidth={0.8} />;
  if (kind === "pearl") return (
    <>
      <circle r={9.6} fill={fill} stroke="rgba(255, 255, 255, 0.4)" strokeWidth={0.7} />
      <circle r={6.6} fill="none" stroke="rgba(255, 220, 235, 0.25)" strokeWidth={2.2} />
    </>
  );
  if (kind === "coral") return <rect x={-11.6} y={-7.4} width={23.2} height={14.8} rx={7.4} fill={fill} stroke={line} strokeWidth={0.8} />;
  if (kind === "silver") return (
    <>
      <circle r={9.8} fill={fill} stroke="rgba(255, 255, 255, 0.45)" strokeWidth={0.7} />
      <path d="M-5 -8.2 Q-3.6 0 -5 8.2 M0 -9.8 V9.8 M5 -8.2 Q3.6 0 5 8.2" fill="none" stroke="rgba(0, 0, 0, 0.32)" strokeWidth={0.9} />
    </>
  );
  if (kind === "star") return <polygon points={STAR} fill={fill} stroke={sep ? "rgba(255, 236, 180, 0.9)" : "rgba(255, 255, 255, 0.4)"} strokeWidth={0.8} strokeLinejoin="round" />;
  if (kind === "cube") return (
    <>
      <rect x={-9} y={-9} width={18} height={18} rx={3.4} fill={fill} stroke={line} strokeWidth={0.8} transform="rotate(45)" />
      <rect x={-5} y={-5} width={10} height={10} rx={2} fill="rgba(255, 255, 255, 0.12)" transform="rotate(45)" />
    </>
  );
  if (kind === "glow") return (
    <>
      <circle r={15} fill="url(#mbGlowK)" />
      <circle r={8.8} fill={fill} stroke="rgba(255, 255, 255, 0.5)" strokeWidth={0.7} />
    </>
  );
  // Hilal: l-9rouna kay-chedou l-khit (x = l-khit), m-ftou7 l-berra (y < 0)
  // Hilal: bla dell w bla lam3a mdawra (kanou kay-tlo7ou f l-khwa dyal l-hilal) -> lam3a 3la l-9aws
  if (kind === "hilal") return (
    <>
      <path d={HILAL} fill={fill} stroke={line} strokeWidth={0.8} strokeLinejoin="round" />
      <path d="M-7.97 4.6 A9.2 9.2 0 0 0 -3.15 8.65" fill="none" stroke="#fff" strokeOpacity={0.5} strokeWidth={1.1} strokeLinecap="round" />
    </>
  );
  // Kawkab: koura + 7al9a mmayla (n-nos l-lowr mor l-koura, n-nos l-9eddami 9eddamha)
  if (kind === "kawkab") return (
    <>
      <path d="M-14.07 3.51 A14.5 4.6 -14 0 1 14.07 -3.51" fill="none" stroke={sep ? "#ffe6a8" : "rgba(255, 236, 190, 0.5)"} strokeWidth={1.6} strokeLinecap="round" />
      <circle r={7.4} fill={fill} stroke="rgba(255, 255, 255, 0.35)" strokeWidth={0.6} />
      <path d="M-6.6 3.2 Q-2 1.6 6.9 -0.6" fill="none" stroke="rgba(0, 0, 0, 0.18)" strokeWidth={1.2} />
      <path d="M14.07 -3.51 A14.5 4.6 -14 0 1 -14.07 3.51" fill="none" stroke={sep ? "#ffe6a8" : "rgba(255, 236, 190, 0.8)"} strokeWidth={1.6} strokeLinecap="round" />
    </>
  );
  // Almas: taille brillant (table + facettes)
  if (kind === "almas") return (
    <>
      <polygon points={oct(11)} fill={fill} stroke="rgba(255, 255, 255, 0.7)" strokeWidth={0.7} />
      <polygon points={oct(6.4)} fill="rgba(255, 255, 255, 0.26)" stroke="rgba(255, 255, 255, 0.6)" strokeWidth={0.5} />
      <path d={OCT.map(([x, y], i) => { const [nx, ny] = OCT[(i + 1) % 8]; return `M${(x * 6.4).toFixed(2)} ${(y * 6.4).toFixed(2)} L${(((x + nx) / 2) * 11).toFixed(2)} ${(((y + ny) / 2) * 11).toFixed(2)} L${(nx * 6.4).toFixed(2)} ${(ny * 6.4).toFixed(2)}`; }).join(" ")} fill="none" stroke="rgba(255, 255, 255, 0.4)" strokeWidth={0.5} />
      <path d="M-3 -9 L-1 -6.4 M3.6 -8.4 L2 -6" stroke="#fff" strokeWidth={0.9} strokeLinecap="round" opacity={0.8} />
    </>
  );
  if (kind === "wood") return (
    <>
      <rect x={-11.2} y={-8.4} width={22.4} height={16.8} rx={6.4} fill={fill} stroke={line} strokeWidth={0.8} />
      <path d="M-7 -3.2 Q0 -4.6 7 -3.2 M-8 1.4 Q0 0 8 1.4 M-6 5 Q0 4 6 5" fill="none" stroke="rgba(20, 10, 4, 0.32)" strokeWidth={0.7} />
      <path d="M-8.6 -7.6 V7.6 M8.6 -7.6 V7.6" stroke="#c99a46" strokeWidth={1.3} />
    </>
  );
  if (kind === "crystal") return (
    <>
      <polygon points={oct(10.6)} fill={fill} fillOpacity={0.9} stroke="rgba(255, 255, 255, 0.55)" strokeWidth={0.7} />
      <polygon points={oct(5.4)} fill="rgba(255, 255, 255, 0.22)" stroke="rgba(255, 255, 255, 0.4)" strokeWidth={0.5} />
      <path d={OCT.map(([x, y]) => `M${(x * 5.4).toFixed(2)} ${(y * 5.4).toFixed(2)} L${(x * 10.6).toFixed(2)} ${(y * 10.6).toFixed(2)}`).join(" ")} stroke="rgba(255, 255, 255, 0.28)" strokeWidth={0.5} />
    </>
  );
  // gem: 7abba mdawra b ghoti9at dhab
  return (
    <>
      <circle r={9.4} fill={fill} stroke={line} strokeWidth={0.8} />
      <ellipse cx={-10.6} rx={1.5} ry={4.4} fill="#d9b65a" />
      <ellipse cx={10.6} rx={1.5} ry={4.4} fill="#d9b65a" />
    </>
  );
};

export const Misbaha = () => {
  const { t } = useI18n();
  const [s, setS] = useMisbaha();
  const progress = useAdhkarProgress();
  const celebrate = useCelebrate();
  const [pulse, setPulse] = useState(0);
  const [focus3D, setFocus3D] = useState(false);
  // L-lon dyal l-misbaha (nafs li f l-Sanctuaire 3D): l-7abbat li mazal
  const { color: beadColor, style: beadStyle, theme } = useMisbahaStyle();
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

  const increment = () => {
    const next = s.count + 1;
    const round = s.target > 0 && next >= s.target;
    setS({ ...s, count: round ? 0 : next, rounds: s.rounds + (round ? 1 : 0), total: s.total + 1 });
    progress.addFree(1);
    tlog.add(s.phrase);
    return round;
  };

  const tap = (e: React.MouseEvent | React.KeyboardEvent) => {
    // Anti double-tap (option): lamsa f a9all mn 180 ms mn l-lakhra = ghalat
    if (fp.guard && e.timeStamp - lastTap.current < 180) return;
    lastTap.current = e.timeStamp;
    const next = s.count + 1;
    const round = increment();
    setPulse(e.timeStamp);
    if (round) {
      vibrateFor(fp, "round");
      const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
      celebrate({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
    } else if (fp.mark33 && next % 33 === 0) {
      vibrateFor(fp, "mark");
      setMark(e.timeStamp);
    } else vibrateFor(fp, "tap");
  };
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
          className={styles.dial}
          onClick={tap}
          aria-label={t("adhkar.misbaha.tap")}
          onKeyDown={(e) => { if (e.key === " ") { e.preventDefault(); tap(e); } }}
        >
          <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className={styles.beads} aria-hidden>
            <defs>
              {/* Dow f l-west -> dell f t-tarf: ma kay-t-beddelch m3a d-dawran dyal l-7abba */}
              <radialGradient id="mbK" cx="50%" cy="50%" r="58%">
                <stop offset="0%" stopColor={mix(beadColor, 255, 0.38)} />
                <stop offset="58%" stopColor={beadColor} />
                <stop offset="100%" stopColor={mix(beadColor, 0, 0.55)} />
              </radialGradient>
              <radialGradient id="mbG" cx="50%" cy="50%" r="58%">
                <stop offset="0%" stopColor="#fff6d2" />
                <stop offset="55%" stopColor="#d9b13e" />
                <stop offset="100%" stopColor="#6e4c0a" />
              </radialGradient>
              <radialGradient id="mbN" cx="50%" cy="50%" r="58%">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="45%" stopColor="#fff0bd" />
                <stop offset="100%" stopColor="#c08a22" />
              </radialGradient>
              <radialGradient id="mbHalo">
                <stop offset="0%" stopColor={theme.accent} stopOpacity="0.75" />
                <stop offset="100%" stopColor={theme.accent} stopOpacity="0" />
              </radialGradient>
              <radialGradient id="mbGlowK">
                <stop offset="0%" stopColor={beadColor} stopOpacity="0.7" />
                <stop offset="100%" stopColor={beadColor} stopOpacity="0" />
              </radialGradient>
              <radialGradient id="mbGlow">
                <stop offset="0%" stopColor="#ffd36b" stopOpacity="0.45" />
                <stop offset="100%" stopColor="#ffd36b" stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* L-khit d-dheb + 7al9a dakhliya */}
            <circle cx={SIZE / 2} cy={SIZE / 2} r={R} fill="none" stroke="rgba(236,208,138,0.55)" strokeWidth="1.4" />
            <circle cx={SIZE / 2} cy={SIZE / 2} r={R - 24} fill="none" stroke={theme.accent} strokeOpacity={0.22} strokeWidth="1" />

            {Array.from({ length: BEADS }).map((_, i) => {
              const a = (i / BEADS) * Math.PI * 2 - Math.PI / 2;
              const on = i < lit;
              const isCurrent = i === lit - 1 && s.count > 0;
              const isSeparator = i === 10 || i === 21 || i === 32;
              const cx = SIZE / 2 + Math.cos(a) * R;
              const cy = SIZE / 2 + Math.sin(a) * R;
              const k = isCurrent ? 1.22 : isSeparator ? 1.1 : 1;
              return (
                <g key={i} transform={`translate(${cx.toFixed(2)} ${cy.toFixed(2)})`}>
                  {isCurrent ? <><circle r={22} fill="url(#mbHalo)" /><circle r={15.5} fill="none" stroke={theme.accent} strokeOpacity={0.85} strokeWidth={1.4} /></> : on ? <circle r={15} fill="url(#mbGlow)" /> : null}
                  {/* Dell */}
                  {beadStyle.kind !== "hilal" && <ellipse cx={1.2} cy={2.6} rx={10.5 * k} ry={9 * k} fill="rgba(0, 0, 0, 0.32)" />}
                  <g transform={`rotate(${((a * 180) / Math.PI + 90).toFixed(2)}) scale(${k})`} className={isCurrent ? styles.beadNow : undefined}>
                    <BeadShape kind={beadStyle.kind} sep={isSeparator} fill={isCurrent ? "url(#mbN)" : on ? "url(#mbG)" : "url(#mbK)"} />
                  </g>
                  {/* Lam3a (dima mn l-fo9 l-lisr) */}
                  {beadStyle.kind !== "hilal" && <ellipse cx={-3.2 * k} cy={-3.8 * k} rx={3.4 * k} ry={2.2 * k} fill="#fff" opacity={on || isCurrent ? 0.6 : 0.42} transform={`rotate(-30 ${-3.2 * k} ${-3.8 * k})`} />}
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