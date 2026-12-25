"use client";

// N-nosakh CSS / SVG dyal l-cartes: kay-bano 9bel ma y-wjed l-3D, w dima f "Léger", bla WebGL ola b economie d'energie.
import React, { useEffect, useRef } from "react";
import { Check } from "lucide-react";
import { ARCH } from "@/lib/arches";
import { DoorState } from "@/lib/three/today/arcade";
import styles from "./TodayBoard.module.css";

export const FlatArches = ({ states }: { states: DoorState[] }) => (
  <span className={styles.flatRow}>
    {states.map((s, i) => (
      <span key={i} className={styles.winArch} data-state={s}>
        <i style={{ clipPath: ARCH.horseshoe.clip }}>{s === "done" && <Check size={20} />}</i>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d={`${ARCH.horseshoe.path}Z`} /></svg>
      </span>
    ))}
  </span>
);

/** Z-zit = l-wird dyal l-yawm */
export const FlatLantern = ({ fill }: { fill: number }) => (
  <svg viewBox="0 0 120 200" className={styles.fanous} style={{ "--fill": fill } as React.CSSProperties}>
    <defs><clipPath id="fanousGlass"><path d="M36 72h48l12 24v50l-12 20H36l-12-20V96z" /></clipPath></defs>
    <path d="M60 0v26" className={styles.metal} />
    <circle cx="60" cy="31" r="6" className={styles.metal} />
    <path d="M60 37c14 6 22 18 26 35H34c4-17 12-29 26-35z" fill="#6f5526" className={styles.metal} />
    <g clipPath="url(#fanousGlass)">
      <path d="M20 70h80v100H20z" fill="#052419" />
      <rect x="20" y="70" width="80" height="100" className={styles.oil} />
      <path d="M60 112c12 15 14 24 9 33a11 11 0 0 1-18 0c-5-9-3-18 9-33z" className={styles.flame} />
      <path d="M36 72l12 24-12 24 12 24-12 24M84 72L72 96l12 24-12 24 12 24M24 96h72M24 146h72" className={styles.grille} />
    </g>
    <path d="M36 72h48l12 24v50l-12 20H36l-12-20V96z" className={styles.metal} />
    <path d="M38 166h44l6 12H32zM52 178h16l-8 16z" fill="#6f5526" className={styles.metal} />
  </svg>
);

/** L-7al9a = ch7al b9a l l-mertaba li jaya */
export const FlatCoin = ({ level, pct }: { level: number; pct: number }) => (
  <span className={styles.coin} style={{ "--pct": `${pct}%` } as React.CSSProperties}><span className={styles.coinFace}><b>{level}</b></span></span>
);

/** 33 7ebba 3la 9ews: li t-tesbe7 b d-dhab */
const BEADS = Array.from({ length: 33 }, (_, i) => {
  const k = i / 32, u = 1 - k;
  return [u * u * 14 + 2 * u * k * 300 + k * k * 586, u * u * 16 + 2 * u * k * 545 + k * k * 16] as const;
});
export const FlatBeads = ({ lit, rtl }: { lit: number; rtl: boolean }) => (
  <svg viewBox="0 0 600 330" className={styles.flatBeads} style={rtl ? { transform: "scaleX(-1)" } : undefined}>
    <defs>
      <radialGradient id="bead" cx="35%" cy="30%"><stop offset="0" stopColor="#a5dcc3" /><stop offset="0.45" stopColor="#2a8a66" /><stop offset="1" stopColor="#0a3a29" /></radialGradient>
      <radialGradient id="beadGold" cx="35%" cy="30%"><stop offset="0" stopColor="#fffaf0" /><stop offset="0.45" stopColor="#e3c27a" /><stop offset="1" stopColor="#8b6c31" /></radialGradient>
    </defs>
    <path d="M14 16Q300 545 586 16" className={styles.thread} />
    {BEADS.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={9} fill={`url(#${i < lit ? "beadGold" : "bead"})`} />)}
  </svg>
);

/** Sef7a 7a9i9iya d l-mushaf bla WebGL: nefs r-rsem dyal l-kteb 3D, f canvas 2D sghir */
const Sheet = ({ page, mark }: { page: number; mark: number }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let alive = true;
    void import("@/lib/three/today/pageInk").then(async ({ inkPage, pageText }) => {
      const text = await pageText(page).catch(() => null), family = getComputedStyle(el).fontFamily;
      await document.fonts.load(`20px ${family}`, "بسم").catch(() => undefined);
      if (alive) inkPage(el.getContext("2d")!, el.width, el.height, page, text, family, mark);
    });
    return () => { alive = false; };
  }, [page, mark]);
  return <canvas ref={ref} width={520} height={738} className="quran-text" />;
};
export const FlatBook = ({ page, mark, surah, real }: { page: number; mark: number; surah: string; real: boolean }) => {
  const right = page % 2 ? page : page - 1;
  return (
    <span className={styles.flatBook}>
      {real ? <><Sheet page={right + 1} mark={mark} /><Sheet page={right} mark={mark} /></> : <><i /><i /><b className="quran-text">{surah}</b></>}
    </span>
  );
};

export const FlatBoards = ({ names }: { names: string[] }) => (
  <span className={styles.hand} dir="ltr">
    {[names[1] ?? "", names[2] ?? "", names[0] ?? ""].map((ar, i) => <span key={i} className={styles.lou7} style={{ "--i": [-1, 1, 0][i] } as React.CSSProperties}><b className="quran-text">{ar}</b></span>)}
  </span>
);
